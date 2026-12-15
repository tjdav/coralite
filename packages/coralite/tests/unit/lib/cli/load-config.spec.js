import { describe, it } from 'node:test'
import { strict as assert } from 'node:assert'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createConfigLoader, default as loadConfig } from '../../../../lib/cli/load-config.js'

describe('createConfigLoader', () => {
  it('caches a successful config load', async () => {
    const root = await mkdtemp(join(tmpdir(), 'coralite-loader-'))
    const configPath = join(root, 'coralite.config.js')
    try {
      await writeFile(configPath, `export default { components: 'components', pages: 'pages', output: 'dist', cleanUrls: false }\n`)
      const loader = createConfigLoader({ cwd: root })
      const first = await loader.getConfig()
      assert.equal(first.cleanUrls, false)

      await writeFile(configPath, `export default { components: 'components', pages: 'pages', output: 'dist', cleanUrls: true }\n`)
      const second = await loader.getConfig()
      assert.equal(second, first, 'second call should reuse the cached config')
    } finally {
      await rm(root, {
        recursive: true,
        force: true
      })
    }
  })

  it('propagates evaluation errors with the config path and caches the failure', async () => {
    const root = await mkdtemp(join(tmpdir(), 'coralite-loader-'))
    try {
      await writeFile(join(root, 'coralite.config.js'), `throw new Error('config boom')\n`)
      const loader = createConfigLoader({ cwd: root })
      const firstError = await loader.getConfig().then(() => null, error => error)
      assert.ok(firstError, 'invalid config should reject')
      assert.match(firstError.message, /config boom/)
      assert.match(firstError.message, /coralite\.config\.js/)

      const secondError = await loader.getConfig().then(() => null, error => error)
      assert.equal(secondError, firstError, 'failure should be cached')
    } finally {
      await rm(root, {
        recursive: true,
        force: true
      })
    }
  })

  it('resolves null when no config exists', async () => {
    const root = await mkdtemp(join(tmpdir(), 'coralite-loader-'))
    try {
      const loader = createConfigLoader({ cwd: root })
      assert.equal(await loader.getConfig(), null)
    } finally {
      await rm(root, {
        recursive: true,
        force: true
      })
    }
  })

  it('loadConfig wraps validation failures with the file path', async () => {
    const root = await mkdtemp(join(tmpdir(), 'coralite-loader-'))
    try {
      await writeFile(join(root, 'coralite.config.js'), `export default { components: 123, pages: 'pages', output: 'dist' }\n`)
      const error = await loadConfig(root, { silent: true }).then(() => null, err => err)
      assert.ok(error)
      assert.match(error.message, /coralite\.config\.js/)
    } finally {
      await rm(root, {
        recursive: true,
        force: true
      })
    }
  })
})
