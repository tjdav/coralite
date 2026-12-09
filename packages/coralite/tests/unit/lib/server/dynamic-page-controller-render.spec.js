import '../../setup.js'
import { describe, it, before, after } from 'node:test'
import assert from 'node:assert'
import { join } from 'node:path'
import { mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { createCoralite } from '../../../../lib/server/create.js'

describe('Dynamic page controller rendering', () => {
  const TEST_DIR = join(tmpdir(), 'coralite-dynamic-controller-')
  const PAGES_DIR = join(TEST_DIR, 'pages')
  const COMPONENTS_DIR = join(TEST_DIR, 'components')
  const OUTPUT_DIR = join(TEST_DIR, 'dist')

  let app

  before(async () => {
    await mkdir(join(PAGES_DIR, 'posts'), { recursive: true })
    await mkdir(COMPONENTS_DIR, { recursive: true })
    await mkdir(OUTPUT_DIR, { recursive: true })

    const postPage = `<!DOCTYPE html>
<html lang="en">
<head><title>{{ title }}</title></head>
<body><h1>{{ title }}</h1></body>
</html>

<script type="module">
  export function paths () {
    return [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
  }

  export function server ({ route }) {
    return { title: 'Post ' + route.params.id }
  }

  export function client () {}
</script>`
    await writeFile(join(PAGES_DIR, 'posts', '[id].html'), postPage)

    app = await createCoralite({
      components: COMPONENTS_DIR,
      pages: PAGES_DIR,
      output: OUTPUT_DIR,
      mode: 'production',
      incremental: false
    })
  })

  after(async () => {
    if (app) {
      await app.clearCache(true)
    }
    await rm(TEST_DIR, {
      recursive: true,
      force: true
    })
  })

  it('strips the page controller script from every enumerated output', async () => {
    const results = await app.build()
    const postResults = results.filter(result => result.route?.path?.startsWith('/posts/'))

    assert.strictEqual(postResults.length, 3, `Expected 3 post outputs, got ${postResults.length}`)

    for (const result of postResults) {
      assert.ok(
        !result.content.includes('export function paths'),
        `Controller script should be stripped from ${result.route.path}, got: ${result.content.slice(-500)}`
      )
      assert.ok(
        !result.content.includes('export function server'),
        `Controller script should be stripped from ${result.route.path}, got: ${result.content.slice(-500)}`
      )
    }
  })

  it('serializes each output with its own page url', async () => {
    const results = await app.build()
    const postResults = results.filter(result => result.route?.path?.startsWith('/posts/'))

    assert.strictEqual(postResults.length, 3, `Expected 3 post outputs, got ${postResults.length}`)

    for (const result of postResults) {
      const match = result.content.match(/"state":\{"page":\{"url":\{"pathname":"([^"]*)"/)
      assert.ok(match, `Expected a serialized page url in ${result.route.path}`)
      const pathname = match[1].replaceAll('\\u002F', '/')
      assert.strictEqual(pathname, result.route.path, `Serialized page url should match the rendered route for ${result.route.path}`)
    }
  })
})
