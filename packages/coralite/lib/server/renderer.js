import { randomUUID } from 'node:crypto'
import { basename, dirname, join, relative } from 'node:path'
import { availableParallelism } from 'node:os'
import { readFile, mkdir, access } from 'node:fs/promises'
import pLimit from 'p-limit'
import serialize from 'serialize-javascript'
import {
  cleanKeys,
  cloneModuleInstance,
  cloneComponentInstance,
  cloneNode,
  normalizeObjectFunctions,
  validateSerializable,
  normalizeStyleKey,
  parseInlineStyle,
  formatInlineStyle,
  createReadOnlyProxy,
  isContextMap,
  kebabToCamel,
  camelToKebab,
  resolveComponentSlots,
  NOOP_SIGNAL,
  isAsyncFunction,
  normalizeFunction
} from '../shared/core.js'
import {
  replaceToken,
  findAndExtractScript,
  extractComponentProperty,
  astTransformer,
  clearASTCache,
  transformImperativeComponents
} from './utils/server.js'
import { getHtmlFile } from './utils/html.js'
import { extractScriptStylesheets, clearScriptStylesheetCache } from './utils/dependency-stylesheets.js'
import { parseHTML, getTokensFromString, hasIgnoreAttribute } from './utils/parse.js'
import { extractPageScript, createIgnoredSlotsResolver } from './parser/html.js'
import {
  findHeadAndBody,
  injectExternalStyles,
  injectStyles,
  injectReadinessScript,
  injectImportMap,
  removeElements,
  resolvePageQueue
} from './utils/render.js'
import {
  calculateHash,
  calculateSRIDigest,
  resolveNonce,
  resolveCspConfig,
  formatCSPDirectives,
  findNoInlineScriptViolations,
  injectCSPMeta
} from './utils/csp.js'
import picomatch from 'picomatch'
import { stat } from 'node:fs/promises'
import { generateClientRuntime } from '../client/utils/runtime.js'
import { formatComponentCss, buildComponentStylesheet } from './utils/style.js'
import { transformNode } from './parser/html.js'
import { CoraliteError, CoraliteBuildError } from '../shared/errors.js'
import { RESERVED_DOM_ATTRIBUTES } from '../shared/attributes.js'
import { applyAstBoundAttribute } from '../shared/tags.js'
import { resolvePageMetaDefaults } from '../shared/page-meta.js'
import { checkFileChange, hash, MANIFEST_VERSION } from './utils/manifest.js'
import { createPageCacheKey, shouldSkipPage } from './utils/cache-key.js'
import { createManifestStore } from './utils/manifest-store.js'
import {
  isCoraliteElement,
  isCoraliteNode,
  isCoraliteCollectionItem
} from '../shared/types.js'
import { createCoraliteElement, createCoraliteTextNode, relinkChildren } from './utils/dom.js'
import { emitFragment, prepareAllComponentOps } from './utils/fragment.js'
import { createServerSlotsHelper } from './component-setup.js'
import { createStore, createServerStore } from '../utils/store.js'
import { validateLateBoundClientConfig } from '../utils/plugin-config-schema.js'
import { buildRouteTable } from './routes/build-table.js'
import { validateRouteTable, buildConcreteUrl } from './routes/validate.js'
import { routeParamsKey } from './route.js'
import { validateAndNormalizeRedirect, generateRedirectStub } from './redirect.js'

/**
 * Computes route.path and output file path based on cleanUrls configuration.
 * @param {string} patternPath - Raw pattern or concrete route path
 * @param {boolean} cleanUrls - Whether clean URLs are enabled
 * @param {string} pagesRoot - Root directory for pages
 * @param {boolean} [is404=false] - Whether this page is the root 404 page
 * @returns {{ routePath: string, relOutPath: string, targetOutPath: string }} Computed route and output paths
 */
export function computeRouteAndOutputPath (patternPath, cleanUrls, pagesRoot, is404 = false) {
  if (is404) {
    return {
      routePath: '/404',
      relOutPath: '404.html',
      targetOutPath: join(pagesRoot, '404.html')
    }
  }

  let clean = patternPath || '/'
  if (clean !== '/') {
    if (clean.endsWith('/')) {
      clean = clean.slice(0, -1)
    }
    if (clean.endsWith('.html')) {
      clean = clean.slice(0, -5)
    }
    if (clean.endsWith('/index')) {
      clean = clean.slice(0, -6)
    }
    if (!clean || clean === '') {
      clean = '/'
    }
  }

  if (clean === '/') {
    return {
      routePath: '/',
      relOutPath: 'index.html',
      targetOutPath: join(pagesRoot, 'index.html')
    }
  }

  const subPath = clean.startsWith('/') ? clean.slice(1) : clean
  const normalizedRoute = clean.startsWith('/') ? clean : '/' + clean

  if (cleanUrls) {
    const relOutPath = `${subPath}/index.html`
    return {
      routePath: normalizedRoute,
      relOutPath,
      targetOutPath: join(pagesRoot, relOutPath)
    }
  } else {
    const relOutPath = `${subPath}.html`
    return {
      routePath: `${normalizedRoute}.html`,
      relOutPath,
      targetOutPath: join(pagesRoot, relOutPath)
    }
  }
}

/**
 * @import {
 *  CoraliteInstance,
 *  CoraliteSession,
 *  CoraliteBuildResult,
 *  CoraliteBuildCallback,
 *  CoraliteBuildOptions,
 *  CoraliteOnError,
 *  CoraliteElement,
 *  CoraliteAnyNode,
 *  CoraliteCollectionItem,
 *  ComponentElementOptions,
 *  HTMLData
 * } from '../../types/index.js'
 * @import { ScriptManager } from './script-manager.js'
 */

const createManifestOutputFile = (manifest, stylesheetManifest) => ({
  path: 'assets/js/manifest.js',
  hashedPath: 'manifest.js',
  text: `export default ${JSON.stringify(stylesheetManifest && Object.keys(stylesheetManifest).length > 0 ? {
    ...manifest,
    stylesheets: stylesheetManifest
  } : manifest)};`
})

/**
 * Emits one hashed JS chunk per locale carrying plugin config overrides.
 *
 * @param {any} scriptResult - Compiled script manager result.
 * @param {Object} outputFiles - Build output registry.
 * @param {(filePath: string) => void} [track] - Optional output tracker.
 * @returns {Object} Map of locale to emitted chunk filename.
 */
function emitLocaleChunks (scriptResult, outputFiles, track) {
  const chunks = {}
  const localeConfigs = scriptResult?.localeConfigs
  if (!localeConfigs) {
    return chunks
  }

  for (const [locale, config] of Object.entries(localeConfigs)) {
    const text = `export default ${serialize(config)};\n`
    const hashedPath = `locale-${locale}-${hash(text).slice(0, 8)}.js`
    const fullPath = `assets/js/${hashedPath}`
    outputFiles[fullPath] = {
      path: fullPath,
      hashedPath,
      text
    }
    if (typeof track === 'function') {
      track(fullPath)
    }
    chunks[locale] = hashedPath
  }
  return chunks
}

/**
 * Resolves the locale config chunk for a concrete route.
 *
 * @param {any} route - Concrete route object.
 * @param {Object} [localeChunks] - Available locale chunks.
 * @param {string} [defaultLocale] - Fallback locale.
 * @returns {string|null} Chunk filename, or null when no locale applies.
 */
function resolveLocaleChunk (route, localeChunks, defaultLocale) {
  if (!localeChunks) {
    return null
  }
  const locale = route?.params?.lang || route?.params?.locale || defaultLocale
  return localeChunks[locale] || (defaultLocale ? localeChunks[defaultLocale] : null) || null
}

/**
 * Stamps the owning component instance onto a binding marker target.
 *
 * @param {any} node - AST node carrying a binding marker.
 * @param {string} instanceId - Component instance identifier.
 * @returns {void}
 */
function stampBindingOwner (node, instanceId) {
  if (!node || node.type !== 'tag' || !node.attribs || !node.attribs['data-coralite-bind']) {
    return
  }
  node.attribs['data-coralite-bind-owner'] = instanceId
}

/**
 * Filters out reserved DOM attributes unless explicitly declared in the component's attributes schema.
 *
 * @param {Object} attribs - Raw element attributes object.
 * @param {Object} [declaredAttributes={}] - Component attributes schema object.
 * @returns {Object} Filtered attributes object.
 */
export function filterReservedAttributes (attribs, declaredAttributes = {}) {
  if (!attribs || typeof attribs !== 'object') {
    return {}
  }
  const result = {}
  for (const [key, value] of Object.entries(attribs)) {
    const lowerKey = key.toLowerCase()
    const camelKey = kebabToCamel(key)
    const isDeclared = Boolean(declaredAttributes && (declaredAttributes[camelKey] || declaredAttributes[key] || declaredAttributes[lowerKey]))
    if (!RESERVED_DOM_ATTRIBUTES.has(lowerKey) || isDeclared) {
      result[key] = value
    }
  }
  return result
}

/**
 * Factory for creating the renderer pipeline instance.
 *
 * @param {Object} dependencies - The renderer factory dependencies.
 * @param {CoraliteInstance} dependencies.app - Global app instance.
 * @param {ScriptManager} dependencies.scriptManager - Script manager instance.
 * @param {Object} dependencies.source - Source utilities.
 * @param {Function} dependencies.evaluate - Evaluation function.
 * @param {CoraliteOnError} dependencies.handleError - Error handler callback.
 * @param {Object} dependencies.hooks - Bound plugin hooks.
 * @param {any} dependencies.options - Normalized options.
 * @param {Function} dependencies.createExecutionError - Execution error factory.
 * @returns {Object} Renderer pipeline instance.
 */
export function createRenderer ({
  app,
  scriptManager,
  source,
  evaluate,
  handleError,
  hooks,
  options: normalizedOptions,
  createExecutionError
}) {
  const renderQueues = new Map()
  const sealedQueues = new Set()
  const outputFiles = {}
  const sriDigestCache = new Map()
  const inFlightCss = new Map()
  let activeBuilds = 0
  /** @type {any} */
  let globalScriptResult = null
  let siteWideBundlePromise = null

  const _getFormattedCss = async (moduleComponent, module) => {
    if (moduleComponent.result._processedCss) {
      return moduleComponent.result._processedCss
    }
    const id = module.id
    let cssPromise = inFlightCss.get(id)
    if (!cssPromise) {
      const rawCss = module.styles.join('\n')
      cssPromise = formatComponentCss(id, rawCss, handleError).finally(() => {
        inFlightCss.delete(id)
      })
      inFlightCss.set(id, cssPromise)
    }
    const css = await cssPromise
    moduleComponent.result._processedCss = css
    return css
  }

  /**
   * Creates a new rendering session.
   * @param {string} [buildId] - Unique identifier for the build
   * @returns {CoraliteSession}
   */
  const _createSession = (buildId, signal = NOOP_SIGNAL) => {
    const sessionObj = {
      buildId,
      signal,
      state: {},
      styles: new Map(),
      componentTags: new Set(),
      instanceCounters: {},
      generateId (prefix) {
        if (this.instanceCounters[prefix] === undefined) {
          this.instanceCounters[prefix] = 0
        }
        return `${prefix}-${this.instanceCounters[prefix]++}`
      },
      scripts: {
        content: {},
        add (id, item) {
          if (!this.content[id]) {
            this.content[id] = {}
          }
          this.content[id][item.id] = item
        }
      },
      _injectedTags: [],
      injectTag (options) {
        if (options && typeof options === 'object') {
          this._injectedTags.push(options)
        }
      },
      source: {
        currentSourceContextId: '',
        contextInstances: {}
      }
    }
    return sessionObj
  }

  /**
   * Checks whether a tag name corresponds to a registered Coralite component.
   *
   * @param {string} tagName - Custom element tag name to check
   * @returns {boolean} True if tagName is a registered Coralite component
   */
  const _isRegisteredComponentTag = (tagName) => {
    if (!tagName || typeof tagName !== 'string') {
      return false
    }
    const item = app.components.getItem(tagName)
    return Boolean(item && item.result)
  }

  /**
   * Checks whether a node or any of its ancestors carries the `no-hydration` attribute.
   *
   * @param {CoraliteElement | CoraliteAnyNode} node - Target node to check
   * @param {CoraliteElement | CoraliteAnyNode | null} [stopNode=null] - Optional boundary node to stop traversal
   * @returns {boolean} True if the node or an ancestor has no-hydration
   */
  const _hasAncestorNoHydration = (node, stopNode = null) => {
    /** @type {any} */
    let curr = node
    while (curr && curr !== stopNode) {
      if (curr.attribs && 'no-hydration' in curr.attribs) {
        return true
      }
      curr = curr.parent
    }
    return false
  }

  /**
   * Populates an element's slots array from its children if not already populated.
   *
   * @param {CoraliteElement} node - Target custom element node
   */
  const _ensureElementSlotsPopulated = (node) => {
    if (!node.slots) {
      node.slots = []
    }
    if (node.children && node.children.length > 0 && node.slots.length === 0) {
      for (let k = 0; k < node.children.length; k++) {
        const childNode = node.children[k]
        let slotName = 'default'
        if (childNode.type === 'tag' && childNode.attribs && childNode.attribs.slot) {
          slotName = childNode.attribs.slot
          delete childNode.attribs.slot
        }
        node.slots.push({
          name: slotName,
          node: childNode
        })
      }
    }
  }

  /**
   * Resolves the declared attributes schema for a component item.
   *
   * @param {Object} componentItem - Component collection item
   * @returns {Object} Declared attributes dictionary
   */
  const _getDeclaredAttributes = (componentItem) => {
    if (!componentItem || !componentItem.result) {
      return {}
    }
    const res = componentItem.result
    if (res._extractedAttributes) {
      return res._extractedAttributes
    }
    if (res.attributes && typeof res.attributes === 'object') {
      return res.attributes
    }
    if (res.script && typeof res.script === 'object' && res.script.attributes) {
      return res.script.attributes
    }
    if (typeof res.script === 'string') {
      const extracted = extractComponentProperty(res.script, 'attributes')
      if (extracted && extracted.content && extracted.content.trim().startsWith('{')) {
        try {
          res._extractedAttributes = new Function(`return ${extracted.content}`)()
          return res._extractedAttributes
        } catch {
          /* ignore */
        }
      }
    }
    return {}
  }

  /**
   * Builds an isolated base state for a slotted child element, stripping host refs
   * and avoiding collisions with the child component's declared attribute schema.
   *
   * @param {Object} inheritedState - Parent/host component state
   * @param {Object} declaredAttrs - Child component's declared attributes schema
   * @returns {Object} Sanitized base state for the slotted child
   */
  const _buildSlottedChildBaseState = (inheritedState, declaredAttrs) => {
    const baseState = { ...inheritedState }
    for (const key of Object.keys(baseState)) {
      if (key.startsWith('ref_')) {
        delete baseState[key]
      }
    }
    if (declaredAttrs && typeof declaredAttrs === 'object') {
      for (const attrKey of Object.keys(declaredAttrs)) {
        const camel = kebabToCamel(attrKey)
        const kebab = camelToKebab(attrKey)
        delete baseState[attrKey]
        delete baseState[camel]
        delete baseState[kebab]
      }
    }
    return baseState
  }

  const _replaceSlots = async ({ id, instanceId, element, module, state, page, root, index, session, noHydration, contextFrames = [] }) => {
    const slots = module.slotElements ? module.slotElements[id] : null
    if (!slots) {
      return
    }

    const slotChildren = {}
    const slotNames = Object.keys(slots)
    for (let i = 0; i < slotNames.length; i++) {
      slotChildren[slotNames[i]] = []
    }

    if (element && element.slots) {
      for (let i = 0; i < element.slots.length; i++) {
        const elementSlotContent = element.slots[i]
        const slotName = elementSlotContent.name
        const slot = slots[slotName]
        if (slot) {
          if (elementSlotContent.node && elementSlotContent.node.type === 'tag') {
            if (elementSlotContent.node.attribs) {
              delete elementSlotContent.node.attribs.slot
            } else {
              elementSlotContent.node.attribs = {}
            }
            elementSlotContent.node.attribs['data-coralite-slot-index'] = String(i)
          }
          slotChildren[slotName].push(elementSlotContent.node)
        }
      }
    }

    const slotTasks = []

    for (let i = 0; i < slotNames.length; i++) {
      const slotName = slotNames[i]
      let slotNodes = slotChildren[slotName]
      const slot = slots[slotName]

      if (slot.element) {
        if (!slot.element.attribs) {
          slot.element.attribs = {}
        }
        slot.element.attribs['data-coralite-owner'] = instanceId
        stampBindingOwner(slot.element, instanceId)

        const rawSlots = resolveComponentSlots(module)
        const componentSlots = (rawSlots && Object.keys(rawSlots).length > 0)
          ? rawSlots
          : (scriptManager.sharedFunctions?.[module.id]?.slots || scriptManager.sharedFunctions?.[id]?.slots || {})
        const isComputed = Boolean(componentSlots && typeof componentSlots[slotName] === 'function')
        if (isComputed) {
          slot.element.attribs['data-coralite-slot-computed'] = ''
        }
      }

      if (!slot.element || !slot.element.parent || !slot.element.parent.children) {
        continue
      }
      const emptySlot = slotNodes.filter(node => node.type !== 'text' || (node.data && node.data.trim().length > 0))
      const usingFallback = !emptySlot.length
      if (usingFallback) {
        slotNodes = slot.element.children || []
        if (!slot.element.attribs) {
          slot.element.attribs = {}
        }
        slot.element.attribs['data-coralite-fallback'] = ''
      }

      slot.element.children = slotNodes
      relinkChildren(slot.element)

      const discoveredComponents = []

      const collectSlotCustomElements = (nodes, currentNoHydration) => {
        if (!Array.isArray(nodes)) {
          return
        }
        for (let j = 0; j < nodes.length; j++) {
          const node = nodes[j]
          if (!node || node.type !== 'tag' || !node.name) {
            continue
          }

          if (node.name === 'slot') {
            continue
          }

          const nodeNoHydration = currentNoHydration || Boolean(node.attribs && 'no-hydration' in node.attribs)

          if (_isRegisteredComponentTag(node.name)) {
            const isAlreadyRendered = Boolean(
              node.attribs && ('data-cid' in node.attribs || 'data-coralite-initial' in node.attribs)
            )
            if (!isAlreadyRendered) {
              _ensureElementSlotsPopulated(node)
              discoveredComponents.push({
                node,
                inheritedNoHydration: nodeNoHydration
              })
            }
            continue
          }

          if (node.children && node.children.length > 0) {
            collectSlotCustomElements(node.children, nodeNoHydration)
          }
        }
      }

      const initialSlotNoHydration = Boolean(noHydration) || _hasAncestorNoHydration(slot.element, element)
      if (!slot.isIgnoredSlot || usingFallback) {
        collectSlotCustomElements(slotNodes, initialSlotNoHydration)
      }

      if (discoveredComponents.length > 0) {
        const componentTasks = []
        for (let j = discoveredComponents.length - 1; j > -1; j--) {
          const { node, inheritedNoHydration } = discoveredComponents[j]
          const slotComponentItem = app.components.getItem(node.name)
          const slotContextId = session.generateId(node.name)
          const currentProperties = session.state[slotContextId] || {}
          const declaredAttrs = _getDeclaredAttributes(slotComponentItem)
          const attribValues = filterReservedAttributes(cleanKeys(node.attribs), declaredAttrs)
          const baseState = _buildSlottedChildBaseState(state, declaredAttrs)
          session.state[slotContextId] = typeof node.attribs === 'object'
            ? {
              ...currentProperties,
              ...baseState,
              ...attribValues
            }
            : Object.assign(currentProperties, baseState)

          componentTasks.push(createComponentElement({
            id: node.name,
            state: session.state[slotContextId],
            element: node,
            page,
            root,
            contextId: slotContextId,
            index,
            session,
            noHydration: inheritedNoHydration,
            head: false,
            contextFrames
          }).then(componentElement => ({
            componentElement,
            node,
            slotContextId,
            childNoHydration: inheritedNoHydration
          })))
        }

        slotTasks.push(Promise.all(componentTasks).then(results => {
          for (const item of results) {
            const { componentElement, node, slotContextId, childNoHydration } = item
            if (componentElement) {
              const isChildNoHydration = childNoHydration || Boolean(node.attribs && 'no-hydration' in node.attribs)
              let children = []

              if (Array.isArray(componentElement)) {
                children = componentElement
              } else if ('children' in componentElement && Array.isArray(componentElement.children)) {
                children = componentElement.children
              }

              if (isChildNoHydration) {
                const parent = node.parent

                if (parent && Array.isArray(parent.children)) {
                  const idx = parent.children.indexOf(node)
                  if (idx !== -1) {
                    parent.children.splice(idx, 1, ...children)
                    relinkChildren(parent)
                  }
                }
              } else {
                node.children = children
                relinkChildren(node)

                if (!node.attribs) {
                  node.attribs = {}
                }

                node.attribs['data-cid'] = slotContextId
                node.attribs['data-coralite-initial'] = ''
                session.componentTags.add(node.name)
              }
            }
          }
          relinkChildren(slot.element)
        }))
      }
    }
    await Promise.all(slotTasks)
  }

  const _processDependentComponents = async ({ componentIds, session, page, root, state = {} }) => {
    if (!componentIds?.length) {
      return
    }
    for (const id of componentIds) {
      if (scriptManager.sharedFunctions[id]) {
        continue
      }
      const moduleComponent = app.components.getItem(id)
      if (!moduleComponent) {
        continue
      }
      const module = cloneModuleInstance(moduleComponent.result)

      let scriptResult = {}
      if (module.script) {
        try {
          scriptResult = await evaluate({
            module,
            state,
            page,
            root,
            contextId: `dependent-${id}`,
            session
          })
        } catch (error) {
          throw createExecutionError(error, module, moduleComponent, page, `dependent-${id}`)
        }
      }

      const scriptMeta = scriptResult.__script__ || {}
      const templateAST = moduleComponent.result.template?.children || []
      const templateValues = moduleComponent.result.values || {}

      if (module.styles?.length) {
        await _getFormattedCss(moduleComponent, module)
      }
      const stylesHTML = moduleComponent.result._processedCss || ''

      const scriptObj = {
        content: 'function(){}',
        state: scriptMeta.state || {},
        slots: scriptMeta.slots || {}
      }
      const defaultValues = scriptMeta.defaultValues || {}
      let extractedComponents = []

      if (scriptResult.__script__) {
        if (!moduleComponent.result._extractedScript) {
          moduleComponent.result._extractedScript = findAndExtractScript(module.script)
        }
        const extractedScript = moduleComponent.result._extractedScript

        if (extractedScript) {
          scriptObj.content = extractedScript.content
          scriptObj.lineOffset = (module.lineOffset || 0) + extractedScript.lineOffset
          scriptObj.provideSource = extractedScript.provideSource
          scriptObj.consumeSource = extractedScript.consumeSource
          scriptObj.importStatements = extractedScript.importStatements
          extractedComponents = extractedScript.components || []
        }

        if (!moduleComponent.result._extractedProperties) {
          moduleComponent.result._extractedProperties = extractComponentProperty(module.script, 'server')
        }

        const extractedProperties = moduleComponent.result._extractedProperties

        if (extractedProperties) {
          scriptObj.stateContent = extractedProperties.content
          scriptObj.stateLineOffset = (module.lineOffset || 0) + extractedProperties.lineOffset
        }
      }

      const declarativeComponents = (module.customElements || []).map(el => el.name)
      const nestedComponents = [...new Set([...declarativeComponents, ...extractedComponents])]
      scriptObj.components = nestedComponents

      if (templateValues && templateValues.refs) {
        const refs = templateValues.refs
        for (let i = 0; i < refs.length; i++) {
          const ref = refs[i]
          const refKey = `ref_${ref.name}`
          defaultValues[refKey] = ''
          scriptObj.state[refKey] = ''
        }
      }

      scriptObj.defaultValues = defaultValues

      scriptManager.registerComponent({
        id: module.id,
        getters: scriptMeta.getters,
        script: scriptObj,
        filePath: moduleComponent.path.pathname,
        templateAST,
        templateValues,
        defaultValues,
        styles: stylesHTML,
        slots: scriptObj.slots,
        style: scriptMeta.style,
        provide: scriptMeta.provide,
        consume: scriptMeta.consume,
        formAssociated: Boolean(scriptMeta.formControl ?? scriptMeta.formAssociated),
        formControl: Boolean(scriptMeta.formControl ?? scriptMeta.formAssociated),
        listStrategy: scriptMeta.listStrategy || null,
        onError: scriptMeta.onError || null
      })

      if (nestedComponents.length > 0) {
        const inheritedState = { ...state }
        // @ts-ignore
        delete inheritedState.__script__
        await _processDependentComponents({
          componentIds: nestedComponents,
          session,
          page,
          root,
          state: inheritedState
        })
      }
    }
  }

  /**
   * Creates and initializes a component element from its definition and state.
   *
   * @param {ComponentElementOptions} options - Configuration and context for the component instance.
   * @returns {Promise<CoraliteAnyNode | CoraliteAnyNode[] | void>} The rendered AST node(s) for the component.
   */
  const createComponentElement = async ({ id, state = {}, element, page, root, contextId, index, session, noHydration, head = true, contextFrames = [] }) => {
    const currentSession = session || _createSession()
    const moduleComponent = app.components.getItem(id)
    if (!moduleComponent || !moduleComponent.result) {
      return
    }

    const componentId = moduleComponent.result.id
    const currentContextId = contextId || currentSession.generateId(componentId)

    let componentState = { ...state }
    let evaluatedScriptMeta = null

    try {
      const hasAstMutatingHooks = hooks.hasComponentRenderHooks ? hooks.hasComponentRenderHooks() : false

      if (moduleComponent.result.__opsCapable && !hasAstMutatingHooks && !noHydration) {
        currentSession._fragFast = (currentSession._fragFast || 0) + 1
        return await emitFragment({
          id,
          moduleComponent,
          state,
          element,
          page,
          root,
          contextId: currentContextId,
          index,
          session: currentSession,
          noHydration,
          evaluate,
          createComponentElement,
          hooks,
          app,
          contextFrames
        })
      }

      currentSession._fragLegacy = (currentSession._fragLegacy || 0) + 1
      const instanceId = currentContextId
      if (head) {
        // @ts-ignore
        if (element && element.attribs) {
          const declaredAttrs = moduleComponent.result?.script?.attributes || moduleComponent.result?.attributes || {}
          // @ts-ignore
          componentState = Object.assign(componentState, filterReservedAttributes(element.attribs, declaredAttrs))
        }
        componentState = cleanKeys(componentState)
      }

      const module = cloneModuleInstance(moduleComponent.result)

      const mappedComponentContext = await hooks.trigger('onBeforeComponentRender', {
        state: componentState,
        componentId: module.id,
        instanceId,
        template: module.template,
        refs: module.values.refs,
        textNodes: module.values.textNodes,
        attributes: module.values.attributes,
        page,
        element,
        session: currentSession,
        app
      })
      componentState = mappedComponentContext.state

      if (module.values && module.values.refs) {
        for (let i = 0; i < module.values.refs.length; i++) {
          const ref = module.values.refs[i]
          const uniqueRefValue = `${instanceId}__${ref.name}`

          if (ref.element && ref.element.attribs) {
            ref.element.attribs.ref = uniqueRefValue
            ref.element.attribs['data-coralite-owner'] = instanceId
            stampBindingOwner(ref.element, instanceId)
          }

          componentState[`ref_${ref.name}`] = uniqueRefValue
        }
      }
      const result = module.template

      if (module.styles.length) {
        const selector = module.id
        const formattedCss = await _getFormattedCss(moduleComponent, module)
        if (!currentSession.styles.has(selector)) {
          currentSession.styles.set(selector, formattedCss)
        }
      }

      let evaluatedStyle = null
      if (module.script) {
        let scriptResult = {}
        try {
          const evaluationState = { ...componentState }
          const pluginContext = {
            state: evaluationState,
            page,
            root: element || root,
            module,
            id: currentContextId,
            session: currentSession,
            noHydration
          }

          const boundPlugins = await hooks.bind(source.plugins, pluginContext)
          Object.assign(pluginContext, boundPlugins)

          scriptResult = await evaluate({
            module,
            element,
            state: evaluationState,
            page,
            route: page?.route,
            root: element || root,
            contextId: currentContextId,
            session: currentSession,
            noHydration,
            mode: app.options.mode,
            contextFrames
          })
        } catch (error) {
          throw createExecutionError(error, module, moduleComponent, page, currentContextId)
        }

        // eslint-disable-next-line eqeqeq -- intentionally matches null and undefined
        if (scriptResult && scriptResult.__script__ != null) {
          evaluatedScriptMeta = scriptResult.__script__
          // @ts-ignore
          module.__script__ = scriptResult.__script__
          /** @type {any} */
          const scriptMetaAny = scriptResult.__script__
          evaluatedStyle = scriptMetaAny.style
          if (!moduleComponent.result._extractedScript) {
            moduleComponent.result._extractedScript = findAndExtractScript(module.script)
          }
          const extractedScript = moduleComponent.result._extractedScript

          let extractedComponents = []
          if (extractedScript) {
            scriptResult.__script__.lineOffset = (module.lineOffset || 0) + extractedScript.lineOffset
            scriptResult.__script__.content = extractedScript.content
            scriptResult.__script__.provideSource = extractedScript.provideSource
            scriptResult.__script__.consumeSource = extractedScript.consumeSource
            scriptResult.__script__.importStatements = extractedScript.importStatements
            if (extractedScript.components) {
              extractedComponents = extractedScript.components
            }
          } else {
            scriptResult.__script__.lineOffset = module.lineOffset || 0
            scriptResult.__script__.content = 'function(){}'
          }

          const stylesHTML = moduleComponent.result._processedCss || ''
          const templateAST = moduleComponent.result.template.children
          const templateValues = moduleComponent.result.values
          const componentTokens = {}

          const attributes = module.values.attributes
          for (let i = 0; i < attributes.length; i++) {
            const tokens = attributes[i].tokens
            for (let j = 0; j < tokens.length; j++) {
              componentTokens[tokens[j].name] = true
            }
          }

          const textNodes = module.values.textNodes
          for (let i = 0; i < textNodes.length; i++) {
            const tokens = textNodes[i].tokens
            for (let j = 0; j < tokens.length; j++) {
              componentTokens[tokens[j].name] = true
            }
          }

          const componentDefaultValues = scriptResult.__script__.defaultValues || {}

          const declarativeComponents = (module.customElements || []).map(el => el.name)
          const mergedComponents = Array.from(new Set([...declarativeComponents, ...extractedComponents]))
          if (scriptResult.__script__) {
            scriptResult.__script__.components = mergedComponents
          }

          scriptManager.registerComponent({
            id: module.id,
            getters: scriptResult.__script__.getters,
            script: scriptResult.__script__,
            filePath: moduleComponent.path.pathname,
            templateAST,
            templateValues,
            defaultValues: componentDefaultValues,
            styles: stylesHTML,
            slots: scriptResult.__script__.slots || {},
            style: scriptResult.__script__.style || {},
            provide: scriptResult.__script__.provide || {},
            consume: scriptResult.__script__.consume || null,
            formAssociated: Boolean(scriptResult.__script__.formControl ?? scriptResult.__script__.formAssociated),
            formControl: Boolean(scriptResult.__script__.formControl ?? scriptResult.__script__.formAssociated),
            listStrategy: scriptResult.__script__.listStrategy || null,
            onError: scriptResult.__script__.onError || null
          })

          if (mergedComponents.length > 0) {
            const inheritedState = { ...state }
            // @ts-ignore
            delete inheritedState.__script__
            await _processDependentComponents({
              componentIds: mergedComponents,
              session: currentSession,
              page,
              root,
              state: inheritedState
            })
          }

          if (!scriptResult.__script__.state) {
            scriptResult.__script__.state = {}
          }
          if (!noHydration && scriptResult.__script__.hydrate !== false && page?.file?.pathname) {
            currentSession.scripts.add(page.file.pathname, {
              id: currentContextId,
              componentId: module.id,
              page,
              state: scriptResult.__script__.state,
              components: mergedComponents
            })
          }
          evaluatedScriptMeta = scriptResult.__script__
          delete scriptResult.__script__
        }
        componentState = Object.assign(componentState, scriptResult)
      }

      currentSession.state[currentContextId] = componentState

      // Evaluate provided context values and build immutable childContextFrames for SSR
      let childContextFrames = contextFrames
      const sharedFn = scriptManager.sharedFunctions?.[module.id]
      const scriptMeta = moduleComponent.result?.script || {}
      /** @type {any} */
      const moduleScript = module.script
      const provideObj = (evaluatedScriptMeta && evaluatedScriptMeta.provide) ||
        (sharedFn && sharedFn.provide) ||
        scriptMeta.provide ||
        (moduleScript && typeof moduleScript === 'object' ? moduleScript.provide : null) ||
        null

      if (provideObj && typeof provideObj === 'object') {
        const newFrame = new Map()
        const roState = createReadOnlyProxy(componentState)

        const entries = isContextMap(provideObj)
          ? Array.from(provideObj.entries())
          : [
            ...Object.entries(provideObj),
            ...Object.getOwnPropertySymbols(provideObj).map(sym => [sym, provideObj[sym]])
          ]

        for (const [key, valOrFn] of entries) {
          if (typeof valOrFn === 'function') {
            try {
              const context = {
                state: roState,
                route: page?.route,
                root: element || root,
                refs: () => null,
                slots: createServerSlotsHelper(element || root),
                isServer: true,
                signal: currentSession?.signal || NOOP_SIGNAL
              }
              newFrame.set(key, valOrFn(context))
            } catch {
              newFrame.set(key, undefined)
            }
          } else {
            newFrame.set(key, valOrFn)
          }
        }
        childContextFrames = [...contextFrames, newFrame]
      }

      const attributes = module.values.attributes
      for (let i = 0; i < attributes.length; i++) {
        const item = attributes[i]
        stampBindingOwner(item.element, instanceId)
        const tokens = item.tokens
        for (let j = 0; j < tokens.length; j++) {
          const token = tokens[j]
          let value = resolveTokenKey(token.name, componentState, page?.route)
          // eslint-disable-next-line eqeqeq -- intentionally matches null and undefined
          if (value == null) {
            value = ''
          }
          replaceToken({
            type: 'attribute',
            node: item.element,
            attribute: item.name,
            content: token.content,
            value
          })
        }
      }

      const textNodes = module.values.textNodes
      for (let i = 0; i < textNodes.length; i++) {
        const item = textNodes[i]
        /** @type {any} */
        const parent = item.textNode && item.textNode.parent
        const markerNode = parent && parent.type === 'tag' && parent.name === 'c-token'
          ? parent
          : item.textNode
        stampBindingOwner(markerNode, instanceId)
        const tokens = item.tokens
        for (let j = 0; j < tokens.length; j++) {
          const token = tokens[j]
          let value = resolveTokenKey(token.name, componentState, page?.route)
          // eslint-disable-next-line eqeqeq -- intentionally matches null and undefined
          if (value == null) {
            value = ''
          }
          replaceToken({
            type: 'textNode',
            node: item.textNode,
            content: token.content,
            value,
            customElements: module.customElements,
            ignoreByAttribute: normalizedOptions.ignoreByAttribute,
            skipRenderByAttribute: normalizedOptions.skipRenderByAttribute,
            onError: handleError
          })
        }
      }

      const customElements = module.customElements
      for (let i = 0; i < customElements.length; i++) {
        const customElement = customElements[i]

        if (customElement.children && customElement.children.length && !customElement.slots.length) {
          const children = customElement.children

          for (let j = 0; j < children.length; j++) {
            const node = children[j]
            const slotElement = {
              name: 'default',
              node
            }
            if (isCoraliteElement(node) && node.attribs.slot) {
              slotElement.name = node.attribs.slot
            }
            customElement.slots.push(slotElement)
          }
        }
      }

      const createComponentTasks = []
      for (let i = 0; i < customElements.length; i++) {
        const customElement = customElements[i]

        /** @type {any} */
        let parent = customElement.parent
        let shouldSkip = false
        while (parent) {
          if (parent.name === 'slot') {
            shouldSkip = true
            break
          }
          if ('slots' in parent && Array.isArray(parent.slots) && _isRegisteredComponentTag(parent.name)) {
            shouldSkip = true
            break
          }
          // @ts-ignore
          parent = parent.parent
        }
        if (shouldSkip) {
          continue
        }

        const childContextId = currentSession.generateId(customElement.name)
        const currentProperties = currentSession.state[childContextId] || {}

        let childState = { ...state }
        if (typeof customElement.attribs === 'object') {
          const childModuleComponent = app.components.getItem(customElement.name)
          const declaredAttrs = _getDeclaredAttributes(childModuleComponent)
          const attribValues = filterReservedAttributes(cleanKeys(customElement.attribs), declaredAttrs)
          childState = {
            ...childState,
            ...currentProperties,
            ...attribValues
          }
        } else {
          childState = {
            ...childState,
            ...currentProperties
          }
        }

        currentSession.state[childContextId] = childState
        const childNoHydration = Boolean(noHydration) || _hasAncestorNoHydration(customElement, result)

        createComponentTasks.push(createComponentElement({
          id: customElement.name,
          state: childState,
          element: customElement,
          page,
          root,
          contextId: childContextId,
          index,
          session: currentSession,
          noHydration: childNoHydration,
          head: false,
          contextFrames: childContextFrames
        }).then(childComponentElement => ({
          childComponentElement,
          customElement,
          childContextId,
          noHydration: childNoHydration
        })))
      }

      const results = await Promise.all(createComponentTasks)

      for (let i = 0; i < results.length; i++) {
        const { childComponentElement, customElement, childContextId, noHydration: childNoHydration } = results[i]
        const isChildNoHydration = childNoHydration || Boolean(customElement.attribs && 'no-hydration' in customElement.attribs)

        if (childComponentElement && typeof childComponentElement === 'object') {
          let children = []

          if (Array.isArray(childComponentElement)) {
            children = childComponentElement
          } else if ('children' in childComponentElement && Array.isArray(childComponentElement.children)) {
            children = childComponentElement.children
          }

          if (isChildNoHydration) {
            const parent = customElement.parent

            if (parent && parent.children && Array.isArray(parent.children)) {
              const idx = parent.children.indexOf(customElement)
              if (idx !== -1) {
                parent.children.splice(idx, 1, ...children)
                relinkChildren(parent)
              }
            }
          } else {
            customElement.children = children
            relinkChildren(customElement)

            if (!customElement.attribs) {
              customElement.attribs = {}
            }

            customElement.attribs['data-cid'] = childContextId
            customElement.attribs['data-coralite-initial'] = ''
            currentSession.componentTags.add(customElement.name)
          }
        }
      }

      await _replaceSlots({
        id,
        instanceId,
        element,
        module,
        state: componentState,
        page,
        root,
        index,
        session: currentSession,
        noHydration,
        contextFrames: childContextFrames
      })

      // Evaluate host component reactive styles
      const hostScriptMeta = moduleComponent.result?.script || {}
      /** @type {any} */
      const hostModuleScript = module.script
      const componentStyleObj = evaluatedStyle || hostScriptMeta.style || (hostModuleScript && typeof hostModuleScript === 'object' ? hostModuleScript.style : null) || {}
      if (componentStyleObj && typeof componentStyleObj === 'object' && Object.keys(componentStyleObj).length > 0) {
        const computedStylesMap = new Map()
        /** @type {any} */
        const elementNode = element

        // 1. Pre-existing static inline style attribute on host element tag
        if (elementNode && elementNode.attribs && elementNode.attribs.style) {
          const parsed = parseInlineStyle(elementNode.attribs.style)
          for (const [k, v] of parsed.entries()) {
            computedStylesMap.set(k, v)
          }
        }

        // 2. Component style properties (overriding tag style on collision)
        const roState = createReadOnlyProxy(componentState)
        const styleCtx = {
          state: roState,
          isServer: true,
          signal: NOOP_SIGNAL
        }
        for (const [key, valOrFn] of Object.entries(componentStyleObj)) {
          const normKey = normalizeStyleKey(key)
          if (!normKey) {
            continue
          }

          let val
          if (typeof valOrFn === 'function') {
            try {
              val = valOrFn(styleCtx)
            } catch (err) {
              if (err instanceof CoraliteError) {
                throw err
              }
              throw new CoraliteError(
                `Component "${module.id}" style getter for "${key}" failed: ${err.message}`,
                {
                  componentId: module.id,
                  filePath: module.path?.pathname,
                  cause: err
                }
              )
            }
          } else {
            val = valOrFn
          }

          if (val && typeof val.then === 'function') {
            throw new CoraliteError(`Component "${module.id}" style property "${key}" getter must be synchronous. Use getters or server() for asynchronous operations.`, {
              componentId: module.id
            })
          }

          if (val !== null && val !== undefined && val !== false && val !== '') {
            computedStylesMap.set(normKey, String(val))
          } else {
            computedStylesMap.delete(normKey)
          }
        }

        if (elementNode) {
          const formatted = formatInlineStyle(computedStylesMap)
          if (formatted) {
            if (!elementNode.attribs) {
              elementNode.attribs = {}
            }
            elementNode.attribs.style = formatted
          } else if (elementNode.attribs && elementNode.attribs.style !== undefined) {
            delete elementNode.attribs.style
          }
        }
      }

      if (noHydration) {
        const stack = [...result.children]

        while (stack.length > 0) {
          const node = stack.pop()
          if (node.type === 'tag') {
            if (node.name === 'c-token') {
              const parent = node.parent
              if (parent && parent.children) {
                const idx = parent.children.indexOf(node)
                if (idx !== -1) {
                  parent.children.splice(idx, 1, ...node.children)
                  relinkChildren(parent)
                }
              }
            } else {
              stack.push(...(node.children || []))
            }
          }
        }
      }

      const mappedAfterContext = await hooks.trigger('onAfterComponentRender', {
        result,
        state: componentState,
        componentId: module.id,
        instanceId,
        refs: module.values.refs,
        textNodes: module.values.textNodes,
        attributes: module.values.attributes,
        page,
        element,
        session: currentSession,
        app
      })

      return mappedAfterContext.result
    } catch (error) {
      const sharedFn = scriptManager.sharedFunctions[id]
      const onErrorHook = (sharedFn && sharedFn.onError) ||
        evaluatedScriptMeta?.onError ||
        moduleComponent.result.__script__?.onError ||
        moduleComponent.result.script?.onError

      if (app.options.mode === 'production' && typeof onErrorHook === 'function') {
        const fallbackRes = await onErrorHook({
          error,
          state: componentState,
          element,
          page,
          root
        })

        let fallbackTemplate = ''
        if (typeof fallbackRes === 'string') {
          fallbackTemplate = fallbackRes
        } else if (fallbackRes && typeof fallbackRes === 'object') {
          if (fallbackRes.state && typeof fallbackRes.state === 'object') {
            Object.assign(componentState, fallbackRes.state)
          }
          if (typeof fallbackRes.template === 'string') {
            fallbackTemplate = fallbackRes.template
          }
        }

        const interpolatedTemplate = fallbackTemplate.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, prop) => {
          // eslint-disable-next-line eqeqeq -- intentionally matches null and undefined
          return componentState[prop] != null ? String(componentState[prop]) : ''
        })

        const fallbackParsed = parseHTML(interpolatedTemplate, normalizedOptions.ignoreByAttribute, normalizedOptions.skipRenderByAttribute, handleError)

        if (element && isCoraliteElement(element)) {
          delete element.attribs['data-cid']
          element.attribs['no-hydration'] = ''
        }

        return fallbackParsed.root.children
      }

      throw error
    }
  }

  const _processCustomElementsInPage = async ({ mappedComponent, originalDocument, state, mappedSessionObject, pageContext, contextFrames = [] }) => {
    const customElementsList = mappedComponent.customElements || []
    const tasks = []

    for (let i = 0; i < customElementsList.length; i++) {
      const customElement = customElementsList[i]

      let parent = customElement.parent
      let shouldSkip = false
      while (parent) {
        if ('slots' in parent && Array.isArray(parent.slots) && _isRegisteredComponentTag(parent.name)) {
          shouldSkip = true
          break
        }
        // @ts-ignore
        parent = parent.parent
      }
      if (shouldSkip) {
        continue
      }

      const contextId = mappedSessionObject.generateId(customElement.name)
      const currentProperties = mappedSessionObject.state[contextId] || {}
      const childModuleComponent = app.components.getItem(customElement.name)
      const declaredAttrs = _getDeclaredAttributes(childModuleComponent)
      const attribValues = typeof customElement.attribs === 'object' ? filterReservedAttributes(customElement.attribs, declaredAttrs) : {}
      mappedSessionObject.state[contextId] = typeof customElement.attribs === 'object'
        ? {
          ...currentProperties,
          ...state,
          ...mappedComponent.state,
          ...attribValues
        }
        : {
          ...currentProperties,
          ...state,
          ...mappedComponent.state
        }

      const noHydration = _hasAncestorNoHydration(customElement, mappedComponent.root)

      tasks.push(createComponentElement({
        id: customElement.name,
        state: mappedSessionObject.state[contextId],
        element: customElement,
        page: pageContext || originalDocument.page,
        root: mappedComponent.root,
        contextId,
        index: i,
        session: mappedSessionObject,
        noHydration,
        contextFrames
      }).then(componentElement => ({
        componentElement,
        customElement,
        contextId,
        noHydration
      })))
    }

    const results = await Promise.all(tasks)

    for (const { componentElement, customElement, contextId, noHydration } of results) {
      const isComponentNoHydration = noHydration || Boolean(customElement.attribs && 'no-hydration' in customElement.attribs)
      if (componentElement) {
        if (isComponentNoHydration) {
          const parent = customElement.parent
          if (parent && parent.children) {
            const elementIndex = parent.children.indexOf(customElement)

            if (elementIndex !== -1) {
              let children = componentElement

              if ('children' in componentElement && Array.isArray(componentElement.children)) {
                children = componentElement.children
              }

              if (Array.isArray(children)) {
                parent.children.splice(elementIndex, 1, ...children)

                relinkChildren(parent)
              }
            }
          }
        } else {
          if (Array.isArray(componentElement)) {
            customElement.children = componentElement
          } else if ('children' in componentElement && Array.isArray(componentElement.children)) {
            customElement.children = componentElement.children
          }

          relinkChildren(customElement)

          if (!customElement.attribs) {
            customElement.attribs = {}
          }

          customElement.attribs['data-cid'] = contextId
          customElement.attribs['data-coralite-initial'] = ''
          mappedSessionObject.componentTags.add(customElement.name)
        }
      }
    }
  }

  const _renderSinglePage = async (pageItem, buildId, state = {}, buildOptions = {}, targetRoute = null, targetOutPath = null, incrementalCache = null) => {
    const isProduction = normalizedOptions.mode === 'production'
    const startTime = performance.now()
    const buildSignal = buildOptions?.buildSignal || buildOptions?.signal || NOOP_SIGNAL
    const originalDocument = pageItem.result
    const originalPage = originalDocument?.page || null
    const sourceResultPage = pageItem.result?.page || null
    const originalPageExports = originalPage?.exports || sourceResultPage?.exports || null
    const cachedPageMetaDefaults = Object.hasOwn(originalPage || {}, 'metaDefaults')
      ? originalPage.metaDefaults
      : null
    const hasDeclaredMeta = originalPageExports ? Object.hasOwn(originalPageExports, 'meta') : false
    const pageMetaDefaults = cachedPageMetaDefaults || (hasDeclaredMeta
      ? resolvePageMetaDefaults(originalPageExports.meta, {
        filePath: pageItem.path?.pathname || originalPage?.file?.pathname
      })
      : {})
    const hasPageMetaDefaults = Object.keys(pageMetaDefaults).length > 0
    let component
    let pageContext = originalDocument.page

    if (!originalDocument.root || pageItem.virtual) {
      let content = pageItem.content

      if (content === undefined) {
        try {
          content = await getHtmlFile(pageItem.path.pathname)
        } catch (e) {
          if (pageItem.virtual) {
            // If a virtual page is missing content, it's a critical error
            throw new CoraliteError(`Virtual page missing content: ${pageItem.path.pathname}`, {
              pagePath: pageItem.path.pathname
            })
          }

          if (pageItem.content !== undefined) {
            content = pageItem.content
          } else {
            throw e
          }
        }
      }

      pageItem.content = content

      let elements
      const cachedTemplate = pageItem._parsedTemplate
      if (cachedTemplate && cachedTemplate.content === content) {
        const nodeMap = new Map()
        const cloneList = (list) => (list || []).map(node => nodeMap.get(node) || cloneNode(nodeMap, node, null))
        elements = {
          root: cloneNode(nodeMap, cachedTemplate.root, null),
          customElements: cloneList(cachedTemplate.customElements),
          tempElements: cloneList(cachedTemplate.tempElements),
          skipRenderElements: cloneList(cachedTemplate.skipRenderElements)
        }
      } else {
        elements = parseHTML(content, normalizedOptions.ignoreByAttribute, normalizedOptions.skipRenderByAttribute, handleError)
        const nodeMap = new Map()
        const pristineRoot = cloneNode(nodeMap, elements.root, null)
        const cloneList = (list) => (list || []).map(node => nodeMap.get(node) || cloneNode(nodeMap, node, null))
        pageItem._parsedTemplate = {
          content,
          root: pristineRoot,
          customElements: cloneList(elements.customElements),
          tempElements: cloneList(elements.tempElements),
          skipRenderElements: cloneList(elements.skipRenderElements)
        }
      }

      extractPageScript(elements, {
        filePath: pageItem.path.pathname,
        rawContent: content,
        getIgnoredSlots: createIgnoredSlotsResolver(app.components)
      })

      pageContext = {
        ...originalDocument.page,
        meta: { ...(originalDocument.page?.meta || {}) }
      }

      const pageState = {
        ...pageMetaDefaults,
        ...originalDocument.state,
        page: pageContext
      }

      const mappedContext = await hooks.trigger('onPageSet', {
        elements,
        state: pageState,
        page: pageContext,
        data: pageItem,
        app
      })

      if (mappedContext.elements !== elements && elements.skipRenderElements?.length && mappedContext.elements) {
        const current = mappedContext.elements.skipRenderElements || []
        mappedContext.elements.skipRenderElements = [
          ...current,
          ...elements.skipRenderElements.filter(element => !current.includes(element))
        ]
      }

      const fullPath = Object.assign({}, mappedContext.data.path, {
        pages: normalizedOptions.path.pages,
        components: normalizedOptions.path.components
      })

      component = {
        state: { ...mappedContext.state },
        page: mappedContext.page,
        path: fullPath,
        root: mappedContext.elements.root,
        customElements: mappedContext.elements.customElements,
        tempElements: mappedContext.elements.tempElements,
        skipRenderElements: mappedContext.elements.skipRenderElements,
        ignoreByAttribute: normalizedOptions.ignoreByAttribute || []
      }
    } else {
      component = cloneComponentInstance(originalDocument)
      component.ignoreByAttribute = component.ignoreByAttribute || normalizedOptions.ignoreByAttribute || []
      // cloneComponentInstance copies `page` by reference. Concurrent renders
      // of the same dynamic page (one task per enumerated locale) would share
      // it, and the per-task `pageContext.route = targetRoute` assignment
      // below would let the last writer win for every locale.
      component.page = {
        ...originalDocument.page,
        meta: { ...(originalDocument.page?.meta || {}) }
      }
      pageContext = component.page
    }

    const withPageMetaDefaults = (targetPage) => {
      if (!hasPageMetaDefaults || !targetPage) {
        return targetPage
      }

      const meta = { ...(targetPage.meta || {}) }
      for (const [key, value] of Object.entries(pageMetaDefaults)) {
        const current = meta[key]
        const isMissing = current === undefined || current === null || (key === 'lang' && current === '')
        if (isMissing) {
          meta[key] = value
        }
      }

      const mergedPage = Object.create(
        Object.getPrototypeOf(targetPage),
        Object.getOwnPropertyDescriptors(targetPage)
      )
      Object.defineProperty(mergedPage, 'meta', {
        value: meta,
        enumerable: true,
        writable: true,
        configurable: true
      })

      return mergedPage
    }

    const preHookPage = component.page || pageContext
    pageContext = withPageMetaDefaults(preHookPage)
    component.page = pageContext

    const initialPageState = Object.assign({}, pageMetaDefaults, originalDocument.state, component.state, state)
    if (initialPageState.page && initialPageState.page !== preHookPage) {
      initialPageState.page = withPageMetaDefaults(initialPageState.page)
    } else {
      initialPageState.page = pageContext
    }
    component.state = initialPageState

    if (targetRoute && pageContext) {
      pageContext.route = targetRoute
    }

    const session = _createSession(buildId, buildSignal)
    session.mode = normalizedOptions.mode

    const mappedSession = await hooks.trigger('onBeforePageRender', {
      component,
      state: initialPageState,
      page: pageContext,
      session,
      app
    })

    const mappedComponent = mappedSession.component
    const mappedSessionObject = mappedSession.session

    const activePageState = mappedSession.state
    mappedSessionObject.mode = normalizedOptions.mode

    const previousPageContext = pageContext
    const mappedPageSource = mappedSession.page || mappedComponent?.page || pageContext
    pageContext = withPageMetaDefaults(mappedPageSource)
    const pageExports = pageContext?.exports || originalDocument?.page?.exports || pageItem.result?.page?.exports || null
    let pageClientTransform = null
    if (pageExports && (typeof pageExports.client === 'function' || typeof pageExports.client === 'string')) {
      pageClientTransform = transformImperativeComponents(normalizeFunction(pageExports.client), {
        instanceScope: 'none'
      })
    }
    const rawRoute = pageContext?.route || targetRoute
    const routeObj = typeof rawRoute === 'object' && rawRoute !== null
      ? {
        path: rawRoute.path || pageContext.url?.pathname || '/',
        pattern: rawRoute.pattern || rawRoute.path || pageContext.url?.pathname || '/',
        params: rawRoute.params || {},
        dynamic: Boolean(rawRoute.dynamic)
      }
      : {
        path: typeof rawRoute === 'string' ? rawRoute : (pageContext.url?.pathname || '/'),
        pattern: typeof rawRoute === 'string' ? rawRoute : (pageContext.url?.pathname || '/'),
        params: {},
        dynamic: false
      }
    if (pageContext) {
      pageContext.route = routeObj
      if (pageContext.url) {
        pageContext.url.pathname = routeObj.path
      }
    }
    if (activePageState && activePageState.page) {
      if (activePageState.page === previousPageContext || activePageState.page === mappedPageSource) {
        activePageState.page = pageContext
      } else {
        activePageState.page = withPageMetaDefaults(activePageState.page)
      }
      activePageState.page.route = routeObj
      if (activePageState.page.url) {
        activePageState.page.url.pathname = routeObj.path
      }
    }
    if (mappedComponent) {
      mappedComponent.page = pageContext
    }

    let isFallbackRender = false
    let pageContextFrames = []

    const hasPageClientReactivity = Boolean(
      pageExports && (
        pageExports.client ||
        (pageExports.getters && Object.keys(pageExports.getters).length > 0) ||
        (pageExports.style && Object.keys(pageExports.style).length > 0)
      )
    )

    const pageTokenTemplates = {}
    let nextPageTokenId = 0
    const pageTokenScope = hash(`${buildId}:${routeObj?.path || pageItem?.path?.pathname || pageContext?.file?.pathname || 'page'}`).slice(0, 8)

    const resolvePageTokenKey = (key, stateObj, routeObjParam) => {
      if (key === 'route') {
        return routeObjParam
      }
      if (key.startsWith('route.')) {
        const prop = key.slice(6)
        return routeObjParam ? routeObjParam[prop] : undefined
      }
      if (key.includes('.')) {
        const parts = key.split('.')
        let curr = stateObj
        for (const p of parts) {
          // eslint-disable-next-line eqeqeq -- intentionally matches null and undefined
          if (curr == null) {
            return undefined
          }
          curr = curr[p]
        }
        return curr
      }
      return stateObj ? stateObj[key] : undefined
    }

    const replaceTokenString = (value, stateObj, routeObjParam, preserveUnknown = false) => value.replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (match, key) => {
      const found = hasPageTokenKey(key, stateObj, routeObjParam)
      if (!found && preserveUnknown) {
        return match
      }
      const val = resolvePageTokenKey(key, stateObj, routeObjParam)
      return val !== undefined && val !== null ? String(val) : ''
    })

    const getComputedSlots = (componentItem, tagName) => {
      const componentSource = componentItem?.result || componentItem
      const rawSlots = resolveComponentSlots(componentSource)
      if (rawSlots && Object.keys(rawSlots).length > 0) {
        return rawSlots
      }
      const sharedFunctions = scriptManager?.sharedFunctions
      if (!sharedFunctions) {
        return {}
      }
      const componentId = componentSource?.id
      if (componentId && sharedFunctions[componentId]?.slots) {
        return sharedFunctions[componentId].slots
      }
      if (sharedFunctions[tagName]?.slots) {
        return sharedFunctions[tagName].slots
      }
      return {}
    }

    const hasPageTokenKey = (key, stateObj, routeObjParam) => {
      if (key.startsWith('route.')) {
        const prop = key.slice(6)
        return Boolean(routeObjParam && typeof routeObjParam === 'object' && prop in routeObjParam)
      }
      if (key.includes('.')) {
        const parts = key.split('.')
        let curr = stateObj
        for (const p of parts) {
          if (curr === null || curr === undefined || (typeof curr !== 'object' && typeof curr !== 'function')) {
            return false
          }
          if (!(p in curr)) {
            return false
          }
          curr = curr[p]
        }
        return true
      }
      return Boolean(stateObj && typeof stateObj === 'object' && key in stateObj)
    }

    const hasAllPageTokenKeys = (value, stateObj, routeObjParam) => {
      const tokenRegex = /\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g
      let match
      while ((match = tokenRegex.exec(value)) !== null) {
        if (!hasPageTokenKey(match[1], stateObj, routeObjParam)) {
          return false
        }
      }
      return true
    }

    const replaceTokensInAST = (node, stateObj, routeObjParam, slotContext = null) => {
      if (!node) {
        return
      }
      if (slotContext?.skip) {
        return
      }
      if (node.type === 'tag' && hasIgnoreAttribute(node.attribs)) {
        return
      }
      const isRawTextElement = node.type === 'tag' && (node.name === 'script' || node.name === 'style')
      const preserveUnknown = Boolean(slotContext?.preserveUnknown)
      if (node.type === 'text') {
        if (node.data && node.data.includes('{{') && !isRawTextElement) {
          node.data = replaceTokenString(node.data, stateObj, routeObjParam, preserveUnknown)
        }
        return
      }
      if (node.type !== 'tag' && node.type !== 'root') {
        return
      }

      const isComponentTag = node.type === 'tag' && (node.name.includes('-') || app?.components?.getItem(node.name))
      const componentItem = isComponentTag && app?.components?.getItem ? app.components.getItem(node.name) : null
      const componentResult = componentItem?.result
      const componentSlotMap = componentResult?.slotElements?.[componentResult?.id] || null
      const componentComputedSlots = isComponentTag ? getComputedSlots(componentItem, node.name) : null
      const canMark = hasPageClientReactivity && node.type === 'tag' && node.name !== 'script' && node.name !== 'style'
      let markerId = null
      const tokenEntry = {
        attrs: {},
        texts: []
      }
      const ensureMarker = () => {
        if (!canMark || markerId !== null) {
          return
        }
        markerId = `${pageTokenScope}-${nextPageTokenId++}`
        node.attribs = node.attribs || {}
        node.attribs['data-coralite-page-token'] = markerId
      }

      if (node.attribs) {
        for (const [attrName, attrVal] of Object.entries(node.attribs)) {
          if (attrName === 'data-coralite-page-token') {
            continue
          }
          if (typeof attrVal === 'string' && attrVal.includes('{{')) {
            const allKnown = !preserveUnknown || hasAllPageTokenKeys(attrVal, stateObj, routeObjParam)
            if (hasPageClientReactivity && allKnown) {
              tokenEntry.attrs[attrName] = attrVal
              ensureMarker()
            }
            const singleMatch = attrVal.match(/^\s*\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}\s*$/)
            if (singleMatch && allKnown) {
              const rawVal = resolvePageTokenKey(singleMatch[1], stateObj, routeObjParam)
              let isBooleanCustom = false
              if (isComponentTag) {
                /** @type {any} */
                const compItem = app && app.components ? app.components.getItem(node.name) : null
                const compResult = compItem ? compItem.result : null
                let attrs = null
                if (compResult) {
                  const compScript = compResult.script
                  attrs = (compScript && typeof compScript === 'object' && compScript.attributes) || compResult.attributes || compItem.attributes
                  if (!attrs && compScript && typeof compScript === 'string') {
                    if (!compResult._extractedAttributes) {
                      const extracted = extractComponentProperty(compScript, 'attributes')
                      if (extracted && extracted.content && extracted.content.trim().startsWith('{')) {
                        try {
                          compResult._extractedAttributes = new Function(`return ${extracted.content}`)()
                        } catch {
                          /* ignore */
                        }
                      }
                    }
                    attrs = compResult._extractedAttributes
                  }
                }
                if (attrs) {
                  const lower = attrName.toLowerCase()
                  const camel = kebabToCamel(lower)
                  const schema = attrs[camel] ?? attrs[attrName] ?? attrs[lower]
                  if (schema === Boolean || schema?.type === Boolean || schema?.type === 'Boolean') {
                    isBooleanCustom = true
                  }
                }
              }
              applyAstBoundAttribute(node.attribs, attrName, rawVal, () => replaceTokenString(attrVal, stateObj, routeObjParam, preserveUnknown), isBooleanCustom)
            } else {
              node.attribs[attrName] = replaceTokenString(attrVal, stateObj, routeObjParam, preserveUnknown)
            }
          }
        }
      }

      const rawTextElements = new Set(['title', 'textarea', 'script', 'style', 'option'])
      const canHaveHtmlChild = node.type === 'root' || (node.type === 'tag' && !rawTextElements.has(node.name))

      const collectAstCustomElements = (nodes) => {
        for (const n of nodes) {
          if (n.type === 'tag') {
            if (n.slots && mappedComponent.customElements && !mappedComponent.customElements.includes(n)) {
              mappedComponent.customElements.push(n)
            }
            if (n.children && n.children.length > 0) {
              collectAstCustomElements(n.children)
            }
          }
        }
      }

      const resolveTokenAstChildren = (tokenVal) => {
        if (!canHaveHtmlChild) {
          return null
        }
        if (isCoraliteNode(tokenVal)) {
          const children = [tokenVal]
          collectAstCustomElements(children)
          return children
        }
        if (Array.isArray(tokenVal) && tokenVal.length > 0 && isCoraliteNode(tokenVal[0])) {
          collectAstCustomElements(tokenVal)
          return tokenVal
        }
        if (typeof tokenVal === 'string' && tokenVal.includes('<')) {
          const parsed = parseHTML(
            tokenVal,
            normalizedOptions.ignoreByAttribute,
            normalizedOptions.skipRenderByAttribute,
            handleError
          )
          if (parsed.root.children.some(c => c.type !== 'text')) {
            if (mappedComponent.customElements) {
              for (const ce of parsed.customElements) {
                if (!mappedComponent.customElements.includes(ce)) {
                  mappedComponent.customElements.push(ce)
                }
              }
            }
            if (mappedComponent.tempElements) {
              mappedComponent.tempElements.push(...parsed.tempElements)
            }
            if (mappedComponent.skipRenderElements) {
              mappedComponent.skipRenderElements.push(...parsed.skipRenderElements)
            }
            return parsed.root.children
          }
        }
        return null
      }

      const createCTokenElement = (rawTokenContent, tokenType, childNodes) => {
        const cTokenMarkerId = `${pageTokenScope}-${nextPageTokenId++}`
        pageTokenTemplates[cTokenMarkerId] = {
          attrs: {},
          texts: [{
            textIndex: 0,
            type: tokenType,
            raw: rawTokenContent
          }]
        }
        const cToken = createCoraliteElement({
          type: 'tag',
          name: 'c-token',
          parent: node,
          attribs: {
            'data-coralite-page-token': cTokenMarkerId
          },
          children: []
        })
        for (const astChild of childNodes) {
          astChild.parent = cToken
          cToken.children.push(astChild)
        }
        relinkChildren(cToken)
        return cToken
      }

      const resolveChildSlotContext = (child) => {
        if (!isComponentTag) {
          return slotContext
        }
        const slotEntry = Array.isArray(node.slots) ? node.slots.find(entry => entry.node === child) : null
        if (!slotEntry) {
          return slotContext
        }
        const slotName = slotEntry.name || 'default'
        const slotDescriptor = componentSlotMap?.[slotName]
        const skip = Boolean(slotDescriptor?.isIgnoredSlot || (componentComputedSlots && typeof componentComputedSlots[slotName] === 'function'))
        return {
          inSlot: true,
          preserveUnknown: true,
          skip
        }
      }

      if (node.children) {
        let textIndex = 0
        for (let cIdx = 0; cIdx < node.children.length; cIdx++) {
          const child = node.children[cIdx]
          const childContext = resolveChildSlotContext(child)
          if (childContext?.skip) {
            continue
          }
          if (child.type === 'text') {
            const childPreserveUnknown = Boolean(childContext?.preserveUnknown)
            if (child.data && child.data.includes('{{') && !isRawTextElement) {
              const textTokens = getTokensFromString(child.data, true)
              const evaluatedTokens = textTokens.map(token => {
                const tokenVal = resolvePageTokenKey(token.name, stateObj, routeObjParam)
                const astChildren = resolveTokenAstChildren(tokenVal)
                return {
                  token,
                  tokenVal,
                  astChildren
                }
              })
              const hasHtmlToken = evaluatedTokens.some(t => t.astChildren !== null)

              if (hasHtmlToken) {
                let lastHtmlBoundary = 0
                let searchIndex = 0
                const replacementNodes = []

                const emitPlainTextSegment = (rawSegment) => {
                  const hasTokens = rawSegment.includes('{{')
                  const resolvedSegment = hasTokens
                    ? replaceTokenString(rawSegment, stateObj, routeObjParam, childPreserveUnknown)
                    : rawSegment
                  const textNode = createCoraliteTextNode({
                    type: 'text',
                    data: resolvedSegment,
                    parent: node
                  })
                  const canRegisterClientToken = !childPreserveUnknown || !hasTokens || hasAllPageTokenKeys(rawSegment, stateObj, routeObjParam)
                  if (isComponentTag) {
                    if (hasPageClientReactivity && hasTokens && canRegisterClientToken) {
                      replacementNodes.push(createCTokenElement(rawSegment, 'text', [textNode]))
                    } else {
                      replacementNodes.push(textNode)
                    }
                  } else {
                    if (hasPageClientReactivity && hasTokens && canRegisterClientToken) {
                      tokenEntry.texts.push({
                        textIndex,
                        type: 'text',
                        raw: rawSegment
                      })
                      ensureMarker()
                    }
                    replacementNodes.push(textNode)
                    textIndex++
                  }
                }

                for (const { token, astChildren } of evaluatedTokens) {
                  const tokenIdx = child.data.indexOf(token.content, searchIndex)
                  searchIndex = tokenIdx + token.content.length

                  if (astChildren === null) {
                    continue
                  }

                  if (tokenIdx > lastHtmlBoundary) {
                    emitPlainTextSegment(child.data.substring(lastHtmlBoundary, tokenIdx))
                  }

                  if (hasPageClientReactivity) {
                    replacementNodes.push(createCTokenElement(token.content, 'html', astChildren))
                  } else {
                    for (const astChild of astChildren) {
                      astChild.parent = node
                      replacementNodes.push(astChild)
                      if (!isComponentTag && astChild.type === 'text') {
                        textIndex++
                      }
                    }
                  }

                  lastHtmlBoundary = searchIndex
                }

                if (lastHtmlBoundary < child.data.length) {
                  emitPlainTextSegment(child.data.substring(lastHtmlBoundary))
                }

                if (isComponentTag && Array.isArray(node.slots)) {
                  const slotIdx = node.slots.findIndex(s => s.node === child)
                  if (slotIdx !== -1) {
                    const defaultSlotName = node.slots[slotIdx].name || 'default'
                    const newSlotEntries = replacementNodes.map(repNode => {
                      let slotName = defaultSlotName
                      if (repNode.type === 'tag' && repNode.attribs && repNode.attribs.slot) {
                        slotName = repNode.attribs.slot
                        delete repNode.attribs.slot
                      }
                      return {
                        name: slotName,
                        node: repNode
                      }
                    })
                    node.slots.splice(slotIdx, 1, ...newSlotEntries)
                  }
                }

                node.children.splice(cIdx, 1, ...replacementNodes)
                relinkChildren(node)
                cIdx += replacementNodes.length - 1
                continue
              } else if (isComponentTag) {
                const rawText = child.data
                child.data = replaceTokenString(rawText, stateObj, routeObjParam, childPreserveUnknown)
                const canRegisterClientToken = !childPreserveUnknown || hasAllPageTokenKeys(rawText, stateObj, routeObjParam)
                if (hasPageClientReactivity && canRegisterClientToken) {
                  const cToken = createCTokenElement(rawText, 'text', [child])
                  node.children[cIdx] = cToken
                  if (Array.isArray(node.slots)) {
                    const slotEntry = node.slots.find(s => s.node === child)
                    if (slotEntry) {
                      slotEntry.node = cToken
                    }
                  }
                }
              } else {
                const canRegisterClientToken = !childPreserveUnknown || hasAllPageTokenKeys(child.data, stateObj, routeObjParam)
                if (hasPageClientReactivity && canRegisterClientToken) {
                  tokenEntry.texts.push({
                    textIndex,
                    type: 'text',
                    raw: child.data
                  })
                  ensureMarker()
                }
                child.data = replaceTokenString(child.data, stateObj, routeObjParam, childPreserveUnknown)
                textIndex++
              }
            } else if (!isComponentTag) {
              textIndex++
            }
          } else {
            replaceTokensInAST(child, stateObj, routeObjParam, childContext)
          }
        }
        if (isComponentTag) {
          relinkChildren(node)
        }
      }

      if (hasPageClientReactivity && markerId !== null) {
        pageTokenTemplates[markerId] = tokenEntry
      }
    }

    let pageCacheKey = null
    let localeChunkPath = null

    try {
      if (pageExports) {
        if (typeof pageExports.server === 'function') {
          const serverStore = app?.options?.store ? createServerStore(app.options.store) : undefined
          const pageInstanceContext = {
            route: routeObj,
            app,
            session: mappedSessionObject,
            signal: NOOP_SIGNAL,
            store: serverStore,
            page: pageContext || pageItem,
            state: activePageState
          }

          let boundPlugins = {}
          if (hooks && typeof hooks.bind === 'function' && source?.plugins) {
            boundPlugins = await hooks.bind(source.plugins, pageInstanceContext)
          }

          if (normalizedOptions.mode === 'development' || normalizedOptions.mode === 'testing') {
            for (const key of Object.keys(source?.plugins || {})) {
              if (key in pageInstanceContext) {
                handleError({
                  level: 'WARN',
                  message: `Plugin "${key}" collides with reserved page server context key "${key}". Framework context takes precedence.`,
                  filePath: pageItem.path?.pathname
                })
              }
            }
          }

          const pageServerRes = await pageExports.server({
            ...boundPlugins,
            ...pageInstanceContext
          })
          if (pageServerRes && typeof pageServerRes === 'object') {
            Object.assign(activePageState, pageServerRes)
          }
        }

        const shouldResolveCacheKey = Boolean(targetRoute?.dynamic
          || (pageExports && (typeof pageExports.contentKey === 'function'
            || typeof pageExports.cacheKey === 'function'
            || typeof pageExports.shouldSkipRender === 'function')))
        if (shouldResolveCacheKey) {
          pageCacheKey = await createPageCacheKey({
            pageExports,
            route: routeObj,
            state: activePageState,
            page: pageContext
          })
        }

        if (
          pageCacheKey !== null &&
          incrementalCache?.existingMeta &&
          String(incrementalCache.existingMeta.cacheKey) === String(pageCacheKey)
        ) {
          const skippedOutPath = targetOutPath || mappedComponent.path.pathname
          /** @type {CoraliteBuildResult} */
          const skippedResult = {
            type: 'page',
            path: {
              ...mappedComponent.path,
              pathname: skippedOutPath,
              dirname: dirname(skippedOutPath),
              filename: basename(skippedOutPath)
            },
            sourcePath: pageItem.path?.pathname || pageItem.file?.pathname || mappedComponent.path?.pathname,
            route: routeObj,
            status: 'skipped',
            cacheKey: pageCacheKey
          }
          return skippedResult
        }

        if (activePageState.__redirect !== undefined) {
          const { to } = validateAndNormalizeRedirect(
            activePageState.__redirect,
            pageItem.path?.pathname || targetOutPath || 'unknown'
          )
          const redirectCsp = resolveCspConfig(normalizedOptions.csp || {}, normalizedOptions.mode)
          const redirectHtml = generateRedirectStub(to, { noInline: redirectCsp.noInline === true })
          const outPathname = targetOutPath || mappedComponent.path.pathname
          const outDirname = dirname(outPathname)
          const outFilename = basename(outPathname)

          /** @type {CoraliteBuildResult} */
          const result = {
            type: 'page',
            path: {
              ...mappedComponent.path,
              pathname: outPathname,
              dirname: outDirname,
              filename: outFilename
            },
            content: redirectHtml,
            duration: performance.now() - startTime,
            session: mappedSessionObject,
            route: routeObj,
            runtimeChunk: null
          }
          if (pageCacheKey !== null) {
            result.cacheKey = pageCacheKey
          }
          return result
        }

        if (pageExports.getters && typeof pageExports.getters === 'object') {
          const reactiveStore = app?.options?.store ? createStore(app.options.store) : undefined
          const roState = createReadOnlyProxy(activePageState)
          let getterCtx = {
            state: roState,
            route: routeObj,
            root: mappedComponent.root,
            refs: () => null,
            slots: createServerSlotsHelper(mappedComponent.root),
            isServer: true,
            signal: buildSignal,
            store: reactiveStore
          }
          const isDevOrTest = normalizedOptions.mode === 'development' || normalizedOptions.mode === 'testing'
          const sourcePlugins = source?.plugins
          const isomorphicPlugins = source?.isomorphicPlugins

          const isoCache = new Map()
          getterCtx = new Proxy(getterCtx, {
            get (target, prop, receiver) {
              if (Reflect.has(target, prop)) {
                return Reflect.get(target, prop, receiver)
              }
              if (isomorphicPlugins && typeof prop === 'string' && prop in isomorphicPlugins) {
                if (isoCache.has(prop)) {
                  return isoCache.get(prop)
                }
                const fn = isomorphicPlugins[prop]
                const resolved = typeof fn === 'function' ? fn(receiver) : fn
                isoCache.set(prop, resolved)
                return resolved
              }
              if (isDevOrTest && sourcePlugins && typeof prop === 'string' && prop in sourcePlugins) {
                handleError({
                  level: 'WARN',
                  message: `Plugin "${prop}" cannot be accessed directly in isomorphic getters. Fetch or compute plugin data in server(), assign to state, and read from state in getters.`,
                  filePath: pageItem.path?.pathname
                })
              }
              return Reflect.get(target, prop, receiver)
            },
            has (target, prop) {
              return Reflect.has(target, prop) || (isomorphicPlugins && prop in isomorphicPlugins)
            },
            ownKeys (target) {
              const keys = new Set(Reflect.ownKeys(target))
              if (isomorphicPlugins) {
                for (const k of Object.keys(isomorphicPlugins)) {
                  keys.add(k)
                }
              }
              return Array.from(keys)
            }
          })
          for (const [gKey, gFn] of Object.entries(pageExports.getters)) {
            if (typeof gFn === 'function') {
              if (isAsyncFunction(gFn)) {
                activePageState[gKey] = undefined
              } else {
                Object.defineProperty(activePageState, gKey, {
                  get: () => gFn(getterCtx),
                  enumerable: true,
                  configurable: true
                })
              }
            }
          }
        }

        if (pageExports.style && typeof pageExports.style === 'object') {
          const roState = createReadOnlyProxy(activePageState)
          const computedStylesMap = new Map()
          const pageStyleCtx = {
            state: roState,
            isServer: true,
            signal: NOOP_SIGNAL
          }
          for (const [sKey, sValOrFn] of Object.entries(pageExports.style)) {
            const normKey = normalizeStyleKey(sKey)
            if (!normKey) {
              continue
            }
            const sVal = typeof sValOrFn === 'function' ? sValOrFn(pageStyleCtx) : sValOrFn
            if (sVal && typeof sVal.then === 'function') {
              throw new CoraliteError(`Page style property "${sKey}" getter must be synchronous.`, {
                filePath: pageItem.path?.pathname
              })
            }
            if (sVal !== null && sVal !== undefined && sVal !== false && sVal !== '') {
              computedStylesMap.set(normKey, String(sVal))
            }
          }
          if (computedStylesMap.size > 0) {
            const formatted = formatInlineStyle(computedStylesMap)
            /** @type {any} */
            let htmlNode = null
            const findHtml = (n) => {
              if (!n) {
                return
              }
              if (n.type === 'tag' && n.name === 'html') {
                htmlNode = n
                return
              }
              if (n.children) {
                for (const c of n.children) {
                  findHtml(c)
                  if (htmlNode) {
                    return
                  }
                }
              }
            }
            findHtml(mappedComponent.root)
            if (htmlNode) {
              htmlNode.attribs = htmlNode.attribs || {}
              const existingStyle = htmlNode.attribs.style
              htmlNode.attribs.style = existingStyle ? `${existingStyle};${formatted}` : formatted
            }
          }
        }

        if (pageExports.provide && typeof pageExports.provide === 'object') {
          const pageFrame = new Map()
          const roState = createReadOnlyProxy(activePageState)
          const pageProvCtx = {
            state: roState,
            route: routeObj,
            root: mappedComponent.root,
            refs: () => null,
            slots: createServerSlotsHelper(mappedComponent.root),
            isServer: true,
            signal: buildSignal
          }
          const entries = isContextMap(pageExports.provide)
            ? Array.from(pageExports.provide.entries())
            : [
              ...Object.entries(pageExports.provide),
              ...Object.getOwnPropertySymbols(pageExports.provide).map(sym => [sym, pageExports.provide[sym]])
            ]
          for (const [k, vOrFn] of entries) {
            if (typeof vOrFn === 'function') {
              try {
                pageFrame.set(k, vOrFn(pageProvCtx))
              } catch {
                pageFrame.set(k, undefined)
              }
            } else {
              pageFrame.set(k, vOrFn)
            }
          }
          pageContextFrames = [pageFrame]
        }
      }

      replaceTokensInAST(mappedComponent.root, activePageState, routeObj)
    } catch (err) {
      let pageBlocks = null
      if (pageContext && pageContext.blocks) {
        pageBlocks = pageContext.blocks
      } else if (originalDocument && originalDocument.page && originalDocument.page.blocks) {
        pageBlocks = originalDocument.page.blocks
      }
      const onErrorHook = (pageExports && pageExports.onError) || (pageBlocks ? pageBlocks.onError : null) || null
      if (normalizedOptions.mode === 'production' && typeof onErrorHook === 'function') {
        const fallbackRes = await onErrorHook({
          error: err,
          state: activePageState,
          route: routeObj,
          app
        })

        if (fallbackRes === null || fallbackRes === undefined) {
          throw err
        }

        let fallbackTemplate = ''
        if (typeof fallbackRes === 'string') {
          fallbackTemplate = fallbackRes
        } else if (fallbackRes && typeof fallbackRes === 'object') {
          if (fallbackRes.state && typeof fallbackRes.state === 'object') {
            Object.assign(activePageState, fallbackRes.state)
          }
          if (typeof fallbackRes.template === 'string') {
            fallbackTemplate = fallbackRes.template
          }
        } else {
          throw err
        }

        const fallbackParsed = parseHTML(fallbackTemplate, normalizedOptions.ignoreByAttribute, normalizedOptions.skipRenderByAttribute, handleError)
        mappedComponent.root = fallbackParsed.root
        mappedComponent.customElements = fallbackParsed.customElements
        mappedComponent.tempElements = fallbackParsed.tempElements
        mappedComponent.skipRenderElements = fallbackParsed.skipRenderElements

        replaceTokensInAST(mappedComponent.root, activePageState, routeObj)
        isFallbackRender = true
      } else {
        throw err
      }
    }

    removeElements(mappedComponent.tempElements, false)

    await _processCustomElementsInPage({
      mappedComponent,
      originalDocument,
      state: activePageState,
      mappedSessionObject,
      pageContext,
      contextFrames: pageContextFrames
    })

    // Filter manifest to only include components used on this page (declarative + cascading imperative)
    const componentsToInclude = new Set()

    const addComponentAndDependencies = (id) => {
      if (componentsToInclude.has(id)) {
        return
      }
      componentsToInclude.add(id)
      const sharedFn = scriptManager.sharedFunctions[id]
      if (sharedFn && sharedFn.components) {
        const components = sharedFn.components
        for (let i = 0; i < components.length; i++) {
          addComponentAndDependencies(components[i])
        }
      }
    }

    // Include all components that were actually rendered on the page (declarative)
    for (const tag of mappedSessionObject.componentTags) {
      addComponentAndDependencies(tag)
    }

    // Include components from any imperative scripts on this page
    if (mappedSessionObject.scripts.content[mappedComponent.path.pathname]) {
      const scripts = mappedSessionObject.scripts.content[mappedComponent.path.pathname]
      for (const instanceId in scripts) {
        const script = scripts[instanceId]
        addComponentAndDependencies(script.componentId)
        if (script.components) {
          const components = script.components
          for (let i = 0; i < components.length; i++) {
            addComponentAndDependencies(components[i])
          }
        }
      }
    }

    // Include components extracted from plugin code
    for (const module of scriptManager.scriptModules) {
      const extractedComponents = module.client?._extractedComponents || module._extractedComponents
      if (extractedComponents) {
        for (const tag of extractedComponents) {
          addComponentAndDependencies(tag)
        }
      }
    }

    // Include components extracted from the page client controller
    if (pageClientTransform) {
      for (const tag of pageClientTransform.components) {
        addComponentAndDependencies(tag)
      }
    }

    const { head: headElement, body: bodyElement } = findHeadAndBody(mappedComponent.root)
    const base = normalizedOptions.baseURL.endsWith('/') ? normalizedOptions.baseURL : normalizedOptions.baseURL + '/'

    const rawCspConfig = normalizedOptions.csp || {}
    const activeCspConfig = resolveCspConfig(rawCspConfig, normalizedOptions.mode)

    if (normalizedOptions.mode === 'development' && activeCspConfig.enabled !== false) {
      const devConnect = ["'self'", 'ws:', 'http:']
      const existingConnect = activeCspConfig.directives?.['connect-src']
      let initialConnect = []
      if (Array.isArray(existingConnect)) {
        initialConnect = existingConnect
      } else if (typeof existingConnect === 'string') {
        initialConnect = [existingConnect]
      }
      const mergedConnect = Array.from(new Set([...initialConnect, ...devConnect]))

      activeCspConfig.directives = {
        ...activeCspConfig.directives,
        'connect-src': mergedConnect
      }
    }

    const cspConfig = activeCspConfig
    const pageCspMeta = Boolean(pageContext?.meta?.csp === true || pageContext?.meta?.csp === 'true')
    let pageCspDirectives = pageContext?.meta?.['csp-directives']
    if (typeof pageCspDirectives === 'string') {
      try {
        pageCspDirectives = JSON.parse(pageCspDirectives)
      } catch {
        pageCspDirectives = {}
      }
    }
    if (!pageCspDirectives || typeof pageCspDirectives !== 'object' || Array.isArray(pageCspDirectives)) {
      pageCspDirectives = {}
    }

    const nonce = resolveNonce({
      buildOptions,
      pageContext,
      session: mappedSessionObject,
      config: normalizedOptions
    })

    const isCspActive = cspConfig.enabled === true || (
      cspConfig.enabled !== false && (
        nonce !== null ||
        cspConfig.externalScripts === true ||
        cspConfig.externalStyles === true ||
        cspConfig.injectMeta === true ||
        pageCspMeta === true ||
        (Boolean(cspConfig.directives) && Object.keys(cspConfig.directives).length > 0) ||
        Object.keys(pageCspDirectives).length > 0
      )
    )

    const hashAlgo = cspConfig.hashAlgorithm || 'sha256'
    const isNoInline = cspConfig.noInline === true
    // noInline is a build guarantee independent of CSP header emission: it keeps
    // externalizing scripts even when csp.enabled is false (e.g. Manifest V3 owns the CSP).
    const isExternalScripts = (cspConfig.enabled !== false && cspConfig.externalScripts === true) || isNoInline
    const isExternalStyles = cspConfig.enabled !== false && cspConfig.externalStyles === true
    const scriptHashes = []
    const styleHashes = []

    // --- Automated Asset Injection & Tag Flush Pass ---
    const pagePathname = pageItem.path.pathname
    const rawTagsToFlush = []

    // 1. Collect declarative options.assets with inject
    if (Array.isArray(normalizedOptions.assets)) {
      for (const asset of normalizedOptions.assets) {
        if (asset.inject) {
          const injectConfig = typeof asset.inject === 'boolean' ? {} : asset.inject
          let inferredType = injectConfig.type
          if (!inferredType) {
            if (asset.dest.endsWith('.js') || asset.dest.endsWith('.mjs') || asset.dest.endsWith('.cjs')) {
              inferredType = 'script'
            } else if (asset.dest.endsWith('.css')) {
              inferredType = 'link'
            }
          }

          rawTagsToFlush.push({
            type: inferredType,
            dest: asset.dest,
            placement: injectConfig.placement || 'head-end',
            sri: injectConfig.sri ?? false,
            pages: injectConfig.pages ?? '*',
            attributes: injectConfig.attributes || {},
            rel: injectConfig.rel || (inferredType === 'link' ? 'stylesheet' : undefined),
            name: injectConfig.name,
            'http-equiv': injectConfig['http-equiv'],
            content: injectConfig.content
          })
        }
      }
    }

    // 2. Collect session._injectedTags
    if (Array.isArray(mappedSessionObject._injectedTags)) {
      for (const injectedTag of mappedSessionObject._injectedTags) {
        rawTagsToFlush.push(injectedTag)
      }
    }

    // Scan existing AST for deduplication
    const existingExternalUrls = new Set()
    const existingInlineHashes = new Set()

    const scanASTForDuplicates = (container) => {
      if (!container || !container.children) {
        return
      }
      for (const child of container.children) {
        if (child.type === 'tag') {
          if ((child.name === 'script' && child.attribs?.src) || (child.name === 'link' && child.attribs?.href)) {
            const url = child.attribs.src || child.attribs.href
            existingExternalUrls.add(url)
          } else if (child.name === 'script' || child.name === 'style') {
            const textChild = child.children?.find(c => c.type === 'text')
            if (textChild && textChild.data) {
              existingInlineHashes.add(hash(textChild.data))
            }
          }
          scanASTForDuplicates(child)
        }
      }
    }
    scanASTForDuplicates(mappedComponent.root)

    // Process and insert tags
    const pageInjectedAssetHashes = []

    for (const tagOptions of rawTagsToFlush) {
      const patterns = Array.isArray(tagOptions.pages) ? tagOptions.pages : [tagOptions.pages ?? '*']
      const universal = patterns.some(p => p === '*')
      const relPagePath = relative(normalizedOptions.path.pages, pagePathname)
      const matches = universal || patterns.some(p => picomatch(p)(pagePathname) || picomatch(p)(relPagePath))

      if (!matches) {
        continue
      }

      const type = tagOptions.type || 'script'
      const placement = tagOptions.placement || 'head-end'
      const attribs = { ...(tagOptions.attributes || {}) }

      let isExternal = false
      let targetUrl = ''

      if (attribs.src) {
        targetUrl = attribs.src
        isExternal = true
      } else if (attribs.href) {
        targetUrl = attribs.href
        isExternal = true
      } else if (tagOptions.src) {
        targetUrl = tagOptions.src.startsWith('http://') || tagOptions.src.startsWith('https://') || tagOptions.src.startsWith('/')
          ? tagOptions.src
          : `${base}${tagOptions.src}`
        isExternal = true
      } else if (tagOptions.dest) {
        targetUrl = `${base}${tagOptions.dest}`
        isExternal = true
      }

      if (isExternal) {
        if (type === 'script' && !attribs.src) {
          attribs.src = targetUrl
        }
        if (type === 'link' && !attribs.href) {
          attribs.href = targetUrl
        }
      }

      if (type === 'link' && !attribs.rel) {
        attribs.rel = tagOptions.rel || 'stylesheet'
      }
      if (type === 'meta') {
        if (tagOptions.name && !attribs.name) {
          attribs.name = tagOptions.name
        }
        if (tagOptions['http-equiv'] && !attribs['http-equiv']) {
          attribs['http-equiv'] = tagOptions['http-equiv']
        }
        if (tagOptions.content && !attribs.content) {
          attribs.content = tagOptions.content
        }
      }

      const inlineContent = tagOptions.content

      // Deduplication check
      if (isExternal) {
        if (existingExternalUrls.has(targetUrl)) {
          continue
        }
        existingExternalUrls.add(targetUrl)
      } else if (inlineContent) {
        const contentHash = hash(inlineContent)
        if (existingInlineHashes.has(contentHash)) {
          continue
        }
        existingInlineHashes.add(contentHash)
      }

      // SRI Resolution
      const sriOption = tagOptions.sri ?? false
      const explicitIntegrity = attribs.integrity

      if (sriOption && explicitIntegrity) {
        handleError({
          level: 'WARN',
          message: `[Coralite Asset Injection] Conflict on "${tagOptions.dest || targetUrl}": Explicit integrity attribute provided while sri option is enabled. Explicit attribute takes precedence; auto-crossorigin disabled.`
        })
      } else if (sriOption) {
        const algo = typeof sriOption === 'string' ? sriOption : 'sha384'
        let assetDestPath = tagOptions.dest

        if (!assetDestPath && targetUrl.startsWith(base)) {
          assetDestPath = targetUrl.substring(base.length)
        }

        if (assetDestPath) {
          const outputDir = normalizedOptions.output || join(normalizedOptions.projectRoot || process.cwd(), 'dist')
          const fullDiskPath = join(outputDir, assetDestPath)

          try {
            const fileStat = await stat(fullDiskPath)
            const sriCacheKey = `${assetDestPath}:${algo}`
            const cached = sriDigestCache.get(sriCacheKey)

            if (!cached || cached.mtimeMs !== fileStat.mtimeMs || cached.size !== fileStat.size) {
              const fileContent = await readFile(fullDiskPath)
              const computedDigestVal = calculateSRIDigest(fileContent, algo)
              const contentHashVal = hash(fileContent)
              sriDigestCache.set(sriCacheKey, {
                mtimeMs: fileStat.mtimeMs,
                size: fileStat.size,
                digest: computedDigestVal,
                contentHash: contentHashVal
              })
            }

            const cachedResult = sriDigestCache.get(sriCacheKey)
            attribs.integrity = cachedResult.digest
            if (!attribs.crossorigin) {
              attribs.crossorigin = 'anonymous'
            }

            pageInjectedAssetHashes.push({
              dest: assetDestPath,
              hash: cachedResult.contentHash
            })
          } catch {
            handleError({
              level: 'WARN',
              message: `[Coralite Asset Injection] Referenced asset file "${fullDiskPath}" not found on disk. Injection skipped.`
            })
            continue
          }
        }
      }

      // CSP Hash contribution / Nonce for inline script/style content
      if (!isExternal && inlineContent) {
        if (type === 'script') {
          if (nonce) {
            attribs.nonce = nonce
          } else if (isCspActive) {
            scriptHashes.push(calculateHash(inlineContent, hashAlgo))
          }
        } else if (type === 'style' || (type === 'link' && inlineContent)) {
          if (nonce) {
            attribs.nonce = nonce
          } else if (isCspActive) {
            styleHashes.push(calculateHash(inlineContent, hashAlgo))
          }
        }
      }

      // Container resolution and placement
      let container = null
      let fallbackToRoot = false

      if (placement === 'head-start' || placement === 'head-end') {
        if (headElement) {
          container = headElement
        } else {
          container = mappedComponent.root
          fallbackToRoot = true
        }
      } else if (placement === 'body-start' || placement === 'body-end') {
        if (bodyElement && bodyElement !== mappedComponent.root) {
          container = bodyElement
        } else {
          container = mappedComponent.root
          fallbackToRoot = true
        }
      }

      if (fallbackToRoot) {
        handleError({
          level: 'WARN',
          message: `[Coralite Asset Injection] Missing target container for placement "${placement}". Falling back to root element.`
        })
      }

      const tagElement = createCoraliteElement({
        type: 'tag',
        name: type,
        parent: container,
        attribs,
        children: []
      })

      if (inlineContent && type !== 'meta') {
        tagElement.children.push(createCoraliteTextNode({
          type: 'text',
          data: inlineContent,
          parent: tagElement
        }))
      }

      if (placement === 'head-start' || (fallbackToRoot && placement.endsWith('-start'))) {
        container.children.unshift(tagElement)
      } else if (placement === 'body-start') {
        container.children.unshift(tagElement)
      } else {
        // head-end or body-end (strictly before framework client runtime bootstrap)
        container.children.push(tagElement)
      }
    }

    mappedSessionObject._pageInjectedAssetHashes = pageInjectedAssetHashes

    let pageStylePath = null
    let pageStyleHash = null
    let pageScriptPath = null
    let pageScriptHash = null
    let runtimeChunkPath = null

    /** @type {Record<string, { js: string, css: string | null }>} */
    const componentHashes = {}
    if (globalScriptResult?.manifest) {
      const sortedTags = Array.from(componentsToInclude).sort()
      for (const tag of sortedTags) {
        if (globalScriptResult.manifest[tag]) {
          componentHashes[tag] = globalScriptResult.manifest[tag]
        }
      }
    }

    if (normalizedOptions.externalStyles && normalizedOptions.externalStyles.length > 0) {
      injectExternalStyles(mappedComponent.root, headElement, normalizedOptions.externalStyles, { nonce: isExternalStyles ? null : nonce })
    }

    if (isExternalStyles) {
      if (componentsToInclude.size > 0 || mappedSessionObject.styles.size > 0) {
        let combinedCss = ''

        if (mappedSessionObject.styles.size > 0) {
          combinedCss = buildComponentStylesheet(mappedSessionObject.styles)
        } else if (componentsToInclude.size > 0) {
          combinedCss = 'slot, c-token { display: contents; }\n'
        }

        const cssHashVal = hash(combinedCss)
        const cssFileHash = cssHashVal.slice(0, 8)
        const relPath = `coralite-inline-${cssFileHash}.css`
        const fullPath = `assets/css/${relPath}`
        pageStylePath = fullPath
        pageStyleHash = cssHashVal
        outputFiles[fullPath] = {
          path: fullPath,
          hashedPath: relPath,
          text: combinedCss
        }
        if (app.trackOutputFile) {
          app.trackOutputFile(join(normalizedOptions.output || '', fullPath))
        }

        const linkElement = createCoraliteElement({
          type: 'tag',
          name: 'link',
          parent: headElement || mappedComponent.root,
          attribs: {
            rel: 'stylesheet',
            href: `${base}${fullPath}`
          },
          children: []
        })
        if (headElement) {
          headElement.children.push(linkElement)
        } else {
          mappedComponent.root.children.unshift(linkElement)
        }
      }
    } else {
      if (mappedSessionObject.styles.size > 0) {
        const { content: inlineCss } = injectStyles(mappedComponent.root, headElement, mappedSessionObject.styles, { nonce })
        if (isCspActive && !nonce && inlineCss) {
          styleHashes.push(calculateHash(inlineCss, hashAlgo))
        }
      }

    }

    if (mappedSessionObject.scripts.content[mappedComponent.path.pathname] || pageExports) {
      const scripts = mappedSessionObject.scripts.content[mappedComponent.path.pathname] || {}
      const instances = {}
      const declarativeTags = new Set()
      for (const key in scripts) {
        const script = scripts[key]
        declarativeTags.add(script.componentId)
        instances[script.id] = {
          instanceId: script.id,
          componentId: script.componentId,
          page: script.page,
          state: script.state
        }
      }

      const scriptResult = globalScriptResult

      if (!scriptResult || !scriptResult.manifest['coralite-runtime']) {
        handleError({
          level: 'ERR',
          message: 'MANIFEST MISSING coralite-runtime!',
          error: new Error(JSON.stringify(scriptResult.manifest))
        })
      } else {
        runtimeChunkPath = scriptResult.manifest['coralite-runtime']
      }
      localeChunkPath = resolveLocaleChunk(routeObj, scriptResult.localeChunks, normalizedOptions.i18n?.defaultLocale)

      const { element: readyElement, content: readyContent } = injectReadinessScript(mappedComponent.root, headElement, true, normalizedOptions.mode, {
        nonce,
        external: isExternalScripts
      })
      const externalizeReadiness = isNoInline && (normalizedOptions.mode === 'development' || normalizedOptions.mode === 'testing')
      const readinessExternalized = externalizeReadiness && externalizeReadinessScript({
        readyElement,
        readyContent,
        headElement,
        root: mappedComponent.root,
        nonce,
        base,
        outputFiles,
        output: normalizedOptions.output || '',
        trackOutputFile: app.trackOutputFile ? app.trackOutputFile.bind(app) : undefined
      })
      if (isCspActive && !nonce && readyContent && !readinessExternalized) {
        scriptHashes.push(calculateHash(readyContent, hashAlgo))
      }

      const { content: mapContent } = injectImportMap(mappedComponent.root, headElement, scriptResult.importMap, base, {
        nonce,
        noInline: cspConfig.noInline === true
      })
      if (isCspActive && !nonce && mapContent) {
        scriptHashes.push(calculateHash(mapContent, hashAlgo))
      }

      if (cspConfig.noInline === true && scriptResult.importMap && Object.keys(scriptResult.importMap).length > 0) {
        handleError({
          level: 'WARN',
          message: 'csp.noInline/externalScripts mode ignores "importMap" overrides; inline import maps cannot be loaded when inline scripts are forbidden. Bundle the dependency instead.',
          filePath: pageItem.path?.pathname
        })
      }

      const pageStateSnapshot = createPageStateSnapshot(activePageState, {
        includeGetters: !isFallbackRender
      })

      const hydrationData = {}

      for (const [id, instance] of Object.entries(instances)) {
        const componentState = pruneComponentHydrationState(instance.state, pageStateSnapshot)
        validateSerializable(componentState, `component "${instance.componentId}" state`)
        hydrationData[id] = normalizeObjectFunctions(componentState, astTransformer)
      }

      const inlinedStyles = mappedSessionObject.styles && mappedSessionObject.styles.size > 0
        ? Array.from(mappedSessionObject.styles.keys())
        : []

      const hasHydrationEntries = Object.keys(hydrationData).length > 0
      let pageConfigObj = null
      if (hasPageClientReactivity || isFallbackRender || hasHydrationEntries) {
        const gettersSource = {}
        if (pageExports && pageExports.getters && typeof pageExports.getters === 'object') {
          for (const [k, v] of Object.entries(pageExports.getters)) {
            if (typeof v === 'function') {
              gettersSource[k] = v.toString()
            }
          }
        }
        const styleSource = {}
        if (pageExports && pageExports.style && typeof pageExports.style === 'object') {
          for (const [k, v] of Object.entries(pageExports.style)) {
            styleSource[k] = typeof v === 'function' ? v.toString() : v
          }
        }

        let serializedPageClient = null
        if (!isFallbackRender && pageExports && pageExports.client) {
          const pageClientSource = pageClientTransform
            ? pageClientTransform.code
            : normalizeFunction(pageExports.client)
          serializedPageClient = extractScriptStylesheets(pageClientSource, {
            filePath: pageItem.path?.pathname,
            allowAllFunctions: true
          }).code
        }
        pageConfigObj = {
          state: normalizeObjectFunctions(pageStateSnapshot, astTransformer),
          route: routeObj,
          getters: gettersSource,
          style: styleSource,
          client: serializedPageClient,
          tokens: isFallbackRender ? {} : pageTokenTemplates
        }
      }

      const scriptContent = generateClientRuntime({
        base,
        sharedChunkPath: scriptResult.manifest['coralite-runtime'],
        localeChunkPath,
        declarativeTags: Array.from(declarativeTags),
        hydrationData: serialize(hydrationData),
        routeData: routeObj ? serialize(routeObj) : 'undefined',
        viewTransitions: Boolean(normalizedOptions.viewTransitions),
        pageConfig: pageConfigObj ? serialize(pageConfigObj) : 'null',
        mode: normalizedOptions.mode,
        reconcile: normalizedOptions.reconcile,
        listStrategy: normalizedOptions.listStrategy,
        instanceCounters: serialize(mappedSessionObject.instanceCounters || {}),
        inlinedStyles: serialize(inlinedStyles),
        preserveTestId: Boolean(normalizedOptions.preserveTestId || process.env.CORALITE_PRESERVE_TESTID === 'true')
      })

      if (isExternalScripts) {
        const fullScriptHash = hash(scriptContent)
        const shortScriptHash = fullScriptHash.slice(0, 8)
        /** @type {any} */
        const fixturesOpt = normalizedOptions.fixtures
        const baseDir = (fixturesOpt?.pages && (targetOutPath || pageItem.path.pathname).startsWith(fixturesOpt.pages))
          ? fixturesOpt.pages
          : normalizedOptions.path.pages
        const relativePagePath = relative(baseDir, targetOutPath || pageItem.path.pathname)
        const pageStem = relativePagePath.replace(/\.html$/, '').replace(/[\/\\]/g, '-') || 'index'
        const relPath = `pages/${pageStem}-${shortScriptHash}.js`
        const fullPath = `assets/js/${relPath}`
        pageScriptPath = fullPath
        pageScriptHash = fullScriptHash
        outputFiles[fullPath] = {
          path: fullPath,
          hashedPath: relPath,
          text: scriptContent
        }
        if (app.trackOutputFile) {
          app.trackOutputFile(join(normalizedOptions.output || '', fullPath))
        }

        const scriptAttribs = {
          type: 'module',
          src: `${base}${fullPath}`
        }
        if (nonce) {
          scriptAttribs.nonce = nonce
        }

        const scriptElement = createCoraliteElement({
          type: 'tag',
          name: 'script',
          parent: bodyElement,
          attribs: scriptAttribs,
          children: []
        })
        bodyElement.children.push(scriptElement)

        if (isCspActive && !nonce && scriptContent && cspConfig.noInline !== true) {
          scriptHashes.push(calculateHash(scriptContent, hashAlgo))
        }
      } else {
        const scriptAttribs = { type: 'module' }
        if (nonce) {
          scriptAttribs.nonce = nonce
        }

        const scriptElement = createCoraliteElement({
          type: 'tag',
          name: 'script',
          parent: bodyElement,
          attribs: scriptAttribs,
          children: []
        })

        scriptElement.children.push(createCoraliteTextNode({
          type: 'text',
          data: scriptContent,
          parent: scriptElement
        }))
        bodyElement.children.push(scriptElement)

        if (isCspActive && !nonce && scriptContent && cspConfig.noInline !== true) {
          scriptHashes.push(calculateHash(scriptContent, hashAlgo))
        }
      }
    } else {
      const { element: readyElement2, content: readyContent2 } = injectReadinessScript(mappedComponent.root, headElement, false, normalizedOptions.mode, {
        nonce,
        external: isExternalScripts
      })
      const externalizeReadiness2 = isNoInline && (normalizedOptions.mode === 'development' || normalizedOptions.mode === 'testing')
      const readinessExternalized2 = externalizeReadiness2 && externalizeReadinessScript({
        readyElement: readyElement2,
        readyContent: readyContent2,
        headElement,
        root: mappedComponent.root,
        nonce,
        base,
        outputFiles,
        output: normalizedOptions.output || '',
        trackOutputFile: app.trackOutputFile ? app.trackOutputFile.bind(app) : undefined
      })
      if (isCspActive && !nonce && readyContent2 && !readinessExternalized2) {
        scriptHashes.push(calculateHash(readyContent2, hashAlgo))
      }
    }

    removeElements(mappedComponent.skipRenderElements, true)

    let cspResult = null
    if (isCspActive) {
      const mergedDirectives = {
        ...(cspConfig.directives || {}),
        ...(pageCspDirectives || {})
      }

      if (isNoInline) {
        const violations = findNoInlineScriptViolations(mergedDirectives)
        if (violations.length > 0) {
          handleError({
            level: 'ERR',
            message: 'CSP script directive contains sources that are not permitted when csp.noInline is enabled: ' +
              violations.map(violation => `"${violation.directive}" ${violation.source}`).join(', ') + '.',
            filePath: pageItem.path?.pathname
          })
        }
      }
      const formattedHeader = formatCSPDirectives(mergedDirectives, {
        scriptHashes,
        styleHashes,
        nonce,
        noInline: cspConfig.noInline === true
      })
      if (cspConfig.injectMeta || pageCspMeta) {
        const metaCspContent = formatCSPDirectives(mergedDirectives, {
          scriptHashes,
          styleHashes,
          nonce,
          forMeta: true,
          noInline: cspConfig.noInline === true
        })
        injectCSPMeta(mappedComponent.root, headElement, metaCspContent, cspConfig.reportOnly)
      }

      /** @type {'nonce' | 'external' | 'hash'} */
      let cspMode = 'hash'
      if (isNoInline) {
        cspMode = 'external'
      } else if (nonce) {
        cspMode = 'nonce'
      } else if (isExternalScripts) {
        cspMode = 'external'
      }

      cspResult = {
        mode: cspMode,
        nonce: nonce || null,
        scriptHashes: (nonce || isNoInline) ? [] : scriptHashes,
        styleHashes: (nonce || isExternalStyles) ? [] : styleHashes,
        header: formattedHeader,
        directives: mergedDirectives
      }
    }

    const rawHTML = transformNode(mappedComponent.root)

    // Strict inline-code probe (no-inline mode safety).
    // Walks the AST so comments and non-executable script blocks are not flagged,
    // and every URL-bearing attribute is inspected.
    const inlineFindings = collectInlineFindings(mappedComponent.root)

    if (inlineFindings.length > 0 && cspConfig.noInline === true) {
      handleError({
        level: 'ERR',
        code: 'CORALITE-E108',
        message: `Inline code cannot be emitted when csp.noInline is enabled: ${inlineFindings.join(', ')}.`,
        filePath: pageItem.path?.pathname
      })
    }

    const outPathname = targetOutPath || mappedComponent.path.pathname
    const outDirname = dirname(outPathname)
    const outFilename = basename(outPathname)

    /** @type {CoraliteBuildResult} */
    const result = {
      type: 'page',
      path: {
        ...mappedComponent.path,
        pathname: outPathname,
        dirname: outDirname,
        filename: outFilename
      },
      sourcePath: pageItem.path?.pathname || pageItem.file?.pathname || mappedComponent.path?.pathname,
      content: rawHTML,
      duration: performance.now() - startTime,
      session: mappedSessionObject,
      route: routeObj
    }

    if (pageCacheKey !== null) {
      result.cacheKey = pageCacheKey
    }

    if (runtimeChunkPath !== null) {
      result.runtimeChunk = runtimeChunkPath
    } else {
      result.runtimeChunk = null
    }

    if (localeChunkPath) {
      result.localeChunk = localeChunkPath
    }

    if (pageScriptPath) {
      result.pageScript = pageScriptPath
      result.pageScriptHash = pageScriptHash
    }

    if (pageStylePath) {
      result.pageStyle = pageStylePath
      result.pageStyleHash = pageStyleHash
    }

    if (Object.keys(componentHashes).length > 0) {
      result.componentHashes = componentHashes
    }

    if (pageInjectedAssetHashes.length > 0) {
      result.injectedAssets = pageInjectedAssetHashes
    }

    if (cspResult) {
      result.csp = cspResult
      mappedSessionObject.csp = cspResult
    }

    if (isProduction) {
      mappedComponent.root = null
      mappedComponent.customElements = null
      mappedComponent.tempElements = null
      mappedComponent.skipRenderElements = null
      delete pageItem.content
    }

    return result
  }

  /**
   * Adds a page or a collection item to the current render queue.
   *
   * @param {string | CoraliteCollectionItem | { pathname: string, content: string, cacheKey?: string, revision?: string | number, volatile?: boolean }} value - The ID of the page or the collection item to add.
   * @param {string} buildId - The unique identifier for the current build session.
   * @throws {Error} If the buildId is missing or invalid, or if the page ID is not found.
   * @returns {Promise<void>}
   */
  const addRenderQueue = async (value, buildId) => {
    if (!buildId) {
      throw new CoraliteError('addRenderQueue requires a buildId')
    }
    if (sealedQueues.has(buildId)) {
      console.warn(`Attempted to add to sealed queue for build "${buildId}". All virtual pages must be added in onBeforeBuild.`)
      return
    }
    const queue = renderQueues.get(buildId)
    if (!queue) {
      throw new CoraliteError(`addRenderQueue - buildId not found: "${buildId}"`)
    }

    let item
    if (typeof value === 'string') {
      item = app.pages.getItem(value)
      if (!item) {
        throw new CoraliteError(`addRenderQueue - unexpected page ID: "${value}"`)
      }
    } else if (isCoraliteCollectionItem(value)) {
      item = await app.pages.setItem(value)
    } else if (value && typeof value === 'object' && 'pathname' in value) {
      const pathname = value.pathname
      let cacheKey
      if (value.cacheKey !== undefined) {
        cacheKey = value.cacheKey
      } else if (value.revision !== undefined) {
        cacheKey = String(value.revision)
      }
      /** @type {HTMLData} */
      const itemData = {
        type: 'page',
        content: value.content,
        virtual: true,
        cacheKey,
        revision: value.revision,
        volatile: value.volatile,
        path: {
          pathname,
          filename: join(pathname),
          dirname: dirname(pathname)
        }
      }

      // Set content again to ensure it's not deleted if it matches collection's onSet/onUpdate criteria
      item = await app.pages.setItem({
        ...itemData,
        content: value.content
      })

      // Force properties directly on the item that resolvePageQueue might return
      item.content = value.content
      item.virtual = true
      item.cacheKey = cacheKey
      item.revision = value.revision
      item.volatile = value.volatile

      // Also ensure the collection item itself has these
      const collectionItem = app.pages.getItem(pathname)
      if (collectionItem) {
        collectionItem.content = value.content
        collectionItem.virtual = true
        collectionItem.cacheKey = cacheKey
        collectionItem.revision = value.revision
        collectionItem.volatile = value.volatile
      }
    }

    if (item && !queue.includes(item)) {
      queue.push(item)
    }
  }

  /**
   * Compiles and renders specified pages.
   *
   * @param {string | string[] | CoraliteBuildCallback} [pathOrOptions] - The path(s) to build, or a callback if no path is provided.
   * @param {CoraliteBuildOptions | CoraliteBuildCallback} [optionsOrCallback] - Build options or a callback.
   * @param {CoraliteBuildCallback} [callback] - Optional callback executed for each rendered page.
   * @returns {Promise<CoraliteBuildResult[]>} A promise resolving to an array of build results.
   */
  const build = async (pathOrOptions, optionsOrCallback, callback) => {
    const startTime = performance.now()
    const buildId = randomUUID()
    let buildPath = pathOrOptions
    let buildOptions
    let buildCallback = callback

    if (typeof pathOrOptions === 'function') {
      buildPath = null
      buildCallback = pathOrOptions
    } else if (typeof optionsOrCallback === 'function') {
      buildCallback = optionsOrCallback
    } else {
      buildOptions = optionsOrCallback
    }

    if (!buildOptions) {
      buildOptions = {}
    }

    if (activeBuilds === 0) {
      for (const key in outputFiles) {
        delete outputFiles[key]
      }
    }
    activeBuilds++

    const isIncremental = buildOptions.incremental ?? normalizedOptions.incremental ?? true

    // Phase 0: Manifest Loading
    const projectRoot = app.options.projectRoot || process.cwd()
    const cacheDir = normalizedOptions.cacheDir || join(projectRoot, '.coralite')
    const manifestStore = createManifestStore({
      cacheDir,
      shards: normalizedOptions.manifestShards,
      onWarn: message => handleError({
        level: 'WARN',
        message
      })
    })
    const manifest = await manifestStore.load()

    // Phase 1: Discovery & Pre-Render Staging
    const componentBuildInfo = {
      completed: 0,
      skipped: 0,
      details: []
    }

    if (normalizedOptions.mode === 'production' || normalizedOptions.mode === 'testing') {
      globalScriptResult = await scriptManager.compileComponents(normalizedOptions.mode)

      Object.assign(outputFiles, globalScriptResult.outputFiles)
      globalScriptResult.localeChunks = emitLocaleChunks(globalScriptResult, outputFiles, filePath => {
        if (app.trackOutputFile) {
          app.trackOutputFile(join(normalizedOptions.output || '', filePath))
        }
      })

      if (globalScriptResult.manifest) {
        outputFiles['manifest.js'] = createManifestOutputFile(globalScriptResult.manifest, globalScriptResult.stylesheetManifest)

        const newComponentManifest = globalScriptResult.manifest
        const oldComponentManifest = manifest.components

        for (const [id, value] of Object.entries(newComponentManifest)) {
          if (id === 'coralite-runtime') {
            continue
          }

          const isNew = !oldComponentManifest[id]
          const hasChanged = !isNew && (
            value.js !== oldComponentManifest[id].js ||
            value.css !== oldComponentManifest[id].css
          )

          if (!isIncremental || isNew || hasChanged) {
            componentBuildInfo.completed++
            let reason = 'Source changed'

            if (!isIncremental) {
              reason = 'Incremental disabled'
            } else if (isNew) {
              reason = 'New component'
            }

            componentBuildInfo.details.push({
              id,
              status: 'built',
              reason
            })
          } else {
            componentBuildInfo.skipped++
            componentBuildInfo.details.push({
              id,
              status: 'skipped'
            })
          }
        }

        if (typeof buildOptions.onComponentBuild === 'function') {
          await buildOptions.onComponentBuild(componentBuildInfo)
        } else if (typeof normalizedOptions.onComponentBuild === 'function') {
          await normalizedOptions.onComponentBuild(componentBuildInfo)
        }
      }
    } else if (normalizedOptions.mode === 'development') {
      // Atomic site-wide rebuild for development
      if (!siteWideBundlePromise) {
        const bundlePromise = (async () => {
          /** @type {any} */
          const result = await scriptManager.compileComponents(normalizedOptions.mode)

          // Only update if this is still the active build session
          if (siteWideBundlePromise === bundlePromise) {
            globalScriptResult = result
            // Clear old output files but keep newest
            for (const key in outputFiles) {
              delete outputFiles[key]
            }
            Object.assign(outputFiles, result.outputFiles)
            result.localeChunks = emitLocaleChunks(result, outputFiles, filePath => {
              if (app.trackOutputFile) {
                app.trackOutputFile(join(normalizedOptions.output || '', filePath))
              }
            })

            if (result.manifest) {
              outputFiles['manifest.js'] = createManifestOutputFile(result.manifest, result.stylesheetManifest)
            }
          }
          return result
        })()
        siteWideBundlePromise = bundlePromise
      }
      await siteWideBundlePromise
      if (globalScriptResult?.outputFiles) {
        Object.assign(outputFiles, globalScriptResult.outputFiles)
        if (globalScriptResult.manifest && !outputFiles['manifest.js']) {
          outputFiles['manifest.js'] = createManifestOutputFile(globalScriptResult.manifest, globalScriptResult.stylesheetManifest)
        }
      }
    }

    if (buildPath) {
      const paths = Array.isArray(buildPath) ? buildPath : [buildPath]
      for (const p of paths) {
        if (typeof p === 'string') {
          /** @type {any} */
          const fixturesOpt = app.options.fixtures
          let fixturePages = null
          if (typeof fixturesOpt === 'object' && fixturesOpt !== null) {
            fixturePages = fixturesOpt.pages
          } else if (typeof fixturesOpt === 'string') {
            fixturePages = fixturesOpt
          }
          const isFixture = app.fixtures && (app.fixtures.getItem(p) || (fixturePages && p.startsWith(fixturePages)))
          if (isFixture) {
            if (!app.fixtures.getItem(p)) {
              try {
                await app.fixtures.setItem(p)
              } catch (_err) {
              }
            }
          } else if (!app.pages.getItem(p)) {
            try {
              await app.pages.setItem(p)
            } catch (_err) {
            }
          }
        }
      }
    }

    renderQueues.set(buildId, [])

    let mappedBeforeBuild
    try {
      mappedBeforeBuild = await hooks.trigger('onBeforeBuild', {
        app,
        buildId,
        options: buildOptions,
        addRenderQueue: (value) => addRenderQueue(value, buildId)
      })
    } catch (errorHook) {
      const error = errorHook instanceof CoraliteError
        ? errorHook
        : new CoraliteError(`Error in onBeforeBuild hook: ${errorHook.message}`, { cause: errorHook })
      handleError({
        level: 'ERR',
        message: error.message,
        error
      })
      throw error
    }

    buildOptions = mappedBeforeBuild.options || buildOptions

    if (Array.isArray(app.options.plugins)) {
      for (const plugin of app.options.plugins) {
        if (plugin && (plugin.client || plugin._clientConfigStaging)) {
          const frozenConfig = validateLateBoundClientConfig(
            plugin._normalizedSchemas,
            plugin._clientConfigStaging || {}
          )
          if (plugin.client) {
            plugin.client.config = frozenConfig
          }
        }
      }
    }

    // @ts-ignore
    const targetCollection = (app.fixtures && buildPath && (app.fixtures.getItem(buildPath) || app.fixtures.getListByPath(buildPath)))
      ? app.fixtures
      : app.pages
    // @ts-ignore
    const resolvedQueue = resolvePageQueue(targetCollection, buildPath)
    const queue = renderQueues.get(buildId)

    if (buildPath) {
      const targetPathnames = new Set(resolvedQueue.map(item => item.path.pathname))
      const filtered = queue.filter(item => targetPathnames.has(item.path.pathname))

      queue.length = 0
      queue.push(...filtered)
    }

    const queueSet = new Set(queue)
    for (let i = 0; i < resolvedQueue.length; i++) {
      const item = resolvedQueue[i]
      if (!queueSet.has(item)) {
        queueSet.add(item)
        queue.push(item)
      }
    }

    // Seal the queue
    sealedQueues.add(buildId)

    // Phase 2: ISR & Manifest Invalidation
    // Restore directPageComponents from manifest
    const physicalEntries = Object.entries(manifest.physical || {})
    const virtualEntries = Object.entries(manifest.virtual || {})
    if (physicalEntries.length > 0 || virtualEntries.length > 0) {
      for (const [path, metadata] of physicalEntries) {
        if (metadata.dependencies) {
          app._dependencyGraph.directPageComponents[path] = metadata.dependencies
        }
      }
      for (const [path, metadata] of virtualEntries) {
        if (metadata.dependencies) {
          app._dependencyGraph.directPageComponents[path] = metadata.dependencies
        }
      }
      app._refreshDependencyGraph()
    }

    const mocksStr = app.options.testing?.mocks ? serialize(app.options.testing.mocks) : ''
    const mocksHash = hash(mocksStr)
    const mocksChanged = manifest.testingMocksHash !== mocksHash

    const pagesToRender = []
    const skippedPages = []
    const newManifest = {
      version: MANIFEST_VERSION,
      physical: {},
      virtual: {},
      dependencies: {},
      components: {},
      testingMocksHash: mocksHash,
      routes: buildRouteTable(app.pages)
    }
    validateRouteTable(newManifest.routes, app.pages)

    // Check components first for dependency cascading
    const componentChanges = new Map()
    const allComponents = app.components.list
    let anyComponentChanged = false

    const componentCheckResults = await Promise.all(allComponents.map(async (component) => {
      if (component.virtual) {
        if (!newManifest.virtual) {
          newManifest.virtual = {}
        }
        newManifest.virtual[component.path.pathname] = { cacheKey: component.cacheKey }
        return {
          component,
          isStale: !component.result
        }
      }
      const prevMeta = manifest.physical[component.path.pathname]
      const { changed, metadata } = await checkFileChange(component.path.pathname, prevMeta)
      newManifest.physical[component.path.pathname] = metadata
      const isStale = (prevMeta && changed) || !component.result
      return {
        component,
        isStale
      }
    }))

    for (const { component, isStale } of componentCheckResults) {
      if (isStale) {
        if (component.result) {
          componentChanges.set(component.result.id, true)
        }
        anyComponentChanged = true
        // Force re-parse
        await app.components.updateItem(component.path.pathname)
        if (component.result) {
          componentChanges.set(component.result.id, true)
        }
      }
    }

    if (anyComponentChanged) {
      app._refreshDependencyGraph()
      prepareAllComponentOps(app)
    }

    const pageCustomElements = {
      ...manifest.dependencies,
      ...app._dependencyGraph.pageCustomElements
    }

    const outputDir = normalizedOptions.output || join(normalizedOptions.projectRoot || process.cwd(), 'dist')

    const checkPageAssetsAndManifest = async (existingPageMeta, localeChunkPath = null) => {
      if (!existingPageMeta) {
        return false
      }

      // Migration check: runtimeChunk missing on older manifests
      if (existingPageMeta.runtimeChunk === undefined) {
        return true
      }

      // Runtime chunk comparison & disk check for pages with client scripts
      if (existingPageMeta.runtimeChunk !== null) {
        const currentRuntimeChunk = globalScriptResult?.manifest?.['coralite-runtime'] || null
        if (existingPageMeta.runtimeChunk !== currentRuntimeChunk) {
          return true
        }
        if (normalizedOptions.output && existingPageMeta.runtimeChunk) {
          const runtimeDiskPath = join(outputDir, 'assets/js', existingPageMeta.runtimeChunk)
          try {
            await access(runtimeDiskPath)
          } catch {
            return true
          }
        }
      }

      // Locale config chunk check
      if ((existingPageMeta.localeChunk ?? null) !== localeChunkPath) {
        return true
      }
      if (localeChunkPath && normalizedOptions.output) {
        try {
          await access(join(outputDir, 'assets/js', localeChunkPath))
        } catch {
          return true
        }
      }

      // Component hashes check
      if (existingPageMeta.componentHashes) {
        const currentManifest = globalScriptResult?.manifest || {}
        for (const [tag, storedHashes] of Object.entries(existingPageMeta.componentHashes)) {
          const currentHashes = currentManifest[tag]
          if (!currentHashes) {
            return true
          }
          if (currentHashes.js !== storedHashes.js || currentHashes.css !== storedHashes.css) {
            return true
          }
        }
      }

      // Page script check
      if (existingPageMeta.pageScript && normalizedOptions.output) {
        const diskPath = join(outputDir, existingPageMeta.pageScript)
        try {
          const fileContent = await readFile(diskPath)
          if (existingPageMeta.pageScriptHash && hash(fileContent) !== existingPageMeta.pageScriptHash) {
            return true
          }
        } catch {
          return true
        }
      }

      // Page style check
      if (existingPageMeta.pageStyle && normalizedOptions.output) {
        const diskPath = join(outputDir, existingPageMeta.pageStyle)
        try {
          const fileContent = await readFile(diskPath)
          if (existingPageMeta.pageStyleHash && hash(fileContent) !== existingPageMeta.pageStyleHash) {
            return true
          }
        } catch {
          return true
        }
      }

      // Injected assets check
      if (existingPageMeta.injectedAssets && normalizedOptions.output) {
        for (const assetRef of existingPageMeta.injectedAssets) {
          const fullDiskPath = join(outputDir, assetRef.dest)
          try {
            const fileContent = await readFile(fullDiskPath)
            if (hash(fileContent) !== assetRef.hash) {
              return true
            }
          } catch {
            return true
          }
        }
      }

      return false
    }

    const pageMetaForwardKeys = [
      'runtimeChunk',
      'localeChunk',
      'pageScript',
      'pageScriptHash',
      'pageStyle',
      'pageStyleHash',
      'componentHashes',
      'injectedAssets',
      'dependencies'
    ]

    const carryForwardPageMeta = (targetMeta, existingMeta) => {
      if (!targetMeta || !existingMeta) {
        return
      }

      for (const key of pageMetaForwardKeys) {
        if (existingMeta[key] !== undefined) {
          targetMeta[key] = existingMeta[key]
        }
      }

      if (existingMeta.localeChunk && app.trackOutputFile) {
        app.trackOutputFile(join(outputDir, 'assets/js', existingMeta.localeChunk))
      }
      if (existingMeta.pageScript && app.trackOutputFile) {
        app.trackOutputFile(join(outputDir, existingMeta.pageScript))
      }
      if (existingMeta.pageStyle && app.trackOutputFile) {
        app.trackOutputFile(join(outputDir, existingMeta.pageStyle))
      }
      if (existingMeta.injectedAssets && app.trackOutputFile) {
        for (const assetRef of existingMeta.injectedAssets) {
          app.trackOutputFile(join(outputDir, assetRef.dest))
        }
      }
    }

    const failedPages = []
    const renderTasks = []
    const requestedDynamicPaths = Array.isArray(buildOptions?.dynamicPaths) ? buildOptions.dynamicPaths : null
    const requestedDynamicKeys = requestedDynamicPaths
      ? new Set(requestedDynamicPaths.map(routeParamsKey))
      : null
    for (const pageItem of queue) {
      const pageObj = pageItem.result?.page || pageItem.value?.page || pageItem.page || pageItem
      const routePattern = pageObj?.routePattern || '/'
      const routeParams = Array.isArray(pageObj?.routeParams) ? pageObj.routeParams : []
      const routeSegments = Array.isArray(pageObj?.routeSegments) ? pageObj.routeSegments : []
      const enumeratedPaths = Array.isArray(pageObj?.enumeratedPaths) ? pageObj.enumeratedPaths : []

      const isDynamic = routeParams.length > 0 || routeSegments.some(s => s.type === 'param' || s.type === 'catchall')

      if (pageObj?.failed) {
        /** @type {CoraliteBuildResult} */
        const failedResult = {
          type: 'page',
          // @ts-ignore
          path: pageItem.path,
          sourcePath: pageItem.path?.pathname || pageItem.file?.pathname,
          route: {
            path: pageObj?.url?.pathname || routePattern || '/',
            pattern: routePattern,
            params: {},
            dynamic: isDynamic
          },
          status: 'failed',
          error: pageObj.error || new CoraliteError(`Page collection failed for "${pageItem.path?.pathname}"`)
        }
        failedPages.push(failedResult)
        continue
      }

      if (isDynamic) {
        if (enumeratedPaths.length === 0) {
          continue
        }
        const selectedPaths = requestedDynamicKeys
          ? enumeratedPaths.filter(paramObj => requestedDynamicKeys.has(routeParamsKey(paramObj)))
          : enumeratedPaths
        if (selectedPaths.length === 0) {
          continue
        }
        const patternEntry = {
          pattern: routePattern,
          params: routeParams,
          segments: routeSegments
        }
        const pagesRoot = normalizedOptions.path.pages
        const pathTasks = selectedPaths.map(paramObj => {
          const concretePath = buildConcreteUrl(patternEntry, paramObj)
          const { routePath, targetOutPath } = computeRouteAndOutputPath(concretePath, normalizedOptions.cleanUrls, pagesRoot)
          const targetRoute = {
            path: routePath,
            pattern: routePattern,
            params: paramObj,
            dynamic: true
          }
          return {
            pageItem,
            paramObj,
            concretePath: routePath,
            targetOutPath,
            targetRoute
          }
        })
        pathTasks.sort((a, b) => a.concretePath.localeCompare(b.concretePath))
        renderTasks.push(...pathTasks)
      } else {
        const pagesRoot = normalizedOptions.path.pages
        const staticPattern = pageObj?.routePattern || pageObj?.url?.pathname || '/'
        const { routePath, targetOutPath } = computeRouteAndOutputPath(staticPattern, normalizedOptions.cleanUrls, pagesRoot, pageObj?.is404)
        const targetRoute = {
          path: routePath,
          pattern: pageObj?.route?.pattern || staticPattern,
          params: {},
          dynamic: false
        }
        renderTasks.push({
          pageItem,
          paramObj: {},
          concretePath: routePath,
          targetOutPath,
          targetRoute
        })
      }
    }

    const outPathToTaskMap = new Map()
    for (const task of renderTasks) {
      if (outPathToTaskMap.has(task.targetOutPath)) {
        const existingTask = outPathToTaskMap.get(task.targetOutPath)
        const existingPagePath = existingTask.pageItem.path?.pathname || existingTask.pageItem.file?.pathname || ''
        const currentPagePath = task.pageItem.path?.pathname || task.pageItem.file?.pathname || ''
        if (existingPagePath !== currentPagePath) {
          throw new CoraliteBuildError(
            `Output path collision detected: pages "${existingPagePath}" and "${currentPagePath}" both produce output path "${task.targetOutPath}".`
          )
        }
      } else {
        outPathToTaskMap.set(task.targetOutPath, task)
      }
    }

    const tasksToRender = []
    const pagesAffectedByComponents = new Set()
    if (componentChanges.size > 0) {
      for (const id of componentChanges.keys()) {
        const pages = pageCustomElements[id]
        if (pages instanceof Set) {
          for (const p of pages) {
            pagesAffectedByComponents.add(p)
          }
        } else if (Array.isArray(pages)) {
          for (let i = 0; i < pages.length; i++) {
            pagesAffectedByComponents.add(pages[i])
          }
        }
      }
    }
    const failedManifestSet = Array.isArray(manifest.failed) ? new Set(manifest.failed) : null

    const physicalFileMetaMap = new Map()
    const ioLimit = pLimit(Math.min(availableParallelism() * 2, 16))
    const physicalCheckPromises = []
    for (let i = 0; i < renderTasks.length; i++) {
      const task = renderTasks[i]
      if (!task.pageItem.virtual) {
        const pathname = task.pageItem.path.pathname
        if (!physicalFileMetaMap.has(pathname)) {
          const samplePrevMeta = manifest.physical ? manifest.physical[task.targetOutPath] : undefined
          physicalFileMetaMap.set(pathname, null)
          physicalCheckPromises.push(
            ioLimit(async () => {
              const res = await checkFileChange(pathname, samplePrevMeta)
              physicalFileMetaMap.set(pathname, res.metadata)
            })
          )
        }
      }
    }
    if (physicalCheckPromises.length > 0) {
      await Promise.all(physicalCheckPromises)
    }

    for (const task of renderTasks) {
      const { pageItem, targetOutPath, targetRoute } = task
      const wasFailedInManifest = failedManifestSet !== null && failedManifestSet.has(targetOutPath)
      let shouldRebuild = mocksChanged
        || !isIncremental
        || pagesAffectedByComponents.has(pageItem.path.pathname)
        || wasFailedInManifest

      const existingMeta = pageItem.virtual
        ? manifest.virtual?.[targetOutPath] || null
        : manifest.physical?.[targetOutPath] || null

      if (!shouldRebuild && existingMeta && normalizedOptions.output && (normalizedOptions.mode === 'production' || normalizedOptions.mode === 'testing')) {
        /** @type {any} */
        const fixturesOpt = normalizedOptions.fixtures
        const basePages = (fixturesOpt?.pages && targetOutPath.startsWith(fixturesOpt.pages))
          ? fixturesOpt.pages
          : normalizedOptions.path.pages
        const relativeDir = relative(basePages, dirname(targetOutPath))
        const outFile = join(normalizedOptions.output, relativeDir, basename(targetOutPath))
        try {
          await access(outFile)
        } catch {
          shouldRebuild = true
        }
      }

      if (pageItem.virtual) {
        const existingVirtualMeta = existingMeta
        if (!shouldRebuild) {
          shouldRebuild = await checkPageAssetsAndManifest(existingVirtualMeta, resolveLocaleChunk(targetRoute, globalScriptResult?.localeChunks, normalizedOptions.i18n?.defaultLocale))
        }

        const shouldRebuildVirtual = !isIncremental || shouldRebuild || pageItem.volatile || !existingVirtualMeta || String(existingVirtualMeta.cacheKey) !== String(pageItem.cacheKey) || normalizedOptions.mode === 'development'

        if (!newManifest.virtual) {
          newManifest.virtual = {}
        }
        newManifest.virtual[targetOutPath] = { cacheKey: pageItem.cacheKey }

        if (!shouldRebuildVirtual) {
          /** @type {CoraliteBuildResult} */
          const skippedResult = {
            type: 'page',
            // @ts-ignore
            path: {
              ...pageItem.path,
              pathname: targetOutPath,
              dirname: dirname(targetOutPath),
              filename: basename(targetOutPath),
              pages: normalizedOptions.path.pages,
              components: normalizedOptions.path.components
            },
            sourcePath: pageItem.path?.pathname || pageItem.file?.pathname,
            route: targetRoute,
            status: 'skipped'
          }

          skippedPages.push(skippedResult)
          carryForwardPageMeta(newManifest.virtual[targetOutPath], existingVirtualMeta)
        } else {
          tasksToRender.push(task)
        }
      } else {
        const fileMeta = physicalFileMetaMap.get(pageItem.path.pathname)
        const existingPageMeta = manifest.physical ? manifest.physical[targetOutPath] : undefined
        const changed = !existingPageMeta || existingPageMeta.hash !== fileMeta.hash
        newManifest.physical[targetOutPath] = {
          mtime: fileMeta.mtime,
          size: fileMeta.size,
          hash: fileMeta.hash
        }

        if (!shouldRebuild) {
          shouldRebuild = await checkPageAssetsAndManifest(existingPageMeta, resolveLocaleChunk(targetRoute, globalScriptResult?.localeChunks, normalizedOptions.i18n?.defaultLocale))
        }

        const pageExports = pageItem.result?.page?.exports || pageItem.value?.page?.exports || pageItem.page?.exports || null
        const hasSkipPredicate = Boolean(pageExports && typeof pageExports.shouldSkipRender === 'function')
        const cacheEligible = Boolean(targetRoute?.dynamic
          || (pageExports && (typeof pageExports.contentKey === 'function'
            || typeof pageExports.cacheKey === 'function'
            || hasSkipPredicate)))
        const missingCacheKey = cacheEligible && Boolean(existingPageMeta) && existingPageMeta.cacheKey === undefined

        if (!isIncremental || changed || shouldRebuild || normalizedOptions.mode === 'development' || missingCacheKey) {
          tasksToRender.push(task)
        } else if (hasSkipPredicate && existingPageMeta) {
          let skip = false
          try {
            skip = await shouldSkipPage({
              pageExports,
              route: targetRoute,
              page: pageItem.result?.page || pageItem.page || null,
              previousContentKey: existingPageMeta.cacheKey
            })
          } catch (error) {
            handleError({
              level: 'WARN',
              message: `[Page Skip Check Failed] ${targetOutPath}: ${error.message}`,
              error,
              pagePath: targetOutPath
            })
          }

          if (skip) {
            /** @type {CoraliteBuildResult} */
            const skippedResult = {
              type: 'page',
              // @ts-ignore
              path: {
                ...pageItem.path,
                pathname: targetOutPath,
                dirname: dirname(targetOutPath),
                filename: basename(targetOutPath),
                pages: normalizedOptions.path.pages,
                components: normalizedOptions.path.components
              },
              sourcePath: pageItem.path?.pathname || pageItem.file?.pathname,
              route: targetRoute,
              status: 'skipped',
              cacheKey: existingPageMeta.cacheKey
            }
            newManifest.physical[targetOutPath].cacheKey = existingPageMeta.cacheKey
            carryForwardPageMeta(newManifest.physical[targetOutPath], existingPageMeta)
            skippedPages.push(skippedResult)
          } else {
            task.incrementalCache = { existingMeta: existingPageMeta }
            tasksToRender.push(task)
          }
        } else if (cacheEligible && existingPageMeta) {
          task.incrementalCache = { existingMeta: existingPageMeta }
          tasksToRender.push(task)
        } else {
          /** @type {CoraliteBuildResult} */
          const skippedResult = {
            type: 'page',
            // @ts-ignore
            path: {
              ...pageItem.path,
              pathname: targetOutPath,
              dirname: dirname(targetOutPath),
              filename: basename(targetOutPath),
              pages: normalizedOptions.path.pages,
              components: normalizedOptions.path.components
            },
            sourcePath: pageItem.path?.pathname || pageItem.file?.pathname,
            route: targetRoute,
            status: 'skipped'
          }

          carryForwardPageMeta(newManifest.physical[targetOutPath], existingPageMeta)
          skippedPages.push(skippedResult)
        }
      }
    }

    // Update dependency graph in manifest
    const { pageCustomElements: livePageCustomElements, directPageComponents: liveDirectPageComponents } = app._dependencyGraph

    for (const [id, pages] of Object.entries(livePageCustomElements)) {
      newManifest.dependencies[id] = Array.from(pages)
    }

    // Attach direct dependencies to page entries in newManifest
    for (const [path, deps] of Object.entries(liveDirectPageComponents)) {
      if (newManifest.physical[path]) {
        newManifest.physical[path].dependencies = deps
      } else if (newManifest.virtual[path]) {
        newManifest.virtual[path].dependencies = deps
      }
    }

    // Carry over old dependencies if not overwritten
    for (const [id, pages] of Object.entries(manifest.dependencies || {})) {
      if (!newManifest.dependencies[id]) {
        newManifest.dependencies[id] = pages
      }
    }

    const externalSignal = buildOptions?.signal
    const internalAbortController = new AbortController()

    if (externalSignal?.aborted) {
      internalAbortController.abort(externalSignal.reason)
    }

    let externalAbortHandler = null
    if (externalSignal) {
      externalAbortHandler = () => {
        internalAbortController.abort(externalSignal.reason)
      }
      externalSignal.addEventListener('abort', externalAbortHandler, { once: true })
    }

    const combinedSignal = typeof AbortSignal.any === 'function' && externalSignal
      ? AbortSignal.any([externalSignal, internalAbortController.signal])
      : internalAbortController.signal

    let maxConcurrent = Math.min(availableParallelism(), 8)
    if (typeof buildOptions?.maxConcurrent === 'number' && buildOptions.maxConcurrent > 0) {
      maxConcurrent = Math.floor(buildOptions.maxConcurrent)
    } else if (typeof normalizedOptions?.concurrency === 'number' && normalizedOptions.concurrency > 0) {
      maxConcurrent = Math.floor(normalizedOptions.concurrency)
    }

    const limit = pLimit(maxConcurrent)
    const variables = buildOptions?.variables
    const results = new Array(tasksToRender.length)
    let allWorkerTasks = null
    let buildError = null

    try {
      // Phase 3: The Render Engine
      if (combinedSignal.aborted) {
        throw combinedSignal.reason
      }

      allWorkerTasks = tasksToRender.map((task, q) => {
        return limit(async () => {
          if (combinedSignal.aborted) {
            throw combinedSignal.reason
          }

          let pageResult
          try {
            pageResult = await _renderSinglePage(
              task.pageItem,
              buildId,
              variables,
              {
                ...buildOptions,
                buildSignal: combinedSignal
              },
              task.targetRoute,
              task.targetOutPath,
              task.incrementalCache || null
            )
          } catch (err) {
            if (combinedSignal.aborted) {
              throw combinedSignal.reason
            }
            const diagnosticError = createExecutionError(err, null, null, task.pageItem, null)
            try {
              handleError({
                level: 'WARN',
                message: `[Page Build Failed] ${task.targetOutPath}: ${diagnosticError.message}`,
                error: diagnosticError,
                pagePath: task.targetOutPath
              })
            } catch {
              /* ignore handler throw to preserve fault isolation */
            }

            /** @type {CoraliteBuildResult} */
            const failedResult = {
              type: 'page',
              // @ts-ignore
              path: {
                ...task.pageItem.path,
                pathname: task.targetOutPath,
                dirname: dirname(task.targetOutPath),
                filename: basename(task.targetOutPath),
                pages: normalizedOptions.path.pages,
                components: normalizedOptions.path.components
              },
              sourcePath: task.pageItem.path?.pathname || task.pageItem.file?.pathname,
              route: task.targetRoute,
              status: 'failed',
              error: diagnosticError
            }
            failedPages.push(failedResult)
            results[q] = failedResult

            if (typeof buildCallback === 'function') {
              try {
                await buildCallback(failedResult)
              } catch {
                /* ignore callback errors on failed page */
              }
            }
            return
          }

          if (combinedSignal.aborted) {
            throw combinedSignal.reason
          }

          if (pageResult.status === 'skipped') {
            const skippedPath = pageResult.path.pathname
            const skippedMeta = newManifest.physical[skippedPath] || newManifest.virtual[skippedPath]
            const previousMeta = task.pageItem.virtual
              ? manifest.virtual?.[skippedPath]
              : manifest.physical?.[skippedPath]

            if (skippedMeta) {
              carryForwardPageMeta(skippedMeta, previousMeta)
              if (pageResult.cacheKey !== undefined) {
                skippedMeta.cacheKey = pageResult.cacheKey
              }
            }

            skippedPages.push(pageResult)

            const skippedSession = pageResult.session
            if (skippedSession) {
              skippedSession.state = null
              skippedSession.styles = null
              skippedSession.scripts = null
              if (skippedSession.source) {
                skippedSession.source.contextInstances = null
                skippedSession.source = null
              }
            }
            return
          }

          await hooks.triggerAggregate('onAfterPageRender', {
            result: pageResult,
            session: pageResult.session,
            app
          })

          const pagePath = pageResult.path.pathname
          const targetMeta = newManifest.physical[pagePath] || newManifest.virtual[pagePath]
          if (targetMeta) {
            if (pageResult.cacheKey !== undefined) {
              targetMeta.cacheKey = pageResult.cacheKey
            }
            if (pageResult.injectedAssets) {
              targetMeta.injectedAssets = pageResult.injectedAssets
            }
            if (pageResult.runtimeChunk !== undefined) {
              targetMeta.runtimeChunk = pageResult.runtimeChunk
            }
            if (pageResult.localeChunk !== undefined) {
              targetMeta.localeChunk = pageResult.localeChunk
            }
            if (pageResult.pageScript) {
              targetMeta.pageScript = pageResult.pageScript
            }
            if (pageResult.pageScriptHash) {
              targetMeta.pageScriptHash = pageResult.pageScriptHash
            }
            if (pageResult.pageStyle) {
              targetMeta.pageStyle = pageResult.pageStyle
            }
            if (pageResult.pageStyleHash) {
              targetMeta.pageStyleHash = pageResult.pageStyleHash
            }
            if (pageResult.componentHashes) {
              targetMeta.componentHashes = pageResult.componentHashes
            }
          }

          let finalResult = pageResult
          if (typeof buildCallback === 'function') {
            const transformed = await buildCallback(pageResult)
            if (transformed) {
              finalResult = transformed
            } else {
              finalResult = null
            }
          }

          // Session Teardown
          const session = pageResult.session
          if (session) {
            session.state = null
            session.styles = null
            session.scripts = null
            if (session.source) {
              session.source.contextInstances = null
              session.source = null
            }
          }

          results[q] = finalResult
        }).catch(err => {
          if (combinedSignal.aborted) {
            throw combinedSignal.reason
          }
          throw err
        })
      })

      await Promise.all(allWorkerTasks)

      const finalRenderedResults = results.filter(Boolean)

      // Combine with skipped pages and failed pages
      for (const skipped of skippedPages) {
        if (typeof buildCallback === 'function') {
          const transformed = await buildCallback(skipped)
          if (transformed) {
            finalRenderedResults.push(transformed)
          }
        } else {
          finalRenderedResults.push(skipped)
        }
      }

      for (const failed of failedPages) {
        if (!results.includes(failed)) {
          if (typeof buildCallback === 'function') {
            const transformed = await buildCallback(failed)
            if (transformed) {
              finalRenderedResults.push(transformed)
            }
          } else {
            finalRenderedResults.push(failed)
          }
        }
      }

      // Write updated manifest atomically
      try {
        await mkdir(cacheDir, { recursive: true })
        newManifest.components = globalScriptResult?.manifest || {}
        newManifest.failed = failedPages.map(p => p.path.pathname)
        await manifestStore.save(newManifest)
      } catch (e) {
        handleError({
          level: 'WARN',
          message: `Failed to write manifest: ${e.message}`
        })
      }

      const shouldFailOnError = buildOptions.failOnError ?? (buildOptions.continueOnError !== undefined ? !buildOptions.continueOnError : true)

      if (failedPages.length > 0 && shouldFailOnError) {
        const summary = failedPages.map(p => `  - ${p.path.pathname}: ${p.error?.message || p.error}`).join('\n')
        buildError = new CoraliteBuildError(`Build completed with ${failedPages.length} failed page(s):\n${summary}`, {
          failedPages
        })
        throw buildError
      }

      return finalRenderedResults
    } catch (error) {
      if (allWorkerTasks) {
        await Promise.allSettled(allWorkerTasks)
      }
      if (error.name === 'AbortError' || combinedSignal.aborted) {
        handleError({
          level: 'WARN',
          message: 'Build cancelled by user.'
        })
      }
      buildError = error instanceof Error ? error : new CoraliteError(`Build failed: ${error.message}`, { cause: error })
      throw buildError
    } finally {
      activeBuilds = Math.max(0, activeBuilds - 1)
      if (externalSignal && externalAbortHandler) {
        externalSignal.removeEventListener('abort', externalAbortHandler)
      }
      const duration = performance.now() - startTime
      await hooks.trigger('onAfterBuild', {
        results: results.filter(Boolean),
        error: buildError,
        duration,
        app
      })
      renderQueues.delete(buildId)
      sealedQueues.delete(buildId)
      // Clean up local arrays to help GC
      pagesToRender.length = 0
      skippedPages.length = 0
    }
  }

  /**
   * Clears the internal script result cache and output files.
   * This is useful during development to ensure that changes to components
   * are reflected in the generated client-side script bundles.
   *
   * @param {boolean} [structural=false] - If true, disposes the esbuild context.
   */
  const clearCache = async (structural = false) => {
    globalScriptResult = null
    siteWideBundlePromise = null
    sriDigestCache.clear()
    inFlightCss.clear()
    clearASTCache()
    clearScriptStylesheetCache()

    if (structural) {
      await scriptManager.disposeContext()
    }

    for (const key in outputFiles) {
      delete outputFiles[key]
    }
  }

  return {
    outputFiles,
    clearCache,
    createSession: _createSession,
    addRenderQueue,
    createComponentElement,
    build
  }
}

/**
 * Creates the minimal page descriptor serialized for client hydration.
 *
 * @param {any} page - Full page object.
 * @returns {any} Minimal page descriptor.
 */
function createHydrationPageDescriptor (page) {
  if (!page || typeof page !== 'object') {
    return page ?? null
  }

  const descriptor = {}
  for (const key of ['url', 'meta', 'route', 'is404']) {
    if (page[key] !== undefined) {
      descriptor[key] = page[key]
    }
  }
  return descriptor
}

/**
 * Externalizes the non-production readiness and lifecycle script so no inline script remains.
 *
 * @param {Object} options - Externalization inputs.
 * @param {any} options.readyElement - Inline readiness script element.
 * @param {string} options.readyContent - Readiness script source.
 * @param {any} options.headElement - Head element, when present.
 * @param {any} options.root - Component root element.
 * @param {string|null} options.nonce - CSP nonce.
 * @param {string} options.base - Base URL.
 * @param {Record<string, any>} options.outputFiles - Output file map.
 * @param {string} options.output - Build output directory.
 * @param {Function} [options.trackOutputFile] - Output tracking callback.
 * @returns {boolean} True when the script was externalized.
 */
function externalizeReadinessScript ({ readyElement, readyContent, headElement, root, nonce, base, outputFiles, output, trackOutputFile }) {
  if (!readyElement || !readyContent) {
    return false
  }
  if (readyElement.parent && readyElement.parent.children) {
    readyElement.parent.children = readyElement.parent.children.filter(child => child !== readyElement)
  }
  const readyHash = hash(readyContent)
  const readyShort = readyHash.slice(0, 8)
  const readyPath = `assets/js/coralite-readiness-${readyShort}.js`
  outputFiles[readyPath] = {
    path: readyPath,
    hashedPath: `coralite-readiness-${readyShort}.js`,
    text: readyContent
  }
  if (trackOutputFile) {
    trackOutputFile(join(output, readyPath))
  }
  const readyAttribs = {
    type: 'module',
    src: `${base}${readyPath}`
  }
  if (nonce) {
    readyAttribs.nonce = nonce
  }
  const readyScriptEl = createCoraliteElement({
    type: 'tag',
    name: 'script',
    parent: headElement || root,
    attribs: readyAttribs,
    children: []
  })
  if (headElement) {
    headElement.children.unshift(readyScriptEl)
  } else {
    root.children.unshift(readyScriptEl)
  }
  return true
}

const JAVASCRIPT_URL_ATTRIBUTES = new Set([
  'action',
  'background',
  'cite',
  'data',
  'formaction',
  'href',
  'lowsrc',
  'poster',
  'src',
  'xlink:href'
])

const NON_EXECUTABLE_SCRIPT_TYPES = new Set([
  'application/json',
  'application/ld+json',
  'text/template'
])

/**
 * Collects inline-code findings from a rendered AST for the noInline safety probe.
 *
 * @param {any} node - AST node to inspect.
 * @param {string[]} [findings=[]] - Accumulated findings.
 * @returns {string[]} Findings describing inline scripts, import maps, and javascript: URLs.
 */
function collectInlineFindings (node, findings = []) {
  if (!node || node.type === 'comment') {
    return findings
  }
  if (node.type === 'tag') {
    const name = String(node.name || '').toLowerCase()
    const attribs = node.attribs || {}
    if (name === 'script') {
      const type = String(attribs.type || '').trim().toLowerCase()
      if (type === 'importmap') {
        findings.push('inline <script type="importmap">')
      } else if (!('src' in attribs) && !NON_EXECUTABLE_SCRIPT_TYPES.has(type)) {
        findings.push('inline <script> without src')
      }
    }
    for (const [attribute, value] of Object.entries(attribs)) {
      const attributeName = attribute.toLowerCase()
      if (/^on[a-z]+$/.test(attributeName) && attributeName !== 'once') {
        findings.push(`inline event handler "${attributeName}"`)
      }
      if (!JAVASCRIPT_URL_ATTRIBUTES.has(attributeName)) {
        continue
      }
      const values = Array.isArray(value) ? value : [value]
      if (values.some(item => /^\s*javascript:/i.test(String(item)))) {
        findings.push(`javascript: URL in "${attributeName}"`)
      }
    }
  }
  for (const child of node.children || []) {
    collectInlineFindings(child, findings)
  }
  return findings
}

/**
 * Creates the single serialized page-state snapshot used by hydration.
 *
 * @param {any} state - Page state.
 * @param {{ includeGetters?: boolean }} [options] - Snapshot options.
 * @returns {Object} Page-state snapshot.
 */
function createPageStateSnapshot (state, options = {}) {
  const snapshot = {}
  if (!state || typeof state !== 'object') {
    return snapshot
  }

  for (const [key, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(state))) {
    if (key === '__script__') {
      continue
    }
    if (!descriptor.get) {
      snapshot[key] = state[key]
    } else if (options.includeGetters) {
      try {
        snapshot[key] = state[key]
      } catch {
        /* ignore getter errors during serialization */
      }
    }
  }

  if (snapshot.page) {
    snapshot.page = createHydrationPageDescriptor(snapshot.page)
  }

  return snapshot
}

/**
 * Removes inherited page state from a component hydration entry.
 *
 * @param {any} state - Component state.
 * @param {Object} pageState - Serialized page-state snapshot.
 * @returns {Object} Component-owned hydration state.
 */
function pruneComponentHydrationState (state, pageState) {
  const result = {}
  if (!state || typeof state !== 'object') {
    return result
  }

  for (const [key, value] of Object.entries(state)) {
    if (key === '__script__' || key === 'page') {
      continue
    }
    if (Object.hasOwn(pageState, key) && Object.is(value, pageState[key])) {
      continue
    }
    result[key] = value
  }

  return result
}

function resolveTokenKey (key, stateObj, routeObjParam) {
  if (key === 'route') {
    return routeObjParam
  }
  if (key.startsWith('route.')) {
    const prop = key.slice(6)
    return routeObjParam ? routeObjParam[prop] : undefined
  }
  if (key.includes('.')) {
    const parts = key.split('.')
    let curr = stateObj
    for (const p of parts) {
      // eslint-disable-next-line eqeqeq -- intentionally matches null and undefined
      if (curr == null) {
        return undefined
      }
      curr = curr[p]
    }
    return curr
  }
  return stateObj ? stateObj[key] : undefined
}
