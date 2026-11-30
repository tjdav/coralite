import fs from 'node:fs/promises'
import path from 'node:path'
import { performance } from 'node:perf_hooks'
import { createCoralite } from '../../lib/index.js'

const payload = JSON.parse(process.argv[2])

const createStarted = performance.now()
const app = await createCoralite({
  components: payload.componentsDir,
  pages: payload.pagesDir,
  projectRoot: payload.root,
  output: undefined,
  cacheDir: payload.cacheDir,
  mode: 'production',
  incremental: true
})
const createMs = performance.now() - createStarted

const buildStarted = performance.now()
const results = await app.build()
const buildMs = performance.now() - buildStarted

const writeStarted = performance.now()
const outputFiles = Object.values(app.outputFiles || {})
for (const file of outputFiles) {
  const isCss = (file.path || file.hashedPath || '').endsWith('.css')
  const baseDir = path.join(payload.root, 'assets', isCss ? 'css' : 'js')
  const outFile = file.outputDir
    ? path.join(payload.root, file.outputDir, file.hashedPath)
    : path.join(baseDir, file.hashedPath)
  await fs.mkdir(path.dirname(outFile), { recursive: true })
  await fs.writeFile(outFile, file.contents !== undefined ? file.contents : file.text)
}
const writeMs = performance.now() - writeStarted

await fs.writeFile(payload.reportPath, JSON.stringify({
  createMs: +createMs.toFixed(1),
  buildMs: +buildMs.toFixed(1),
  writeMs: +writeMs.toFixed(1),
  totalMs: +(createMs + buildMs + writeMs).toFixed(1),
  pages: results.length,
  outputFiles: outputFiles.length
}))
