import { describe, it } from 'node:test'
import { strict as assert } from 'node:assert'
import { partitionBuild, resolveWorkerCount, resolveWorkerHeapMb } from '../../../../lib/cli/commands/build-workers.js'
import { routeParamsKey } from '../../../../lib/server/route.js'

/**
 * Builds a minimal collection item.
 *
 * @param {string} pathname - Page file path.
 * @param {Object} [page] - Page metadata.
 * @returns {Object} Collection item.
 */
function pageItem (pathname, page = {}) {
  const parts = pathname.split('/')
  return {
    path: {
      dirname: parts.slice(0, -1).join('/') || '/',
      filename: parts.at(-1)
    },
    result: { page }
  }
}

describe('resolveWorkerCount', () => {
  it('defaults to one worker', () => {
    assert.equal(resolveWorkerCount(undefined), 1)
    assert.equal(resolveWorkerCount(null), 1)
  })

  it('caps auto at four workers', () => {
    assert.equal(resolveWorkerCount('auto', 24), 4)
    assert.equal(resolveWorkerCount('auto', 8), 4)
    assert.equal(resolveWorkerCount('auto', 3), 2)
    assert.equal(resolveWorkerCount('auto', 1), 1)
  })

  it('accepts numeric strings from the CLI', () => {
    assert.equal(resolveWorkerCount('3'), 3)
    assert.equal(resolveWorkerCount('2.9'), 2)
  })

  it('rejects invalid values', () => {
    assert.throws(() => resolveWorkerCount('nope'), /Invalid worker count/)
    assert.throws(() => resolveWorkerCount('0'), /Invalid worker count/)
    assert.throws(() => resolveWorkerCount(0), /Invalid worker count/)
    assert.throws(() => resolveWorkerCount(-2), /Invalid worker count/)
  })
})

describe('resolveWorkerHeapMb', () => {
  it('splits the RSS budget across workers', () => {
    assert.equal(resolveWorkerHeapMb(2), 850)
    assert.equal(resolveWorkerHeapMb(4), 425)
  })

  it('keeps a minimum heap for very high worker counts', () => {
    assert.equal(resolveWorkerHeapMb(100), 128)
  })

  it('honours a custom budget and reserve', () => {
    assert.equal(resolveWorkerHeapMb(4, 1024, 224), 200)
  })
})

describe('partitionBuild', () => {
  const pages = {
    collection: {
      'pages/index.html': pageItem('pages/index.html'),
      'pages/about.html': pageItem('pages/about.html'),
      'pages/posts/[id].html': pageItem('pages/posts/[id].html', {
        enumeratedPaths: [{ id: '1' }, { id: '2' }]
      }),
      'pages/items/[id].html': pageItem('pages/items/[id].html', {
        enumeratedPaths: [{ id: '1' }, { id: '2' }]
      })
    }
  }

  it('assigns every static page file to exactly one worker', () => {
    const jobs = partitionBuild(pages, 2)
    const owners = new Map()

    for (const [index, job] of jobs.entries()) {
      for (const pagePath of job.buildPaths) {
        if (!pagePath.includes('posts') && !pagePath.includes('items')) {
          assert.ok(!owners.has(pagePath), `${pagePath} assigned to more than one worker`)
          owners.set(pagePath, index)
        }
      }
    }

    assert.equal(owners.size, 2)
  })

  it('splits dynamic param keys disjointly across workers', () => {
    const jobs = partitionBuild(pages, 2)
    const keysByWorker = jobs.map(job => new Set(job.dynamicPaths.map(routeParamsKey)))

    for (const key of keysByWorker[0]) {
      assert.ok(!keysByWorker[1].has(key), `key ${key} assigned to both workers`)
    }
    assert.deepEqual([...keysByWorker[0]].sort(), ['"id":"1"'])
    assert.deepEqual([...keysByWorker[1]].sort(), ['"id":"2"'])
  })

  it('deduplicates param keys enumerated by more than one page', () => {
    const jobs = partitionBuild(pages, 4)
    const allKeys = jobs.flatMap(job => job.dynamicPaths.map(routeParamsKey))

    assert.deepEqual(allKeys.sort(), ['"id":"1"', '"id":"2"'])
  })

  it('gives every worker all dynamic page files', () => {
    const jobs = partitionBuild(pages, 3)

    for (const job of jobs) {
      assert.ok(job.buildPaths.includes('pages/posts/[id].html'))
      assert.ok(job.buildPaths.includes('pages/items/[id].html'))
    }
  })

  it('handles very large enumerated path lists without exceeding the call stack', () => {
    const enumeratedPaths = Array.from({ length: 200000 }, (_, index) => ({ id: String(index) }))
    const largePages = {
      collection: {
        'pages/big/[id].html': pageItem('pages/big/[id].html', { enumeratedPaths })
      }
    }
    const jobs = partitionBuild(largePages, 4)
    const total = jobs.reduce((sum, job) => sum + job.dynamicPaths.length, 0)

    assert.equal(total, 200000)
  })
})
