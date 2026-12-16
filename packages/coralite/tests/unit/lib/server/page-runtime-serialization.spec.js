import '../../setup.js'
import { describe, it, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { createTestProject } from '../../utils/project.js'
import { setupPageRuntime } from '../../../../lib/client/element.js'

function extractPageRuntimePayload (html) {
  const match = html.match(/coralite\.config\.page = Object\.assign\(\s*\{\},\s*coralite\.config\.page \|\| \{\},\s*(\{[\s\S]*?\})\s*\);/)
  assert.ok(match, 'Expected page runtime payload in generated runtime')
  return Function(`return ${match[1]}`)()
}

describe('Page runtime payload serialization', () => {
  let project

  beforeEach(async () => {
    project = await createTestProject()
  })

  afterEach(async () => {
    await project.cleanup()
  })

  it('serializes getters, style, and client as executable function literals', async () => {
    await project.writePage('index.html', `<!DOCTYPE html>
<html>
  <body>
    <h1>{{ countLabel }}</h1>
    <script type="module">
      export function server () {
        return { count: 0 }
      }

      export const getters = {
        countLabel: ({ state }) => \`count: \${state.count}\`
      }

      export const style = {
        '--count': ({ state }) => state.count
      }

      export function client ({ root }) {
        const el = document.createElement('x-page-widget')
        el.innerHTML = '<x-page-widget></x-page-widget>'
        root.appendChild(el)
      }
    </script>
  </body>
</html>
`)

    const app = await project.createCoralite({
      mode: 'production',
      incremental: false
    })
    const results = await app.build()
    const html = results[0].content
    const payload = extractPageRuntimePayload(html)

    assert.equal(typeof payload.getters.countLabel, 'function')
    assert.equal(payload.getters.countLabel({ state: { count: 2 } }), 'count: 2')
    assert.equal(typeof payload.style['--count'], 'function')
    assert.equal(payload.style['--count']({ state: { count: 3 } }), 3)
    assert.equal(typeof payload.client, 'function')
    assert.match(payload.client.toString(), /createCoraliteElement/)
    assert.match(payload.client.toString(), /processHTMLTarget/)
    assert.doesNotMatch(payload.client.toString(), /document\.createElement/)
    assert.match(html, /createCoraliteElement, processHTML, processHTMLTarget/)
    assert.doesNotMatch(setupPageRuntime.toString(), /new Function|eval\(/)
  })

  it('safely serializes page client code containing closing script text', async () => {
    const marker = '</script><script>window.__injected = true</script>'
    const escapedSourceLiteral = marker.replaceAll('</script>', '<\\/script>')
    await project.writePage('index.html', `<!DOCTYPE html>
<html>
  <body>
    <script type="module">
      export function server () {
        return {}
      }

      export function client ({ root }) {
        const marker = '${escapedSourceLiteral}'
        root.setAttribute('data-marker', marker)
      }
    </script>
  </body>
</html>
`)

    const app = await project.createCoralite({
      mode: 'production',
      incremental: false
    })
    const results = await app.build()
    const html = results[0].content
    const payload = extractPageRuntimePayload(html)

    assert.equal(typeof payload.client, 'function')
    let receivedMarker = null
    payload.client({
      root: {
        setAttribute (name, value) {
          if (name === 'data-marker') {
            receivedMarker = value
          }
        }
      }
    })
    assert.equal(receivedMarker, marker)
    assert.equal((html.match(/<\/script>/gi) || []).length, 2)
  })

  it('keeps primitive style values literal in the serialized payload', async () => {
    await project.writePage('index.html', `<!DOCTYPE html>
<html>
  <body>
    <script type="module">
      export function server () {
        return { accent: '#ff6600' }
      }

      export const style = {
        '--accent': '#ff6600',
        color: ({ state }) => state.accent
      }

      export function client () {
      }
    </script>
  </body>
</html>
`)

    const app = await project.createCoralite({
      mode: 'production',
      incremental: false
    })
    const results = await app.build()
    const payload = extractPageRuntimePayload(results[0].content)

    assert.equal(payload.style['--accent'], '#ff6600')
    assert.equal(typeof payload.style.color, 'function')
    assert.equal(payload.style.color({ state: { accent: '#00aaff' } }), '#00aaff')
  })
})
