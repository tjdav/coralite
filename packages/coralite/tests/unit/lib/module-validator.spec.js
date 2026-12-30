import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { validateModule } from '../../../lib/client/utils/module-validator.js'
import { validateComponentSource } from '../../../lib/server/component/validator.js'
import { generateClientRuntime } from '../../../lib/client/utils/runtime.js'

const VALID = `
<template id="x-test-valid">
  <div>Hello</div>
</template>
<script type="module">
  import { defineComponent } from 'coralite'
  export default defineComponent({})
</script>
`

describe('Coralite module validator (runtime/capsule host API)', () => {
  test('validates a raw Coralite component module', () => {
    const result = validateModule(VALID, {
      filePath: 'x-test-valid.html',
      expectedTag: 'x-test-valid'
    })
    assert.equal(result.valid, true)
    assert.equal(result.componentTag, 'x-test-valid')
    assert.equal(result.diagnostics.filter(d => d.severity === 'error').length, 0)
  })

  test('rejects inline event handlers', () => {
    const source = `
<template id="x-inline"><button onclick="doThing()">Click</button></template>
<script type="module">
  import { defineComponent } from 'coralite'
  export default defineComponent({})
</script>
`
    const result = validateModule(source, { filePath: 'x-inline.html' })
    assert.equal(result.valid, false)
    assert.ok(result.diagnostics.some(d => d.code === 'CORALITE-E203' && d.severity === 'error'))
  })

  test('rejects missing template and mismatched expected tag', () => {
    const missing = validateModule('<script>export default {}</script>', { filePath: 'missing.html' })
    assert.equal(missing.valid, false)
    assert.ok(missing.diagnostics.some(d => d.code === 'CORALITE-E204'))

    const mismatch = validateModule(VALID, { expectedTag: 'x-other' })
    assert.equal(mismatch.valid, false)
    assert.ok(mismatch.diagnostics.some(d => d.message.includes('Expected component tag')))
  })

  test('enforces module policy (banned globals, eval, imports)', () => {
    const fetchSource = VALID.replace('defineComponent({})', "defineComponent({ client(){ fetch('/x') } })")
    const fetchResult = validateModule(fetchSource)
    assert.equal(fetchResult.valid, false)
    assert.ok(fetchResult.diagnostics.some(d => d.code === 'CORALITE-E211'))

    const evalSource = VALID.replace('defineComponent({})', "defineComponent({ client(){ eval('1') } })")
    assert.equal(validateModule(evalSource).valid, false)

    const documentSource = VALID.replace('defineComponent({})', 'defineComponent({ client(){ document.title = "x" } })')
    assert.equal(validateModule(documentSource).valid, false)

    const importSource = VALID.replace("import { defineComponent } from 'coralite'", "import x from 'evil'\n  import { defineComponent } from 'coralite'")
    const importResult = validateModule(importSource)
    assert.equal(importResult.valid, false)
    assert.ok(importResult.diagnostics.some(d => d.code === 'CORALITE-E210'))

    const dynamicImport = VALID.replace('defineComponent({})', "defineComponent({ client(){ import('evil') } })")
    assert.equal(validateModule(dynamicImport).valid, false)
  })

  test('rejects non-string input safely', () => {
    const result = validateModule(null)
    assert.equal(result.valid, false)
    assert.equal(result.metrics.totalErrors, 1)
  })

  test('server validation export remains compatible', () => {
    const result = validateComponentSource(VALID, 'x-test-valid.html')
    assert.equal(result.valid, true)
    assert.equal(result.componentTag, 'x-test-valid')
  })

  test('generated client runtime exposes validateModule', () => {
    const code = generateClientRuntime({
      base: '/',
      sharedChunkPath: 'shared.js',
      declarativeTags: [],
      mode: 'production'
    })
    assert.match(code, /validateModule/)
    assert.match(code, /coralite\.validateModule = validateModule/)
  })
})
