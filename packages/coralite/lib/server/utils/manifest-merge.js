import { createEmptyManifest } from './manifest-store.js'

/**
 * Merges manifests produced by parallel builds into a single manifest.
 *
 * Parallel builds share the original manifest but render disjoint sets of
 * pages, so their entries are complementary. Maps are unioned in worker
 * order (later workers win on identical keys), dependency page lists are
 * deduplicated, and the route table is taken from the last worker that has
 * one (every worker derives it from the same pages, so it is identical).
 *
 * @param {Object[]} manifests - Manifests in deterministic worker order.
 * @returns {Object} The merged manifest.
 */
export function mergeManifests (manifests) {
  const merged = createEmptyManifest()

  for (const manifest of manifests) {
    if (!manifest) {
      continue
    }
    Object.assign(merged.physical, manifest.physical)
    Object.assign(merged.virtual, manifest.virtual)
    Object.assign(merged.components, manifest.components)

    for (const [id, pages] of Object.entries(manifest.dependencies || {})) {
      merged.dependencies[id] = [...new Set([...(merged.dependencies[id] || []), ...pages])]
    }

    if (manifest.routes) {
      merged.routes = manifest.routes
    }

    if (manifest.testingMocksHash !== undefined) {
      merged.testingMocksHash = manifest.testingMocksHash
    }

    if (manifest.storeHash !== undefined) {
      merged.storeHash = manifest.storeHash
    }

    if (manifest.configFingerprint !== undefined) {
      merged.configFingerprint = manifest.configFingerprint
    }

    if (Array.isArray(manifest.failed)) {
      merged.failed = [...new Set([...(merged.failed || []), ...manifest.failed])]
    }
  }

  return merged
}
