import pkg from '../../../package.json' with { type: 'json' }
import { hash } from './manifest.js'
import { stableSerialize } from './cache-key.js'

/**
 * Options that can change rendered output without changing any input file.
 * Plugin instances, file discovery paths and store/mocks are excluded: plugin
 * output is not stable-serializable, and the store and testing mocks are
 * already hashed separately inside the manifest.
 */
const FINGERPRINT_KEYS = [
  'baseURL',
  'cleanUrls',
  'compilerOptimizations',
  'csp',
  'externalStyles',
  'i18n',
  'listStrategy',
  'manifestShards',
  'mode',
  'output',
  'preserveTestId',
  'reconcile',
  'styles'
]

/**
 * Serializes the output-affecting build configuration and Coralite version.
 *
 * Snapshot eagerly: some option arrays are mutated in place during a build,
 * so serializing at fingerprint time would produce unstable values. Hashing is
 * deferred to {@link createConfigFingerprint} because the hasher is
 * initialized after plugins are set up.
 *
 * @param {Object} [options={}] - Normalized build options.
 * @returns {string} Stable serialized configuration.
 */
export function serializeConfigSnapshot (options = {}) {
  const snapshot = {
    version: pkg.version
  }
  for (const key of FINGERPRINT_KEYS) {
    snapshot[key] = options[key]
  }
  return stableSerialize(snapshot)
}

/**
 * Hashes a configuration snapshot produced by {@link serializeConfigSnapshot}.
 *
 * @param {string} serializedSnapshot - Stable serialized configuration.
 * @returns {string} Short stable hash.
 */
export function createConfigFingerprint (serializedSnapshot) {
  return hash(serializedSnapshot)
}
