import { describe, it } from 'node:test'
import { strict as assert } from 'node:assert'
import { createEmptyManifest } from '../../../../../lib/server/utils/manifest-store.js'
import { mergeManifests } from '../../../../../lib/server/utils/manifest-merge.js'

/**
 * Builds a manifest representing one worker's view of a shared build.
 *
 * @param {Object} options - Worker manifest options.
 * @param {string[]} options.rendered - Output paths this worker rendered.
 * @param {Object<string, string[]>} [options.dependencies] - Component page lists.
 * @param {string[]} [options.failed] - Failed page paths.
 * @returns {Object} Manifest fixture.
 */
function workerManifest ({ rendered, dependencies = {}, failed = [] }) {
  const manifest = createEmptyManifest()
  for (const outPath of rendered) {
    manifest.physical[outPath] = {
      mtime: 1,
      size: 10,
      hash: `hash:${outPath}`,
      cacheKey: `key:${outPath}`
    }
    manifest.virtual[outPath] = { cacheKey: `key:${outPath}` }
  }
  manifest.dependencies = dependencies
  manifest.components = { 'x-card': { hash: 'card-hash' } }
  manifest.routes = { patterns: ['/products/[id]/'] }
  manifest.failed = failed
  return manifest
}

describe('mergeManifests', () => {
  it('unions physical and virtual entries from disjoint workers', () => {
    const merged = mergeManifests([
      workerManifest({ rendered: ['/a/'] }),
      workerManifest({ rendered: ['/b/', '/c/'] })
    ])

    assert.deepEqual(Object.keys(merged.physical).sort(), ['/a/', '/b/', '/c/'])
    assert.deepEqual(Object.keys(merged.virtual).sort(), ['/a/', '/b/', '/c/'])
    assert.equal(merged.physical['/b/'].hash, 'hash:/b/')
  })

  it('deduplicates dependency page lists while preserving order', () => {
    const merged = mergeManifests([
      workerManifest({
        rendered: ['/a/'],
        dependencies: { 'x-card': ['/a/', '/b/'] }
      }),
      workerManifest({
        rendered: ['/b/'],
        dependencies: { 'x-card': ['/b/', '/c/'] }
      })
    ])

    assert.deepEqual(merged.dependencies['x-card'], ['/a/', '/b/', '/c/'])
  })

  it('keeps the route table and unions failed pages', () => {
    const merged = mergeManifests([
      workerManifest({
        rendered: ['/a/'],
        failed: ['/bad-1/']
      }),
      workerManifest({
        rendered: ['/b/'],
        failed: ['/bad-2/', '/bad-1/']
      })
    ])

    assert.deepEqual(merged.routes, { patterns: ['/products/[id]/'] })
    assert.deepEqual(merged.failed, ['/bad-1/', '/bad-2/'])
  })

  it('preserves the testing mocks hash so the next build is not forced to rebuild', () => {
    const first = workerManifest({ rendered: ['/a/'] })
    first.testingMocksHash = 'mocks-hash'
    const merged = mergeManifests([first, workerManifest({ rendered: ['/b/'] })])
    assert.equal(merged.testingMocksHash, 'mocks-hash')
  })

  it('preserves the store hash so the next build is not forced to rebuild', () => {
    const first = workerManifest({ rendered: ['/a/'] })
    first.storeHash = 'store-hash'
    const merged = mergeManifests([first, workerManifest({ rendered: ['/b/'] })])
    assert.equal(merged.storeHash, 'store-hash')
  })

  it('preserves the config fingerprint so the next build is not forced to rebuild', () => {
    const first = workerManifest({ rendered: ['/a/'] })
    first.configFingerprint = 'config-hash'
    const merged = mergeManifests([first, workerManifest({ rendered: ['/b/'] })])
    assert.equal(merged.configFingerprint, 'config-hash')
  })

  it('produces the same result as a single-worker manifest', () => {
    const single = workerManifest({
      rendered: ['/a/', '/b/'],
      dependencies: { 'x-card': ['/a/', '/b/'] }
    })
    const merged = mergeManifests([
      workerManifest({
        rendered: ['/a/'],
        dependencies: { 'x-card': ['/a/'] }
      }),
      workerManifest({
        rendered: ['/b/'],
        dependencies: { 'x-card': ['/b/'] }
      })
    ])

    assert.deepEqual(merged, single)
  })

  it('ignores missing manifests', () => {
    const merged = mergeManifests([null, workerManifest({ rendered: ['/a/'] })])
    assert.deepEqual(Object.keys(merged.physical), ['/a/'])
  })
})
