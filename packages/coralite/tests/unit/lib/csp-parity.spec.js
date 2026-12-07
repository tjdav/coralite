import { describe, it } from 'node:test'
import assert from 'node:assert'
import createCoralite from '../../../lib/server/create.js'
import { calculateHash } from '../../../lib/server/utils/csp.js'
import { join } from 'node:path'
import { mkdir, mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'

let tmpDir

async function setupTestProject () {
  tmpDir = await mkdtemp(join(tmpdir(), 'coralite-csp-'))
  await mkdir(join(tmpDir, 'pages'), { recursive: true })
  await mkdir(join(tmpDir, 'components'), { recursive: true })

  await writeFile(
    join(tmpDir, 'components', 'x-counter.html'),
    `<template id="x-counter">
      <button ref="btn">Count: {{ count }}</button>
    </template>
    <script type="module">
      import { defineComponent } from 'coralite'

      export default defineComponent({
        client ({ state }) {
          state.count = 0
        }
      })
    </script>
    <style>
      button { color: red; }
    </style>`
  )

  await writeFile(
    join(tmpDir, 'pages', 'index.html'),
    `<!DOCTYPE html>
    <html>
      <head>
        <title>CSP Test</title>
      </head>
      <body>
        <x-counter></x-counter>
      </body>
    </html>`
  )
}

async function cleanupTestProject () {
  await rm(tmpDir, {
    recursive: true,
    force: true
  })
}

function assertInlineScriptHashes (result) {
  const inlineScripts = [...result.content.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1])
    .filter(content => content.length > 0)
  for (const content of inlineScripts) {
    assert.ok(result.csp.scriptHashes.includes(calculateHash(content, 'sha256')), 'every inline script must be hashed')
  }
}

describe('CSP Renderer Modes & Parity', () => {
  it('SSG Hash Mode computes exact post-serialization script and style hashes', async () => {
    await setupTestProject()
    try {
      const app = await createCoralite({
        components: join(tmpDir, 'components'),
        pages: join(tmpDir, 'pages'),
        csp: {
          enabled: true,
          injectMeta: true
        },
        mode: 'production',
        incremental: false
      })

      const results = await app.build(null, { incremental: false })
      assert.strictEqual(results.length, 1)

      const result = results[0]
      const html = result.content

      assert.ok(result.csp)
      assert.strictEqual(result.csp.mode, 'hash')
      assert.ok(result.csp.scriptHashes.length > 0)
      assert.ok(result.csp.styleHashes.length > 0)

      // Verify that every hash in result.csp.scriptHashes corresponds to an inline script content hash
      const scriptMatches = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)]
      const scriptContents = scriptMatches.map(m => m[1])

      for (const h of result.csp.scriptHashes) {
        const found = scriptContents.some(content => calculateHash(content, 'sha256') === h)
        assert.strictEqual(found, true, `Hash ${h} should match an inline script in generated HTML`)
      }

      // Verify style hashes
      const styleMatches = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)]
      const styleContents = styleMatches.map(m => m[1])

      for (const h of result.csp.styleHashes) {
        const found = styleContents.some(content => calculateHash(content, 'sha256') === h)
        assert.strictEqual(found, true, `Hash ${h} should match an inline style in generated HTML`)
      }

      // Verify meta tag content
      assert.ok(html.includes('<meta http-equiv="Content-Security-Policy" content='))
    } finally {
      await cleanupTestProject()
    }
  })

  it('SSR Nonce Mode applies nonce attribute and skips hash calculation', async () => {
    await setupTestProject()
    try {
      const app = await createCoralite({
        components: join(tmpDir, 'components'),
        pages: join(tmpDir, 'pages'),
        csp: {
          enabled: true,
          nonce: 'my-nonce-123',
          injectMeta: true
        },
        mode: 'production',
        incremental: false
      })

      const results = await app.build(null, { incremental: false })
      const result = results[0]
      const html = result.content

      assert.strictEqual(result.csp.mode, 'nonce')
      assert.strictEqual(result.csp.nonce, 'my-nonce-123')
      assert.strictEqual(result.csp.scriptHashes.length, 0)
      assert.strictEqual(result.csp.styleHashes.length, 0)

      assert.ok(html.includes('nonce="my-nonce-123"'))
      assert.ok(html.includes("script-src 'self' 'strict-dynamic' 'nonce-my-nonce-123'"))
      assert.ok(html.includes("style-src 'self' 'nonce-my-nonce-123'"))
    } finally {
      await cleanupTestProject()
    }
  })

  it('External Scripts Mode externalizes client runtime bootstrap', async () => {
    await setupTestProject()
    try {
      const app = await createCoralite({
        components: join(tmpDir, 'components'),
        pages: join(tmpDir, 'pages'),
        csp: {
          enabled: true,
          externalScripts: true,
          injectMeta: true
        },
        mode: 'production',
        incremental: false
      })

      const results = await app.build(null, { incremental: false })
      const result = results[0]
      const html = result.content

      assert.strictEqual(result.csp.mode, 'external')
      // Import maps stay inline (and hashed) unless noInline forbids inline scripts.
      assert.ok(html.includes('<script type="importmap"'))
      assert.ok(html.includes('<script type="module" src="/assets/js/pages/index-'))
      assertInlineScriptHashes(result)
    } finally {
      await cleanupTestProject()
    }
  })

  it('External Scripts Mode keeps the testing readiness script hashed', async () => {
    await setupTestProject()
    try {
      const app = await createCoralite({
        components: join(tmpDir, 'components'),
        pages: join(tmpDir, 'pages'),
        csp: {
          enabled: true,
          externalScripts: true,
          injectMeta: true
        },
        mode: 'testing',
        incremental: false
      })

      const results = await app.build(null, { incremental: false })
      const result = results[0]

      assert.ok(result.content.includes('CoraliteLifecycleManager'))
      assertInlineScriptHashes(result)
    } finally {
      await cleanupTestProject()
    }
  })

  it('noInline externalizes the testing readiness script and drops the import map', async () => {
    await setupTestProject()
    try {
      const app = await createCoralite({
        components: join(tmpDir, 'components'),
        pages: join(tmpDir, 'pages'),
        csp: {
          enabled: true,
          noInline: true,
          injectMeta: true
        },
        mode: 'testing',
        incremental: false
      })

      const results = await app.build(null, { incremental: false })
      const result = results[0]

      assert.ok(!result.content.includes('CoraliteLifecycleManager'))
      assert.ok(result.content.includes('src="/assets/js/coralite-readiness-'))
      assert.ok(!result.content.includes('<script type="importmap"'))
      assertInlineScriptHashes(result)
    } finally {
      await cleanupTestProject()
    }
  })

  it('noInline rejects forbidden sources in every script directive', async () => {
    await setupTestProject()
    try {
      const app = await createCoralite({
        components: join(tmpDir, 'components'),
        pages: join(tmpDir, 'pages'),
        csp: {
          enabled: true,
          noInline: true,
          directives: {
            'script-src': "'self' 'unsafe-inline'",
            'script-src-elem': ["'nonce-user'"]
          },
          injectMeta: true
        },
        mode: 'testing',
        incremental: false
      })

      await assert.rejects(
        () => app.build(null, { incremental: false }),
        /not permitted when csp.noInline is enabled/
      )
    } finally {
      await cleanupTestProject()
    }
  })

  it('noInline reports external mode and no applied script hashes with a nonce', async () => {
    await setupTestProject()
    try {
      const app = await createCoralite({
        components: join(tmpDir, 'components'),
        pages: join(tmpDir, 'pages'),
        csp: {
          enabled: true,
          noInline: true,
          nonce: 'abc123',
          injectMeta: true
        },
        mode: 'testing',
        incremental: false
      })

      const [result] = await app.build(null, { incremental: false })

      assert.strictEqual(result.csp.mode, 'external')
      assert.deepStrictEqual(result.csp.scriptHashes, [])
    } finally {
      await cleanupTestProject()
    }
  })

  it('noInline keeps externalizing when csp.enabled is false', async () => {
    await setupTestProject()
    try {
      const app = await createCoralite({
        components: join(tmpDir, 'components'),
        pages: join(tmpDir, 'pages'),
        csp: {
          enabled: false,
          noInline: true
        },
        mode: 'testing',
        incremental: false
      })

      const [result] = await app.build(null, { incremental: false })

      assert.ok(!result.csp)
      assert.ok(result.content.includes('src="/assets/js/coralite-readiness-'))
      assert.ok(!result.content.includes('<meta http-equiv="Content-Security-Policy"'))
    } finally {
      await cleanupTestProject()
    }
  })

  it('noInline still probes inline code when csp.enabled is false', async () => {
    await setupTestProject()
    try {
      await writeFile(
        join(tmpDir, 'pages', 'inline.html'),
        '<!DOCTYPE html><html><head><title>Inline</title></head><body><script>console.log("inline")</script></body></html>'
      )
      const app = await createCoralite({
        components: join(tmpDir, 'components'),
        pages: join(tmpDir, 'pages'),
        csp: {
          enabled: false,
          noInline: true
        },
        mode: 'testing',
        incremental: false
      })

      await assert.rejects(
        () => app.build(null, { incremental: false }),
        /Inline code cannot be emitted when csp.noInline is enabled/
      )
    } finally {
      await cleanupTestProject()
    }
  })

  it('noInline probe ignores comments and non-executable script blocks', async () => {
    await setupTestProject()
    try {
      await writeFile(
        join(tmpDir, 'pages', 'data-blocks.html'),
        `<!DOCTYPE html><html><head><title>Data</title>
        <script src="/assets/js/external.js"></script>
        <script type="application/ld+json">{"@context":"https://schema.org"}</script>
        <script type="application/json">{"a":1}</script>
        <script type="text/template"><div>tpl</div></script>
        </head><body><!-- <script>alert("comment")</script> --><p>ok</p><div once="noop">x</div></body></html>`
      )
      const app = await createCoralite({
        components: join(tmpDir, 'components'),
        pages: join(tmpDir, 'pages'),
        csp: {
          enabled: true,
          noInline: true,
          injectMeta: true
        },
        mode: 'testing',
        incremental: false
      })

      const results = await app.build(null, { incremental: false })
      assert.ok(results.some(result => result.path.pathname.includes('data-blocks')))
    } finally {
      await cleanupTestProject()
    }
  })

  it('noInline probe catches data-src inline scripts and javascript: URLs in any URL attribute', async () => {
    await setupTestProject()
    try {
      await writeFile(
        join(tmpDir, 'pages', 'bad.html'),
        '<!DOCTYPE html><html><head><title>Bad</title></head><body>' +
        '<script data-src="x.js">alert(1)</script>' +
        '<a href=javascript:alert(1)>link</a>' +
        '<button formaction="javascript:alert(2)">go</button>' +
        '</body></html>'
      )
      const app = await createCoralite({
        components: join(tmpDir, 'components'),
        pages: join(tmpDir, 'pages'),
        csp: {
          enabled: true,
          noInline: true,
          injectMeta: true
        },
        mode: 'testing',
        incremental: false
      })

      await assert.rejects(
        () => app.build(null, { incremental: false }),
        (error) => {
          assert.match(error.message, /inline <script> without src/)
          assert.match(error.message, /javascript: URL in "href"/)
          assert.match(error.message, /javascript: URL in "formaction"/)
          return true
        }
      )
    } finally {
      await cleanupTestProject()
    }
  })

  it('noInline probe rejects inline event handlers', async () => {
    await setupTestProject()
    try {
      await writeFile(
        join(tmpDir, 'pages', 'handler.html'),
        '<!DOCTYPE html><html><head><title>Handler</title></head><body><button onclick="alert(1)">go</button></body></html>'
      )
      const app = await createCoralite({
        components: join(tmpDir, 'components'),
        pages: join(tmpDir, 'pages'),
        csp: {
          enabled: true,
          noInline: true,
          injectMeta: true
        },
        mode: 'testing',
        incremental: false
      })

      await assert.rejects(
        () => app.build(null, { incremental: false }),
        /inline event handler "onclick"/
      )
    } finally {
      await cleanupTestProject()
    }
  })

  it('noInline probe rejects inline import maps', async () => {
    await setupTestProject()
    try {
      await writeFile(
        join(tmpDir, 'pages', 'importmap.html'),
        '<!DOCTYPE html><html><head><title>Map</title><script type="importmap">{"imports":{}}</script></head><body><p>x</p></body></html>'
      )
      const app = await createCoralite({
        components: join(tmpDir, 'components'),
        pages: join(tmpDir, 'pages'),
        csp: {
          enabled: true,
          noInline: true,
          injectMeta: true
        },
        mode: 'testing',
        incremental: false
      })

      await assert.rejects(
        () => app.build(null, { incremental: false }),
        /inline <script type="importmap">/
      )
    } finally {
      await cleanupTestProject()
    }
  })

  it('External Styles Mode bundles inline component styles into external CSS', async () => {
    await setupTestProject()
    try {
      const app = await createCoralite({
        components: join(tmpDir, 'components'),
        pages: join(tmpDir, 'pages'),
        csp: {
          enabled: true,
          externalStyles: true,
          injectMeta: true
        },
        mode: 'production',
        incremental: false
      })

      const results = await app.build(null, { incremental: false })
      const result = results[0]
      const html = result.content

      assert.strictEqual(result.csp.styleHashes.length, 0)
      assert.ok(html.includes('<link rel="stylesheet" href="/assets/css/coralite-inline-'))
      assert.ok(!html.includes('<style id="coralite-components">'))
      assert.ok(!html.includes('<style id="coralite-inline-styles">'))
    } finally {
      await cleanupTestProject()
    }
  })

  it('Import map appears before any module script or readiness script in HTML', async () => {
    await setupTestProject()
    try {
      const app = await createCoralite({
        components: join(tmpDir, 'components'),
        pages: join(tmpDir, 'pages'),
        mode: 'testing',
        incremental: false
      })

      const results = await app.build(null, { incremental: false })
      const html = results[0].content

      const importMapIndex = html.indexOf('<script type="importmap">')
      const moduleScriptIndex = html.indexOf('<script type="module">')

      assert.ok(importMapIndex !== -1, 'Import map tag should exist in HTML')
      assert.ok(moduleScriptIndex !== -1, 'Module script tag should exist in HTML')
      assert.ok(importMapIndex < moduleScriptIndex, 'Import map must appear before any module script')

      // Readiness script should not be a module script
      assert.ok(html.includes('CoraliteLifecycleManager'))
      const readinessIndex = html.indexOf('CoraliteLifecycleManager')
      assert.ok(importMapIndex < readinessIndex, 'Import map must appear before readiness script')
    } finally {
      await cleanupTestProject()
    }
  })

  it('filters frame-ancestors and unsupported directives from meta tag while preserving them in result.csp.header', async () => {
    await setupTestProject()
    try {
      const app = await createCoralite({
        components: join(tmpDir, 'components'),
        pages: join(tmpDir, 'pages'),
        csp: {
          enabled: true,
          injectMeta: true,
          directives: {
            'default-src': ["'self'"],
            'frame-ancestors': ["'none'"],
            'report-uri': ['/csp-report'],
            sandbox: ['allow-scripts']
          }
        },
        mode: 'production',
        incremental: false
      })

      const results = await app.build(null, { incremental: false })
      const result = results[0]
      const html = result.content

      assert.ok(result.csp.header.includes("frame-ancestors 'none'"))
      assert.ok(result.csp.header.includes('report-uri /csp-report'))
      assert.ok(result.csp.header.includes('sandbox allow-scripts'))

      const metaMatch = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)
      assert.ok(metaMatch, 'Meta CSP tag should exist')
      const metaContent = metaMatch[1]

      assert.ok(metaContent.includes("default-src 'self'"))
      assert.ok(!metaContent.includes('frame-ancestors'))
      assert.ok(!metaContent.includes('report-uri'))
      assert.ok(!metaContent.includes('sandbox'))
    } finally {
      await cleanupTestProject()
    }
  })

  it('Page Meta CSP Directives (JSON string) are parsed and merged', async () => {
    await setupTestProject()
    try {
      await writeFile(
        join(tmpDir, 'pages', 'meta-page.html'),
        `<!DOCTYPE html>
<html>
  <head>
    <title>Meta Test</title>
    <meta name="csp" content="true">
    <meta name="csp-directives" content='{"script-src":["self","unsafe-eval"]}'>
  </head>
  <body><x-counter></x-counter></body>
</html>`
      )

      const app = await createCoralite({
        components: join(tmpDir, 'components'),
        pages: join(tmpDir, 'pages'),
        csp: {
          enabled: true,
          injectMeta: true,
          directives: {
            'default-src': ["'self'"]
          }
        },
        mode: 'production',
        incremental: false
      })

      const results = await app.build('meta-page.html', { incremental: false })
      const result = results[0]
      assert.ok(result.csp)
      assert.ok(result.csp.header.includes("default-src 'self'"))
      assert.ok(result.csp.directives['script-src'].includes('unsafe-eval'))
      assert.ok(result.csp.header.includes('unsafe-eval'))
    } finally {
      await cleanupTestProject()
    }
  })

  it('csp.enabled === false overrides and disables externalScripts and externalStyles', async () => {
    await setupTestProject()
    try {
      const app = await createCoralite({
        components: join(tmpDir, 'components'),
        pages: join(tmpDir, 'pages'),
        csp: {
          enabled: false,
          externalScripts: true,
          externalStyles: true
        },
        mode: 'production',
        incremental: false
      })

      const results = await app.build('index.html', { incremental: false })
      const result = results[0]
      assert.strictEqual(result.csp, undefined)
      assert.ok(!result.content.includes('/assets/js/pages/'))
      assert.ok(!result.content.includes('/assets/css/coralite-inline-'))
    } finally {
      await cleanupTestProject()
    }
  })
})
