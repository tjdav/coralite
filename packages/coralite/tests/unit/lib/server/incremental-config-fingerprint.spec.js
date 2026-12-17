import { describe, it } from 'node:test'
import assert from 'node:assert'
import createCoralite from '../../../../lib/server/create.js'
import { join } from 'node:path'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'

describe('incremental cache configuration fingerprint', () => {
  it('rebuilds pages when only the CSP config changes', async () => {
    const tmpDir = await mkdtemp(join(tmpdir(), 'coralite-config-fingerprint-'))
    try {
      await mkdir(join(tmpDir, 'pages'), { recursive: true })
      await mkdir(join(tmpDir, 'components'), { recursive: true })
      await writeFile(join(tmpDir, 'pages', 'index.html'), `<!DOCTYPE html>
<html>
  <head><title>Fingerprint</title></head>
  <body><h1>Hello</h1></body>
</html>`)

      const options = {
        pages: join(tmpDir, 'pages'),
        components: join(tmpDir, 'components'),
        cacheDir: join(tmpDir, '.coralite'),
        mode: 'production',
        csp: {
          enabled: true,
          injectMeta: true
        }
      }

      const first = await createCoralite(options)
      const firstResults = await first.build(null, { incremental: true })
      const firstPage = firstResults.find(result => result.type === 'page')
      assert.ok(firstPage.content.includes('Content-Security-Policy'))

      const second = await createCoralite({
        ...options,
        csp: {
          enabled: true,
          injectMeta: false
        }
      })
      const secondResults = await second.build(null, { incremental: true })
      assert.ok(secondResults.every(result => result.status !== 'skipped'), 'a config change must not reuse cached output')
      const secondPage = secondResults.find(result => result.type === 'page')
      assert.ok(!secondPage.content.includes('Content-Security-Policy'))

      const third = await createCoralite({
        ...options,
        csp: {
          enabled: true,
          injectMeta: false
        }
      })
      const thirdResults = await third.build(null, { incremental: true })
      assert.ok(thirdResults.every(result => result.status === 'skipped'), 'an unchanged config should still reuse cached output')
    } finally {
      await rm(tmpDir, {
        recursive: true,
        force: true
      })
    }
  })
})
