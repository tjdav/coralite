import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { performance } from 'node:perf_hooks'
import { calculateMedian } from '../../utils/stats.js'

const PAYLOAD_BYTES = 1024

/**
 * Loads the incremental sync implementation, or adapts the legacy copy routine on older checkouts.
 *
 * @param {number} fileCount - Number of fixture files.
 * @param {number} totalBytes - Total source bytes.
 * @returns {Promise<(source: string, dest: string) => Promise<Object>>} Sync implementation wrapper.
 */
async function loadSyncImplementation (fileCount, totalBytes) {
  try {
    const module = await import('../../../lib/cli/public-sync.js')
    return (source, dest) => module.syncPublicDirectory(source, dest, { yieldEvery: 512 })
  } catch (error) {
    if (error.code !== 'ERR_MODULE_NOT_FOUND') {
      throw error
    }
    const module = await import('../../../lib/cli/build-utils.js')
    return async (source, dest) => {
      await module.copyDirectory(source, dest)
      return {
        copied: fileCount,
        unchanged: 0,
        symlinks: 0,
        hardlinks: 0,
        modeChanges: 0,
        bytesCopied: totalBytes
      }
    }
  }
}

/**
 * Writes the synthetic public directory and returns directory and file metadata.
 *
 * @param {string} root - Temporary root directory.
 * @param {number} fileCount - Number of files to create.
 * @returns {Promise<{ sourceDir: string, destDir: string, directories: string[], totalBytes: number }>} Fixture paths.
 */
async function createFixture (root, fileCount) {
  const sourceDir = path.join(root, 'public')
  const destDir = path.join(root, 'dist')
  const directoryCount = Math.max(1, Math.min(100, Math.ceil(fileCount / 100)))
  const directories = []
  await fs.mkdir(sourceDir, { recursive: true })
  await fs.mkdir(destDir, { recursive: true })

  for (let index = 0; index < directoryCount; index++) {
    const directory = path.join(sourceDir, `dir-${String(index).padStart(3, '0')}`)
    directories.push(directory)
    await fs.mkdir(directory, { recursive: true })
  }

  let pending = []
  for (let index = 0; index < fileCount; index++) {
    const directory = directories[index % directories.length]
    const filePath = path.join(directory, `file-${String(index).padStart(5, '0')}.bin`)
    const payload = Buffer.alloc(PAYLOAD_BYTES, 65 + (index % 26))
    pending.push(fs.writeFile(filePath, payload))
    if (pending.length >= 64) {
      await Promise.all(pending)
      pending = []
    }
  }
  if (pending.length > 0) {
    await Promise.all(pending)
  }

  return {
    sourceDir,
    destDir,
    directories,
    totalBytes: fileCount * PAYLOAD_BYTES
  }
}

/**
 * Measures a scenario across iterations and summarizes medians and spread.
 *
 * @param {Object} options - Scenario options.
 * @param {number} options.iterations - Number of samples.
 * @param {number} options.fileCount - Number of public files.
 * @param {(iteration: number) => Promise<void>} options.setup - Untimed setup before each sample.
 * @param {(iteration: number) => Promise<Object>} options.action - Timed operation returning sync summary.
 * @returns {Promise<Object>} Scenario metrics.
 */
async function measureScenario ({ iterations, fileCount, setup, action }) {
  const samples = []
  for (let iteration = 0; iteration < iterations; iteration++) {
    await setup(iteration)
    const started = performance.now()
    const summary = await action(iteration)
    const wallMs = performance.now() - started
    samples.push({
      wallMs,
      copied: summary.copied,
      unchanged: summary.unchanged,
      bytesCopied: summary.bytesCopied
    })
  }

  const wallValues = samples.map(sample => sample.wallMs)
  return {
    wallMs: +calculateMedian(wallValues).toFixed(2),
    wallSpreadMs: +(Math.max(...wallValues) - Math.min(...wallValues)).toFixed(2),
    copied: Math.round(calculateMedian(samples.map(sample => sample.copied))),
    unchanged: Math.round(calculateMedian(samples.map(sample => sample.unchanged))),
    bytesCopied: Math.round(calculateMedian(samples.map(sample => sample.bytesCopied))),
    files: fileCount
  }
}

/**
 * Benchmarks public directory synchronization for clean, warm and one-change builds.
 *
 * @param {Object} [options] - Suite options.
 * @param {number} [options.files=10000] - Number of public files to create.
 * @param {number} [options.iterations=3] - Samples per scenario.
 * @returns {Promise<Object>} Scenario metrics keyed by scenario name.
 */
export async function runPublicSyncSuite ({ files = 10000, iterations = 3 } = {}) {
  const resolvedFiles = Number.isInteger(files) && files > 0 ? files : 10000
  const resolvedIterations = Number.isInteger(iterations) && iterations > 0 ? iterations : 3
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'coralite-public-sync-bench-'))
  const fixture = await createFixture(root, resolvedFiles)
  const { sourceDir, destDir, directories, totalBytes } = fixture
  const sync = await loadSyncImplementation(resolvedFiles, totalBytes)
  const changedFile = path.join(directories[0], 'file-00000.bin')

  try {
    const clean = await measureScenario({
      iterations: resolvedIterations,
      fileCount: resolvedFiles,
      setup: async () => {
        await fs.rm(destDir, {
          recursive: true,
          force: true
        })
        await fs.mkdir(destDir, { recursive: true })
      },
      action: () => sync(sourceDir, destDir)
    })

    const warmUnchanged = await measureScenario({
      iterations: resolvedIterations,
      fileCount: resolvedFiles,
      setup: async () => {
        await sync(sourceDir, destDir)
      },
      action: () => sync(sourceDir, destDir)
    })

    const oneChange = await measureScenario({
      iterations: resolvedIterations,
      fileCount: resolvedFiles,
      setup: async (iteration) => {
        await sync(sourceDir, destDir)
        const payload = Buffer.alloc(PAYLOAD_BYTES, 90)
        payload.write(`rev-${iteration}`, 0)
        await fs.writeFile(changedFile, payload)
        const changedTime = new Date(Date.UTC(2030, 0, 1, 0, 0, iteration + 1))
        await fs.utimes(changedFile, changedTime, changedTime)
      },
      action: () => sync(sourceDir, destDir)
    })

    return {
      clean,
      warmUnchanged,
      oneChange
    }
  } finally {
    await fs.rm(root, {
      recursive: true,
      force: true
    })
  }
}
