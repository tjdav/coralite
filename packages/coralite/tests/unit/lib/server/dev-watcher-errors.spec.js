import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createWatcherErrorHandler } from '../../../../lib/cli/server.js'

describe('createWatcherErrorHandler', () => {
  it('warns once for repeated ENOSPC errors', () => {
    const warnings = []
    const errors = []
    const handler = createWatcherErrorHandler({
      onWarning: message => warnings.push(message),
      onError: (message, error) => errors.push({
        message,
        error
      })
    })

    handler({ code: 'ENOSPC' })
    handler({ code: 'ENOSPC' })

    assert.equal(warnings.length, 1)
    assert.match(warnings[0], /ENOSPC/)
    assert.equal(errors.length, 0)
  })

  it('reports non-ENOSPC errors', () => {
    const errors = []
    const handler = createWatcherErrorHandler({
      onWarning: () => {
      },
      onError: (message, error) => errors.push({
        message,
        error
      })
    })

    const failure = new Error('boom')
    handler(failure)

    assert.equal(errors.length, 1)
    assert.equal(errors[0].message, 'File watcher error')
    assert.equal(errors[0].error, failure)
  })
})
