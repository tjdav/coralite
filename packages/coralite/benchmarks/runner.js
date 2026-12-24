import process from 'node:process'
import fs from 'node:fs'
import crypto from 'node:crypto'
import path from 'node:path'
import os from 'node:os'
import { execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { printTerminalResults, writeJSONResults, writeMarkdownResults } from './utils/reporter.js'
import { triggerGC } from './utils/memory.js'
import { compareAgainstBaseline, DEFAULT_BASELINE_PATH } from './utils/regression.js'
import { runBundleHydrationSuite } from './suites/02-bundle-hydration/bench.js'
import { runInternalSuite } from './suites/04-internal/bench.js'
import { runStressLifecycleSuite } from './suites/05-stress-lifecycle/bench.js'
import { runHydrationPayloadSuite } from './suites/06-hydration-payload/bench.js'
import { runBuildPerformanceSuite } from './suites/07-build-performance/bench.js'
import { runManifestStoreSuite } from './suites/08-manifest-store/bench.js'
import { runLocaleChunksSuite } from './suites/09-locale-chunks/bench.js'
import { runListsStoreSuite } from './suites/10-lists-store/bench.js'
import { runBuildMemorySuite } from './suites/11-build-memory/bench.js'
import { runPublicSyncSuite } from './suites/12-public-sync/bench.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

/**
 * Parses command line arguments.
 *
 * @returns {Object} Parsed CLI options.
 */
function parseArgs () {
  const args = process.argv.slice(2)
  const flags = {
    help: false,
    suite: 'all',
    json: false,
    iterations: 9,
    rows: 1000,
    files: 10000,
    checkRegression: false,
    warnOnly: false,
    saveBaseline: false,
    taskId: 'adhoc',
    phase: 'after',
    save: false,
    frameworks: null,
    store: 'all',
    mode: 'all',
    variant: 'current',
    concurrency: undefined,
    heapCap: undefined,
    workers: undefined
  }

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '--help' || arg === '-h') {
      flags.help = true
    } else if (arg.startsWith('--suite=')) {
      flags.suite = arg.split('=')[1]
    } else if (arg === '-s' && i + 1 < args.length) {
      flags.suite = args[++i]
    } else if (arg.startsWith('--store=')) {
      flags.store = arg.split('=')[1]
    } else if (arg.startsWith('--mode=')) {
      flags.mode = arg.split('=')[1]
    } else if (arg.startsWith('--variant=')) {
      flags.variant = arg.split('=')[1]
    } else if (arg.startsWith('--concurrency=')) {
      flags.concurrency = parseInt(arg.split('=')[1], 10) || undefined
    } else if (arg === '--concurrency' && i + 1 < args.length) {
      flags.concurrency = parseInt(args[++i], 10) || undefined
    } else if (arg.startsWith('--heap-cap=')) {
      flags.heapCap = parseInt(arg.split('=')[1], 10) || undefined
    } else if (arg === '--heap-cap' && i + 1 < args.length) {
      flags.heapCap = parseInt(args[++i], 10) || undefined
    } else if (arg.startsWith('--workers=')) {
      flags.workers = parseInt(arg.split('=')[1], 10) || undefined
    } else if (arg === '--workers' && i + 1 < args.length) {
      flags.workers = parseInt(args[++i], 10) || undefined
    } else if (arg.startsWith('--frameworks=')) {
      flags.frameworks = arg.split('=')[1].split(',').map(s => s.trim()).filter(Boolean)
    } else if (arg === '--frameworks' && i + 1 < args.length) {
      flags.frameworks = args[++i].split(',').map(s => s.trim()).filter(Boolean)
    } else if (arg.startsWith('--task-id=')) {
      flags.taskId = arg.split('=')[1]
    } else if (arg === '--task-id' && i + 1 < args.length) {
      flags.taskId = args[++i]
    } else if (arg.startsWith('--phase=')) {
      flags.phase = arg.split('=')[1]
    } else if (arg === '--phase' && i + 1 < args.length) {
      flags.phase = args[++i]
    } else if (arg === '--save') {
      flags.save = true
    } else if (arg === '--json') {
      flags.json = true
    } else if (arg === '--check-regression') {
      flags.checkRegression = true
    } else if (arg === '--warn-only') {
      flags.warnOnly = true
    } else if (arg === '--save-baseline') {
      flags.saveBaseline = true
    } else if (arg.startsWith('--iterations=')) {
      flags.iterations = parseInt(arg.split('=')[1], 10) || 9
    } else if (arg === '-i' && i + 1 < args.length) {
      flags.iterations = parseInt(args[++i], 10) || 9
    } else if (arg.startsWith('--rows=')) {
      flags.rows = parseInt(arg.split('=')[1], 10) || 1000
    } else if (arg === '-r' && i + 1 < args.length) {
      flags.rows = parseInt(args[++i], 10) || 1000
    } else if (arg.startsWith('--files=')) {
      flags.files = parseInt(arg.split('=')[1], 10) || 10000
    } else if (arg === '--files' && i + 1 < args.length) {
      flags.files = parseInt(args[++i], 10) || 10000
    }
  }

  return flags
}

/**
 * Prints usage CLI help text.
 */
function printHelp () {
  console.log(`
Coralite Benchmark Runner CLI

Usage:
  node --expose-gc --experimental-vm-modules ./benchmarks/runner.js [options]

Options:
  --help, -h          Display formatted CLI usage and exit
  --suite=<name>, -s  Run a specific benchmark suite (bundle-hydration, hydration-payload, internal, stress, build-performance, manifest-store, locale-chunks, lists-store, build-memory, public-sync or all [default: all])
  --frameworks=<list> Comma-separated list of frameworks to include in bundle-hydration (coraliteDynamic, react, vue, svelte)
  --store=<name>      Manifest store strategy for the manifest-store suite (legacy, compact, sharded, all)
  --mode=<name>       Strategy for the locale-chunks suite (plain, locales, all)
  --variant=<name>    Fixture variant for build-performance (legacy, current)
  --rows=<n>, -r      Number of dynamic records for build-performance and build-memory (default: 1000)
  --files=<n>         Number of public files for public-sync (default: 10000)
  --concurrency=<n>   Page render concurrency for build-memory (default: framework default)
  --heap-cap=<mb>     Heap cap for each build-memory child process (default: 4096)
  --workers=<n>       Worker threads for build-memory (default: 1)
  --task-id=<id>      Identifier for the result file (default: adhoc)
  --phase=<phase>     Phase of run: before, after, baseline (default: after)
  --save              Write results to benchmarks/results/<task-id>.json
  --json              Write benchmark results to packages/coralite/benchmarks/results/latest.json
  --check-regression  Compare run against baseline.json and exit with code 1 on regression
  --warn-only         Print regression warnings without exiting with code 1
  --save-baseline     Save current run results to baselines/baseline.json
  --iterations=<n>, -i Set iteration count per test (default: 9)
`)
}

/**
 * Captures host machine metadata.
 *
 * @returns {Object} Machine metadata object.
 */
function getMachineInfo () {
  let cpu = null
  let cores = null
  let osName = null

  try {
    const cpus = os.cpus()
    if (cpus && cpus.length > 0) {
      cpu = cpus[0].model || null
      cores = cpus.length
    }
  } catch {}

  try {
    osName = `${os.type()} ${os.release()}`
  } catch {}

  return {
    cpu,
    cores,
    os: osName,
    nodeVersion: process.version || null
  }
}

/**
 * Resolves the current short git commit hash.
 *
 * @returns {string} Short commit hash or 'unknown'.
 */
function getCommitHash () {
  try {
    return execSync('git rev-parse --short HEAD', { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return 'unknown'
  }
}

/**
 * Fingerprints the benchmark suite sources and records working-tree state.
 *
 * @returns {Object} Suite hash and dirty-state metadata.
 */
function getSourceFingerprint () {
  const files = [path.join(__dirname, 'runner.js')]
  const walk = (directory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const filePath = path.join(directory, entry.name)
      if (entry.isDirectory()) {
        walk(filePath)
      } else if (entry.name.endsWith('.js')) {
        files.push(filePath)
      }
    }
  }
  walk(path.join(__dirname, 'suites'))
  for (const name of ['utils/reporter.js', 'utils/stats.js', 'utils/memory.js']) {
    files.push(path.join(__dirname, name))
  }

  const digest = crypto.createHash('sha256')
  for (const filePath of files.sort()) {
    digest.update(path.relative(__dirname, filePath))
    digest.update(fs.readFileSync(filePath))
  }

  let status = ''
  try {
    status = execSync('git status --porcelain', { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {}

  return {
    suiteHash: digest.digest('hex').slice(0, 12),
    dirty: status.length > 0,
    dirtyEntries: status ? status.split('\n').length : 0
  }
}

/**
 * Formats raw benchmark metrics into the standard task result schema.
 *
 * @param {Object} resultsData - Raw benchmark execution metrics.
 * @param {string} taskId - Identifier for the performance task.
 * @param {string} phase - Benchmark phase (before, after, baseline).
 * @param {Object} sourceFingerprint - Provenance captured before the run.
 * @returns {Object} Schema-compliant result object.
 */
function formatTaskResults (resultsData, taskId, phase, sourceFingerprint) {
  const bundleRaw = resultsData.suites?.['bundle-hydration']?.coraliteDynamic

  const results = {}

  if (bundleRaw) {
    results['bundle-hydration'] = {
      rawJsKb: bundleRaw.rawKB,
      gzipJsKb: bundleRaw.gzipKB,
      hydrationMs: bundleRaw.hydrationMS,
      ttiMs: bundleRaw.ttiMS
    }
  }

  const hydrationPayload = resultsData.suites?.['hydration-payload']
  if (hydrationPayload) {
    results['hydration-payload'] = {}
    for (const [scenario, metrics] of Object.entries(hydrationPayload)) {
      results['hydration-payload'][scenario] = {
        htmlRawKb: metrics.htmlRawKB,
        htmlGzipKb: metrics.htmlGzipKB,
        hydrationRawKb: metrics.hydrationRawKB,
        hydrationGzipKb: metrics.hydrationGzipKB,
        jsRawKb: metrics.jsRawKB,
        jsGzipKb: metrics.jsGzipKB,
        instances: metrics.instances,
        bytesPerInstance: metrics.bytesPerInstance
      }
    }
  }

  const buildPerformance = resultsData.suites?.['build-performance']
  if (buildPerformance) {
    results['build-performance'] = {}
    for (const [scenario, metrics] of Object.entries(buildPerformance)) {
      results['build-performance'][scenario] = {
        wallMs: metrics.wallMs,
        wallSpreadMs: metrics.wallSpreadMs,
        serverCalls: metrics.serverCalls,
        skippedPages: metrics.skippedPages,
        renderedPages: metrics.renderedPages,
        manifestBytes: metrics.manifestBytes,
        outputHtmlFiles: metrics.outputHtmlFiles,
        rows: metrics.rows
      }
    }
  }

  const manifestStore = resultsData.suites?.['manifest-store']
  if (manifestStore) {
    results['manifest-store'] = {}
    for (const [strategy, metrics] of Object.entries(manifestStore)) {
      results['manifest-store'][strategy] = {
        loadMs: metrics.loadMs,
        loadSpreadMs: metrics.loadSpreadMs,
        saveMs: metrics.saveMs,
        saveSpreadMs: metrics.saveSpreadMs,
        bytes: metrics.bytes,
        entries: metrics.entries,
        shards: metrics.shards
      }
    }
  }

  const localeChunks = resultsData.suites?.['locale-chunks']
  if (localeChunks) {
    results['locale-chunks'] = {}
    for (const [strategy, metrics] of Object.entries(localeChunks)) {
      results['locale-chunks'][strategy] = {
        warmMs: metrics.warmMs,
        warmSpreadMs: metrics.warmSpreadMs,
        editMs: metrics.editMs,
        editSpreadMs: metrics.editSpreadMs,
        renderedOnEdit: metrics.renderedOnEdit,
        skippedOnEdit: metrics.skippedOnEdit,
        runtimeChunkStable: metrics.runtimeChunkStable,
        enChunkStable: metrics.enChunkStable
      }
    }
  }

  const listsStore = resultsData.suites?.['lists-store']
  if (listsStore) {
    results['lists-store'] = {}
    for (const [scenario, metrics] of Object.entries(listsStore)) {
      results['lists-store'][scenario] = {
        medianMs: metrics.medianMs,
        spreadMs: metrics.spreadMs,
        iterations: metrics.iterations
      }
    }
  }

  const buildMemory = resultsData.suites?.['build-memory']
  if (buildMemory) {
    results['build-memory'] = {}
    for (const [scenario, metrics] of Object.entries(buildMemory)) {
      results['build-memory'][scenario] = {
        rows: metrics.rows,
        heapCapMb: metrics.heapCapMb,
        concurrency: metrics.concurrency,
        workers: metrics.workers,
        runs: metrics.runs,
        oomRuns: metrics.oomRuns,
        oomConfirmed: metrics.oomConfirmed,
        exitCode: metrics.exitCode,
        stderrTail: metrics.stderrTail,
        wallMs: metrics.wallMs,
        renderedPages: metrics.renderedPages,
        peakRssMb: metrics.peakRssMb,
        rssBudgetMb: metrics.rssBudgetMb,
        withinRssBudget: metrics.withinRssBudget,
        peakHeapUsedMb: metrics.peakHeapUsedMb,
        afterBuildHeapMb: metrics.afterBuildHeapMb,
        afterBuildRssMb: metrics.afterBuildRssMb,
        afterGcHeapMb: metrics.afterGcHeapMb,
        afterGcRssMb: metrics.afterGcRssMb,
        manifestMB: metrics.manifestMB,
        externalMb: metrics.externalMb,
        arrayBuffersMb: metrics.arrayBuffersMb
      }
    }
  }

  const publicSync = resultsData.suites?.['public-sync']
  if (publicSync) {
    results['public-sync'] = {}
    for (const [scenario, metrics] of Object.entries(publicSync)) {
      results['public-sync'][scenario] = {
        wallMs: metrics.wallMs,
        wallSpreadMs: metrics.wallSpreadMs,
        copied: metrics.copied,
        unchanged: metrics.unchanged,
        bytesCopied: metrics.bytesCopied,
        files: metrics.files
      }
    }
  }

  return {
    taskId,
    phase,
    commit: getCommitHash(),
    source: sourceFingerprint,
    runAt: resultsData.timestamp,
    machine: getMachineInfo(),
    results
  }
}

/**
 * Main benchmark execution entry point.
 *
 * @returns {Promise<void>}
 */
async function main () {
  const flags = parseArgs()
  const sourceFingerprint = getSourceFingerprint()

  if (flags.help) {
    printHelp()
    process.exit(0)
  }

  triggerGC()

  const resultsData = {
    timestamp: new Date().toISOString(),
    environment: {
      node: process.version,
      platform: process.platform,
      arch: process.arch
    },
    suites: {}
  }

  const selectedSuite = flags.suite.toLowerCase()
  const VALID_SUITES = ['all', 'bundle-hydration', 'bundle', 'hydration', 'internal', 'stress', 'lifecycle', 'hydration-payload', 'payload', 'build-performance', 'manifest-store', 'locale-chunks', 'lists-store', 'build-memory', 'public-sync']

  if (!VALID_SUITES.includes(selectedSuite)) {
    console.error(`\n❌ Error: Unknown suite "${flags.suite}".`)
    console.error(`   Allowed suites: ${VALID_SUITES.join(', ')}\n`)
    process.exit(1)
  }

  if (selectedSuite === 'all' || selectedSuite === 'bundle-hydration' || selectedSuite === 'bundle' || selectedSuite === 'hydration') {
    const bundleResults = await runBundleHydrationSuite({
      iterations: flags.iterations,
      frameworks: flags.frameworks
    })
    resultsData.suites['bundle-hydration'] = bundleResults
    triggerGC()
  }

  if (selectedSuite === 'all' || selectedSuite === 'internal') {
    const internalResults = await runInternalSuite()
    resultsData.suites.internal = internalResults
    triggerGC()
  }

  if (selectedSuite === 'all' || selectedSuite === 'stress' || selectedSuite === 'lifecycle') {
    const stressResults = await runStressLifecycleSuite({
      iterations: flags.iterations
    })
    resultsData.suites['stress-lifecycle'] = stressResults
    triggerGC()
  }

  if (selectedSuite === 'all' || selectedSuite === 'hydration-payload' || selectedSuite === 'payload') {
    const hydrationPayloadResults = await runHydrationPayloadSuite()
    resultsData.suites['hydration-payload'] = hydrationPayloadResults
    triggerGC()
  }

  if (selectedSuite === 'build-performance') {
    const buildPerformanceResults = await runBuildPerformanceSuite({ rows: flags.rows, iterations: flags.iterations, variant: flags.variant })
    resultsData.suites['build-performance'] = buildPerformanceResults
    triggerGC()
  }

  if (selectedSuite === 'manifest-store') {
    const manifestStoreResults = await runManifestStoreSuite({ store: flags.store, iterations: flags.iterations })
    resultsData.suites['manifest-store'] = manifestStoreResults
    triggerGC()
  }

  if (selectedSuite === 'locale-chunks') {
    const localeChunksResults = await runLocaleChunksSuite({ mode: flags.mode, iterations: flags.iterations })
    resultsData.suites['locale-chunks'] = localeChunksResults
    triggerGC()
  }

  if (selectedSuite === 'lists-store') {
    const listsStoreResults = await runListsStoreSuite({ iterations: flags.iterations })
    resultsData.suites['lists-store'] = listsStoreResults
    triggerGC()
  }

  if (selectedSuite === 'build-memory') {
    const buildMemoryResults = await runBuildMemorySuite({ rows: flags.rows, concurrency: flags.concurrency, heapCapMb: flags.heapCap, workers: flags.workers })
    resultsData.suites['build-memory'] = buildMemoryResults
    triggerGC()
  }

  if (selectedSuite === 'public-sync') {
    const publicSyncResults = await runPublicSyncSuite({ files: flags.files, iterations: flags.iterations })
    resultsData.suites['public-sync'] = publicSyncResults
    triggerGC()
  }

  printTerminalResults(resultsData)
  writeMarkdownResults(resultsData)

  const taskResult = formatTaskResults(resultsData, flags.taskId, flags.phase, sourceFingerprint)

  if (flags.save) {
    const resultsDir = path.resolve(__dirname, '../../../benchmarks/results')
    if (!fs.existsSync(resultsDir)) {
      fs.mkdirSync(resultsDir, { recursive: true })
    }
    const targetFile = path.join(resultsDir, `${flags.taskId}.json`)
    fs.writeFileSync(targetFile, JSON.stringify(taskResult, null, 2), 'utf-8')
    console.log(`\n✅ Benchmark results successfully saved to ${targetFile}`)
  } else {
    console.log('\n--- Task Result JSON (stdout) ---')
    console.log(JSON.stringify(taskResult, null, 2))
  }

  if (flags.saveBaseline) {
    writeJSONResults(resultsData, DEFAULT_BASELINE_PATH)
    console.log(`Baseline successfully saved to ${DEFAULT_BASELINE_PATH}`)
  } else if (flags.json || selectedSuite === 'all') {
    writeJSONResults(resultsData)
    console.log('Results successfully written to packages/coralite/benchmarks/results/latest.json')
  }

  if (flags.checkRegression) {
    console.log('\n--- Checking Performance Regressions against Baseline ---')
    const checkResult = compareAgainstBaseline(resultsData)
    if (checkResult.error) {
      console.log(`ℹ️ Note: No baseline found at ${DEFAULT_BASELINE_PATH}.\n   Skipping regression checks. Run 'pnpm run bench:save-baseline' to save a baseline snapshot.`)
      process.exit(0)
    } else if (checkResult.regressions.length === 0) {
      console.log('✅ Zero performance regressions detected.')
    } else {
      console.log('\n⚠️ Performance Comparisons:')
      console.table(checkResult.regressions.map(r => ({
        Suite: r.suite,
        Item: r.item,
        Metric: r.metric,
        Baseline: r.baseline,
        Current: r.current,
        'Diff %': `${r.diffPercent}%`,
        Status: r.isError ? '❌ FAIL' : '⚠️ WARN'
      })))

      if (!checkResult.passed) {
        if (flags.warnOnly) {
          console.log('\n⚠️ Performance regressions detected but --warn-only flag is set. Exiting cleanly with code 0.')
        } else {
          console.error('\n❌ Performance regression check failed!')
          process.exit(1)
        }
      }
    }
  }
}

main().catch((err) => {
  console.error('Benchmark execution error:', err)
  process.exit(1)
})
