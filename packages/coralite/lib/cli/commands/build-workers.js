/**
 * Parallel build orchestration for large sites.
 *
 * The main thread partitions concrete outputs across worker threads, each
 * worker runs an isolated Coralite instance over its slice with an empty
 * manifest, and the main thread merges the resulting manifests once the
 * workers have exited. Workers therefore always perform a full render.
 */

import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { Worker } from 'node:worker_threads'
import { createManifestStore } from '../../server/utils/manifest-store.js'
import { mergeManifests } from '../../server/utils/manifest-merge.js'
import { routeParamsKey } from '../../server/route.js'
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

  for (const item of Object.values(pages.collection || {})) {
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
 * @returns {Promise<{ renderedPages: number, validFiles: string[], peakRssMb: number, workerHeapMb: number }>} Output files written by workers.
 */
export async function runParallelBuild ({ app, config, projectRoot, workerCount }) {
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
      const store = createManifestStore({ cacheDir: entry.cacheDir })
      workerManifests.push(await store.load())
    }
    const merged = mergeManifests(workerManifests)

    const manifestStore = createManifestStore({
      cacheDir: app.options?.cacheDir || path.join(projectRoot, '.coralite', 'build'),
      shards: config.build?.manifestShards
    })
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

    sampleRss()

    return {
      renderedPages: validFiles.filter(file => file.endsWith('.html')).length,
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
