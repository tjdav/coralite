import { before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createConfigFingerprint, serializeConfigSnapshot } from '../../../../lib/server/utils/config-fingerprint.js'
import { initHasher } from '../../../../lib/server/utils/manifest.js'

describe('config fingerprint', () => {
  before(async () => {
    await initHasher()
  })

  it('is stable for equivalent configurations', () => {
    const options = {
      csp: {
        enabled: true,
        injectMeta: true
      },
      baseURL: '/',
      mode: 'production'
    }
    assert.equal(serializeConfigSnapshot(options), serializeConfigSnapshot({ ...options }))
    assert.equal(
      createConfigFingerprint(serializeConfigSnapshot(options)),
      createConfigFingerprint(serializeConfigSnapshot({ ...options }))
    )
  })

  it('changes with output-affecting config values', () => {
    const base = {
      csp: {
        enabled: true,
        injectMeta: true
      },
      mode: 'production'
    }
    const changed = {
      ...base,
      csp: {
        enabled: true,
        injectMeta: false
      }
    }
    assert.notEqual(serializeConfigSnapshot(base), serializeConfigSnapshot(changed))
  })

  it('ignores plugin instances and file discovery paths', () => {
    const base = {
      csp: {
        enabled: true
      },
      mode: 'production'
    }
    const withExtras = {
      ...base,
      plugins: [{ name: 'a' }],
      pages: '/tmp/pages',
      components: '/tmp/components'
    }
    assert.equal(serializeConfigSnapshot(base), serializeConfigSnapshot(withExtras))
  })

  it('captures values at snapshot time', () => {
    const externalStyles = ['/a.css']
    const snapshot = serializeConfigSnapshot({ externalStyles })
    externalStyles.push('/generated.css')
    assert.equal(snapshot, serializeConfigSnapshot({ externalStyles: ['/a.css'] }))
  })
})
