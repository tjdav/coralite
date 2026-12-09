import { describe, it } from 'node:test'
import { strict as assert } from 'node:assert'
import { createLRUCache } from '../../../../lib/shared/lru-cache.js'

describe('createLRUCache', () => {
  it('evicts the least recently used entry past the cap', () => {
    const cache = createLRUCache({ maxEntries: 2 })
    cache.set('a', 1)
    cache.set('b', 2)
    cache.set('c', 3)

    assert.equal(cache.get('a'), undefined)
    assert.equal(cache.get('b'), 2)
    assert.equal(cache.get('c'), 3)
    assert.equal(cache.size, 2)
  })

  it('refreshes recency on get', () => {
    const cache = createLRUCache({ maxEntries: 2 })
    cache.set('a', 1)
    cache.set('b', 2)
    cache.get('a')
    cache.set('c', 3)

    assert.equal(cache.get('a'), 1)
    assert.equal(cache.get('b'), undefined)
    assert.equal(cache.get('c'), 3)
  })

  it('reports evicted entries to onEvict', () => {
    const evicted = []
    const cache = createLRUCache({
      maxEntries: 1,
      onEvict: (value, key) => evicted.push([key, value])
    })
    cache.set('a', 1)
    cache.set('b', 2)

    assert.deepEqual(evicted, [['a', 1]])
  })

  it('can disable storage with maxEntries 0', () => {
    const cache = createLRUCache({ maxEntries: 0 })
    cache.set('a', 1)

    assert.equal(cache.get('a'), undefined)
    assert.equal(cache.size, 0)
  })

  it('supports delete and clear', () => {
    const cache = createLRUCache({ maxEntries: 4 })
    cache.set('a', 1)
    cache.set('b', 2)
    assert.equal(cache.delete('a'), true)
    assert.equal(cache.get('a'), undefined)
    cache.clear()
    assert.equal(cache.size, 0)
  })
})
