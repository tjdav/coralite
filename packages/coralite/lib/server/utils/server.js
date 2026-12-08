import { parse as parseJS } from 'acorn'
import { simple as walkJS, ancestor as walkAncestorJS } from 'acorn-walk'
import render from 'dom-serializer'
import { parseHTML } from './parse.js'
import { isCoraliteNode } from '../../shared/types.js'
import { CoraliteError } from '../../shared/errors.js'
import { createCoraliteTextNode, relinkChildren } from './dom.js'
import { BOOLEAN_ATTRIBUTES, isAriaAttribute, isAriaBooleanState, resolveAriaBooleanState } from '../../shared/tags.js'

/**
 * @import {
 * CoraliteElement,
 * CoraliteModuleDefinition,
 * CoraliteTextNode,
 * ScriptContent
 * } from '../../../types/index.js'
 */

// Split caches by the locations flag and key directly on the code string to
// avoid building a new full-code string key on every lookup. Script extraction
// parses the same component script many times per build (findAndExtractScript +
// extractComponentProperty x5), so this avoids re-hashing and re-allocating the
// entire script for every cache hit.
const astCacheWithLocations = new Map()
const astCacheWithoutLocations = new Map()

/**
 * Clears both internal AST caches (with and without locations).
 * Useful for test isolation and dev-server resets.
 */
export function clearASTCache () {
  astCacheWithLocations.clear()
  astCacheWithoutLocations.clear()
}

/**
 * Parses a module-script string into an AST, cached per unique code string.
 * Uses two maps (split by the locations flag) keyed directly on the code to
 * avoid re-hashing and re-allocating the full script on every cache hit.
 *
 * IMPORTANT: The returned AST is a shared, cached reference and MUST be
 * treated as strictly read-only. Callers must perform transformations via
 * string slicing/replacements (e.g. using node.start / node.end) and never
 * mutate AST node properties in place.
 *
 * @param {string} code - The script source to parse.
 * @param {boolean} [locations=false] - Whether the AST should include source locations (loc).
 * @returns {import("acorn").Program} The parsed AST (shared reference, read-only).
 * @readonly
 */
export function getAST (code, locations = false) {
  const astCache = locations ? astCacheWithLocations : astCacheWithoutLocations
  const cached = astCache.get(code)
  if (cached) {
    return cached
  }
  const ast = parseJS(code, {
    ecmaVersion: 'latest',
    sourceType: 'module',
    locations
  })
  astCache.set(code, ast)
  return ast
}

/**
 * Rewrites dynamic import expressions to an isomorphic custom importer call.
 *
 * Static import declarations, `import.meta`, string literals, and comments are
 * left untouched. Replacements are applied from the end of the source to the
 * start so earlier node offsets stay valid, and newlines are preserved so
 * runtime line numbers continue to match the authored script.
 *
 * @param {string} code - The module script to rewrite.
 * @param {string} [replacementName='coraliteRuntime.import'] - The custom importer expression.
 * @returns {string} The rewritten module script.
 */
export function rewriteDynamicImports (code, replacementName = 'coraliteRuntime.import') {
  if (!code.includes('import(')) {
    return code
  }

  const ast = getAST(code)
  const replacements = []

  walkJS(ast, {
    ImportExpression (node) {
      replacements.push({
        start: node.start,
        end: node.start + 'import'.length
      })
    }
  })

  if (replacements.length === 0) {
    return code
  }

  replacements.sort((a, b) => b.start - a.start)

  let output = code
  for (const replacement of replacements) {
    output = output.slice(0, replacement.start) + replacementName + output.slice(replacement.end)
  }

  return output
}

/**
 * Resolves potential string values for a node, tracing variables if necessary.
 *
 * @param {any} node - The AST node to resolve
 * @param {any[]} ancestors - The ancestors of the node
 * @returns {string[]} - Array of potential string values
 */
function resolveStringValues (node, ancestors) {
  if (!node) {
    return []
  }

  if (node.type === 'Literal' && typeof node.value === 'string') {
    return [node.value]
  }

  if (node.type === 'ConditionalExpression') {
    return [
      ...resolveStringValues(node.consequent, ancestors),
      ...resolveStringValues(node.alternate, ancestors)
    ]
  }

  if (node.type === 'Identifier' && ancestors && ancestors.length > 0) {
    const name = node.name
    // Trace back through ancestors to find the declaration
    for (let i = ancestors.length - 1; i >= 0; i--) {
      const ancestor = ancestors[i]

      // Identify potential body of statements to search
      let body = null
      if (ancestor.type === 'BlockStatement' || ancestor.type === 'Program') {
        body = ancestor.body
      } else if (
        ancestor.type === 'FunctionExpression' ||
        ancestor.type === 'ArrowFunctionExpression' ||
        ancestor.type === 'FunctionDeclaration'
      ) {
        if (ancestor.body && ancestor.body.type === 'BlockStatement') {
          body = ancestor.body.body
        }
      }

      if (body && Array.isArray(body)) {
        for (const stmt of body) {
          if (stmt.type === 'VariableDeclaration') {
            for (const decl of stmt.declarations) {
              if (decl.id.type === 'Identifier' && decl.id.name === name && decl.init) {
                // Return potential values, but prevent further identifier resolution to avoid loops and keep it fast
                return resolveStringValues(decl.init, [])
              }
            }
          }
        }
      }
    }
  }

  return []
}

/**
 * Extracts custom components from an HTML string.
 *
 * @param {string} html - The HTML string
 * @param {Set<string>} components - The set to add identified components to
 */
function extractFromHTMLString (html, components) {
  try {
    const matches = html.matchAll(/<([a-zA-Z0-9-]+)/g)
    for (const match of matches) {
      const tag = match[1].toLowerCase()
      if (tag.includes('-')) {
        components.add(tag)
      }
    }
  } catch {
    // Ignore errors
  }
}

/**
 *
 */
export function findAndExtractScript (code) {
  const ast = getAST(code, true)

  const importStatements = []
  if (ast && Array.isArray(ast.body)) {
    for (const node of ast.body) {
      if (node.type === 'ImportDeclaration') {
        const sourceVal = typeof node.source?.value === 'string' ? node.source.value : ''
        if (sourceVal && !sourceVal.startsWith('node:') && sourceVal !== 'fs' && sourceVal !== 'path' && !sourceVal.startsWith('coralite/utils/server')) {
          importStatements.push(code.slice(node.start, node.end))
        }
      }
    }
  }

  /** @type {ScriptContent | null} */
  let result = null
  const components = new Set()

  const findHTMLComponents = (node, ancestors = []) => {
    if (node.type === 'Literal' && typeof node.value === 'string') {
      extractFromHTMLString(node.value, components)
    } else if (node.type === 'TemplateLiteral') {
      for (const element of node.quasis) {
        if (element.value && element.value.cooked) {
          extractFromHTMLString(element.value.cooked, components)
        }
      }
    } else {
      const values = resolveStringValues(node, ancestors)
      for (const val of values) {
        extractFromHTMLString(val, components)
      }
    }
  }

  const transformClientNode = (clientValue, clientMethod = false, keyLoc = null) => {
    let startLine = clientValue.loc ? clientValue.loc.start.line - 1 : 0
    let prefix = ''
    let content = ''

    const replacements = []
    let instanceIdVar

    if (clientValue.params && clientValue.params[0]) {
      const param = clientValue.params[0]
      if (param.type === 'Identifier') {
        instanceIdVar = param.name + '.instanceId'
      } else if (param.type === 'ObjectPattern') {
        const idProp = param.properties.find(p => p.key?.type === 'Identifier' && p.key?.name === 'instanceId')
        if (idProp) {
          if (idProp.value.type === 'Identifier') {
            instanceIdVar = idProp.value.name
          }
        } else {
          instanceIdVar = '_coralite_instanceId'
          replacements.push({
            start: (param.start + 1) - clientValue.start,
            end: (param.start + 1) - clientValue.start,
            replacement: 'instanceId: _coralite_instanceId, '
          })
        }
      }
    } else if (clientMethod) {
      instanceIdVar = 'this._instanceId'
    }

    let source = code.slice(clientValue.start, clientValue.end)
    walkAncestorJS(clientValue, {
      AssignmentExpression (assignNode, ancestorsInClient) {
        if (
          assignNode.left.type === 'MemberExpression' &&
          assignNode.left.property.type === 'Identifier' &&
          (assignNode.left.property.name === 'innerHTML' || assignNode.left.property.name === 'outerHTML')
        ) {
          findHTMLComponents(assignNode.right, ancestorsInClient)
          replacements.push({
            start: assignNode.right.start - clientValue.start,
            end: assignNode.right.start - clientValue.start,
            replacement: 'processHTML('
          })
          replacements.push({
            start: assignNode.right.end - clientValue.start,
            end: assignNode.right.end - clientValue.start,
            replacement: `, ${instanceIdVar})`
          })
        }
      },
      CallExpression (callNode, ancestorsInClient) {
        if (
          callNode.callee &&
          callNode.callee.type === 'MemberExpression' &&
          callNode.callee.object &&
          callNode.callee.object.type === 'Identifier' &&
          callNode.callee.object.name === 'document' &&
          callNode.callee.property &&
          callNode.callee.property.type === 'Identifier' &&
          callNode.callee.property.name === 'createElement'
        ) {
          const arg = callNode.arguments[0]
          if (arg) {
            const values = resolveStringValues(arg, ancestorsInClient)
            let isCustom = false
            for (const val of values) {
              if (val.includes('-')) {
                components.add(val)
                isCustom = true
              }
            }

            if (isCustom || (arg.type === 'Literal' && typeof arg.value === 'string' && arg.value.includes('-')) || arg.type !== 'Literal') {
              replacements.push({
                start: callNode.callee.start - clientValue.start,
                end: callNode.callee.end - clientValue.start,
                replacement: 'createCoraliteElement'
              })
            }
          }
        }

        if (
          callNode.callee &&
          callNode.callee.type === 'MemberExpression' &&
          callNode.callee.property &&
          callNode.callee.property.type === 'Identifier' &&
          callNode.callee.property.name === 'insertAdjacentHTML'
        ) {
          const arg = callNode.arguments[1]
          if (arg) {
            findHTMLComponents(arg, ancestorsInClient)
            replacements.push({
              start: arg.start - clientValue.start,
              end: arg.start - clientValue.start,
              replacement: 'processHTML('
            })
            replacements.push({
              start: arg.end - clientValue.start,
              end: arg.end - clientValue.start,
              replacement: `, ${instanceIdVar})`
            })
          }
        }
      }
    })

    replacements.sort((a, b) => b.start - a.start)
    for (const r of replacements) {
      source = source.slice(0, r.start) + r.replacement + source.slice(r.end)
    }

    if (clientValue.type === 'ArrowFunctionExpression') {
      content = prefix + source
      startLine = clientValue.loc.start.line - 1
    } else if (clientValue.type === 'FunctionExpression') {
      if (clientMethod) {
        const isAsync = clientValue.async
        prefix += (isAsync ? 'async ' : '') + 'function client'
        content = prefix + source
        startLine = keyLoc ? keyLoc.start.line - 1 : clientValue.loc.start.line - 1
      } else {
        content = prefix + source
        startLine = clientValue.loc.start.line - 1
      }
    } else if (clientValue.type === 'FunctionDeclaration') {
      content = source
      startLine = clientValue.loc.start.line - 1
    }

    return {
      content,
      lineOffset: startLine
    }
  }

  walkAncestorJS(ast, {
    AssignmentExpression (node, ancestors) {
      if (
        node.left.type === 'MemberExpression' &&
        node.left.property.type === 'Identifier' &&
        (node.left.property.name === 'innerHTML' || node.left.property.name === 'outerHTML')
      ) {
        findHTMLComponents(node.right, ancestors)
      }
    },
    CallExpression (node, ancestors) {
      if (
        node.callee &&
        node.callee.type === 'MemberExpression' &&
        node.callee.object &&
        node.callee.object.type === 'Identifier' &&
        node.callee.object.name === 'document' &&
        node.callee.property &&
        node.callee.property.type === 'Identifier' &&
        node.callee.property.name === 'createElement'
      ) {
        const arg = node.arguments[0]
        if (arg) {
          const values = resolveStringValues(arg, ancestors)
          for (const val of values) {
            if (val.includes('-')) {
              components.add(val)
            }
          }
        }
      }

      if (
        node.callee &&
        node.callee.type === 'MemberExpression' &&
        node.callee.property &&
        node.callee.property.type === 'Identifier' &&
        node.callee.property.name === 'insertAdjacentHTML'
      ) {
        const arg = node.arguments[1]
        if (arg) {
          findHTMLComponents(arg, ancestors)
        }
      }

      if (
        node.callee &&
        node.callee.type === 'Identifier' &&
        node.callee.name === 'defineComponent'
      ) {
        const firstArg = node.arguments[0]

        if (firstArg && firstArg.type === 'ObjectExpression') {
          const scriptProp = firstArg.properties.find(
            prop => prop.type === 'Property' &&
              prop.key && prop.key.type === 'Identifier' &&
              prop.key.name === 'client'
          )
          const provideProp = firstArg.properties.find(
            prop => prop.type === 'Property' &&
              prop.key && prop.key.type === 'Identifier' &&
              prop.key.name === 'provide'
          )
          const consumeProp = firstArg.properties.find(
            prop => prop.type === 'Property' &&
              prop.key && prop.key.type === 'Identifier' &&
              prop.key.name === 'consume'
          )
          const listStrategyProp = firstArg.properties.find(
            prop => prop.type === 'Property' &&
              prop.key && prop.key.type === 'Identifier' &&
              prop.key.name === 'listStrategy'
          )
          const provideSource = (provideProp && provideProp.type === 'Property') ? code.slice(provideProp.value.start, provideProp.value.end) : null
          const consumeSource = (consumeProp && consumeProp.type === 'Property') ? code.slice(consumeProp.value.start, consumeProp.value.end) : null
          const listStrategySource = (listStrategyProp && listStrategyProp.type === 'Property') ? code.slice(listStrategyProp.value.start, listStrategyProp.value.end) : null

          if (scriptProp && scriptProp.type === 'Property') {
            const transformed = transformClientNode(scriptProp.value, scriptProp.method, scriptProp.key.loc)
            result = {
              content: transformed.content,
              lineOffset: transformed.lineOffset,
              provideSource,
              consumeSource,
              listStrategySource,
              importStatements
            }
          } else if (provideProp || consumeProp || listStrategyProp) {
            result = {
              content: null,
              lineOffset: 0,
              provideSource,
              consumeSource,
              listStrategySource,
              importStatements
            }
          }
        }
      } else if (
        node.callee &&
        node.callee.type === 'Identifier' &&
        node.callee.name === 'createCoraliteElement'
      ) {
        const arg = node.arguments[0]
        if (arg) {
          const values = resolveStringValues(arg, ancestors)
          for (const val of values) {
            if (val.includes('-')) {
              components.add(val)
            }
          }
        }
      }
    }
  })

  if (!result && ast && Array.isArray(ast.body)) {
    let clientNode = null
    let provideSource = null
    let consumeSource = null
    let listStrategySource = null

    const topLevelBindings = new Map()
    for (const node of ast.body) {
      if (node.type === 'VariableDeclaration') {
        for (const decl of node.declarations) {
          if (decl.id?.type === 'Identifier' && decl.init) {
            topLevelBindings.set(decl.id.name, decl.init)
          }
        }
      } else if (node.type === 'FunctionDeclaration' && node.id?.name) {
        topLevelBindings.set(node.id.name, node)
      }
    }

    for (const node of ast.body) {
      if (node.type === 'ExportNamedDeclaration') {
        if (node.declaration) {
          if (node.declaration.type === 'FunctionDeclaration') {
            if (node.declaration.id?.name === 'client') {
              clientNode = node.declaration
            }
          } else if (node.declaration.type === 'VariableDeclaration') {
            for (const decl of node.declaration.declarations) {
              if (decl.id?.type === 'Identifier' && decl.init) {
                if (decl.id.name === 'client') {
                  clientNode = decl.init
                } else if (decl.id.name === 'provide') {
                  provideSource = code.slice(decl.init.start, decl.init.end)
                } else if (decl.id.name === 'consume') {
                  consumeSource = code.slice(decl.init.start, decl.init.end)
                } else if (decl.id.name === 'listStrategy') {
                  listStrategySource = code.slice(decl.init.start, decl.init.end)
                }
              }
            }
          }
        } else if (node.specifiers) {
          for (const spec of node.specifiers) {
            const expName = spec.exported?.type === 'Identifier' ? spec.exported.name : spec.exported?.value
            const localName = spec.local?.type === 'Identifier' ? spec.local.name : spec.local?.value
            const target = topLevelBindings.get(localName)
            if (target) {
              if (expName === 'client') {
                clientNode = target
              } else if (expName === 'provide') {
                provideSource = code.slice(target.start, target.end)
              } else if (expName === 'consume') {
                consumeSource = code.slice(target.start, target.end)
              } else if (expName === 'listStrategy') {
                listStrategySource = code.slice(target.start, target.end)
              }
            }
          }
        }
      }
    }

    if (clientNode) {
      const transformed = transformClientNode(clientNode, false, null)
      result = {
        content: transformed.content,
        lineOffset: transformed.lineOffset,
        provideSource,
        consumeSource,
        listStrategySource,
        importStatements
      }
    } else if (provideSource || consumeSource || listStrategySource) {
      result = {
        content: null,
        lineOffset: 0,
        provideSource,
        consumeSource,
        listStrategySource,
        importStatements
      }
    }
  }

  if (result) {
    result.components = Array.from(components)
  }

  return result
}

/**
 * Resolves a property value to its source representation.
 *
 * @param {string} code - The raw script content
 * @param {string} propertyName - The name of the property being extracted
 * @param {import('acorn').Property} prop - The property AST node
 * @returns {ScriptContent}
 */
function resolveComponentPropertySource (code, propertyName, prop) {
  const { value, method } = prop
  let startLine = value.loc.start.line - 1
  let prefix = ''
  let content = ''

  const source = code.slice(value.start, value.end)

  if (value.type === 'ArrowFunctionExpression') {
    content = prefix + source
    startLine = value.loc.start.line - 1
  } else if (value.type === 'FunctionExpression') {
    if (method) {
      const isAsync = value.async
      prefix += (isAsync ? 'async ' : '') + 'function ' + propertyName
      content = prefix + source
      startLine = prop.key.loc.start.line - 1
    } else {
      content = prefix + source
      startLine = value.loc.start.line - 1
    }
  } else if (value.type === 'ObjectExpression') {
    if (propertyName === 'server') {
      content = `() => (${source})`
    } else {
      content = source
    }
    startLine = value.loc.start.line - 1
  } else if (value.type === 'Literal' || value.type === 'Identifier') {
    content = source
    startLine = value.loc.start.line - 1
  }

  return {
    content,
    lineOffset: startLine
  }
}

/**
 * Collects top-level variable and function declarations for named exports.
 *
 * @param {import('acorn').Program} ast - The parsed module AST
 * @returns {Map<string, import('acorn').Node>}
 */
function collectTopLevelBindings (ast) {
  const bindings = new Map()
  for (const node of ast.body) {
    if (node.type === 'VariableDeclaration') {
      for (const decl of node.declarations) {
        if (decl.id?.type === 'Identifier' && decl.init) {
          bindings.set(decl.id.name, decl.init)
        }
      }
    } else if (node.type === 'FunctionDeclaration' && node.id?.name) {
      bindings.set(node.id.name, node)
    }
  }
  return bindings
}

/**
 * Creates the source representation for a named export binding.
 *
 * @param {string} code - The raw script content
 * @param {string} propertyName - The exported property name
 * @param {import('acorn').Node} target - The bound declaration or expression
 * @returns {ScriptContent}
 */
function resolveExportedPropertySource (code, propertyName, target) {
  const source = code.slice(target.start, target.end)
  const content = (propertyName === 'server' && target.type === 'ObjectExpression')
    ? `() => (${source})`
    : source

  return {
    content,
    lineOffset: target.loc ? target.loc.start.line - 1 : 0
  }
}

/**
 * Extracts multiple properties from a component script in a single AST walk.
 *
 * Only properties present in `propertyNames` are resolved. Missing properties
 * are `null`, matching `extractComponentProperty()` semantics.
 *
 * @param {string} code - The raw script content
 * @param {Array<string>} propertyNames - The property names to extract
 * @returns {Record<string, ScriptContent | null>}
 */
export function extractComponentProperties (code, propertyNames) {
  const ast = getAST(code, true)
  const extracted = new Map()
  const wanted = new Set(propertyNames)

  walkJS(ast, {
    CallExpression (node) {
      if (
        !node.callee ||
        node.callee.type !== 'Identifier' ||
        node.callee.name !== 'defineComponent'
      ) {
        return
      }

      const firstArg = node.arguments[0]
      if (!firstArg || firstArg.type !== 'ObjectExpression') {
        return
      }

      for (const propertyName of wanted) {
        const prop = firstArg.properties.find(
          p => p.type === 'Property' &&
            p.key && p.key.type === 'Identifier' &&
            p.key.name === propertyName
        )

        if (prop && prop.type === 'Property') {
          extracted.set(propertyName, resolveComponentPropertySource(code, propertyName, prop))
        }
      }
    }
  })

  const missing = propertyNames.filter(name => !extracted.has(name))

  if (missing.length > 0 && ast && Array.isArray(ast.body)) {
    const topLevelBindings = collectTopLevelBindings(ast)

    for (const node of ast.body) {
      if (node.type !== 'ExportNamedDeclaration') {
        continue
      }

      if (node.declaration) {
        if (node.declaration.type === 'FunctionDeclaration') {
          const name = node.declaration.id?.name
          if (name && wanted.has(name) && !extracted.has(name)) {
            extracted.set(name, {
              content: code.slice(node.declaration.start, node.declaration.end),
              lineOffset: node.declaration.loc ? node.declaration.loc.start.line - 1 : 0
            })
          }
        } else if (node.declaration.type === 'VariableDeclaration') {
          for (const decl of node.declaration.declarations) {
            const name = decl.id?.type === 'Identifier' ? decl.id.name : null
            if (name && wanted.has(name) && decl.init && !extracted.has(name)) {
              extracted.set(name, resolveExportedPropertySource(code, name, decl.init))
            }
          }
        }
      } else if (node.specifiers) {
        for (const spec of node.specifiers) {
          const exportedValue = spec.exported?.type === 'Identifier' ? spec.exported.name : spec.exported?.value
          const expName = typeof exportedValue === 'string' ? exportedValue : null
          if (!expName || !wanted.has(expName) || extracted.has(expName)) {
            continue
          }

          const localValue = spec.local?.type === 'Identifier' ? spec.local.name : spec.local?.value
          const localName = typeof localValue === 'string' ? localValue : null
          const target = localName ? topLevelBindings.get(localName) : null
          if (target) {
            extracted.set(expName, resolveExportedPropertySource(code, expName, target))
          }
        }
      }
    }
  }

  /** @type {Record<string, ScriptContent | null>} */
  const result = {}
  for (const propertyName of propertyNames) {
    result[propertyName] = extracted.get(propertyName) || null
  }
  return result
}

/**
 * Extracts a specific property from a defineComponent call.
 *
 * @param {string} code - The raw script content
 * @param {string} propertyName - The name of the property to extract
 * @returns {ScriptContent | null}
 */
export function extractComponentProperty (code, propertyName) {
  return extractComponentProperties(code, [propertyName])[propertyName]
}

/**
 * Collects direct return expressions from a function without descending into nested functions.
 *
 * @param {any} fnNode - Function AST node
 * @returns {any[]} Direct return expressions
 */
function findDirectReturnExpressions (fnNode) {
  if (!fnNode || !fnNode.body) {
    return []
  }

  if (fnNode.body.type !== 'BlockStatement') {
    return [fnNode.body]
  }

  const returnExprs = []
  walkAncestorJS(fnNode.body, {
    ReturnStatement (returnNode, ancestors) {
      for (let i = ancestors.length - 1; i >= 0; i--) {
        const ancestor = ancestors[i]
        if (
          ancestor.type === 'FunctionDeclaration' ||
          ancestor.type === 'FunctionExpression' ||
          ancestor.type === 'ArrowFunctionExpression'
        ) {
          return
        }
      }
      if (returnNode.argument) {
        returnExprs.push(returnNode.argument)
      }
    }
  })
  return returnExprs
}

/**
 * Resolves a locally declared function binding by name.
 *
 * @param {string} name - Binding name
 * @param {any} fnNode - Enclosing function AST node
 * @returns {any | null} Resolved function node
 */
function resolveLocalFunctionBinding (name, fnNode) {
  if (!fnNode || !fnNode.body || fnNode.body.type !== 'BlockStatement') {
    return null
  }

  for (const stmt of fnNode.body.body) {
    if (stmt.type === 'FunctionDeclaration' && stmt.id?.name === name) {
      return stmt
    }

    if (stmt.type !== 'VariableDeclaration') {
      continue
    }

    for (const decl of stmt.declarations) {
      if (decl.id?.type !== 'Identifier' || decl.id.name !== name || !decl.init) {
        continue
      }
      if (decl.init.type === 'FunctionExpression' || decl.init.type === 'ArrowFunctionExpression') {
        return decl.init
      }
    }
  }

  return null
}

/**
 * Collects function nodes returned by a two-phase context resolver.
 *
 * @param {any} expr - Return expression
 * @param {any} fnNode - Enclosing function AST node
 * @param {Set<any>} out - Output function set
 * @returns {void}
 */
function collectReturnedFunctionNodes (expr, fnNode, out) {
  if (!expr) {
    return
  }

  if (expr.type === 'FunctionExpression' || expr.type === 'ArrowFunctionExpression') {
    out.add(expr)
    return
  }

  if (expr.type === 'Identifier') {
    const binding = resolveLocalFunctionBinding(expr.name, fnNode)
    if (binding) {
      out.add(binding)
    }
    return
  }

  if (expr.type === 'ConditionalExpression') {
    collectReturnedFunctionNodes(expr.consequent, fnNode, out)
    collectReturnedFunctionNodes(expr.alternate, fnNode, out)
  }
}

/**
 * Returns the root function node of a serialized function expression.
 *
 * @param {any} ast - Parsed program AST
 * @returns {any | null} Root function node
 */
function getRootFunctionNode (ast) {
  if (!ast || ast.type !== 'Program') {
    return null
  }

  for (const stmt of ast.body) {
    if (stmt.type === 'FunctionDeclaration') {
      return stmt
    }
    if (stmt.type === 'ExpressionStatement') {
      const expr = stmt.expression
      if (expr.type === 'FunctionExpression' || expr.type === 'ArrowFunctionExpression') {
        return expr
      }
    }
  }

  return null
}

/**
 * Checks whether an expression can be safely evaluated twice without side effects.
 *
 * @param {any} node - AST node
 * @returns {boolean} Whether the node is a simple target expression
 */
function isSimpleTargetExpression (node) {
  if (!node) {
    return false
  }
  if (node.type === 'Identifier' || node.type === 'ThisExpression') {
    return true
  }
  if (node.type !== 'MemberExpression') {
    return false
  }
  if (node.computed) {
    const property = node.property
    const isStaticProperty = property.type === 'Literal' &&
      (typeof property.value === 'string' || typeof property.value === 'number')
    if (!isStaticProperty) {
      return false
    }
  }
  return isSimpleTargetExpression(node.object)
}

/**
 * Derives an instance ID expression from a function parameter.
 *
 * @param {any} fnNode - Function AST node
 * @param {Array<{ start: number, end: number, replacement: string }>} replacements - Replacement sink
 * @returns {string | null} Instance ID expression, or null when unavailable
 */
function getInstanceExpressionFromFunction (fnNode, replacements) {
  if (!fnNode || !Array.isArray(fnNode.params) || fnNode.params.length === 0) {
    return null
  }

  const param = fnNode.params[0]
  if (param.type === 'Identifier') {
    return `${param.name}.instanceId`
  }

  if (param.type === 'AssignmentPattern') {
    if (param.left.type === 'Identifier') {
      return `${param.left.name}.instanceId`
    }
    if (param.left.type === 'ObjectPattern') {
      return getInstanceExpressionFromFunction({ params: [param.left] }, replacements)
    }
    return null
  }

  if (param.type !== 'ObjectPattern') {
    return null
  }

  const instanceProp = param.properties.find((prop) => {
    if (prop.type !== 'Property' || prop.computed) {
      return false
    }
    return (prop.key.type === 'Identifier' && prop.key.name === 'instanceId') ||
      (prop.key.type === 'Literal' && prop.key.value === 'instanceId')
  })

  if (instanceProp) {
    if (instanceProp.value.type === 'Identifier') {
      return instanceProp.value.name
    }
    if (instanceProp.value.type === 'AssignmentPattern' && instanceProp.value.left.type === 'Identifier') {
      return instanceProp.value.left.name
    }
    return null
  }

  const injectedName = '_coralite_pluginInstanceId'
  replacements.push({
    start: param.start + 1,
    end: param.start + 1,
    replacement: `instanceId: ${injectedName}, `
  })
  return injectedName
}

/**
 * Collects custom element tags from an HTML-producing expression.
 *
 * @param {any} node - AST node
 * @param {any[]} ancestors - Ancestor nodes
 * @param {Set<string>} components - Component tag sink
 * @returns {void}
 */
function collectHTMLComponents (node, ancestors, components) {
  if (!node) {
    return
  }

  if (node.type === 'Literal' && typeof node.value === 'string') {
    extractFromHTMLString(node.value, components)
    return
  }

  if (node.type === 'TemplateLiteral') {
    for (const element of node.quasis) {
      extractFromHTMLString(element.value.cooked, components)
    }
    return
  }

  const values = resolveStringValues(node, ancestors)
  for (const val of values) {
    extractFromHTMLString(val, components)
  }
}

/**
 * Checks whether a call is document.createElement.
 *
 * @param {any} node - Call expression AST node
 * @returns {boolean} Whether the node is document.createElement
 */
function isDocumentCreateElementCall (node) {
  return Boolean(
    node.callee &&
    node.callee.type === 'MemberExpression' &&
    node.callee.object &&
    node.callee.object.type === 'Identifier' &&
    node.callee.object.name === 'document' &&
    node.callee.property &&
    node.callee.property.type === 'Identifier' &&
    node.callee.property.name === 'createElement'
  )
}

/**
 * Checks whether a call is createCoraliteElement.
 *
 * @param {any} node - Call expression AST node
 * @returns {boolean} Whether the node is createCoraliteElement
 */
function isCreateCoraliteElementCall (node) {
  return node.callee?.type === 'Identifier' && node.callee.name === 'createCoraliteElement'
}

/**
 * Checks whether a call is insertAdjacentHTML.
 *
 * @param {any} node - Call expression AST node
 * @returns {boolean} Whether the node is insertAdjacentHTML
 */
function isInsertAdjacentHTMLCall (node) {
  return Boolean(
    node.callee &&
    node.callee.type === 'MemberExpression' &&
    node.callee.property &&
    node.callee.property.type === 'Identifier' &&
    node.callee.property.name === 'insertAdjacentHTML'
  )
}

/**
 * Rewrites imperative custom-element creation and HTML insertion in serialized client code.
 *
 * @param {string} code - The client function source to rewrite
 * @param {Object} [options] - Transform options
 * @param {'none' | 'context' | 'hook'} [options.instanceScope='none'] - How to resolve a component instance ID
 * @returns {{ code: string, components: string[] }} The rewritten source and discovered custom-element tags
 */
export function transformImperativeComponents (code, options = {}) {
  const instanceScope = options.instanceScope || 'none'

  try {
    let source = code
    let offset = 0
    let ast

    try {
      ast = getAST(source)
    } catch {
      source = `(${code})`
      offset = 1
      ast = getAST(source)
    }

    const components = new Set()
    const replacements = []
    const resolvedInstances = new Map()
    const rootFunction = getRootFunctionNode(ast)
    const hookInstanceExpression = instanceScope === 'hook' && rootFunction
      ? getInstanceExpressionFromFunction(rootFunction, replacements)
      : null
    const phase2Functions = new Set()
    if (instanceScope === 'context' && rootFunction) {
      for (const expr of findDirectReturnExpressions(rootFunction)) {
        collectReturnedFunctionNodes(expr, rootFunction, phase2Functions)
      }
    }

    const resolveInstanceExpression = (fnNode) => {
      if (!resolvedInstances.has(fnNode)) {
        resolvedInstances.set(fnNode, getInstanceExpressionFromFunction(fnNode, replacements))
      }
      return resolvedInstances.get(fnNode)
    }

    const resolveNodeInstance = (ancestors) => {
      if (phase2Functions.size > 0) {
        for (let i = ancestors.length - 1; i >= 0; i--) {
          if (phase2Functions.has(ancestors[i])) {
            return resolveInstanceExpression(ancestors[i])
          }
        }
      }
      return hookInstanceExpression
    }

    const addHTMLProcessing = (htmlNode, targetNode, ancestors) => {
      if (!htmlNode) {
        return
      }
      const instanceExpression = resolveNodeInstance(ancestors)
      if (instanceExpression) {
        replacements.push({
          start: htmlNode.start,
          end: htmlNode.start,
          replacement: 'processHTML('
        })
        replacements.push({
          start: htmlNode.end,
          end: htmlNode.end,
          replacement: `, ${instanceExpression})`
        })
        return
      }

      if (isSimpleTargetExpression(targetNode)) {
        const targetSource = source.slice(targetNode.start, targetNode.end)
        replacements.push({
          start: htmlNode.start,
          end: htmlNode.start,
          replacement: `processHTMLTarget(${targetSource}, `
        })
        replacements.push({
          start: htmlNode.end,
          end: htmlNode.end,
          replacement: ')'
        })
        return
      }

      replacements.push({
        start: htmlNode.start,
        end: htmlNode.start,
        replacement: 'processHTML('
      })
      replacements.push({
        start: htmlNode.end,
        end: htmlNode.end,
        replacement: ')'
      })
    }

    walkAncestorJS(ast, {
      AssignmentExpression (node, ancestors) {
        if (
          node.left.type === 'MemberExpression' &&
          node.left.property.type === 'Identifier' &&
          (node.left.property.name === 'innerHTML' || node.left.property.name === 'outerHTML')
        ) {
          collectHTMLComponents(node.right, ancestors, components)
          addHTMLProcessing(node.right, node.left.object, ancestors)
        }
      },
      CallExpression (node, ancestors) {
        if (isDocumentCreateElementCall(node)) {
          const arg = node.arguments[0]
          if (arg) {
            const values = resolveStringValues(arg, ancestors)
            let hasCustomTag = false
            for (const val of values) {
              if (val.includes('-')) {
                components.add(val)
                hasCustomTag = true
              }
            }

            if (hasCustomTag || (arg.type === 'Literal' && typeof arg.value === 'string' && arg.value.includes('-')) || arg.type !== 'Literal') {
              replacements.push({
                start: node.callee.start,
                end: node.callee.end,
                replacement: 'createCoraliteElement'
              })
            }
          }
        } else if (isCreateCoraliteElementCall(node)) {
          const arg = node.arguments[0]
          if (arg) {
            const values = resolveStringValues(arg, ancestors)
            for (const val of values) {
              if (val.includes('-')) {
                components.add(val)
              }
            }
          }
        }

        if (isInsertAdjacentHTMLCall(node) && !node.optional) {
          const callee = node.callee
          const arg = node.arguments[1]
          if (callee.type === 'MemberExpression' && !callee.optional && arg) {
            collectHTMLComponents(arg, ancestors, components)
            addHTMLProcessing(arg, callee.object, ancestors)
          }
        }
      }
    })

    replacements.sort((a, b) => b.start - a.start)
    let output = source
    for (const replacement of replacements) {
      output = output.slice(0, replacement.start) + replacement.replacement + output.slice(replacement.end)
    }

    if (offset > 0) {
      output = output.slice(offset, output.length - offset)
    }

    return {
      code: output,
      components: Array.from(components)
    }
  } catch (error) {
    if (error instanceof SyntaxError) {
      // The input may be a snippet that is not a standalone module or expression;
      // preserving it is the documented contract for unparseable code.
      return {
        code,
        components: []
      }
    }
    const message = error && typeof error === 'object' && 'message' in error ? error.message : String(error)
    throw new CoraliteError(`Failed to transform imperative components: ${message}`, { cause: error })
  }
}

/**
 * Extracts all component tag names dynamically created via document.createElement.
 *
 * @param {string} code - The raw script content
 * @returns {Array<string>} - Array of identified imperative component tags
 */
export function findAndExtractImperativeComponents (code) {
  return transformImperativeComponents(code).components
}

/**
 * Extracts global variable names from a module script code using Acorn parsing and AST walking.
 * @param {string} code - The raw script code
 * @returns {Array<string>} - Array of identified global variables
 */
export function extractGlobals (code) {
  try {
    const ast = getAST(code)

    const globals = new Set()
    walkJS(ast, {
      Identifier (node) {
        globals.add(node.name)
      }
    })

    return [...globals]
  } catch {
    return []
  }
}

/**
 * Transforms Coralite AST nodes into HTML strings for serialization.
 *
 * @param {any} target - The target to transform.
 * @returns {any} The transformed target.
 */
export function astTransformer (target) {
  if (isCoraliteNode(target)) {
    // @ts-ignore
    return render(target, { decodeEntities: false })
  }

  if (Array.isArray(target) && target.length > 0 && isCoraliteNode(target[0])) {
    // @ts-ignore
    return render(target, { decodeEntities: false })
  }

  return target
}

/**
 * Replaces a token in a Coralite node based on its type, attribute, and content.
 *
 * @param {Object} token - The token to replace.
 * @param {string} token.type - The type of the token ('attribute' or 'text').
 * @param {CoraliteElement|CoraliteTextNode} token.node - The node containing the token.
 * @param {string} [token.attribute] - The attribute name to replace within the node.
 * @param {string} token.content - The content of the token.
 * @param {CoraliteModuleDefinition} token.value - The definition associated with the token.
 * @param {CoraliteElement[]} [token.customElements] - Custom elements collection
 * @param {Array<string | import('../../../types/index.js').Attribute>} [token.ignoreByAttribute] - Ignore element attributes
 * @param {Array<string | import('../../../types/index.js').Attribute>} [token.skipRenderByAttribute] - Skip render attributes
 * @param {import('../../../types/index.js').CoraliteOnError} [token.onError] - Error handler
 */
export function replaceToken ({
  type,
  node,
  attribute,
  content,
  value,
  customElements,
  ignoreByAttribute,
  skipRenderByAttribute,
  onError
}) {
  if (
    type === 'attribute'
    && node.type === 'tag'
  ) {
    const attrLower = attribute ? attribute.toLowerCase() : ''
    if (BOOLEAN_ATTRIBUTES.has(attrLower) && (node.attribs[attribute] || '').trim() === content) {
      // @ts-ignore
      const isFalsy = value === 'false' || value === 'null' || value === 'undefined' || value === '0' || value === 0 || value === '' || value === false || value === null || value === undefined

      if (isFalsy) {
        delete node.attribs[attribute]
      } else {
        node.attribs[attribute] = ''
      }
    } else if (isAriaAttribute(attrLower) && (node.attribs[attribute] || '').trim() === content) {
      if (isAriaBooleanState(attrLower)) {
        const targetVal = resolveAriaBooleanState(value)
        if (targetVal === null) {
          delete node.attribs[attribute]
        } else {
          node.attribs[attribute] = targetVal
        }
      } else {
        // @ts-ignore
        const isFalsy = value === 'false' || value === 'null' || value === 'undefined' || value === '' || value === false || value === null || value === undefined

        if (isFalsy) {
          delete node.attribs[attribute]
        } else {
          node.attribs[attribute] = String(value)
        }
      }
    } else {
      let strVal = ''
      if (typeof value === 'string') {
        strVal = value
      } else if (value !== null && value !== undefined) {
        strVal = String(value)
      }
      if (node.attribs[attribute] !== undefined) {
        node.attribs[attribute] = node.attribs[attribute].replace(content, strVal)
      }
    }
  } else if (node.type === 'text') {
    if (typeof value === 'object' && value !== null) {
      if (Array.isArray(value) || value.type) {
        const nodesArray = Array.isArray(value) ? value : [value]

        if (customElements && Array.isArray(customElements)) {
          const collectCustomElements = (targetNode) => {
            if (!targetNode) {
              return
            }
            if (targetNode.slots && !customElements.includes(targetNode)) {
              customElements.push(targetNode)
            }
            if (targetNode.children && Array.isArray(targetNode.children)) {
              for (const c of targetNode.children) {
                collectCustomElements(c)
              }
            }
          }
          for (const item of nodesArray) {
            collectCustomElements(item)
          }
        }

        // inject nodes
        const textSplit = node.data.split(content)
        const childIndex = node.parent.children.indexOf(node)
        const children = []

        // append computed tokens in between token split
        for (let i = 0; i < nodesArray.length; i++) {
          const child = nodesArray[i]

          if (typeof child !== 'string' && child.type !== 'directive' && typeof child === 'object' && child.type) {
            // update child parent
            // @ts-ignore
            child.parent = node.parent
            // @ts-ignore
            children.push(child)
          }
        }

        // replace computed token
        node.parent.children.splice(childIndex, 1,
          createCoraliteTextNode({
            type: 'text',
            data: textSplit[0],
            parent: node.parent
          }),
          // @ts-ignore
          ...children,
          createCoraliteTextNode({
            type: 'text',
            data: textSplit[1],
            parent: node.parent
          })
        )
        relinkChildren(node.parent)
      } else {
        // Handle object values like refs stringification
        node.data = node.data.replace(content, JSON.stringify(value))
      }
    } else {
      // replace token string
      // @ts-ignore
      const newVal = node.data.replace(content, value)

      if (
        node.parent
        && node.parent.type === 'tag'
        && node.parent.name === 'c-token'
        && typeof newVal === 'string'
        && newVal.includes('<')
      ) {
        const parsed = parseHTML(newVal, ignoreByAttribute, skipRenderByAttribute, onError)
        const hasHtmlNodes = parsed.root.children.some(child => child.type !== 'text')

        if (hasHtmlNodes) {
          const children = parsed.root.children

          // Use the existing object-handling logic by recursing with the children array
          replaceToken({
            type,
            node,
            attribute,
            content,
            value: children,
            customElements,
            ignoreByAttribute,
            skipRenderByAttribute,
            onError
          })
          return
        }
      }
      node.data = newVal
    }
  }
}
