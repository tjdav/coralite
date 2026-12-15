/**
 * Worker entry for parallel production builds.
 *
 * The project configuration is re-loaded in this isolate because plugin
 * instances and page exports are not structured-cloneable. The worker builds
 * an assigned subset of pages, writes their HTML to the shared output
 * directory, and leaves its manifest in a per-worker cache directory for the
 * main thread to merge.
 */

import fs from 'node:fs/promises'
import path from 'node:path'
import { workerData } from 'node:worker_threads'
import loadConfig from './load-config.js'
import { createCoralite } from 'coralite'

const job = workerData
const config = await loadConfig(job.projectRoot)
const pagesDir = config.pages
const validFiles = []
const renderedResults = []

const app = await createCoralite({
  components: config.components,
  pages: config.pages,
  fixtures: config.fixtures,
  exclude: config.exclude,
  plugins: Array.isArray(config.plugins) ? config.plugins : [],
  concurrency: config.build?.concurrency ?? config.concurrency,
  manifestShards: config.build?.manifestShards,
  i18n: config.i18n,
  store: config.store,
  assets: config.assets,
  styles: config.styles,
  csp: config.csp,
  externalStyles: config.externalStyles,
  baseURL: config.baseURL,
  cleanUrls: config.cleanUrls,
  output: config.output,
  projectRoot: job.projectRoot,
  cacheDir: job.cacheDir,
  mode: 'production',
  compilerOptimizations: config.compilerOptimizations,
  reconcile: config.reconcile,
  listStrategy: config.listStrategy,
  preserveTestId: config.preserveTestId,
  suppressValidationWarnings: config.suppressValidationWarnings
})

await app.build(job.buildPaths, {
  dynamicPaths: job.dynamicPaths,
  skipAfterBuildHooks: true
}, async (result) => {
  renderedResults.push({
    type: result.type,
    path: result.path,
    route: result.route,
    status: result.status
  })

  const relativeDir = path.relative(pagesDir, result.path.dirname)
  const outDir = path.join(config.output, relativeDir)
  const outFile = path.join(outDir, result.path.filename)

  // Skipped pages keep their existing output: mark it valid so the CLI's
  // stale-file cleanup does not delete it.
  validFiles.push(outFile)

  if (result.status === 'skipped' || result.status === 'failed' || typeof result.content !== 'string') {
    return
  }

  await fs.mkdir(outDir, { recursive: true })
  await fs.writeFile(outFile, result.content)
})

for (const file of app.getTrackedOutputFiles()) {
  validFiles.push(file)
}

if (job.writeAssets) {
  for (const file of Object.values(app.outputFiles || {})) {
    const isCss = (file.path || file.hashedPath || '').endsWith('.css')
    const baseDir = path.join(config.output, 'assets', isCss ? 'css' : 'js')
    const outFile = file.outputDir
      ? path.join(config.output, file.outputDir, file.hashedPath)
      : path.join(baseDir, file.hashedPath)
    await fs.mkdir(path.dirname(outFile), { recursive: true })
    await fs.writeFile(outFile, file.contents !== undefined ? file.contents : file.text)
    validFiles.push(outFile)
  }
}

await fs.writeFile(job.filesPath, JSON.stringify(validFiles))
await fs.writeFile(job.resultsPath, JSON.stringify(renderedResults))

process.exit(0)
