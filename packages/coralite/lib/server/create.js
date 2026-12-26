import { getHtmlFile, getHtmlFiles, discoverHtmlFiles, DEFAULT_TEST_EXCLUSIONS } from './utils/html.js'
import { parseHTML, parseModule } from './utils/parse.js'
import { ScriptManager } from './script-manager.js'
import { metadataPlugin, staticAssetPlugin, testingPlugin } from '#plugins'
import { listsPlugin } from '../../plugins/lists.js'
import { routerPlugin } from '../../plugins/router.js'

/**
 * Deduplicates plugins by name, preserving the latest instance if a duplicate occurs.
 * @param {Array<any>} plugins - Array of plugins to deduplicate
 * @returns {Array<any>} Deduplicated list of plugins
 */
function dedupePluginsByName (plugins) {
  const map = new Map()
  for (const plugin of plugins) {
    const p = typeof plugin === 'function' ? plugin() : plugin
    if (p && typeof p === 'object') {
      const name = p.name || p.server?.name || p.client?.name
      if (name) {
        map.set(name, p)
      } else {
        map.set(Symbol(), p)
      }
    } else {
      map.set(Symbol(), p)
    }
  }
  return Array.from(map.values())
}
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, normalize, relative, resolve } from 'node:path'
import { CoraliteError, handleError, defaultOnError } from '../shared/errors.js'
import { createExecutionError } from './utils/errors.js'
import { transformNode } from './parser/html.js'
import { evaluate } from './compiler.js'
import {
  triggerPluginAggregateHook,
  triggerPluginHook,
  bindPlugins
} from './hooks.js'
import CoraliteCollection from './collection.js'
import { applyDevRouteLimits } from './route.js'

/**
 * Normalizes fixtures configuration into directory paths and route prefix.
 *
 * @param {string | Object | undefined} fixtures - Fixtures configuration
 * @param {string} projectRoot - Project root directory
 * @returns {{ pages: string | null, components: string | null, prefix: string } | null} Normalized fixtures configuration
 */
function normalizeFixturesConfig (fixtures, projectRoot) {
  if (!fixtures) {
    return null
  }
  let pagesDir = null
  let componentsDir = null
  let prefix = '/__fixtures__'

  if (typeof fixtures === 'string') {
    const absPath = resolve(projectRoot, fixtures)
    const hasPagesSubdir = existsSync(join(absPath, 'pages'))
    const hasComponentsSubdir = existsSync(join(absPath, 'components'))

    if (hasPagesSubdir) {
      pagesDir = join(absPath, 'pages')
    } else {
      pagesDir = absPath
    }

    if (hasComponentsSubdir) {
      componentsDir = join(absPath, 'components')
    }
  } else if (typeof fixtures === 'object' && fixtures !== null) {
    if (fixtures.pages) {
      pagesDir = resolve(projectRoot, fixtures.pages)
    }
    if (fixtures.components) {
      componentsDir = resolve(projectRoot, fixtures.components)
    }
    if (fixtures.prefix) {
      prefix = fixtures.prefix.startsWith('/') ? fixtures.prefix : `/${fixtures.prefix}`
    }
  }

  return {
    pages: pagesDir,
    components: componentsDir,
    prefix
  }
}

// Refactored helper imports
import { createComponentDefinition, registerBaseComponent, prepareAllComponentOps } from './component-setup.js'
import { setupPlugins } from './plugin-setup.js'
import { createPageHandlers } from './collection-handlers.js'
import { createRenderer } from './renderer.js'
import { initHasher } from './utils/manifest.js'

/**
 * @import {
 *  CoraliteConfig,
 *  CoraliteInstance,
 *  CoraliteBuildOptions,
 *  CoraliteSaveResult
 * } from '../../types/index.js'
 */

/**
 * Factory function to create and initialize a Coralite instance.
 *
 * @param {CoraliteConfig} options - The configuration options for the Coralite instance.
 * @returns {Promise<CoraliteInstance>} A fully initialized Coralite instance.
 */
export async function createCoralite ({
  components,
  pages,
  fixtures,
  exclude,
  plugins: userPlugins,
  concurrency,
  manifestShards,
  i18n,
  store,
  assets,
  externalStyles,
  styles,
  baseURL = '/',
  projectRoot = process.cwd(),
  cacheDir,
  ignoreByAttribute,
  skipRenderByAttribute,
  preserveTestId,
  suppressValidationWarnings,
  onError,
  onComponentBuild,
  mode = 'production',
  output,
  testing,
  dev,
  incremental = true,
  csp,
  cleanUrls = true,
  viewTransitions = true,
  reconcile,
  listStrategy,
  compilerOptimizations
}) {
  if (onError !== undefined && typeof onError !== 'function') {
    throw new CoraliteError('createCoralite requires "onError" option to be a function if provided')
  }

  const resolvedOnError = onError || defaultOnError

  // Validate required parameters
  if (!components || typeof components !== 'string') {
    handleError({
      onErrorCallback: resolvedOnError,
      data: {
        level: 'ERR',
        message: 'createCoralite requires "components" option to be defined as a string'
      }
    })
  }

  let pagesDir = ''
  /** @type {any} */
  const pagesAny = pages
  if (typeof pagesAny === 'string') {
    pagesDir = pagesAny
  } else if (pagesAny && typeof pagesAny === 'object' && 'dir' in pagesAny) {
    pagesDir = pagesAny.dir
  }
  if (!pagesDir || typeof pagesDir !== 'string') {
    handleError({
      onErrorCallback: resolvedOnError,
      data: {
        level: 'ERR',
        message: 'createCoralite requires "pages" option to be defined as a string'
      }
    })
  }

  const configPath = {
    components: normalize(components),
    pages: normalize(pagesDir)
  }

  const effectiveFixtures = fixtures ?? testing?.fixtures
  const normalizedFixtures = normalizeFixturesConfig(effectiveFixtures, projectRoot)

  const pagesExclusions = (typeof pagesAny === 'object' && pagesAny !== null && Array.isArray(pagesAny.exclude))
    ? pagesAny.exclude
    : []
  const userExclusions = [...(Array.isArray(exclude) ? exclude : []), ...pagesExclusions]
  const pageExclusions = [
    ...userExclusions,
    ...(mode === 'production' ? DEFAULT_TEST_EXCLUSIONS : [])
  ]
  const componentExclusions = [
    ...(Array.isArray(exclude) ? exclude : []),
    ...(mode === 'production' ? DEFAULT_TEST_EXCLUSIONS : [])
  ]

  const effectiveCleanUrls = process.env.CORALITE_CLEAN_URLS !== undefined
    ? process.env.CORALITE_CLEAN_URLS === 'true'
    : Boolean(cleanUrls)

  const corePlugins = [listsPlugin, routerPlugin]
  const userPluginList = Array.isArray(userPlugins) ? userPlugins : []
  const allPlugins = [...corePlugins, ...userPluginList]
  const uniquePlugins = dedupePluginsByName(allPlugins)

  const explicitPluginNames = new Set(
    (userPluginList || []).map((p) => p?.name).filter(Boolean)
  )

  const normalizedOptions = {
    components,
    pages: pagesDir,
    fixtures: normalizedFixtures,
    exclude: userExclusions,
    plugins: uniquePlugins,
    concurrency: typeof concurrency === 'number' && concurrency > 0 ? Math.floor(concurrency) : undefined,
    manifestShards: Number.isInteger(manifestShards) && manifestShards > 0 ? manifestShards : undefined,
    i18n: i18n && typeof i18n === 'object'
      ? {
        ...i18n,
        defaultLocale: i18n.defaultLocale || 'en'
      }
      : undefined,
    store,
    assets,
    externalStyles,
    styles,
    baseURL,
    projectRoot: normalize(projectRoot),
    cacheDir: cacheDir ? normalize(cacheDir) : undefined,
    ignoreByAttribute,
    skipRenderByAttribute,
    preserveTestId,
    suppressValidationWarnings,
    mode,
    path: configPath,
    output: output ? normalize(output) : undefined,
    onComponentBuild,
    testing,
    dev,
    incremental,
    csp,
    cleanUrls: effectiveCleanUrls,
    viewTransitions,
    reconcile: listStrategy ?? reconcile ?? (process.env.CORALITE_RECONCILE === 'minimal' ? 'minimal' : 'full'),
    listStrategy: listStrategy ?? reconcile ?? (process.env.CORALITE_RECONCILE === 'minimal' ? 'minimal' : 'full'),
    compilerOptimizations
  }

  const trackedOutputFiles = new Set()

  /** @type {CoraliteInstance} */
  // @ts-ignore
  const app = {
    _explicitPluginNames: explicitPluginNames,
    options: normalizedOptions,
    onError: (data) => handleError({
      onErrorCallback: resolvedOnError,
      data
    }),
    pages: null,
    fixtures: null,
    components: null,
    build: null,
    save: null,
    transform: transformNode,
    trackOutputFile (path) {
      trackedOutputFiles.add(normalize(path))
    },
    getTrackedOutputFiles () {
      return Array.from(trackedOutputFiles)
    },
    runAfterBuildHooks (context = {}) {
      return _triggerPluginHookLocal('onAfterBuild', {
        results: Array.isArray(context.results) ? context.results : [],
        error: context.error ?? null,
        duration: typeof context.duration === 'number' ? context.duration : 0
      })
    },
    async writeFile (dest, content, writeOptions = {}) {
      if (!app.options.output) {
        throw new Error('app.writeFile requires "output" to be configured')
      }

      const fullPath = join(app.options.output, dest)
      await mkdir(dirname(fullPath), { recursive: true })
      await writeFile(fullPath, content, writeOptions)
      app.trackOutputFile(fullPath)

      return fullPath
    },
    async registerAsset (assetOptions) {
      if (!assetOptions || typeof assetOptions !== 'object' || !assetOptions.dest) {
        throw new Error('registerAsset requires an options object with a "dest" property.')
      }

      const userAssets = app.options.assets || []
      const existingUserAsset = userAssets.find(a => a.dest === assetOptions.dest)
      if (existingUserAsset) {
        handleError({
          onErrorCallback: resolvedOnError,
          data: {
            level: 'WARN',
            message: `Asset destination collision for "${assetOptions.dest}": user config asset takes precedence over plugin asset.`
          }
        })
        return join(app.options.output || process.cwd(), assetOptions.dest)
      }

      if (assetOptions.content !== undefined) {
        const fullPath = await app.writeFile(assetOptions.dest, assetOptions.content)
        if (assetOptions.inject) {
          app.options.assets = app.options.assets || []
          app.options.assets.push(assetOptions)
        }
        return fullPath
      }

      const plugin = staticAssetPlugin([assetOptions])
      await plugin.server.onBeforeBuild({
        app,
        options: app.options,
        buildId: 'register-asset',
        addRenderQueue: (item) => app.addRenderQueue(item, 'register-asset')
      })

      if (assetOptions.inject) {
        app.options.assets = app.options.assets || []
        app.options.assets.push(assetOptions)
      }

      const outputDir = app.options.output || join(app.options.projectRoot || process.cwd(), 'dist')
      const fullPath = join(outputDir, assetOptions.dest)
      app.trackOutputFile(fullPath)
      return fullPath
    },
    addRenderQueue: null,
    getPagePathsUsingCustomElement: null,
    createComponentElement: null,
    _dependencyGraph: {
      pageCustomElements: {},
      directPageComponents: {}
    },
    _updatePageDependencies: (pagePath, directComponents, hadPrevious = false) => {
      const { pageCustomElements } = app._dependencyGraph
      if (hadPrevious) {
        for (const tag in pageCustomElements) {
          pageCustomElements[tag].delete(pagePath)
        }
      }
      if (!directComponents || !directComponents.length) {
        return
      }

      const visited = new Set()

      const walk = (tags) => {
        for (let i = 0; i < tags.length; i++) {
          const tag = tags[i]
          if (visited.has(tag)) {
            continue
          }
          visited.add(tag)
          if (!pageCustomElements[tag]) {
            pageCustomElements[tag] = new Set()
          }
          pageCustomElements[tag].add(pagePath)

          const sharedFn = scriptManager.sharedFunctions[tag]
          if (sharedFn && sharedFn.components?.length) {
            walk(sharedFn.components)
          }
        }
      }

      walk(directComponents)
    },
    _refreshDependencyGraph: () => {
      const { pageCustomElements, directPageComponents } = app._dependencyGraph
      // Clear existing graph
      for (const tag in pageCustomElements) {
        delete pageCustomElements[tag]
      }

      for (const [pagePath, directComponents] of Object.entries(directPageComponents)) {
        app._updatePageDependencies(pagePath, directComponents, false)
      }
    },
    _clearDependencies: () => {
      app._dependencyGraph.pageCustomElements = {}
      app._dependencyGraph.directPageComponents = {}
    }
  }

  // State
  const plugins = {
    components: [],
    hooks: {
      onPageSet: [],
      onPageUpdate: [],
      onPageDelete: [],
      onComponentSet: [],
      onComponentUpdate: [],
      onComponentDelete: [],
      onBeforePageRender: [],
      onAfterPageRender: [],
      onBeforeComponentRender: [],
      onAfterComponentRender: [],
      onBeforeBuild: [],
      onAfterBuild: []
    }
  }
  const scriptManager = new ScriptManager(normalizedOptions)
  // @ts-ignore
  app.registerComponentStylesheets = (id, filePath, stylesheets) => scriptManager.registerComponentStylesheets(id, filePath, stylesheets)
  // @ts-ignore
  const serverGlobalContext = { app }

  const _handleErrorLocal = (data) => handleError({
    onErrorCallback: resolvedOnError,
    data
  })

  const source = {
    utils: {
      parseHTML: (string, ignore = normalizedOptions.ignoreByAttribute, skip = normalizedOptions.skipRenderByAttribute) => parseHTML(string, ignore, skip, _handleErrorLocal),
      parseModule: (string, opts) => parseModule(string, {
        ignoreByAttribute: normalizedOptions.ignoreByAttribute,
        skipRenderByAttribute: normalizedOptions.skipRenderByAttribute,
        onError: _handleErrorLocal,
        ...opts
      }),
      getHtmlFiles,
      getHtmlFile
    },
    plugins: {}
  }

  // @ts-ignore
  app.source = source
  app.onError = _handleErrorLocal

  // Helper to register a component via its ID
  const getComponent = (id) => app.components.getItem(id)

  const _triggerPluginHookLocal = (name, initialData, options) => triggerPluginHook({
    app,
    hooks: plugins.hooks,
    serverGlobalContext,
    name,
    initialData
  }, options)

  const _triggerPluginAggregateHookLocal = (name, contextData) => triggerPluginAggregateHook({
    app,
    hooks: plugins.hooks,
    serverGlobalContext,
    name,
    contextData
  })

  const _bindPluginsLocal = (pluginFactories, instanceContext) => bindPlugins({
    pluginFactories,
    instanceContext,
    app
  })

  const CORE_PLUGIN_NAMES = new Set(['testing', 'metadata', 'staticAsset', 'static-assets'])
  const hasCustomComponentRenderHooks = Array.isArray(userPlugins) && userPlugins.some(p => {
    const name = p?.name || p?.server?.name
    if (CORE_PLUGIN_NAMES.has(name)) {
      return false
    }
    return Boolean(p?.server?.onBeforeComponentRender || p?.server?.onAfterComponentRender)
  })

  const _defineComponent = createComponentDefinition({ app })

  const _evaluateLocal = (options) => evaluate({
    ...options,
    app,
    source,
    bindPlugins: _bindPluginsLocal,
    defineComponent: _defineComponent,
    createExecutionError,
    getComponent
  })

  // Instantiate the isolated rendering engine
  const renderer = createRenderer({
    app,
    scriptManager,
    source,
    evaluate: _evaluateLocal,
    handleError: _handleErrorLocal,
    hooks: {
      trigger: _triggerPluginHookLocal,
      triggerAggregate: _triggerPluginAggregateHookLocal,
      bind: _bindPluginsLocal,
      hasComponentRenderHooks: () => {
        if (normalizedOptions.mode === 'development' || normalizedOptions.mode === 'testing') {
          return (
            (plugins.hooks.onBeforeComponentRender && plugins.hooks.onBeforeComponentRender.length > 0) ||
            (plugins.hooks.onAfterComponentRender && plugins.hooks.onAfterComponentRender.length > 0)
          )
        }
        return hasCustomComponentRenderHooks
      }
    },
    options: normalizedOptions,
    createExecutionError
  })

  Object.assign(app, {
    get outputFiles () {
      return renderer.outputFiles
    },
    createComponentElement: renderer.createComponentElement,
    build: renderer.build,
    /**
     * Executes a full build and saves the generated pages to the configured output directory.
     *
     * @param {string | string[]} [savePath] - The target path or directory to build.
     * @param {CoraliteBuildOptions} [saveOptions={}] - Additional configuration for the save process.
     * @returns {Promise<CoraliteSaveResult[]>} A promise resolving to an array of all saved file results.
     */
    save: async (savePath, saveOptions = {}) => {
      const signal = saveOptions?.signal
      const createdDir = {}
      if (!app.options.output) {
        handleError({
          onErrorCallback: resolvedOnError,
          data: {
            level: 'ERR',
            message: 'Coralite instance must be configured with an "output" option to use save()'
          }
        })
      }
      const outputDir = app.options.output
      const results = []
      let buildError = null

      try {
        await app.build(savePath, saveOptions, async (result) => {
          if (result.status === 'skipped' || result.status === 'failed') {
            return undefined
          }

          // @ts-ignore
          const relativeDir = relative(app.options.path.pages, result.path.dirname)
          const outDir = join(outputDir, relativeDir)
          const outFile = join(outDir, result.path.filename)

          if (!createdDir[outDir]) {
            await mkdir(outDir, { recursive: true }); createdDir[outDir] = true
          }

          await writeFile(outFile, result.content, { signal })

          results.push({
            path: outFile,
            duration: result.duration
          })

          return undefined
        })
      } catch (err) {
        buildError = err
      } finally {
        if (renderer.outputFiles) {
          const assetsJsDir = join(outputDir, 'assets', 'js')
          const assetsCssDir = join(outputDir, 'assets', 'css')

          const assetWrites = Object.values(renderer.outputFiles).map(async (file) => {
            const isCSS = file.path.endsWith('.css')
            const baseAssetsDir = isCSS ? assetsCssDir : assetsJsDir
            const outFile = file.outputDir
              ? join(outputDir, file.outputDir, file.hashedPath)
              : join(baseAssetsDir, file.hashedPath)
            const outDir = dirname(outFile)
            const contents = file.contents !== undefined ? file.contents : file.text

            if (!createdDir[outDir]) {
              await mkdir(outDir, { recursive: true }); createdDir[outDir] = true
            }

            await writeFile(outFile, contents, { signal })

            results.push({
              path: outFile,
              duration: 0
            })
          })
          await Promise.all(assetWrites)
        }

        await app.clearCache(true)
      }

      if (buildError) {
        throw buildError
      }

      return results
    },

    addRenderQueue: renderer.addRenderQueue,
    clearCache: async (structural = false) => {
      trackedOutputFiles.clear()

      return renderer.clearCache(structural)
    },

    _triggerPluginAggregateHook: _triggerPluginAggregateHookLocal,
    _triggerPluginHook: _triggerPluginHookLocal,
    /**
     * Retrieves all page paths that utilize a specific custom element.
     *
     * @param {string} targetPath - The path or ID of the custom element (component) to search for.
     * @returns {string[]} An array of page pathnames that include the specified component.
     */
    getPagePathsUsingCustomElement: (targetPath) => {
      let resolvedPath = targetPath
      // @ts-ignore
      if (resolvedPath.startsWith(app.options.path.components)) {
        // @ts-ignore
        resolvedPath = resolvedPath.substring(app.options.path.components.length + 1)
      }
      const item = app.components.getItem(resolvedPath)
      const results = []
      if (item) {
        const id = item.result.id
        const pce = app._dependencyGraph.pageCustomElements[id]
        if (pce) {
          pce.forEach(p => results.push(p))
        }
      } else {
        // Fallback to searching by tag name directly if resolvedPath is an ID
        const pce = app._dependencyGraph.pageCustomElements[resolvedPath]
        if (pce) {
          pce.forEach(p => results.push(p))
        }
      }
      return results
    }
  })

  // --- Initialization ---

  // Pre-initialization: load core plugins
  app.options.plugins.unshift(testingPlugin)
  app.options.plugins.unshift(metadataPlugin)
  if (assets) {
    app.options.plugins.unshift(staticAssetPlugin(assets))
  }

  if (externalStyles && output) {
    for (let i = 0; i < externalStyles.length; i++) {
      const style = externalStyles[i]
      if (style.startsWith('/')) {
        app.trackOutputFile(join(output, style))
      }
    }
  }

  await Promise.all([
    initHasher(),
    setupPlugins({
      app,
      // @ts-ignore
      serverGlobalContext,
      plugins,
      scriptManager,
      source
    })
  ])

  const handlers = createPageHandlers({
    app,
    triggerHook: _triggerPluginHookLocal,
    handleError: _handleErrorLocal,
    evaluate: _evaluateLocal,
    scriptManager,
    createSession: renderer.createSession
  })

  if (existsSync(app.options.components)) {
    app.components = await getHtmlFiles({
      path: app.options.components,
      recursive: true,
      type: 'component',
      exclude: componentExclusions,
      onFileSet: handlers.onComponentSet,
      onFileUpdate: handlers.onComponentUpdate,
      onFileDelete: handlers.onComponentDelete
    })
  } else {
    _handleErrorLocal({
      level: 'WARN',
      message: `Components directory not found: ${app.options.components}. Continuing with an empty component collection.`,
      filePath: app.options.components
    })
    app.components = new CoraliteCollection({
      rootDir: app.options.components,
      allowMissingRoot: true,
      onSet: handlers.onComponentSet,
      onUpdate: handlers.onComponentUpdate,
      onDelete: handlers.onComponentDelete
    })
  }

  // If fixture components exist, register them in development and testing modes
  if (normalizedFixtures?.components && (app.options.mode === 'development' || app.options.mode === 'testing') && existsSync(normalizedFixtures.components)) {
    await getHtmlFiles({
      path: normalizedFixtures.components,
      recursive: true,
      type: 'component',
      // @ts-ignore
      collection: app.components,
      exclude: Array.isArray(exclude) ? exclude : [],
      onFileSet: handlers.onComponentSet,
      onFileUpdate: handlers.onComponentUpdate,
      onFileDelete: handlers.onComponentDelete
    })
  }

  await Promise.all(plugins.components.map(c => app.components.setItem(c)))

  // Perform base evaluation for all discovered components
  for (const component of app.components.list) {
    await registerBaseComponent({
      component: component.result,
      evaluate: _evaluateLocal,
      scriptManager,
      createSession: renderer.createSession,
      mode: app.options.mode,
      onError: _handleErrorLocal,
      app
    })
  }

  // Compile fragment ops and capability flags in a single pass after all components are registered
  prepareAllComponentOps(app)

  app.pages = new CoraliteCollection({
    rootDir: pagesDir,
    onSet: handlers.onPageSet,
    onUpdate: handlers.onPageUpdate,
    onDelete: handlers.onPageDelete
  })

  if (app.options.mode === 'production' || app.options.mode === 'testing') {
    for await (const file of discoverHtmlFiles({
      path: pagesDir,
      recursive: true,
      type: 'page',
      discoverOnly: false,
      exclude: pageExclusions
    })) {
      await app.pages.setItem(file)
    }
  } else {
    await getHtmlFiles({
      path: pagesDir,
      recursive: true,
      type: 'page',
      discoverOnly: false,
      exclude: pageExclusions,
      // @ts-ignore
      collection: app.pages
    })
  }

  if (normalizedFixtures?.pages && existsSync(normalizedFixtures.pages)) {
    app.fixtures = new CoraliteCollection({
      rootDir: normalizedFixtures.pages,
      onSet: handlers.onPageSet,
      onUpdate: handlers.onPageUpdate,
      onDelete: handlers.onPageDelete
    })
    if (app.options.mode === 'development' || app.options.mode === 'testing') {
      await getHtmlFiles({
        path: normalizedFixtures.pages,
        recursive: true,
        type: 'page',
        discoverOnly: false,
        // @ts-ignore
        collection: app.fixtures
      })
    }
  }

  if (app.options.mode === 'development' && app.options.dev) {
    applyDevRouteLimits(
      [app.pages, app.fixtures].filter(Boolean),
      {
        maxPages: app.options.dev.maxPages ?? app.options.dev.limit,
        routeFilter: app.options.dev.routeFilter,
        app
      }
    )
  }

  return app
}

export default createCoralite
