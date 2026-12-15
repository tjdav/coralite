import { join } from 'path'
import { access } from 'fs/promises'
import { pathToFileURL } from 'url'
import { displayError } from './build-utils.js'
import { defineConfig } from './config.js'
import { CoraliteError } from '../shared/errors.js'

/**
 * @import {CoraliteConfig} from '../../types/index.js'
 */

/**
 * Builds a path-qualified message for a configuration load failure, including
 * any nested causes.
 *
 * @param {any} error - Error thrown while loading or validating the config.
 * @param {string} filePath - Absolute config file path.
 * @returns {string} Human-readable failure message.
 */
function formatConfigLoadError (error, filePath) {
  const messages = []
  let current = error
  while (current !== null && current !== undefined) {
    const message = typeof current === 'string' ? current : current.message
    if (message && !messages.includes(message)) {
      messages.push(message)
    }
    current = typeof current === 'object' ? current.cause : undefined
  }
  if (messages.length === 0) {
    messages.push(String(error))
  }
  return `Failed to load configuration file ${filePath}: ${messages.join(': ')}`
}

/**
 * Loads the configuration for the Coralite project.
 *
 * @param {string|{ cwd?: string, silent?: boolean }|null} [cwd=process.cwd()] - The current working directory or options object.
 * @param {object} [options={}] - Additional options.
 * @param {boolean} [options.silent=false] - Whether to suppress error logs when config is missing or fails.
 * @returns {Promise<CoraliteConfig|null>} The configuration object containing path settings or null if no config found or invalid
 *
 * @example
 * ```js
 * import loadConfig from './loadConfig.js'
 *
 * const config = await loadConfig()
 * ```
 */
async function loadConfig (cwd = process.cwd(), { silent = false } = {}) {
  let targetCwd = typeof cwd === 'string' ? cwd : process.cwd()
  let isSilent = silent

  if (cwd && typeof cwd === 'object') {
    if (typeof cwd.cwd === 'string') {
      targetCwd = cwd.cwd
    }
    if (typeof cwd.silent === 'boolean') {
      isSilent = cwd.silent
    }
  }

  const filePath = join(targetCwd, 'coralite.config.js')
  const configPath = pathToFileURL(filePath)

  try {
    await access(configPath)
  } catch (error) {
    if (error.code === 'ENOENT') {
      if (!isSilent) {
        displayError('Configuration file not found', `Could not find coralite.config.js at ${configPath}`)
      }
      return null
    }
    if (!isSilent) {
      displayError('Failed to access configuration file', error)
    }
    return null
  }

  try {
    const config = await import(`${configPath.toString()}?t=${Date.now()}`)

    if (!config.default) {
      if (!isSilent) {
        displayError('Config file must export a default object')
      }
      return null
    }

    return defineConfig(config.default)
  } catch (error) {
    const message = formatConfigLoadError(error, filePath)
    if (!isSilent) {
      displayError(message, error)
    }
    throw new CoraliteError(message, {
      filePath,
      cause: error
    })
  }
}

/**
 * Creates a cached configuration loader for a project directory.
 *
 * The configuration is evaluated at most once per loader instance. Both a
 * successful load and a failure are cached and replayed to later callers, so
 * a broken configuration produces one error rather than being silently
 * replaced by defaults.
 *
 * @param {Object} [options] - Loader options.
 * @param {string} [options.cwd=process.cwd()] - Project directory.
 * @returns {{ getConfig: () => Promise<CoraliteConfig|null> }} Cached loader.
 */
export function createConfigLoader ({ cwd = process.cwd() } = {}) {
  let pending = null

  return {
    getConfig () {
      if (!pending) {
        pending = loadConfig(cwd, { silent: true })
      }
      return pending
    }
  }
}

export default loadConfig
