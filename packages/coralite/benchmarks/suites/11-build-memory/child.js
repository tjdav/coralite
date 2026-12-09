/**
 * Runs one production build in an isolated process and reports peak memory.
 *
 * Spawned by bench.js with a heap cap, so an out-of-memory build becomes a
 * recorded data point instead of killing the benchmark runner.
 *
 * Usage: node --max-old-space-size=<cap> [--expose-gc] child.js <fixtureRoot>
 */

import fs from 'node:fs/promises'
import path from 'node:path'
import v8 from 'node:v8'
import { performance } from 'node:perf_hooks'
import { createCoralite } from '../../../lib/index.js'

const fixtureRoot = process.argv[2]
const concurrencyArg = process.argv[3] ? Number(process.argv[3]) : undefined
const workersArg = process.argv[4] ? Number(process.argv[4]) : 1
const outputDir = path.join(fixtureRoot, 'dist')
const cacheDir = path.join(fixtureRoot, '.coralite')
const pagesDir = path.join(fixtureRoot, 'pages')

/**
 * Converts bytes to megabytes with one decimal.
 * @param {number} bytes - Byte count.
 * @returns {number} Megabytes.
 */
function toMb (bytes) {
  return +(bytes / 1024 / 1024).toFixed(1)
}

/**
 * Snapshots current process memory.
 * @returns {{ rssMb: number, heapUsedMb: number, heapTotalMb: number, externalMb: number, arrayBuffersMb: number }} Memory in MB.
 */
function snapshot () {
  const usage = process.memoryUsage()
  return {
    rssMb: toMb(usage.rss),
    heapUsedMb: toMb(usage.heapUsed),
    heapTotalMb: toMb(v8.getHeapStatistics().total_heap_size),
    externalMb: toMb(usage.external),
    arrayBuffersMb: toMb(usage.arrayBuffers)
  }
}

const peak = { rss: 0, heapUsed: 0, external: 0, arrayBuffers: 0 }

/**
 * Samples process memory and keeps the maximum.
 * @returns {void}
 */
function sample () {
  const usage = process.memoryUsage()
  peak.rss = Math.max(peak.rss, usage.rss)
  peak.heapUsed = Math.max(peak.heapUsed, usage.heapUsed)
  peak.external = Math.max(peak.external, usage.external)
  peak.arrayBuffers = Math.max(peak.arrayBuffers, usage.arrayBuffers)
}

const timer = setInterval(sample, 50)
sample()

const app = await createCoralite({
  components: path.join(fixtureRoot, 'components'),
  pages: pagesDir,
  output: outputDir,
  projectRoot: fixtureRoot,
  cacheDir,
  concurrency: concurrencyArg,
  mode: 'production',
  incremental: true
})

let renderedPages = 0
let skippedPages = 0

const started = performance.now()
if (workersArg > 1) {
  const { runParallelBuild } = await import('../../../lib/cli/commands/build-workers.js')
  const parallel = await runParallelBuild({
    app,
    config: {
      output: outputDir,
      pages: pagesDir,
      components: path.join(fixtureRoot, 'components'),
      build: {}
    },
    projectRoot: fixtureRoot,
    workerCount: workersArg
  })
  renderedPages = parallel.validFiles.filter(file => file.endsWith('.html')).length
} else {
  await app.build(null, {}, async (result) => {
    if (result.status === 'skipped') {
      skippedPages++
      return
    }
    if (result.status === 'failed' || typeof result.content !== 'string') {
      return
    }
    const relativeDir = path.relative(pagesDir, result.path.dirname)
    const outDir = path.join(outputDir, relativeDir)
    await fs.mkdir(outDir, { recursive: true })
    await fs.writeFile(path.join(outDir, result.path.filename), result.content)
    renderedPages++
  })
}
const wallMs = performance.now() - started

sample()
clearInterval(timer)
const afterBuild = snapshot()
if (typeof global.gc === 'function') {
  global.gc()
}
const afterGc = snapshot()

await app.clearCache(true)

let manifestBytes = 0
try {
  manifestBytes = (await fs.stat(path.join(cacheDir, 'manifest.json'))).size
} catch {}

console.log(JSON.stringify({
  wallMs: +wallMs.toFixed(0),
  renderedPages,
  skippedPages,
  peak: {
    rssMb: toMb(peak.rss),
    heapUsedMb: toMb(peak.heapUsed),
    externalMb: toMb(peak.external),
    arrayBuffersMb: toMb(peak.arrayBuffers)
  },
  afterBuild,
  afterGc,
  manifestBytes
}))
