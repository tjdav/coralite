/**
 * Creates a bounded least-recently-used cache.
 *
 * Entries are evicted in least-recently-used order once the cache grows past
 * `maxEntries`. Both reads and writes refresh an entry's recency. A cap of `0`
 * disables storage entirely, and a non-finite cap leaves the cache unbounded.
 *
 * @param {Object} [options] - Cache options.
 * @param {number} [options.maxEntries=256] - Maximum retained entries.
 * @param {(value: any, key: any) => void} [options.onEvict] - Called for every evicted entry.
 * @returns {{
 *   get: (key: any) => any,
 *   set: (key: any, value: any) => void,
 *   delete: (key: any) => boolean,
 *   clear: () => void,
 *   size: number
 * }} Bounded cache.
 */
export function createLRUCache ({ maxEntries = 256, onEvict } = {}) {
  const entries = new Map()
  const max = Number.isFinite(maxEntries) ? Math.max(0, Math.floor(maxEntries)) : Infinity

  const evict = () => {
    while (entries.size > max) {
      const oldestKey = entries.keys().next().value
      const oldestValue = entries.get(oldestKey)
      entries.delete(oldestKey)
      if (onEvict) {
        onEvict(oldestValue, oldestKey)
      }
    }
  }

  return {
    get (key) {
      if (!entries.has(key)) {
        return undefined
      }
      const value = entries.get(key)
      entries.delete(key)
      entries.set(key, value)
      return value
    },

    set (key, value) {
      if (max === 0) {
        return
      }
      entries.delete(key)
      entries.set(key, value)
      evict()
    },

    delete (key) {
      return entries.delete(key)
    },

    clear () {
      entries.clear()
    },

    get size () {
      return entries.size
    }
  }
}
