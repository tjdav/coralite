import { existsSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Resolves an explicit path, a config property, or the first existing default candidate.
 *
 * @param {string|boolean|undefined} explicitPath - Explicit CLI path; `false` disables the target.
 * @param {string} configProp - Config property name to fall back to.
 * @param {string[]} defaultCandidates - Candidate paths checked relative to cwd.
 * @param {any} [config=null] - Resolved Coralite config.
 * @param {string} [cwd=process.cwd()] - Current working directory.
 * @returns {string|null} Resolved path or null.
 */
export function resolvePath (explicitPath, configProp, defaultCandidates, config = null, cwd = process.cwd()) {
  if (typeof explicitPath === 'boolean' && !explicitPath) {
    return null
  }

  if (typeof explicitPath === 'string') {
    return explicitPath
  }

  if (config && typeof config[configProp] === 'string') {
    return config[configProp]
  }

  for (const cand of defaultCandidates) {
    if (existsSync(join(cwd, cand))) {
      return cand
    }
  }

  return null
}

/**
 * Resolves target directory or file relative to cwd.
 *
 * @param {string|null} targetPath - Relative or absolute target path.
 * @param {string} cwd - Current working directory.
 * @returns {string|null} Existing target path or null.
 */
export function resolveTargetDir (targetPath, cwd) {
  if (!targetPath || typeof targetPath !== 'string') {
    return null
  }
  const relativePath = join(cwd, targetPath)
  if (existsSync(relativePath)) {
    return relativePath
  }
  if (existsSync(targetPath)) {
    return targetPath
  }
  return null
}
