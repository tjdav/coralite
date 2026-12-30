import { parse } from 'acorn'
import { ancestor as walkSimple } from 'acorn-walk'
import { validateComponentSource } from '../../shared/component-validation.js'
import { extractScriptTagsFromHTML } from '../../shared/script-tags.js'

const DEFAULT_ALLOWED_IMPORTS = ['coralite']
const BLOCKED_GLOBALS = new Set([
  'window',
  'document',
  'globalThis',
  'self',
  'top',
  'parent',
  'localStorage',
  'sessionStorage',
  'indexedDB',
  'fetch',
  'XMLHttpRequest',
  'WebSocket',
  'eval',
  'Function',
  'require',
  'process'
])

/**
 * Adds a security diagnostic and marks the validation result invalid.
 * @param {object} result - Validation result.
 * @param {string} code - Diagnostic code.
 * @param {string} message - Diagnostic message.
 * @param {string} filePath - Virtual path.
 */
function addSecurityDiagnostic (result, code, message, filePath) {
  result.diagnostics.push({
    code,
    severity: 'error',
    message,
    filePath,
    line: 1,
    column: 1
  })
  result.valid = false
  if (result.metrics) {
    result.metrics.totalErrors = result.diagnostics.filter(d => d.severity === 'error').length
  }
}

/**
 * Validates a Coralite component module supplied as a raw HTML/JS/CSS string.
 * Intended for runtime capsule hosts and other dynamic module loaders.
 *
 * @param {string} source - Raw Coralite component source.
 * @param {object} [options={}] - Validation options.
 * @param {string} [options.filePath='<module>'] - Virtual path used in diagnostics.
 * @param {string} [options.expectedTag] - Optional expected custom element tag.
 * @param {string[]} [options.allowedImports] - Import specifiers permitted by policy (defaults to ['coralite']).
 * @returns {object} Validation result. `valid` is true only when there are no
 *   errors or unused/dangling definitions and (if supplied) the tag matches.
 */
export function validateModule (source, options = {}) {
  if (typeof source !== 'string') {
    return {
      filePath: options.filePath || '<module>',
      valid: false,
      componentTag: null,
      diagnostics: [{
        code: 'CORALITE-E200',
        severity: 'error',
        message: 'Module source must be a string.',
        filePath: options.filePath || '<module>',
        line: 1,
        column: 1
      }],
      defined: {},
      unused: {},
      metrics: {
        totalDefined: 0,
        totalUnused: 0,
        totalErrors: 1,
        usageCoveragePercentage: 0
      }
    }
  }

  const filePath = options.filePath || '<module>'
  const result = validateComponentSource(source, filePath)
  const allowedImports = new Set(options.allowedImports || DEFAULT_ALLOWED_IMPORTS)
  const scripts = extractScriptTagsFromHTML(source).filter(script => {
    const type = script.attribs?.type ? String(script.attribs.type).trim().toLowerCase() : ''
    return !type || type === 'module'
  })
  for (const script of scripts) {
    if (!script.content.trim()) {
      continue
    }
    let ast
    try {
      ast = parse(script.content, {
        ecmaVersion: 'latest',
        sourceType: 'module'
      })
    } catch {
      continue
    }
    walkSimple(ast, {
      ImportDeclaration (node) {
        const specifier = node.source?.value
        if (typeof specifier === 'string' && !allowedImports.has(specifier)) {
          addSecurityDiagnostic(result, 'CORALITE-E210', `Import "${specifier}" is not allowed by the module policy.`, filePath)
        }
      },
      ImportExpression () {
        addSecurityDiagnostic(result, 'CORALITE-E210', 'Dynamic imports are not allowed by the module policy.', filePath)
      },
      Identifier (node, ancestors) {
        if (!BLOCKED_GLOBALS.has(node.name)) {
          return
        }
        const parent = ancestors[ancestors.length - 2]
        if (parent && parent.type === 'MemberExpression' && parent.property === node && !parent.computed) {
          return
        }
        if (parent && (parent.type === 'Property' || parent.type === 'PropertyDefinition' || parent.type === 'MethodDefinition') && !parent.computed && parent.key === node) {
          return
        }
        if (parent && parent.type === 'ImportSpecifier' && parent.imported === node) {
          return
        }
        addSecurityDiagnostic(result, 'CORALITE-E211', `Access to "${node.name}" is not allowed by the module policy.`, filePath)
      }
    })
  }

  if (options.expectedTag && result.componentTag !== options.expectedTag) {
    result.diagnostics.push({
      code: 'CORALITE-E204',
      severity: 'error',
      message: `Expected component tag "${options.expectedTag}", found "${result.componentTag || ''}".`,
      filePath,
      line: 1,
      column: 1
    })
    result.valid = false
    if (result.metrics) {
      result.metrics.totalErrors = result.diagnostics.filter(d => d.severity === 'error').length
    }
  }

  return result
}
