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

const MAX_AUTO_WORKERS = 4
const WORKER_HEAP_MB = 1024

/**
 * Resolves the effective worker count.
 *
 * @param {number|string|undefined} workers - Configured value.
 * @param {number} [parallelism] - Available parallelism.
 * @returns {number} Effective worker count.
 */
export function resolveWorkerCount (workers, parallelism = os.availableParallelism()) {
  if (workers === 'auto') {
    return Math.min(MAX_AUTO_WORKERS, Math.max(1, parallelism - 1))
  }
  if (typeof workers === 'number' && workers > 0) {
    return Math.floor(workers)
  }
  return 1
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
      dynamicPaths.push(...enumeratedPaths)
    } else {
      staticPagePaths.push(pagePath)
    }
  }

  return Array.from({ length: workerCount }, (_, index) => ({
    buildPaths: [
      ...dynamicPagePaths,
      ...staticPagePaths.filter((pagePath, position) => position % workerCount === index)
    ],
    dynamicPaths: dynamicPaths.filter((paramObj, position) => position % workerCount === index)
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
 * @param {Object} options - Parallel build options.
 * @param {Object} options.app - Main Coralite instance (already discovered pages).
 * @param {Object} options.config - Loaded project configuration.
 * @param {string} options.projectRoot - Project root directory.
 * @param {number} options.workerCount - Number of workers.
 * @returns {Promise<{ renderedPages: number, validFiles: string[] }>} Output files written by workers.
 */
export async function runParallelBuild ({ app, config, projectRoot, workerCount }) {
  const jobs = partitionBuild(app.pages, workerCount)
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
      filesPath: path.join(dir, 'files.json')
    }
  })

  for (const entry of paths) {
    await fs.mkdir(entry.cacheDir, { recursive: true })
  }

  try {
    await Promise.all(jobs.map((job, index) => runWorker(job, paths[index], {
      projectRoot,
      workerHeapMb: WORKER_HEAP_MB
    })))

    const workerManifests = []
    for (const entry of paths) {
      const store = createManifestStore({ cacheDir: entry.cacheDir })
      workerManifests.push(await store.load())
    }
    const merged = mergeManifests(workerManifests)

    const manifestStore = createManifestStore({
      cacheDir: path.join(projectRoot, '.coralite', 'build'),
      shards: config.build?.manifestShards
    })
    await manifestStore.save(merged)

    const validFiles = []
    for (const entry of paths) {
      const written = JSON.parse(await fs.readFile(entry.filesPath, 'utf8'))
      validFiles.push(...written)
    }

    return {
      renderedPages: validFiles.length,
      validFiles
    }
  } finally {
    await fs.rm(workersRoot, {
      recursive: true,
      force: true
    })
  }
}
