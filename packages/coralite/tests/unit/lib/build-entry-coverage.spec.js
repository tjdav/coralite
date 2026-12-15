import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join, dirname, resolve, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildOptions } from '../../../esbuild.config.js'

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const libRoot = join(packageRoot, 'lib')
// lib/server/* is bundled into this published entry, so relative
// import.meta.resolve() calls are evaluated from its dist location.
const bundledServerEntry = 'dist/lib/index.js'

/**
 * Recursively lists JavaScript files.
 *
 * @param {string} dir - Directory to walk.
 * @returns {string[]} Absolute file paths.
 */
function listJsFiles (dir) {
  const files = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...listJsFiles(full))
    } else if (entry.name.endsWith('.js')) {
      files.push(full)
    }
  }
  return files
}

/**
 * Normalizes a path to posix form for comparison.
 *
 * @param {string} value - Path.
 * @returns {string} Posix path.
 */
function toPosix (value) {
  return value.split(sep).join('/')
}

describe('package entry coverage', () => {
  it('emits every module resolved by import.meta.resolve at runtime', () => {
    const entryOutputs = new Set(
      buildOptions.entryPoints.map(entry => resolve(packageRoot, buildOptions.outdir, `${entry.out}.js`))
    )

    const missing = []
    for (const file of listJsFiles(libRoot)) {
      const source = readFileSync(file, 'utf8')
      for (const match of source.matchAll(/import\.meta\.resolve\(\s*'(\.[^']+)'/g)) {
        const resolved = toPosix(resolve(dirname(bundledServerEntry), match[1]))
        if (!entryOutputs.has(resolved)) {
          missing.push(`${toPosix(relative(packageRoot, file))} resolves ${match[1]} -> ${resolved}`)
        }
      }
    }

    assert.deepEqual(
      missing,
      [],
      `Runtime-resolved modules with no esbuild entry:\n  ${missing.join('\n  ')}`
    )
  })

  it('emits the store runtime used by the client bundle', () => {
    const outputs = buildOptions.entryPoints.map(entry => entry.out)
    assert.ok(outputs.includes('utils/store'), 'esbuild must emit utils/store for the client runtime')
  })
})
