import { performance } from 'node:perf_hooks'
import { listsPlugin } from '../../../plugins/lists.js'
import { calculateMedian } from '../../utils/stats.js'

const flush = () => new Promise(resolve => queueMicrotask(resolve))

/**
 * Builds keyed list items for the store benchmarks.
 *
 * @param {number} count - Number of items.
 * @returns {Array<{ id: number, label: string }>} Items keyed by id.
 */
function buildItems (count) {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    label: `item-${index}`
  }))
}

/**
 * Measures one operation across several samples.
 *
 * setup runs outside the timer so each sample starts from a known state;
 * action runs inside the timer and is awaited (including the store's
 * microtask flush) so the sample covers the full notification pipeline.
 *
 * @param {Object} options - Measurement options.
 * @param {() => any|Promise<any>} options.setup - Untimed state preparation, returns the action argument.
 * @param {(context: any) => Promise<void>} options.action - Timed operation.
 * @param {number} options.iterations - Samples to collect.
 * @returns {Promise<{ medianMs: number, spreadMs: number, iterations: number }>} Sample statistics.
 */
async function measureOperation ({ setup, action, iterations }) {
  const samples = []
  for (let iteration = 0; iteration < iterations; iteration++) {
    const context = await setup()
    const started = performance.now()
    await action(context)
    samples.push(performance.now() - started)
  }

  return {
    medianMs: +calculateMedian(samples).toFixed(3),
    spreadMs: +(Math.max(...samples) - Math.min(...samples)).toFixed(3),
    iterations
  }
}

/**
 * Benchmarks the lists store bookkeeping and notification pipeline.
 *
 * @param {Object} [options] - Suite options.
 * @param {number} [options.iterations] - Samples per operation.
 * @returns {Promise<Object>} Operation metrics keyed by scenario.
 */
export async function runListsStoreSuite ({ iterations = 21 } = {}) {
  const phase1 = await listsPlugin.client.context({})
  const { createStore } = phase1({})

  const createSubscribedStore = () => {
    const store = createStore({ key: item => item.id })
    store.subscribe(() => {})
    return store
  }

  const createPrefilledStore = async (count) => {
    const store = createSubscribedStore()
    store.set(buildItems(count))
    await flush()
    return store
  }

  const results = {}

  results.set1k = await measureOperation({
    setup: () => createSubscribedStore(),
    action: async (store) => {
      store.set(buildItems(1000))
      await flush()
    },
    iterations
  })

  results.set10k = await measureOperation({
    setup: () => createSubscribedStore(),
    action: async (store) => {
      store.set(buildItems(10000))
      await flush()
    },
    iterations
  })

  results.update100 = await measureOperation({
    setup: () => createPrefilledStore(1000),
    action: async (store) => {
      store.batch(() => {
        for (let id = 1; id <= 1000; id += 10) {
          store.update(id, { label: `updated-${id}` })
        }
      })
      await flush()
    },
    iterations
  })

  results.swap = await measureOperation({
    setup: () => createPrefilledStore(1000),
    action: async (store) => {
      store.swap(2, 999)
      await flush()
    },
    iterations
  })

  results.remove100 = await measureOperation({
    setup: () => createPrefilledStore(1000),
    action: async (store) => {
      const ids = store.all().slice(0, 100).map(item => item.id)
      for (const id of ids) {
        store.remove(id)
      }
      await flush()
    },
    iterations
  })

  results.append1k = await measureOperation({
    setup: () => createPrefilledStore(1000),
    action: async (store) => {
      store.appendMany(buildItems(1000).map(item => ({
        ...item,
        id: item.id + 1000
      })))
      await flush()
    },
    iterations
  })

  results.clear = await measureOperation({
    setup: () => createPrefilledStore(1000),
    action: async (store) => {
      store.clear()
      await flush()
    },
    iterations
  })

  return results
}
