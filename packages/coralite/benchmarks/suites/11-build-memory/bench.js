import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const CHILD_PATH = path.join(__dirname, 'child.js')
const RSS_BUDGET_MB = 2048

/**
 * Writes the fixture files for a synthetic dynamic-route site.
 *
 * @param {Object} fixture - Fixture directories.
 * @param {number} rows - Number of dynamic records to generate.
 * @returns {Promise<void>} Resolves when all fixture files exist.
 */
async function writeFixture (fixture, rows) {
  await fs.mkdir(fixture.dataDir, { recursive: true })
  await fs.mkdir(fixture.pagesDir, { recursive: true })
  await fs.mkdir(fixture.componentsDir, { recursive: true })

  for (let index = 0; index < rows; index++) {
    const id = `item-${String(index).padStart(5, '0')}`
    await fs.writeFile(path.join(fixture.dataDir, `${id}.json`), JSON.stringify({ title: `Item ${index}` }))
  }

  const pageSource = `<!DOCTYPE html>
<html lang="en">
<head><title>{{ title }}</title></head>
<body><h1>{{ title }}</h1></body>
</html>

<script type="module">
  export async function paths ({ app }) {
    const fs = await import('node:fs/promises')
    const path = await import('node:path')
    const files = await fs.readdir(path.join(app.options.projectRoot, 'data'))
    return files
      .filter(function (file) { return file.endsWith('.json') })
      .sort()
      .map(function (file) { return { id: file.replace('.json', '') } })
  }

  export async function server ({ route, app }) {
    const fs = await import('node:fs/promises')
    const path = await import('node:path')
    const raw = await fs.readFile(path.join(app.options.projectRoot, 'data', route.params.id + '.json'), 'utf8')
    const record = JSON.parse(raw)
    return { title: record.title }
  }
</script>`

  await fs.mkdir(path.join(fixture.pagesDir, 'products'), { recursive: true })
  await fs.writeFile(path.join(fixture.pagesDir, 'products', '[id].html'), pageSource)
  await fs.writeFile(path.join(fixture.pagesDir, 'index.html'), '<!DOCTYPE html><html lang="en"><head><title>Home</title></head><body><h1>Home</h1></body></html>')

  await fs.writeFile(path.join(fixture.root, 'coralite.config.js'), `export default {
  output: ${JSON.stringify(fixture.outputDir)},
  components: ${JSON.stringify(fixture.componentsDir)},
  pages: ${JSON.stringify(fixture.pagesDir)}
}
`)
}

/**
 * Runs one build in a child process with a heap cap.
 *
 * @param {Object} fixture - Fixture directories.
 * @param {number} heapCapMb - V8 old-space limit for the child.
 * @param {number} [concurrency] - Page render concurrency for the child.
 * @param {number} [workers] - Worker threads for the child build.
 * @returns {Object} Either parsed child metrics or an out-of-memory record.
 */
function runChild (fixture, heapCapMb, concurrency, workers) {
  const args = [`--max-old-space-size=${heapCapMb}`, '--expose-gc', CHILD_PATH, fixture.root]
  if (typeof concurrency === 'number') {
    args.push(String(concurrency))
  }
  if (typeof workers === 'number') {
    if (typeof concurrency !== 'number') {
      args.push('')
    }
    args.push(String(workers))
  }
  const res = spawnSync(process.execPath, args, {
    encoding: 'utf8',
    env: { ...process.env }
  })

  if (res.status !== 0) {
    const stderr = res.stderr || ''
    const oom = /heap out of memory|Reached heap limit|Allocation failed|ERR_WORKER_OUT_OF_MEMORY|memory limit/i.test(stderr)
    return {
      oom: true,
      oomConfirmed: oom,
      exitCode: res.status,
      signal: res.signal,
      heapCapMb,
      stderrTail: stderr.trim().split('\n').slice(-6).join('\n')
    }
  }

  const lastLine = (res.stdout || '').trim().split('\n').at(-1)
  return {
    oom: false,
    heapCapMb,
    ...JSON.parse(lastLine)
  }
}

/**
 * Benchmarks peak memory of a production build on a synthetic dynamic-route site.
 *
 * Each measurement runs in a child process with a heap cap, so exceeding the
 * cap is recorded as an out-of-memory result instead of crashing the runner.
 *
 * @param {Object} options - Suite options.
 * @param {number} [options.rows] - Number of dynamic records to generate.
 * @param {number} [options.heapCapMb] - Heap cap for each child process.
 * @param {number} [options.concurrency] - Page render concurrency for the child.
 * @param {number} [options.workers] - Worker threads for the child build.
 * @param {number} [options.iterations] - Child runs per measurement.
 * @returns {Promise<Object>} Scenario metrics keyed by scenario name.
 */
export async function runBuildMemorySuite ({ rows = 10000, heapCapMb = 4096, concurrency, workers, iterations = 1 } = {}) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'coralite-build-memory-'))
  const fixture = {
    root,
    dataDir: path.join(root, 'data'),
    pagesDir: path.join(root, 'pages'),
    componentsDir: path.join(root, 'components'),
    outputDir: path.join(root, 'dist'),
    cacheDir: path.join(root, '.coralite')
  }

  try {
    await writeFixture(fixture, rows)

    const samples = []
    for (let iteration = 0; iteration < iterations; iteration++) {
      await fs.rm(fixture.cacheDir, { recursive: true, force: true })
      await fs.rm(fixture.outputDir, { recursive: true, force: true })
      samples.push(runChild(fixture, heapCapMb, concurrency, workers))
    }

    const successful = samples.filter(sample => !sample.oom)
    const oomRuns = samples.length - successful.length
    const scenario = {
      rows,
      heapCapMb,
      concurrency: concurrency ?? 'default',
      workers: workers ?? 1,
      runs: samples.length,
      oomRuns
    }

    if (successful.length > 0) {
      const peak = key => +Math.max(...successful.map(sample => sample.peak[key])).toFixed(1)
      const peakRssMb = peak('rssMb')

      Object.assign(scenario, {
        wallMs: Math.round(successful.reduce((sum, sample) => sum + sample.wallMs, 0) / successful.length),
        renderedPages: Math.round(successful.reduce((sum, sample) => sum + sample.renderedPages, 0) / successful.length),
        peakRssMb,
        peakHeapUsedMb: peak('heapUsedMb'),
        afterBuildHeapMb: +Math.max(...successful.map(sample => sample.afterBuild.heapUsedMb)).toFixed(1),
        afterBuildRssMb: +Math.max(...successful.map(sample => sample.afterBuild.rssMb)).toFixed(1),
        afterGcHeapMb: +Math.max(...successful.map(sample => sample.afterGc.heapUsedMb)).toFixed(1),
        afterGcRssMb: +Math.max(...successful.map(sample => sample.afterGc.rssMb)).toFixed(1),
        manifestMB: +Math.max(...successful.map(sample => sample.manifestBytes / 1024 / 1024)).toFixed(1),
        externalMb: peak('externalMb'),
        arrayBuffersMb: peak('arrayBuffersMb')
      })

      if (workers > 1) {
        Object.assign(scenario, {
          rssBudgetMb: RSS_BUDGET_MB,
          withinRssBudget: peakRssMb <= RSS_BUDGET_MB
        })
      }
    }

    if (oomRuns > 0) {
      const failed = samples.find(sample => sample.oom)
      Object.assign(scenario, {
        oomConfirmed: Boolean(failed.oomConfirmed),
        exitCode: failed.exitCode,
        signal: failed.signal,
        stderrTail: failed.stderrTail || ''
      })
    }

    return { [`rows${rows}${workers > 1 ? `w${workers}` : ''}`]: scenario }
  } finally {
    await fs.rm(root, { recursive: true, force: true })
  }
}
