import fs from 'node:fs/promises'
import fsSync from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import crypto from 'node:crypto'
import { spawn, execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../../..', import.meta.url))
const SCRIPTS_DIR = path.dirname(fileURLToPath(import.meta.url))
const WORKER = path.join(SCRIPTS_DIR, 'profile-cold-worker.js')
const ROWS = 2000

/**
 * Writes the cold-build fixture.
 *
 * @param {Object} fixture - Fixture directories.
 * @returns {Promise<void>} Resolves when the fixture exists.
 */
async function writeFixture (fixture) {
  await fs.mkdir(fixture.dataDir, { recursive: true })
  await fs.mkdir(fixture.componentsDir, { recursive: true })
  await fs.mkdir(path.join(fixture.pagesDir, 'products'), { recursive: true })

  for (let index = 0; index < ROWS; index++) {
    const id = `item-${String(index).padStart(5, '0')}`
    await fs.writeFile(path.join(fixture.dataDir, `${id}.json`), JSON.stringify({ title: `Item ${index}`, revision: 'r1' }))
  }

  await fs.writeFile(path.join(fixture.pagesDir, 'products', '[id].html'), `<!DOCTYPE html>
<html lang="en"><head><title>{{ title }}</title></head><body><h1>{{ title }}</h1></body></html>
<script type="module">
  export async function paths ({ app }) {
    const fs = await import('node:fs/promises')
    const path = await import('node:path')
    const files = await fs.readdir(path.join(app.options.projectRoot, 'data'))
    return files.filter(function (file) { return file.endsWith('.json') }).sort().map(function (file) { return { id: file.replace('.json', '') } })
  }

  export async function server ({ route, app }) {
    const fs = await import('node:fs/promises')
    const path = await import('node:path')
    const raw = await fs.readFile(path.join(app.options.projectRoot, 'data', route.params.id + '.json'), 'utf8')
    return { title: JSON.parse(raw).title }
  }
</script>`)
  await fs.writeFile(path.join(fixture.pagesDir, 'index.html'), '<!DOCTYPE html><html lang="en"><head><title>Home</title></head><body><h1>Home</h1></body></html>')
  await fs.writeFile(path.join(fixture.pagesDir, 'about.html'), '<!DOCTYPE html><html lang="en"><head><title>About</title></head><body><h1>About</h1></body></html>')
}

/**
 * Runs the worker with optional CPU profiling.
 *
 * @param {Object} payload - Worker payload.
 * @param {string[]} flags - Extra Node flags.
 * @returns {Promise<void>} Resolves when the worker exits cleanly.
 */
function runWorker (payload, flags = []) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [...flags, WORKER, JSON.stringify(payload)], { cwd: ROOT, stdio: ['ignore', 'ignore', 'pipe'] })
    let stderr = ''
    child.stderr.on('data', chunk => { stderr += chunk })
    child.on('error', reject)
    child.on('exit', (code) => {
      if (code === 0) {
        resolve()
      } else {
        reject(new Error(`worker exited ${code}: ${stderr}`))
      }
    })
  })
}

/**
 * Aggregates V8 CPU profile samples by function and source.
 *
 * @param {string} profilePath - Path to a .cpuprofile file.
 * @returns {Object} Top hotspots and sample metadata.
 */
async function summarizeProfile (profilePath) {
  const profile = JSON.parse(await fs.readFile(profilePath, 'utf8'))
  const nodes = new Map(profile.nodes.map(node => [node.id, node]))
  const counts = new Map()
  for (const id of profile.samples || []) {
    const frame = nodes.get(id)?.callFrame
    if (!frame) {
      continue
    }
    const name = frame.functionName || '(anonymous)'
    const file = path.basename(frame.url || '(native)')
    const key = `${name} @ ${file}`
    counts.set(key, (counts.get(key) || 0) + 1)
  }

  const totalSamples = (profile.samples || []).length
  const totalTime = (profile.timeDeltas || []).reduce((sum, value) => sum + value, 0) / 1000
  const perSampleMs = totalSamples > 0 ? totalTime / totalSamples : 0

  const hotspots = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 25)
    .map(([symbol, samples]) => ({ symbol, samples, approxMs: +(samples * perSampleMs).toFixed(1) }))

  return { totalSamples, totalMs: +totalTime.toFixed(1), hotspots }
}

/**
 * Computes provenance for the report.
 *
 * @returns {Object} Commit, dirty state and script fingerprint.
 */
function provenance () {
  const digest = crypto.createHash('sha256')
  for (const file of [fileURLToPath(import.meta.url), WORKER].sort()) {
    digest.update(path.basename(file))
    digest.update(fsSync.readFileSync(file))
  }
  let dirty = true
  try {
    dirty = execFileSync('git', ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' }).trim().length > 0
  } catch {}
  let commit = 'unknown'
  try {
    commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim()
  } catch {}
  return { commit, dirty, scriptHash: digest.digest('hex').slice(0, 12) }
}

const root = await fs.mkdtemp(path.join(os.tmpdir(), 'coralite-cold-profile-'))
const fixture = {
  root,
  dataDir: path.join(root, 'data'),
  pagesDir: path.join(root, 'pages'),
  componentsDir: path.join(root, 'components')
}
const profileDir = path.join(root, 'profile')
const timingsPath = path.join(root, 'timings.json')
const reportPath = path.resolve(ROOT, 'benchmarks/results/cold-build-profile.json')

try {
  await writeFixture(fixture)
  await fs.mkdir(profileDir, { recursive: true })
  const payload = { ...fixture, cacheDir: path.join(root, '.coralite'), reportPath: timingsPath }

  await runWorker(payload)
  const timings = JSON.parse(await fs.readFile(timingsPath, 'utf8'))

  const profilePayload = { ...payload, reportPath: path.join(root, 'profile-timings.json') }
  await runWorker(profilePayload, ['--cpu-prof', `--cpu-prof-dir=${profileDir}`])
  const profiles = (await fs.readdir(profileDir)).filter(file => file.endsWith('.cpuprofile'))
  if (profiles.length !== 1) {
    throw new Error(`expected one CPU profile, found ${profiles.length}`)
  }
  const profile = await summarizeProfile(path.join(profileDir, profiles[0]))

  const source = provenance()
  const report = {
    taskId: 'cold-build-profile',
    commit: source.commit,
    source: { scriptHash: source.scriptHash, dirty: source.dirty },
    runAt: new Date().toISOString(),
    machine: { cpu: os.cpus()[0]?.model, cores: os.cpus().length, nodeVersion: process.version },
    fixture: { rows: ROWS },
    timings,
    profile
  }
  await fs.mkdir(path.dirname(reportPath), { recursive: true })
  await fs.writeFile(reportPath, JSON.stringify(report, null, 2))
  console.log(JSON.stringify({ timings, hotspots: profile.hotspots.slice(0, 10) }, null, 2))
  console.log(`\nReport written to ${reportPath}`)
} finally {
  await fs.rm(root, { recursive: true, force: true })
}
