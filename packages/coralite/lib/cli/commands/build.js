import colours from 'kleur'
import buildStyles from '../build-styles.js'
import { join, relative, dirname } from 'node:path'
import { existsSync, lstatSync, readdirSync, rmdirSync, unlinkSync } from 'node:fs'
import { deleteDirectoryRecursive, toMS, toTime, displayError, displayWarning, displayInfo } from '../build-utils.js'
import { syncPublicDirectory } from '../public-sync.js'
import { createCoralite } from 'coralite'
import { mkdir, writeFile } from 'node:fs/promises'
import ora from 'ora'
import { resolveWorkerCount, runParallelBuild } from './build-workers.js'

/**
 * @param {import('../../../types/index.js').CoraliteConfig} config - The configuration object.
 * @param {any} options - The CLI options.
 * @param {any} logger - The logger object.
 */
export async function buildCommand (config, options, logger = null) {
  const mode = 'build'
  const projectRoot = config.projectRoot || process.cwd()
  const PAD = '  '
  const border = '─'.repeat(Math.min(process.stdout.columns || 36, 36) / 2)
  const dash = colours.gray(' ─ ')

  const log = (msg) => {
    if (logger && logger.write) {
      logger.write(msg)
    } else {
      process.stdout.write(msg)
    }
  }

  const createSpinner = (text) => {
    if (logger && logger.spinner) {
      return logger.spinner(text)
    }
    return ora(text)
  }

  const internalLogger = {
    info: (msg) => {
      return logger && logger.info ? logger.info(msg) : displayInfo(msg)
    },
    warn: (msg) => {
      return logger && logger.warn ? logger.warn(msg) : displayWarning(msg)
    },
    error: (msg, err) => {
      return logger && logger.error ? logger.error(msg, err) : displayError(msg, err)
    }
  }

  if (options.verbose) {
    log('\n' + PAD + colours.yellow('Compiling Coralite... \n\n'))
    log(border + colours.inverse(` LOGS `) + border + '\n\n')
  } else {
    log('\n' + PAD + colours.yellow('Compiling Coralite... \n\n'))
  }

  if (options.clean) {
    deleteDirectoryRecursive(config.output)
  }

  const validFiles = new Set()
  const isDirectoryEntry = (entry, fullPath) => {
    if (entry.isDirectory()) {
      return true
    }
    if (entry.isFile() || entry.isSymbolicLink()) {
      return false
    }
    return lstatSync(fullPath).isDirectory()
  }
  let componentSpinner
  let incremental = options.incremental ?? true

  if (options.incrementalSource === 'cli') {
    incremental = options.incremental
  } else if (config.incremental !== undefined) {
    incremental = config.incremental
  }

  const coralite = await createCoralite({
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
    incremental,
    externalStyles: config.externalStyles?.length
      ? config.externalStyles
      : config.styles?.input?.map(input => {
        const ext = input.split('.').pop()
        return '/assets/css/' + input.split('/').pop().replace(`.${ext}`, '.css')
      }),
    baseURL: config.baseURL,
    cleanUrls: config.cleanUrls,
    output: config.output,
    projectRoot,
    cacheDir: join(projectRoot, '.coralite', 'build'),
    mode: 'production',
    compilerOptimizations: config.compilerOptimizations,
    reconcile: config.reconcile,
    listStrategy: config.listStrategy,
    preserveTestId: config.preserveTestId,
    suppressValidationWarnings: config.suppressValidationWarnings,
    onError: ({ level, message, error }) => {
      if (level === 'ERR') {
        internalLogger.error(message, error)
      } else if (level === 'WARN') {
        internalLogger.warn(message)
      } else {
        internalLogger.info(message)
      }
    }
  })

  /** @type {any} */
  let spinner = null
  let pageCount = 0
  let skippedCount = 0

  try {
    if (!options.verbose) {
      componentSpinner = createSpinner('Building components...').start()
    }

    const onComponentBuild = async (info) => {
      if (options.verbose) {
        for (const detail of info.details) {
          const status = detail.status === 'built' ? colours.green('[+] recompiled: ') : colours.gray('[-] cached:     ')
          const reason = detail.reason ? colours.gray(` (${detail.reason})`) : ''
          log(toTime() + status + detail.id + reason + '\n')
        }
      } else if (componentSpinner) {
        if (info.skipped > 0) {
          componentSpinner.succeed(`Components built (${info.completed} recompiled, ${info.skipped} cached)`)
        } else {
          componentSpinner.succeed(`Components built (${info.completed} recompiled)`)
        }
      }

      if (!options.verbose) {
        spinner = createSpinner('Building pages...').start()
      }
    }

    const buildOptions = {
      onComponentBuild
    }

    const updateSpinnerText = () => {
      if (skippedCount > 0) {
        spinner.text = `Building pages... (${pageCount} rendered, ${skippedCount} cached)`
      } else {
        spinner.text = `Building pages... (${pageCount} rendered)`
      }
    }

    const workerCount = resolveWorkerCount(options.workers ?? config.build?.workers)

    if (workerCount > 1) {
      if (componentSpinner) {
        componentSpinner.succeed('Components built')
      }
      const parallelSpinner = options.verbose
        ? null
        : createSpinner(`Building pages in ${workerCount} workers...`).start()
      try {
        const parallel = await runParallelBuild({
          app: coralite,
          config,
          projectRoot,
          workerCount,
          incremental
        })
        pageCount += parallel.renderedPages
        for (const file of parallel.validFiles) {
          validFiles.add(file)
        }
        parallelSpinner?.succeed(`Pages built (${pageCount} rendered across ${workerCount} workers)`)
      } catch (error) {
        parallelSpinner?.fail('Page build failed')
        throw error
      }
    } else {
      await coralite.build(null, buildOptions, async (result) => {
        const relativeDir = relative(config.pages, result.path.dirname)
        const outDir = join(config.output, relativeDir)
        const outFile = join(outDir, result.path.filename)

        validFiles.add(outFile)

        if (result.status === 'skipped') {
          skippedCount++
          if (options.verbose) {
            log(toTime() + colours.gray('[-] cached: ') + result.path.pathname + '\n')
          } else {
            updateSpinnerText()
          }
          return
        }

        if (result.status === 'failed' || typeof result.content !== 'string') {
          return undefined
        }

        await mkdir(outDir, { recursive: true })
        await writeFile(outFile, result.content)

        if (options.verbose) {
          log(toTime() + toMS(result.duration) + dash + result.path.pathname + '\n')
        } else {
          pageCount++
          updateSpinnerText()
        }
      })
    }

    if (coralite.outputFiles) {
      const assetsJsDir = join(config.output, 'assets', 'js')
      const assetsCssDir = join(config.output, 'assets', 'css')

      const assetWrites = Object.values(coralite.outputFiles).map(async (file) => {
        const isCSS = (file.path || file.hashedPath)?.endsWith('.css')
        const baseAssetsDir = isCSS ? assetsCssDir : assetsJsDir
        const outFile = file.outputDir
          ? join(config.output, file.outputDir, file.hashedPath)
          : join(baseAssetsDir, file.hashedPath)
        const contents = file.contents !== undefined ? file.contents : file.text

        validFiles.add(outFile)

        await mkdir(dirname(outFile), { recursive: true })
        await writeFile(outFile, contents)
        if (options.verbose) {
          log(toTime() + toMS(0) + dash + outFile + '\n')
        }
      })

      await Promise.all(assetWrites)
    }

    // Track assets from config to prevent them from being deleted as stale files
    if (config.assets) {
      for (const asset of config.assets) {
        const fullDestPath = join(config.output, asset.dest)
        const assetStat = lstatSync(fullDestPath, { throwIfNoEntry: false })
        if (assetStat) {
          if (assetStat.isDirectory()) {
            const trackFiles = (dir) => {
              const entries = readdirSync(dir, { withFileTypes: true })
              for (const entry of entries) {
                const fullPath = join(dir, entry.name)
                if (isDirectoryEntry(entry, fullPath)) {
                  trackFiles(fullPath)
                } else {
                  validFiles.add(fullPath)
                }
              }
            }
            trackFiles(fullDestPath)
          } else {
            validFiles.add(fullDestPath)
          }
        }
      }
    }

    if (!options.verbose && spinner) {
      if (skippedCount > 0) {
        spinner.succeed(`Pages built (${pageCount} rendered, ${skippedCount} cached)`)
      } else {
        spinner.succeed(`Pages built (${pageCount} rendered)`)
      }
    }

    const trackedFiles = coralite.getTrackedOutputFiles()
    for (const file of trackedFiles) {
      validFiles.add(file)
    }

    const publicDir = config.public

    if (publicDir && existsSync(publicDir)) {
      if (!options.verbose) {
        spinner = createSpinner('Syncing public directory...').start()
      }
      const publicSummary = await syncPublicDirectory(publicDir, config.output, {
        onFile: (filePath) => {
          validFiles.add(filePath)
        },
        onChange: options.verbose
          ? (change) => {
            log(toTime() + dash + change.action + ': ' + change.path + '\n')
          }
          : undefined
      })

      if (options.verbose) {
        log(toTime() + colours.gray(`${publicSummary.copied} copied, ${publicSummary.unchanged} unchanged\n`))
      } else {
        spinner.succeed(`Public directory synced (${publicSummary.copied} copied, ${publicSummary.unchanged} unchanged)`)
      }
    }

    if (config.styles && config.styles.input) {
      if (!options.verbose) {
        spinner = createSpinner('Building styles...').start()
      }

      const results = await buildStyles({
        input: config.styles.input,
        output: join(config.output, 'assets', 'css'),
        processors: config.styles.processors,
        minify: mode === 'build',
        sourcemap: mode !== 'build'
      })

      for (let i = 0; i < results.length; i++) {
        const result = results[i]

        for (const output of result.files) {
          validFiles.add(output)
        }

        if (options.verbose) {
          log(toTime() + toMS(result.duration) + dash + result.files[0] + '\n')
        }
      }

      if (!options.verbose) {
        spinner.succeed('Styles built')
      }
    }

    if (!options.clean) {
      if (!options.verbose) {
        spinner = createSpinner('Cleaning up stale files...').start()
      }

      const cleanupStaleFiles = (dir) => {
        if (!existsSync(dir)) {
          return
        }

        const entries = readdirSync(dir, { withFileTypes: true })
        for (const entry of entries) {
          const fullPath = join(dir, entry.name)

          if (isDirectoryEntry(entry, fullPath)) {
            cleanupStaleFiles(fullPath)
            if (readdirSync(fullPath).length === 0) {
              rmdirSync(fullPath)
            }
          } else if (!validFiles.has(fullPath)) {
            unlinkSync(fullPath)

            if (options.verbose) {
              log(toTime() + colours.gray('Deleted stale file: ') + fullPath + '\n')
            }
          }
        }
      }
      cleanupStaleFiles(config.output)

      if (!options.verbose) {
        spinner.succeed('Cleanup complete')
      }
    }
  } catch (error) {
    if (spinner) {
      spinner.fail('Build failed')
    }
    internalLogger.error('Build failed', error)
    throw error
  }
}
