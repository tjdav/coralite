/**
 * Parallel build orchestration for large sites.
 *
 * The main thread partitions concrete outputs across worker threads and, when
 * incremental builds are enabled, seeds each worker with the matching slice of
 * the previous manifest so the normal skip checks can run inside the worker.
 * Each worker runs an isolated Coralite instance over its slice, and the main
 * thread merges the resulting manifests and removes outputs that no longer
 * exist.
 */

import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { Worker } from 'node:worker_threads'
import { createManifestStore } from '../../server/utils/manifest-store.js'
import { mergeManifests } from '../../server/utils/manifest-merge.js'
import { routeParamsKey } from '../../server/route.js'
import { computeRouteAndOutputPath } from '../../server/renderer.js'
import { buildConcreteUrl } from '../../server/routes/validate.js'
import { CoraliteError } from '../../shared/errors.js'

const MAX_AUTO_WORKERS = 4
const RSS_BUDGET_MB = 2000
const MAIN_THREAD_RESERVE_MB = 300

/**
 * Resolves the effective worker count.
 *
 * Accepts the configured value (`number` or `'auto'`) as well as a numeric
 * string from the CLI. Invalid values throw instead of silently falling back
 * to a serial build.
 *
 * @param {number|string|undefined} workers - Configured value.
 * @param {number} [parallelism] - Available parallelism.
 * @returns {number} Effective worker count.
 */
export function resolveWorkerCount (workers, parallelism = os.availableParallelism()) {
  if (workers === undefined || workers === null) {
    return 1
  }
  if (workers === 'auto') {
    return Math.min(MAX_AUTO_WORKERS, Math.max(1, parallelism - 1))
  }
  const parsed = typeof workers === 'string' ? Number(workers.trim()) : workers
  if (typeof parsed === 'number' && Number.isFinite(parsed) && parsed > 0) {
    return Math.floor(parsed)
  }
  throw new CoraliteError(`Invalid worker count "${workers}": expected a positive integer or "auto"`)
}

/**
 * Derives the per-worker V8 heap cap from the process RSS budget.
 *
 * Worker threads share one address space, so the budget is enforced on
 * process RSS by the caller; the heap cap is only the mechanism that keeps
 * each worker isolate from growing without bound.
 *
 * @param {number} workerCount - Number of workers.
 * @param {number} [budgetMb] - Total RSS budget in MB.
 * @param {number} [reserveMb] - RSS reserved for the main thread and shared state.
 * @returns {number} Old-generation heap cap per worker in MB.
 */
export function resolveWorkerHeapMb (workerCount, budgetMb = RSS_BUDGET_MB, reserveMb = MAIN_THREAD_RESERVE_MB) {
  const count = Math.max(1, Math.floor(workerCount) || 1)
  return Math.max(128, Math.floor((budgetMb - reserveMb) / count))
}

/**
 * Extracts the page object from a collection item, mirroring the renderer.
 *
 * @param {Object} item - Collection item.
 * @returns {Object} Page object.
 */
function pageOf (item) {
  return item.result?.page || item.value?.page || item.page || item
}

/**
 * Partitions the build's concrete outputs and page files across workers.
 *
 * Dynamic page files are shared by every worker and their enumerated paths
 * are split by stride; static page files are owned by exactly one worker.
 * Every worker therefore renders a disjoint set of output files.
 *
 * @param {Object} pages - Page collection.
 * @param {number} workerCount - Number of workers.
 * @returns {Array<{ buildPaths: string[], dynamicPaths: Object[] }>} Per-worker jobs.
 */
export function partitionBuild (pages, workerCount) {
  const dynamicPagePaths = []
  const staticPagePaths = []
  const dynamicPaths = []

  for (const item of Object.values(pages.collection || {})
    .sort((a, b) => path.join(a.path.dirname, a.path.filename).localeCompare(path.join(b.path.dirname, b.path.filename)))) {
    const page = pageOf(item)
    const enumeratedPaths = Array.isArray(page?.enumeratedPaths) ? page.enumeratedPaths : []
    const isDynamic = enumeratedPaths.length > 0 || (Array.isArray(page?.routeParams) && page.routeParams.length > 0)
    const pagePath = path.join(item.path.dirname, item.path.filename)

    if (isDynamic) {
      dynamicPagePaths.push(pagePath)
      for (const paramObj of enumeratedPaths) {
        dynamicPaths.push(paramObj)
      }
    } else {
      staticPagePaths.push(pagePath)
    }
  }

  // The renderer filters every dynamic page by the requested param keys, so a
  // key that appears in two pages must belong to exactly one worker. Dedupe
  // before the stride split or each worker would render every colliding key.
  const uniqueDynamicPaths = []
  const seenDynamicKeys = new Set()
  for (const paramObj of dynamicPaths) {
    const key = routeParamsKey(paramObj)
    if (seenDynamicKeys.has(key)) {
      continue
    }
    seenDynamicKeys.add(key)
    uniqueDynamicPaths.push(paramObj)
  }

  return Array.from({ length: workerCount }, (_, index) => ({
    buildPaths: [
      ...dynamicPagePaths,
      ...staticPagePaths.filter((pagePath, position) => position % workerCount === index)
    ],
    dynamicPaths: uniqueDynamicPaths.filter((paramObj, position) => position % workerCount === index)
  }))
}

/**
 * Picks the entries of a manifest section matching a set of keys.
 *
 * @param {Object|undefined} section - Manifest section keyed by output path.
 * @param {Set<string>} keys - Wanted keys.
 * @returns {Object} Filtered section.
 */
function pickManifestEntries (section, keys) {
  const picked = {}
  for (const key of keys) {
    if (section && section[key] !== undefined) {
      picked[key] = section[key]
    }
  }
  return picked
}

/**
 * Resolves the concrete output pathnames a worker is responsible for.
 *
 * @param {Object} job - Worker job.
 * @param {Map<string, Object>} pageBySourcePath - Page collection items keyed by source path.
 * @param {{ cleanUrls: boolean, pagesRoot: string }} options - Path resolution options.
 * @returns {Set<string>} Target output pathnames.
 */
export function resolveWorkerTargets (job, pageBySourcePath, { cleanUrls, pagesRoot }) {
  const dynamicKeys = new Set((job.dynamicPaths || []).map(routeParamsKey))
  const targets = new Set()

  for (const buildPath of job.buildPaths) {
    const item = pageBySourcePath.get(buildPath)
    if (!item) {
      continue
    }
    const page = pageOf(item)
    const routePattern = page?.routePattern || '/'
    const routeParams = Array.isArray(page?.routeParams) ? page.routeParams : []
    const routeSegments = Array.isArray(page?.routeSegments) ? page.routeSegments : []
    const enumeratedPaths = Array.isArray(page?.enumeratedPaths) ? page.enumeratedPaths : []
    const isDynamic = routeParams.length > 0 || routeSegments.some(segment => segment.type === 'param' || segment.type === 'catchall')

    if (isDynamic) {
      const patternEntry = {
        pattern: routePattern,
        params: routeParams,
        segments: routeSegments
      }
      for (const paramObj of enumeratedPaths) {
        if (!dynamicKeys.has(routeParamsKey(paramObj))) {
          continue
        }
        const concretePath = buildConcreteUrl(patternEntry, paramObj)
        targets.add(computeRouteAndOutputPath(concretePath, cleanUrls, pagesRoot).targetOutPath)
      }
    } else {
      const staticPattern = page?.routePattern || page?.url?.pathname || '/'
      targets.add(computeRouteAndOutputPath(staticPattern, cleanUrls, pagesRoot, page?.is404).targetOutPath)
    }
  }

  return targets
}

/**
 * Resolves the written output file for a manifest output pathname.
 *
 * @param {string} outputPathname - Manifest key under the pages root.
 * @param {string} pagesRoot - Pages root directory.
 * @param {string} output - Build output directory.
 * @returns {string} Output file path.
 */
function outputFilePathFor (outputPathname, pagesRoot, output) {
  return path.join(output, path.relative(pagesRoot, path.dirname(outputPathname)), path.basename(outputPathname))
}

/**
 * Runs one worker build.
 *
 * @param {Object} job - Worker job.
 * @param {Object} paths - Per-worker directories.
 * @param {Object} shared - Shared settings for every worker.
 * @returns {Promise<void>} Resolves when the worker exits successfully.
 */
function runWorker (job, paths, shared) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../build-worker.js', import.meta.url), {
      workerData: {
        ...job,
        cacheDir: paths.cacheDir,
        filesPath: paths.filesPath,
        resultsPath: paths.resultsPath,
        writeAssets: paths.index === 0,
        projectRoot: shared.projectRoot
      },
      resourceLimits: {
        maxOldGenerationSizeMb: shared.workerHeapMb
      }
    })

    worker.once('error', reject)
    worker.once('exit', (code) => {
      if (code === 0) {
        resolve()
      } else {
        reject(new Error(`Build worker ${paths.index} failed with exit code ${code}`))
      }
    })
  })
}

/**
 * Runs a parallel production build and merges the worker manifests.
 *
 * Worker threads share the process address space, so the RSS sampled here
 * covers every worker plus the orchestrator.
 *
 * @param {Object} options - Parallel build options.
 * @param {Object} options.app - Main Coralite instance (already discovered pages).
 * @param {Object} options.config - Loaded project configuration.
 * @param {string} options.projectRoot - Project root directory.
 * @param {number} options.workerCount - Number of workers.
 * @param {boolean} [options.incremental=true] - Whether workers may reuse the previous manifest.
 * @returns {Promise<{ renderedPages: number, validFiles: string[], peakRssMb: number, workerHeapMb: number }>} Output files written by workers.
 */
export async function runParallelBuild ({ app, config, projectRoot, workerCount, incremental = true }) {
  const jobs = partitionBuild(app.pages, workerCount)
  const workerHeapMb = resolveWorkerHeapMb(workerCount)
  const workersRoot = path.join(projectRoot, '.coralite', 'workers')
  await fs.rm(workersRoot, {
    recursive: true,
    force: true
  })
  await fs.mkdir(workersRoot, { recursive: true })

  const paths = jobs.map((_, index) => {
    const dir = path.join(workersRoot, `worker-${index}`)
    return {
      index,
      dir,
      cacheDir: path.join(dir, 'cache'),
      filesPath: path.join(dir, 'files.json'),
      resultsPath: path.join(dir, 'results.json')
    }
  })

  for (const entry of paths) {
    await fs.mkdir(entry.cacheDir, { recursive: true })
  }

  const pagesRoot = app.options?.path?.pages || config.pages
  const output = config.output
  const manifestShards = app.options?.manifestShards ?? config.build?.manifestShards
  const manifestStore = createManifestStore({
    cacheDir: app.options?.cacheDir || path.join(projectRoot, '.coralite', 'build'),
    shards: manifestShards
  })
  const previousManifest = incremental ? await manifestStore.load() : null
  let targetSets = []
  if (previousManifest) {
    const pageBySourcePath = new Map()
    for (const item of Object.values(app.pages.collection || {})) {
      pageBySourcePath.set(path.join(item.path.dirname, item.path.filename), item)
    }
    targetSets = jobs.map(job => resolveWorkerTargets(job, pageBySourcePath, {
      cleanUrls: Boolean(app.options?.cleanUrls),
      pagesRoot
    }))
    for (let index = 0; index < jobs.length; index++) {
      const slice = {
        ...previousManifest,
        physical: pickManifestEntries(previousManifest.physical, targetSets[index]),
        virtual: pickManifestEntries(previousManifest.virtual, targetSets[index])
      }
      const workerStore = createManifestStore({
        cacheDir: paths[index].cacheDir,
        shards: manifestShards
      })
      await workerStore.save(slice)
    }
  }

  let peakRss = 0
  const sampleRss = () => {
    peakRss = Math.max(peakRss, process.memoryUsage().rss)
  }
  sampleRss()
  const rssTimer = setInterval(sampleRss, 50)
  const started = performance.now()

  try {
    await Promise.all(jobs.map((job, index) => runWorker(job, paths[index], {
      projectRoot,
      workerHeapMb
    })))

    const workerManifests = []
    for (const entry of paths) {
      const store = createManifestStore({
        cacheDir: entry.cacheDir,
        shards: manifestShards
      })
      workerManifests.push(await store.load())
    }
    const merged = mergeManifests(workerManifests)

    if (previousManifest) {
      const allTargets = new Set()
      for (const targets of targetSets) {
        for (const target of targets) {
          allTargets.add(target)
        }
      }
      const pagesRootResolved = path.resolve(pagesRoot)
      const isPageOutputKey = (key) => {
        if (!path.isAbsolute(key)) {
          return false
        }
        const relativeKey = path.relative(pagesRootResolved, path.resolve(key))
        return relativeKey !== '' && !relativeKey.startsWith('..') && !path.isAbsolute(relativeKey)
      }
      const previousKeys = [
        ...Object.keys(previousManifest.physical || {}),
        ...Object.keys(previousManifest.virtual || {})
      ]
      for (const key of previousKeys) {
        // Component metadata shares the physical section; its keys point at
        // component source files outside the pages root, so they must never
        // be treated as removed page outputs.
        if (!isPageOutputKey(key)) {
          continue
        }
        if (!allTargets.has(key)) {
          await fs.rm(outputFilePathFor(key, pagesRoot, output), { force: true })
        }
      }
    }

    await manifestStore.save(merged)

    const validFiles = []
    const results = []
    for (const entry of paths) {
      const written = JSON.parse(await fs.readFile(entry.filesPath, 'utf8'))
      for (const file of written) {
        validFiles.push(file)
      }
      const workerResults = JSON.parse(await fs.readFile(entry.resultsPath, 'utf8'))
      for (const result of workerResults) {
        results.push(result)
      }
    }

    // Workers run the full build lifecycle but skip onAfterBuild: aggregate
    // hooks must see the complete site and must not race on shared outputs.
    await app.runAfterBuildHooks({
      results,
      error: null,
      duration: performance.now() - started
    })

    for (const file of app.getTrackedOutputFiles()) {
      if (!validFiles.includes(file)) {
        validFiles.push(file)
      }
    }

    sampleRss()

    return {
      renderedPages: results.filter(result => result.type === 'page' && result.status !== 'skipped' && result.status !== 'failed').length,
      validFiles,
      peakRssMb: Number((peakRss / 1024 / 1024).toFixed(1)),
      workerHeapMb
    }
  } catch (error) {
    try {
      await app.runAfterBuildHooks({
        results: [],
        error,
        duration: performance.now() - started
      })
    } catch {
    }
    throw error
  } finally {
    clearInterval(rssTimer)
    await fs.rm(workersRoot, {
      recursive: true,
      force: true
    })
  }
}
