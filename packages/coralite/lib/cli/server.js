import express from 'express'
import colours from 'kleur'
import localAccess from 'local-access'
import chokidar from 'chokidar'
import buildStyles from './build-styles.js'
import { displayError, displayInfo, displayWarning, displaySuccess, toCode, toMS, toTime, deleteDirectoryRecursive } from './build-utils.js'
import { dirname, extname, isAbsolute, join, normalize, relative, sep } from 'path'
import { access, constants, mkdir, readFile, writeFile } from 'fs/promises'
import { createCoralite, resolveCspConfig } from 'coralite'
import { buildRouteTable } from '../server/routes/build-table.js'
import { matchRoute } from '../server/routes/match.js'
import { applyDevRouteLimits } from '../server/route.js'
import { copyStaticAssets } from '../../plugins/static-assets.js'
import portfinder from 'portfinder'
import { createPageCache } from './page-cache.js'
import { createProxyRouter } from './proxy.js'

/**
 * @import {CoraliteConfig, CoraliteCliOptions} from '../../types/index.js'
 */

/**
 * Builds the HTML script tag for live reload.
 *
 * @param {CoraliteConfig} config - Coralite configuration.
 * @returns {string} The script tag HTML string.
 */
export function buildLiveReloadScript (config) {
  const resolvedDevCsp = resolveCspConfig(config.csp || {}, 'development')
  const devNonce = (resolvedDevCsp.enabled !== false && typeof resolvedDevCsp.nonce === 'string') ? resolvedDevCsp.nonce : null
  const nonceAttr = devNonce ? ` nonce="${devNonce}"` : ''
  return `\n<script src="/__coralite/rebuild.js"${nonceAttr}></script>\n</body>\n`
}

/**
 * Creates the chokidar error handler for the development file watcher.
 * Warns once when the OS watch limit is exhausted; reports every other error.
 *
 * @param {{ onWarning: (message: string) => void, onError: (message: string, error: any) => void }} handlers - Error sinks.
 * @returns {(error: any) => void} Watcher error handler.
 */
export function createWatcherErrorHandler ({ onWarning, onError }) {
  let enospcWarned = false
  return (error) => {
    const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined
    if (code === 'ENOSPC') {
      if (!enospcWarned) {
        enospcWarned = true
        onWarning('File watcher limit reached (ENOSPC). Some file changes will not be detected. Increase the OS inotify watch limit (e.g. fs.inotify.max_user_watches) or exclude large directories with dev.watch.ignored in coralite.config.js.')
      }
      return
    }
    onError('File watcher error', error)
  }
}

/**
 * Attaches development routes (live reload SSE and script endpoint) to Express.
 *
 * @param {any} expressApp - Express application instance.
 */
export function attachDevRoutes (expressApp) {
  expressApp
    .get('/__coralite/rebuild', (req, res) => {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive'
      })

      if (expressApp.locals.clients) {
        expressApp.locals.clients.add(res)
      }

      res.write('data: connected\n\n')

      req.on('close', () => {
        if (expressApp.locals.clients) {
          expressApp.locals.clients.delete(res)
        }
        res.end()
      })
    })
    .get('/__coralite/rebuild.js', (req, res) => {
      res.setHeader('Content-Type', 'application/javascript')
      res.send(`
        const eventSource = new EventSource('/__coralite/rebuild');
        eventSource.onmessage = function(event) {
          if (event.data === 'connected') return;
          location.reload();
        };
      `.trim())
    })
}

/**
 * Builds lookup keys for a page source or output path.
 *
 * cleanUrls: false maps a nested index page to `<dir>.html` on disk while the
 * source path remains `<dir>/index.html`. A request can arrive with either key,
 * so both must be considered.
 *
 * @param {string|null|undefined} absolutePath - Page source or output path.
 * @param {string} pagesRoot - Pages root directory.
 * @returns {string[]} Relative request keys.
 */
function getPageRequestKeys (absolutePath, pagesRoot) {
  if (!absolutePath) {
    return []
  }

  const relPath = relative(pagesRoot, absolutePath).split(sep).join('/')
  const keys = [relPath]

  if (relPath.endsWith('/index.html')) {
    keys.push(relPath.slice(0, -11) + '.html')
  }

  return keys
}

/**
 * Normalizes the fixtures configuration from the app or the user config.
 *
 * @param {any} coralite - Coralite app instance.
 * @param {any} config - Resolved configuration.
 * @returns {{ pages?: string, prefix?: string } | null} Normalized fixtures config.
 */
function normalizeFixturesConfig (coralite, config) {
  return coralite?.options?.fixtures || (typeof config.fixtures === 'object' && config.fixtures !== null ? config.fixtures : null) || (typeof config.fixtures === 'string' ? {
    pages: config.fixtures,
    prefix: '/__fixtures__'
  } : null)
}

/**
 * Maps a style input path to its served CSS URL.
 *
 * @param {string} input - Style input path.
 * @returns {string} Served CSS URL.
 */
function toExternalStyleUrl (input) {
  const ext = input.split('.').pop()
  return '/assets/css/' + input.split('/').pop().replace(`.${ext}`, '.css')
}

/**
 * Resolves the requested path to a file or a virtual page.
 *
 * @param {string} reqPath - The requested URL path.
 * @param {string} extension - The extension of the requested path.
 * @param {CoraliteConfig} config - The Coralite configuration.
 * @param {any} coralite - The Coralite instance.
 * @param {Map<string, string>} memoryPageSource - Map of in-memory page sources.
 * @returns {Promise<{pathname: string, key: string, isFixture?: boolean, routeParams?: Object}|null>}
 */
export async function resolveSource (reqPath, extension, config, coralite, memoryPageSource) {
  const candidates = []
  const pagesRoot = normalize(config.pages)
  const isPathInsideRoot = (rootPath, candidatePath) => {
    const rel = relative(rootPath, candidatePath)
    return rel !== '..' && !rel.startsWith(`..${sep}`) && rel !== '' ? true : candidatePath === rootPath
  }

  const fixturesConfig = normalizeFixturesConfig(coralite, config)
  const fixturePrefix = fixturesConfig?.prefix || '/__fixtures__'
  const isFixtureRequest = Boolean(
    fixturesConfig?.pages && (
      reqPath === fixturePrefix ||
      reqPath.startsWith(fixturePrefix + '/') ||
      reqPath === '/__test__' ||
      reqPath.startsWith('/__test__/')
    )
  )

  let activeRelPath
  let searchRoot
  if (isFixtureRequest) {
    searchRoot = normalize(fixturesConfig.pages)
    if (reqPath.startsWith(fixturePrefix)) {
      activeRelPath = reqPath.slice(fixturePrefix.length)
    } else {
      activeRelPath = reqPath.slice('/__test__'.length)
    }
    if (activeRelPath.startsWith('/')) {
      activeRelPath = activeRelPath.slice(1)
    }
  } else {
    searchRoot = pagesRoot
    activeRelPath = reqPath.startsWith('/') ? reqPath.slice(1) : reqPath
  }

  if (reqPath.endsWith('/')) {
    const key = join(activeRelPath, 'index.html')
    const candidatePath = normalize(join(searchRoot, key))

    if (isPathInsideRoot(searchRoot, candidatePath)) {
      candidates.push({
        path: candidatePath,
        key
      })
    }

    const trimmedRel = activeRelPath.replace(/[/\\]+$/, '')
    if (trimmedRel) {
      const altKey = trimmedRel + '.html'
      const altCandidatePath = normalize(join(searchRoot, altKey))

      if (isPathInsideRoot(searchRoot, altCandidatePath)) {
        candidates.push({
          path: altCandidatePath,
          key: altKey
        })
      }
    }
  } else if (extension === '.html') {
    const key = activeRelPath
    const candidatePath = normalize(join(searchRoot, key))

    if (isPathInsideRoot(searchRoot, candidatePath)) {
      candidates.push({
        path: candidatePath,
        key
      })
    }

    if (activeRelPath !== 'index.html' && !activeRelPath.endsWith('/index.html') && !activeRelPath.endsWith(`${sep}index.html`)) {
      const cleanKey = join(activeRelPath.slice(0, -5), 'index.html')
      const cleanCandidatePath = normalize(join(searchRoot, cleanKey))

      if (isPathInsideRoot(searchRoot, cleanCandidatePath)) {
        candidates.push({
          path: cleanCandidatePath,
          key: cleanKey
        })
      }
    }
  } else {
    // No extension, no trailing slash
    const key1 = activeRelPath + '.html'
    const candidatePath1 = normalize(join(searchRoot, key1))

    if (isPathInsideRoot(searchRoot, candidatePath1)) {
      candidates.push({
        path: candidatePath1,
        key: key1
      })
    }

    const key2 = join(activeRelPath, 'index.html')
    const candidatePath2 = normalize(join(searchRoot, key2))

    if (isPathInsideRoot(searchRoot, candidatePath2)) {
      candidates.push({
        path: candidatePath2,
        key: key2
      })
    }
  }

  for (const candidate of candidates) {
    try {
      await access(candidate.path, constants.R_OK)
      // Normalize key for consistency (use forward slashes)
      const normalizedKey = candidate.key.split(sep).join('/')
      return {
        pathname: candidate.path,
        key: normalizedKey,
        isFixture: isFixtureRequest
      }
    } catch {
      // continue
    }
  }

  // Fallback check coralite collection (supports virtual pages)
  const targetCollection = (isFixtureRequest && coralite?.fixtures) ? coralite.fixtures : coralite?.pages
  if (targetCollection) {
    for (const candidate of candidates) {
      const item = targetCollection.getItem(candidate.path)

      if (item) {
        const normalizedKey = candidate.key.split(sep).join('/')
        return {
          pathname: candidate.path,
          key: normalizedKey,
          isFixture: isFixtureRequest
        }
      }
    }
  }

  // Fallback check memoryPageSource
  for (const candidate of candidates) {
    const normalizedKey = candidate.key.split(sep).join('/')
    if (memoryPageSource.has(normalizedKey)) {
      return {
        pathname: memoryPageSource.get(normalizedKey),
        key: normalizedKey,
        isFixture: isFixtureRequest
      }
    }
  }

  // Fallback check route pattern matching (supports dynamic and static routes)
  if (targetCollection) {
    try {
      const matchUrl = '/' + (activeRelPath.split(sep).join('/'))
      const routeTable = buildRouteTable(targetCollection)
      const match = matchRoute(matchUrl, routeTable)

      if (match) {
        const pageItem = targetCollection.getItem(match.pagePath)
        const page = pageItem?.result?.page || pageItem?.page
        const enumeratedPaths = Array.isArray(page?.enumeratedPaths) ? page.enumeratedPaths : []
        const isDynamic = Array.isArray(page?.routeParams) && page.routeParams.length > 0

        let normalizedKey = (activeRelPath + '.html').split(sep).join('/')
        if (extension === '.html' || reqPath.endsWith('.html')) {
          normalizedKey = activeRelPath.split(sep).join('/')
        } else if (reqPath.endsWith('/')) {
          normalizedKey = join(activeRelPath, 'index.html').split(sep).join('/')
        }

        if (isDynamic) {
          if (enumeratedPaths.length > 0) {
            const isEnumerated = enumeratedPaths.some(paramSet => {
              return Object.keys(match.params).every(key => {
                const paramVal = Array.isArray(paramSet[key]) ? paramSet[key].join('/') : String(paramSet[key])
                const matchVal = String(match.params[key])
                return paramVal === matchVal
              })
            })

            if (isEnumerated) {
              return {
                pathname: match.pagePath,
                key: normalizedKey,
                routeParams: match.params,
                isFixture: isFixtureRequest
              }
            }
          }
        } else {
          return {
            pathname: match.pagePath,
            key: normalizedKey,
            isFixture: isFixtureRequest
          }
        }
      }
    } catch {
      // Continue to null return if route matching encounters invalid state
    }
  }

  return null
}

/**
 * Starts a development server with hot-reloading capabilities
 * @param {CoraliteConfig} config - Coralite configuration
 * @param {CoraliteCliOptions} options - Coralite configuration
 * @param {string} runMode - The run mode (dev or test)
 * @returns {Promise<void>}
 */
async function server (config, options, runMode = 'dev') {
  try {
    const app = express()
    const proxyRouter = createProxyRouter()
    let startPort = 3000

    if (config.server?.port && !isNaN(config.server.port)) {
      startPort = config.server.port
    }

    // track active connections.
    const clients = new Set()
    const pageCache = createPageCache({
      maxEntries: config.dev?.maxCacheEntries ?? 256
    })
    const memoryPageSource = new Map()
    let compilePromise = Promise.resolve()

    // start coralite
    /** @type {any} */
    let coralite
    let currentConfig = config
    const pluginPaths = new Set()

    const projectRoot = currentConfig.projectRoot || process.cwd()
    const modeName = runMode === 'test' ? 'test' : 'dev'
    const modeCacheDir = currentConfig.cacheDir || join(projectRoot, '.coralite', modeName)
    const relativeOutput = relative(process.cwd(), currentConfig.output)
    const outputHint = relativeOutput && !relativeOutput.startsWith('..') && !isAbsolute(relativeOutput)
      ? relativeOutput
      : currentConfig.output
    const missingAssetBody = `Coralite could not restore the requested asset.
The dev asset cache is stale. Restart the dev server or remove ${JSON.stringify(outputHint)}.
`

    if (options?.clean) {
      try {
        await access(currentConfig.output, constants.F_OK)
        deleteDirectoryRecursive(currentConfig.output)
      } catch {
        // A missing output directory is already clean
      }
    }
    await mkdir(currentConfig.output, { recursive: true })

    const emittedAssets = new Map()
    const reportedMissingAssets = new Set()
    const staticAssetInFlight = new Map()
    let externalStyleUrls = new Set()
    let stylesPromise = null

    /**
     * @param {CoraliteConfig} cfg - Coralite configuration.
     * @returns {Set<string>} Configured external stylesheet URLs.
     */
    const getExternalStyleUrls = (cfg) => new Set((cfg.styles?.input || []).map(toExternalStyleUrl))

    externalStyleUrls = getExternalStyleUrls(currentConfig)

    /**
     * Resolves a generated output file to its absolute path and public URL.
     *
     * @param {any} file - Generated output file.
     * @param {string} [outputDir] - Output directory.
     * @returns {{outFile: string, url: string|null}} Resolved paths.
     */
    const resolveOutputFile = (file, outputDir = currentConfig.output) => {
      const sourcePath = file.path || file.hashedPath || ''
      const isCSS = sourcePath.endsWith('.css')
      const baseAssetsDir = isCSS ? join(outputDir, 'assets', 'css') : join(outputDir, 'assets', 'js')
      const outFile = file.outputDir
        ? join(outputDir, file.outputDir, file.hashedPath)
        : join(baseAssetsDir, file.hashedPath)
      const rel = relative(outputDir, outFile).split(sep).join('/')
      return {
        outFile,
        url: rel ? '/' + rel : null
      }
    }

    const recordEmittedAssets = () => {
      if (!coralite?.outputFiles) {
        return
      }
      for (const file of Object.values(coralite.outputFiles)) {
        const resolved = resolveOutputFile(file)
        if (resolved.url) {
          emittedAssets.set(resolved.url, {
            file,
            outFile: resolved.outFile
          })
        }
      }
    }

    const writeOutputFiles = async () => {
      if (!coralite?.outputFiles) {
        return
      }
      const assetWrites = Object.values(coralite.outputFiles).map(async (file) => {
        const { outFile } = resolveOutputFile(file)
        const contents = file.contents !== undefined ? file.contents : file.text

        await mkdir(dirname(outFile), { recursive: true })
        await writeFile(outFile, contents)
      })

      await Promise.all(assetWrites)
      recordEmittedAssets()
    }

    const getStaticAssetUrls = () => {
      const assets = coralite?.options?.assets || currentConfig.assets || []
      const urls = []
      for (const asset of assets) {
        if (!asset?.dest) {
          continue
        }
        const dest = isAbsolute(asset.dest) ? asset.dest : join(currentConfig.output, asset.dest)
        const rel = relative(currentConfig.output, dest)
        if (!rel || rel.startsWith('..') || isAbsolute(rel)) {
          continue
        }
        urls.push('/' + rel.split(sep).join('/'))
      }
      return urls
    }

    const matchesStaticAsset = (url) => getStaticAssetUrls().some(base => url === base || url.startsWith(base + '/'))

    const getOutputFileUrls = () => {
      const urls = new Set()
      if (!coralite?.outputFiles) {
        return urls
      }
      for (const file of Object.values(coralite.outputFiles)) {
        const { url } = resolveOutputFile(file)
        if (url) {
          urls.add(url)
        }
      }
      return urls
    }

    const isManagedAssetUrl = (url, currentUrls = getOutputFileUrls()) => {
      return emittedAssets.has(url) ||
        currentUrls.has(url) ||
        externalStyleUrls.has(url) ||
        matchesStaticAsset(url)
    }

    const extractPageAssets = (html) => {
      const matches = html.match(/\/assets\/(?:[A-Za-z0-9._-]+\/)*[A-Za-z0-9._-]+\.[A-Za-z0-9]+/g) || []
      const currentUrls = getOutputFileUrls()
      return [...new Set(matches)].filter(url => isManagedAssetUrl(url, currentUrls))
    }

    const setPageCache = (keys, html) => {
      const entry = {
        html,
        managedAssets: null
      }
      pageCache.set(keys, entry)
    }

    /**
     * Creates the page-cache build callback shared by dev builds and on-demand rebuilds.
     *
     * @param {Object} options - Callback options.
     * @param {string} options.rebuildScript - Live-reload script injected before </body>.
     * @param {string} options.pagesRoot - Pages root used to derive request keys.
     * @param {string} [options.fallbackSourcePath] - Source path used when the result has none.
     * @returns {(buildResult: any) => Promise<any>} Build callback.
     */
    const createPageCacheBuildCallback = ({ rebuildScript, pagesRoot, fallbackSourcePath = null }) => async (buildResult) => {
      if (!buildResult || !buildResult.content) {
        return buildResult
      }
      // inject a script to enable live reload via Server-Sent Events
      const injectedHtml = buildResult.content.replace(/<\/body>/i, rebuildScript)

      const sourcePathname = buildResult.sourcePath || fallbackSourcePath || buildResult.path.pathname
      const sourceKeys = getPageRequestKeys(sourcePathname, pagesRoot)
      const generatedKeys = getPageRequestKeys(buildResult.path.pathname, pagesRoot)

      for (const key of new Set([...sourceKeys, ...generatedKeys])) {
        if (key !== sourcePathname) {
          memoryPageSource.set(key, sourcePathname)
        }
      }

      // A dynamic page produces one document per enumerated locale
      // while sharing a single source-path key. Caching the current
      // document under that shared key would let the last built
      // locale win for every locale, so only concrete keys are
      // populated for dynamic routes.
      const htmlKeys = buildResult.route?.dynamic ? generatedKeys : [...sourceKeys, ...generatedKeys]

      setPageCache(htmlKeys, injectedHtml)

      return {
        path: buildResult.path,
        sourcePath: buildResult.sourcePath,
        content: injectedHtml,
        duration: buildResult.duration
      }
    }

    const getPageCache = (key) => {
      const entry = pageCache.get(key)
      if (!entry) {
        return null
      }
      if (entry.managedAssets === null) {
        entry.managedAssets = extractPageAssets(entry.html)
      }
      return entry
    }

    const getMissingPageAssets = (entry) => {
      const currentUrls = getOutputFileUrls()
      return entry.managedAssets.filter(url => {
        return !emittedAssets.has(url) &&
          !currentUrls.has(url) &&
          !externalStyleUrls.has(url) &&
          !matchesStaticAsset(url)
      })
    }

    const escapeHtml = (value) => String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')

    const sendUnrecoverablePage = (res, missing) => {
      displayError(`Cached page references assets that cannot be restored: ${missing.join(', ')}`)
      const items = missing.map(url => `<li><code>${escapeHtml(url)}</code></li>`).join('')
      res.status(500).type('text/html').send(`<!DOCTYPE html>
<html>
<head><title>Coralite asset error</title></head>
<body>
  <h1>Coralite asset error</h1>
  <p>This page references assets that the dev server can no longer restore.</p>
  <ul>${items}</ul>
  <p>Restart the dev server or remove <code>${escapeHtml(outputHint)}</code>.</p>
</body>
</html>`)
    }

    const sendMissingAsset = (reqPath, res) => {
      if (!reportedMissingAssets.has(reqPath)) {
        reportedMissingAssets.add(reqPath)
        displayError(`Unable to restore asset ${JSON.stringify(reqPath)}. Restart the dev server or remove ${JSON.stringify(outputHint)}.`)
      }
      res.status(404).type('text/plain').send(missingAssetBody)
    }

    const toOutputPath = (url) => {
      if (typeof url !== 'string' || !url.startsWith('/')) {
        return null
      }
      const fullPath = join(currentConfig.output, url.slice(1))
      const rel = relative(currentConfig.output, fullPath)
      if (!rel || rel.startsWith('..') || isAbsolute(rel)) {
        return null
      }
      return fullPath
    }

    const sendAssetContents = (res, outFile, contents) => {
      const ext = extname(outFile)
      if (ext === '.wasm') {
        res.type('application/wasm')
      } else if (ext) {
        res.type(ext)
      }
      res.send(contents)
    }

    const compileStyles = async ({ log = false } = {}) => {
      if (!currentConfig.styles?.input) {
        externalStyleUrls = new Set()
        return []
      }

      externalStyleUrls = getExternalStyleUrls(currentConfig)

      if (stylesPromise) {
        return stylesPromise
      }

      const promise = buildStyles({
        input: currentConfig.styles.input,
        output: join(currentConfig.output, 'assets', 'css'),
        processors: currentConfig.styles.processors
      })
      stylesPromise = promise

      try {
        const results = await promise
        if (log) {
          const dash = colours.gray(' ─ ')
          for (const result of results) {
            process.stdout.write(toTime() + colours.bgGreen(' Compiled STYLES ') + dash + toMS(result.duration) + dash + result.input + '\n')
          }
        }
        return results
      } finally {
        if (stylesPromise === promise) {
          stylesPromise = null
        }
      }
    }

    const recoverAsset = async (reqPath) => {
      const url = normalize(reqPath).split(sep).join('/')
      if (!url.startsWith('/')) {
        return null
      }

      const isAssetLike = url.startsWith('/assets/') || externalStyleUrls.has(url) || matchesStaticAsset(url)
      if (!isAssetLike) {
        return null
      }

      const emitted = emittedAssets.get(url)
      if (emitted) {
        const contents = emitted.file.contents !== undefined ? emitted.file.contents : emitted.file.text
        await mkdir(dirname(emitted.outFile), { recursive: true })
        await writeFile(emitted.outFile, contents)
        return {
          outFile: emitted.outFile,
          contents
        }
      }

      await compilePromise.catch(() => {
      })

      const emittedAfterBuild = emittedAssets.get(url)
      if (emittedAfterBuild) {
        const contents = emittedAfterBuild.file.contents !== undefined ? emittedAfterBuild.file.contents : emittedAfterBuild.file.text
        await mkdir(dirname(emittedAfterBuild.outFile), { recursive: true })
        await writeFile(emittedAfterBuild.outFile, contents)
        return {
          outFile: emittedAfterBuild.outFile,
          contents
        }
      }

      if (externalStyleUrls.has(url)) {
        try {
          await compileStyles()
        } catch (error) {
          displayError(`Failed to rebuild styles for "${url}"`, error)
          return null
        }
        const outFile = toOutputPath(url)
        if (!outFile) {
          return null
        }
        try {
          const contents = await readFile(outFile)
          return {
            outFile,
            contents
          }
        } catch {
          return null
        }
      }

      if (matchesStaticAsset(url)) {
        try {
          await copyStaticAssets(coralite?.options?.assets || currentConfig.assets || [], {
            projectRoot,
            outputDir: currentConfig.output,
            inFlight: staticAssetInFlight
          })
        } catch (error) {
          displayError(`Failed to restore static asset "${url}"`, error)
          return null
        }
        const outFile = toOutputPath(url)
        if (!outFile) {
          return null
        }
        try {
          const contents = await readFile(outFile)
          return {
            outFile,
            contents
          }
        } catch {
          return null
        }
      }

      return null
    }

    /**
     * Asynchronously extracts relative plugin paths from the `coralite.config.js` file.
     * This function clears the existing `pluginPaths` Set, reads the configuration file
     * (if it exists), and parses it line-by-line to find `import ... from '...'` statements.
     * Any relative paths found in these imports are resolved against the current working
     * directory and added to the `pluginPaths` Set.
     *
     * @returns {Promise<void>} A promise that resolves when the file has been processed.
     * Fails silently if the file does not exist or cannot be read.
     */
    const extractPluginPaths = async () => {
      pluginPaths.clear()

      try {
        const configPath = join(process.cwd(), 'coralite.config.js')

        try {
          await access(configPath, constants.F_OK)
        } catch {
          return
        }

        const configContent = await readFile(configPath, 'utf-8')
        const lines = configContent.split('\n')

        for (const line of lines) {
          if (line.trim().startsWith('import ') && line.includes(' from ')) {
            const match = line.match(/from\s+['"]([^'"]+)['"]/)
            if (match && match[1]) {
              const importPath = match[1]

              // If it's a relative path, resolve it
              if (importPath.startsWith('.')) {
                pluginPaths.add(join(process.cwd(), importPath))
              }
            }
          }
        }
      } catch {
        // ignore any other unexpected errors during reading/parsing
      }
    }

    let originalAppRouter
    /**
     * Asynchronously initializes or re-initializes the Coralite instance.
     * This function performs a complete setup/teardown cycle, making it suitable
     * for Hot Module Replacement (HMR) or development live-reloading. Its key operations include:
     * 1. Backing up the original Express application router state.
     * 2. Clearing the page cache.
     * 3. Creating and initializing a new `Coralite` instance with the current configuration.
     * 4. Resetting the Express router stack to remove stale plugin routes.
     * 5. Re-registering server-side plugin routes.
     * 6. Broadcasting a 'reload' signal to all connected clients via Server-Sent Events (SSE).
     *
     * @returns {Promise<void>} Resolves when the Coralite instance, plugins, and routing have been fully initialized.
     */
    const initCoralite = async () => {
      if (!originalAppRouter && app._router) {
        originalAppRouter = Object.assign({}, app._router)
        originalAppRouter.stack = [...app._router.stack]
      }
      displayInfo('Initializing Coralite...')

      proxyRouter.update(currentConfig.server?.proxy)
      pageCache.setMaxEntries(currentConfig.dev?.maxCacheEntries ?? 256)
      pageCache.clear()
      emittedAssets.clear()
      reportedMissingAssets.clear()
      externalStyleUrls = getExternalStyleUrls(currentConfig)

      coralite = await createCoralite({
        components: currentConfig.components,
        pages: currentConfig.pages,
        fixtures: currentConfig.fixtures,
        exclude: currentConfig.exclude,
        plugins: Array.isArray(currentConfig.plugins) ? currentConfig.plugins : [],
        concurrency: currentConfig.build?.concurrency ?? currentConfig.concurrency,
        manifestShards: currentConfig.build?.manifestShards,
        i18n: currentConfig.i18n,
        store: currentConfig.store,
        assets: currentConfig.assets,
        styles: currentConfig.styles,
        csp: currentConfig.csp,
        externalStyles: currentConfig.styles?.input?.map(toExternalStyleUrl),
        baseURL: currentConfig.baseURL,
        cleanUrls: currentConfig.cleanUrls,
        viewTransitions: currentConfig.viewTransitions,
        ignoreByAttribute: currentConfig.ignoreByAttribute,
        skipRenderByAttribute: currentConfig.skipRenderByAttribute,
        projectRoot: currentConfig.projectRoot || projectRoot,
        cacheDir: currentConfig.cacheDir || modeCacheDir,
        mode: runMode === 'test' ? 'testing' : 'development',
        dev: currentConfig.dev,
        output: currentConfig.output,
        compilerOptimizations: currentConfig.compilerOptimizations,
        reconcile: currentConfig.reconcile,
        listStrategy: currentConfig.listStrategy,
        preserveTestId: currentConfig.preserveTestId,
        suppressValidationWarnings: currentConfig.suppressValidationWarnings,
        onError: ({ level, message, error }) => {
          if (level === 'ERR') {
            displayError(message, error)
          } else if (level === 'WARN') {
            displayWarning(message)
          } else {
            displayInfo(message)
          }
        }
      })


      displaySuccess('Coralite initialized successfully')

      if (runMode === 'dev') {
        compilePromise = compilePromise.then(async () => {
          try {
            const rebuildScript = buildLiveReloadScript(currentConfig)
            await coralite.build(null, { dynamicPaths: [] }, createPageCacheBuildCallback({
              rebuildScript,
              pagesRoot: config.pages
            }))

            await writeOutputFiles()
          } catch (error) {
            displayError(error.message, error)
          }
        })
      }

      // Reset express routing to remove old plugin routes before adding new ones
      if (originalAppRouter && originalAppRouter.stack) {
        // Splice the router stack back to its original length to remove newly added routes
        app._router.stack.splice(originalAppRouter.stack.length)
      }

      if (Array.isArray(currentConfig.plugins)) {
        await extractPluginPaths()

        for (const plugin of currentConfig.plugins) {
          if (typeof plugin.server === 'function') {
            // @ts-ignore
            await plugin.server(app, coralite)
          }
        }
      }

      clients.forEach(client => {
        client.write(`data: reload\n\n`)
      })
    }

    await initCoralite()

    const reapplyDevRouteLimits = () => {
      if (!coralite || !currentConfig.dev) {
        return
      }
      applyDevRouteLimits(
        [coralite.pages, coralite.fixtures].filter(Boolean),
        {
          maxPages: currentConfig.dev.maxPages ?? currentConfig.dev.limit,
          routeFilter: currentConfig.dev.routeFilter,
          app: coralite
        }
      )
    }

    const watchPath = [
      process.cwd() + '/coralite.config.js',
      config.pages,
      config.components
    ]

    const effectiveFixtures = (coralite && coralite.options ? coralite.options.fixtures : null) || currentConfig.fixtures
    if (effectiveFixtures?.pages) {
      watchPath.push(effectiveFixtures.pages)
    }
    if (effectiveFixtures?.components) {
      watchPath.push(effectiveFixtures.components)
    }

    // no cache middleware
    app.use(function (req, res, next) {
      res.setHeader('Surrogate-Control', 'no-store')
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
      res.setHeader('Expires', '0')
      res.setHeader('X-Content-Type-Options', 'nosniff')

      next()
    })

    // middleware to log request information including response time and status code
    app.use(function (req, res, next) {
      const uri = req.originalUrl || req.url
      if (uri.startsWith('/__coralite/')) {
        next()
        return
      }

      const isPageRoute = !extname(req.path) || extname(req.path) === '.html'
      const start = process.hrtime()

      res.on('finish', function () {
        if (!options.verbose && !isPageRoute && res.statusCode < 400) {
          return
        }
        const dash = colours.gray(' ─ ')
        const duration = process.hrtime(start)

        process.stdout.write(toTime() + toCode(res.statusCode) + dash + toMS(duration) + dash + uri + '\n')
      })

      next()
    })

    app.use(proxyRouter.middleware)

    const staticOptions = {
      cacheControl: false,
      setHeaders: (res, path) => {
        if (path.endsWith('.wasm')) {
          res.setHeader('Content-Type', 'application/wasm')
        }
      }
    }

    // serve compiled components directory
    app.use(express.static(config.output, staticOptions))

    // check if styles are configured and add its inputs to watchPath for file changes.
    if (config.styles && config.styles.input) {
      for (const input of config.styles.input) {
        watchPath.push(dirname(input))
      }

      app.use('/assets/css', express.static(join(config.output, 'assets', 'css'), {
        cacheControl: false
      }))

      await compileStyles({ log: true })
    }

    app.locals.clients = clients
    app.use(express.static(config.public, staticOptions))

    attachDevRoutes(app)

    app.get(/(.*)/, async (req, res) => {
      // extract the requested path and its extension.
      const reqPath = req.path
      const extension = extname(reqPath)

      // Only handle HTML requests or extension-less requests (assumed to be pages)
      if (extension && extension !== '.html') {
        const assetUrl = normalize(reqPath).split(sep).join('/')
        const isAssetRequest = assetUrl.startsWith('/assets/') ||
          externalStyleUrls.has(assetUrl) ||
          matchesStaticAsset(assetUrl)

        if (isAssetRequest) {
          try {
            const recovered = await recoverAsset(reqPath)
            if (recovered) {
              sendAssetContents(res, recovered.outFile, recovered.contents)
              return
            }
          } catch (error) {
            displayError(`Failed to restore asset "${reqPath}"`, error)
          }
          return sendMissingAsset(reqPath, res)
        }

        return res.sendStatus(404)
      }

      const result = await resolveSource(reqPath, extension, currentConfig, coralite, memoryPageSource)

      if (!result) {
        res.sendStatus(404)
        return
      }

      const { pathname, key: cacheKey, routeParams } = result
      const cleanCacheKey = (cacheKey.endsWith('.html') && cacheKey !== 'index.html' && !cacheKey.endsWith('/index.html'))
        ? cacheKey.slice(0, -5) + '/index.html'
        : cacheKey
      const requestBuildOptions = routeParams ? { dynamicPaths: [routeParams] } : undefined

      const cached = getPageCache(cacheKey) || getPageCache(cleanCacheKey)
      if (cached) {
        const missingAssets = getMissingPageAssets(cached)
        if (missingAssets.length > 0) {
          sendUnrecoverablePage(res, missingAssets)
          return
        }
        res.send(cached.html)
        return
      }

      await new Promise((resolve) => {
        compilePromise = compilePromise.then(async () => {
          try {
            const cachedAfterBuild = getPageCache(cacheKey) || getPageCache(cleanCacheKey)
            if (cachedAfterBuild) {
              const missingAssets = getMissingPageAssets(cachedAfterBuild)
              if (missingAssets.length > 0) {
                sendUnrecoverablePage(res, missingAssets)
                return
              }
              res.send(cachedAfterBuild.html)
              return
            }

            const start = process.hrtime()
            const dash = colours.gray(' ─ ')

            let rebuildScript = '</body>\n'

            if (runMode !== 'test') {
              rebuildScript = buildLiveReloadScript(currentConfig)
            }

            const fixturesConfig = normalizeFixturesConfig(coralite, currentConfig)
            const basePagesRoot = (result.isFixture && fixturesConfig?.pages)
              ? normalize(fixturesConfig.pages)
              : normalize(currentConfig.pages)

            // Only set item if it does not already exist in coralite.pages or fixtures
            const targetCollection = (result.isFixture && coralite.fixtures) ? coralite.fixtures : coralite.pages
            let item = targetCollection.getItem(pathname)

            if (!item) {
              try {
                await access(pathname, constants.R_OK)
                await targetCollection.setItem(pathname)
                item = targetCollection.getItem(pathname)
              } catch {
                // Virtual page from onBeforeBuild
              }
            }

            const buildCallback = createPageCacheBuildCallback({
              rebuildScript,
              pagesRoot: basePagesRoot,
              fallbackSourcePath: pathname
            })

            const findMatchingDocument = (documents) => documents.find(matchedDoc => {
              if (!matchedDoc || !matchedDoc.content) {
                return false
              }
              const requestKeys = new Set([
                ...getPageRequestKeys(matchedDoc.sourcePath || matchedDoc.path.pathname, basePagesRoot),
                ...getPageRequestKeys(matchedDoc.path.pathname, basePagesRoot)
              ])
              return requestKeys.has(cacheKey) || requestKeys.has(cleanCacheKey)
            })

            const buildDocuments = async (buildOptions) => {
              const effectiveOptions = buildOptions
                ? {
                  ...requestBuildOptions,
                  ...buildOptions
                }
                : requestBuildOptions
              if (effectiveOptions) {
                if (item) {
                  return coralite.build(pathname, effectiveOptions, buildCallback)
                }
                return coralite.build(effectiveOptions, buildCallback)
              }
              if (item) {
                return coralite.build(pathname, buildCallback)
              }
              return coralite.build(buildCallback)
            }

            // build the HTML for this page using the built-in compiler.
            let documents = await buildDocuments()

            // Write ESM script and style assets generated during the build phase
            await writeOutputFiles()

            let doc = findMatchingDocument(documents)

            if (!doc && runMode === 'test') {
              documents = await buildDocuments({ incremental: false })
              await writeOutputFiles()
              doc = findMatchingDocument(documents)
            }

            // prints time and path to the file that has been changed or added.
            const compileDuration = process.hrtime(start)
            process.stdout.write(toTime() + colours.bgGreen(' Compiled HTML ') + dash + toMS(compileDuration) + dash + '/' + cacheKey + '\n')

            if (doc) {
              setPageCache([cacheKey, cleanCacheKey], doc.content)
              res.send(doc.content)
            } else {
              res.sendStatus(404)
            }
          } catch (error) {
            // If headers haven't been sent, send 500
            if (!res.headersSent) {
              res.status(500).send(error.message)
            }
            displayError('Request processing failed', error)
          } finally {
            resolve()
          }
        })
      })
    })

    let watcher = null

    if (runMode !== 'test') {
      const defaultWatchIgnored = ['**/.git', '**/.git/**', '**/node_modules/**']
      const userWatchIgnored = currentConfig.dev?.watch?.ignored
      let watchIgnored = defaultWatchIgnored
      if (Array.isArray(userWatchIgnored)) {
        watchIgnored = [...defaultWatchIgnored, ...userWatchIgnored]
      } else if (typeof userWatchIgnored === 'string') {
        watchIgnored = [...defaultWatchIgnored, userWatchIgnored]
      }

      // watch for file changes
      watcher = chokidar.watch(watchPath, {
        persistent: true,
        // Add ignoreInitial to prevent initial scan events
        ignoreInitial: true,
        ignored: watchIgnored
      })

      const componentPath = normalize(config.components)
      const pagesPath = normalize(config.pages)

      // Debouncing and compilation state management
      let compileTimeout = null
      let isCompiling = false
      const pendingChanges = new Set()
      const structuralChanges = new Set()
      const configPathStr = join(process.cwd(), 'coralite.config.js')


      // Helper function to debounce compilations
      const debounceCompile = () => {
        if (compileTimeout) {
          // @ts-ignore
          clearTimeout(compileTimeout)
        }
        compileTimeout = setTimeout(async () => {
          if (isCompiling || pendingChanges.size === 0) {
            return
          }

          pageCache.clear()
          emittedAssets.clear()
          reportedMissingAssets.clear()

          isCompiling = true

          // Process all pending changes
          const changes = Array.from(pendingChanges)
          pendingChanges.clear()
          const isStructural = structuralChanges.size > 0
          structuralChanges.clear()

          await coralite.clearCache(isStructural)

          // Group changes by type
          const pagesChanges = changes.filter(p => p.startsWith(pagesPath))
          const fixturesPagesPath = effectiveFixtures?.pages ? normalize(effectiveFixtures.pages) : null
          const fixturePageChanges = fixturesPagesPath
            ? changes.filter(p => p.startsWith(fixturesPagesPath))
            : []
          const componentChanges = changes.filter(p => p.startsWith(componentPath))
          const stylesChanges = changes.filter(p => {
            if (!currentConfig.styles?.input) {
              return false
            }
            return currentConfig.styles.input.some(input => p.startsWith(normalize(join(process.cwd(), dirname(input))))) || p.endsWith('.scss') || p.endsWith('.sass') || p.endsWith('.css')
          })
          const configChanges = changes.filter(p => p === configPathStr || Array.from(pluginPaths).some(pluginPath => p === pluginPath))

          try {
            // Handle config changes
            if (configChanges.length > 0) {
              displayInfo('Configuration changed, reloading Coralite...')
              // Append cache busting param to reload properly
              const { pathToFileURL } = await import('url')
              const bust = '?t=' + Date.now()

              try {
                const freshConfigModule = await import(pathToFileURL(configPathStr).toString() + bust)
                const { defineConfig } = await import('./config.js')

                if (freshConfigModule.default) {
                  currentConfig = defineConfig(freshConfigModule.default)
                  const reloadedServerProxy = currentConfig.server?.proxy
                  currentConfig.output = config.output
                  currentConfig.cacheDir = config.cacheDir
                  const preservedServer = { ...(config.server || {}) }
                  delete preservedServer.proxy
                  currentConfig.server = preservedServer
                  if (reloadedServerProxy !== undefined) {
                    currentConfig.server.proxy = reloadedServerProxy
                  }

                  // Re-initialize Coralite with new config
                  await initCoralite()

                  await compileStyles({ log: true })

                  for (const input of currentConfig.styles?.input || []) {
                    watcher.add(dirname(input))
                  }
                }
              } catch (err) {
                displayError('Failed to reload configuration', err)
              }
            }

            // Handle component changes
            for (const path of componentChanges) {
              await coralite.components.setItem(path)
            }

            // Refresh changed page sources so the next request does not
            // render from a stale collection item. Replacing through delete +
            // set re-evaluates the page module and rebuilds its non-enumerable
            // exports (server, paths, cacheKey, ...).
            for (const path of pagesChanges) {
              await coralite.pages.deleteItem(path)
              await coralite.pages.setItem(path)
            }
            if (coralite.fixtures) {
              for (const path of fixturePageChanges) {
                await coralite.fixtures.deleteItem(path)
                await coralite.fixtures.setItem(path)
              }
            }
            if (pagesChanges.length > 0 || fixturePageChanges.length > 0) {
              reapplyDevRouteLimits()
            }

            // Handle STYLES changes - rebuild all STYLES files once
            if (stylesChanges.length > 0 && configChanges.length === 0 && currentConfig.styles?.input) {
              await compileStyles({ log: true })
            }

            // Notify clients to reload
            if (pagesChanges.length > 0
              || componentChanges.length > 0
              || stylesChanges.length > 0
              || configChanges.length > 0) {
              clients.forEach(client => {
                client.write(`data: reload\n\n`)
              })
            }
          } catch (error) {
            displayError('Compilation failed', error)
          } finally {
            isCompiling = false
          }
        }, 100)
      }

      watcher
        .on('unlink', async (path) => {
          try {
            if (path.startsWith(componentPath) || (effectiveFixtures?.components && path.startsWith(effectiveFixtures.components))) {
              structuralChanges.add(path)
              pendingChanges.add(path)
              debounceCompile()
              await coralite.components.deleteItem(path)
            } else if (path.startsWith(pagesPath)) {
              await coralite.pages.deleteItem(path)
            } else if (coralite.fixtures && effectiveFixtures?.pages && path.startsWith(effectiveFixtures.pages)) {
              await coralite.fixtures.deleteItem(path)
            }
          } catch (error) {
            displayError(`Failed to handle file deletion: ${path}`, error)
          }
        })
        .on('change', async (path) => {
          // We only want to trigger for things we care about or are in watchPath (but sometimes chokidar watches the whole dir)
          pendingChanges.add(path)
          debounceCompile()
        })
        .on('add', async (path) => {
          try {
            if (path.startsWith(componentPath) || (effectiveFixtures?.components && path.startsWith(effectiveFixtures.components))) {
              // set component item
              structuralChanges.add(path)
              pendingChanges.add(path)
              debounceCompile()
              coralite.components.setItem(path)
            } else if (coralite.fixtures && effectiveFixtures?.pages && path.startsWith(effectiveFixtures.pages)) {
              pendingChanges.add(path)
              debounceCompile()
              await coralite.fixtures.setItem(path)
            } else if (path.endsWith('.scss') || path.endsWith('.sass') || path === configPathStr || Array.from(pluginPaths).some(pluginPath => path === pluginPath)) {
              // Add to pending changes and trigger debounced compilation
              pendingChanges.add(path)
              debounceCompile()
            }
          } catch (error) {
            displayError(`Failed to handle file addition: ${path}`, error)
          }
        })
        .on('error', createWatcherErrorHandler({
          onWarning: displayWarning,
          onError: displayError
        }))
    }

    const port = await portfinder.getPortPromise({
      port: startPort,
      stopPort: startPort + 333
    })

    const onListening = () => {
      // @ts-ignore
      const netAccess = localAccess({ port })
      const PAD = '  '
      const border = '─'.repeat(Math.min(process.stdout.columns, 36) / 2)
      // print server status
      process.stdout.write('\n' + PAD + colours.green('Coralite is ready! 🚀\n\n'))
      process.stdout.write(PAD + `${colours.bold('- Local:')}      ${netAccess.local}\n\n`)
      process.stdout.write(PAD + `${colours.bold('- Network:')}    ${netAccess.network}\n\n`)
      process.stdout.write(border + colours.inverse(' LOGS ') + border + '\n\n')
    }

    const listenHost = currentConfig.server?.host
    const listener = listenHost
      ? app.listen(port, listenHost, onListening)
      : app.listen(port, onListening)

    listener.on('upgrade', (req, socket, head) => {
      proxyRouter.handleUpgrade(req, socket, head)
    })

    const gracefulShutdown = () => {
      deleteDirectoryRecursive(config.output)
      process.exit(0)
    }

    process.on('SIGINT', gracefulShutdown)
    process.on('SIGTERM', gracefulShutdown)

    // Expose a teardown that releases every resource the server holds: the
    // live-reload file watcher and the esbuild context both keep the Node
    // event loop referenced, which would otherwise hang in-process consumers
    // such as tests that start the server directly.
    const originalClose = listener.close.bind(listener)
    listener.close = (callback) => {
      return (async () => {
        if (watcher) {
          await watcher.close()
        }
        await coralite.clearCache(true)
        originalClose(callback)
      })()
    }

    return listener
  } catch (error) {
    displayError('Failed to start server', error)
  }
}

export default server
