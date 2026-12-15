/**
 * Regenerates website/src/data/benchmarks.json from a saved js-framework-benchmark
 * artifact (benchmarks/results/external/jfb-<date>.json).
 *
 * Usage: node scripts/update-compare-stats.js [artifactPath]
 */

import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SCRIPT_BENCHMARKS = [
  '01_run1k',
  '02_replace1k',
  '03_update10th1k_x16',
  '04_select1k',
  '05_swap1k',
  '07_create10k',
  '08_create1k-after1k_x2',
  '09_clear1k_x8'
]

const DISPLAY_ORDER = [
  {
    id: 'coralite',
    name: 'Coralite',
    match: /^coralite-v/
  },
  {
    id: 'vanilla',
    name: 'Vanilla JS',
    match: /^vanillajs/
  },
  {
    id: 'svelte',
    name: 'Svelte',
    match: /^svelte-v/
  },
  {
    id: 'lit',
    name: 'Lit',
    match: /^lit-v/
  },
  {
    id: 'react',
    name: 'React',
    match: /^react-hooks-v/
  }
]

const BASELINE_ID = 'vanilla'

/**
 * Computes the median of a numeric list.
 * @param {number[]} values - Samples.
 * @returns {number} Median.
 */
function median (values) {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/**
 * Computes the geometric mean of a numeric list.
 * @param {number[]} values - Samples.
 * @returns {number} Geometric mean.
 */
function geometricMean (values) {
  return Math.exp(values.reduce((sum, value) => sum + Math.log(value), 0) / values.length)
}

/**
 * Reduces one aggregated benchmark entry to per-metric medians.
 * @param {Object} entry - Raw result entry with arrays or stats objects.
 * @returns {Object<string, number>} Metric medians.
 */
function mediansOf (entry) {
  /** @type {Object<string, number>} */
  const output = {}
  for (const [metric, value] of Object.entries(entry.values)) {
    if (Array.isArray(value)) {
      output[metric] = median(value)
    } else if (typeof value === 'number') {
      output[metric] = value
    } else {
      output[metric] = value.median
    }
  }
  return output
}

const artifactArg = process.argv[2]
const here = path.dirname(fileURLToPath(import.meta.url))
const artifactPath = artifactArg
  ? path.resolve(process.cwd(), artifactArg)
  : path.resolve(here, '../benchmarks/results/external/jfb-2026-12-09-compare.json')
const targetPath = path.resolve(here, '../src/data/benchmarks.json')

const raw = JSON.parse(await fs.readFile(artifactPath, 'utf8'))

const byFramework = new Map()
for (const entry of raw.results) {
  if (!byFramework.has(entry.framework)) {
    byFramework.set(entry.framework, new Map())
  }
  byFramework.get(entry.framework).set(entry.benchmark, mediansOf(entry))
}

const frameworks = []
for (const target of DISPLAY_ORDER) {
  const match = [...byFramework.keys()].find(name => target.match.test(name))
  if (!match) {
    continue
  }
  const benchmarks = byFramework.get(match)
  const scriptSamples = SCRIPT_BENCHMARKS.map(id => benchmarks.get(id)?.script).filter(value => typeof value === 'number')
  const totalSamples = SCRIPT_BENCHMARKS.map(id => benchmarks.get(id)?.total).filter(value => typeof value === 'number')
  frameworks.push({
    id: target.id,
    name: target.name,
    harnessName: match,
    scriptMs: Number(geometricMean(scriptSamples).toFixed(2)),
    totalMs: Number(geometricMean(totalSamples).toFixed(1)),
    memoryMb: Number(benchmarks.get('21_ready-memory')?.DEFAULT.toFixed(3))
  })
}

/** @type {Object<string, number|null>} */
const select = {}
for (const framework of frameworks) {
  const entry = byFramework.get(framework.harnessName).get('04_select1k')
  select[framework.id] = entry ? Number((entry.script ?? entry.total).toFixed(2)) : null
}

const coralite = frameworks.find(framework => framework.id === 'coralite')
const baseline = frameworks.find(framework => framework.id === BASELINE_ID)

const output = {
  run: {
    date: raw.timestamp ? raw.timestamp.slice(0, 10) : new Date().toISOString().slice(0, 10),
    artifact: path.relative(path.resolve(here, '../..'), artifactPath).split(path.sep).join('/'),
    machine: raw.machine?.cpu || null,
    baseline: BASELINE_ID,
    scriptIndex: 'Geometric mean of the eight interaction benchmarks (01-09 excluding 21), medians per benchmark.'
  },
  frameworks,
  select: {
    coraliteMs: select.coralite,
    vanillaMs: select.vanilla,
    othersMs: Math.min(...frameworks.filter(framework => framework.id !== 'coralite' && typeof select[framework.id] === 'number').map(framework => select[framework.id]))
  },
  headline: {
    coraliteVsBaseline: Number((coralite.scriptMs / baseline.scriptMs).toFixed(2)),
    coraliteVsSlowest: Number((Math.max(...frameworks.map(framework => framework.scriptMs)) / coralite.scriptMs).toFixed(1))
  }
}

await fs.writeFile(targetPath, JSON.stringify(output, null, 2) + '\n', 'utf8')
console.log(`Wrote ${path.relative(here, targetPath)} from ${path.relative(here, artifactPath)}`)
for (const framework of frameworks) {
  console.log(`  ${framework.name.padEnd(12)} script ${String(framework.scriptMs).padStart(6)} ms  memory ${framework.memoryMb} MB`)
}
