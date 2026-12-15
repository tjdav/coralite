import { describe, test } from 'node:test'
import assert from 'node:assert'
import { validateComponentSource } from '../../../lib/server/component/validator.js'

/**
 * Wraps getter/server source in a component document.
 *
 * @param {string} server - server() body.
 * @param {string} getters - getters object entries.
 * @returns {string} Component HTML source.
 */
function component (server, getters) {
  return `<template id="x-card">
  <p>{{ label }}</p>
</template>
<script type="module">
  export function server () { ${server} }
  export const getters = { ${getters} }
</script>`
}

/**
 * Filters diagnostics to CORALITE-E206.
 *
 * @param {string} code - Component source.
 * @returns {Array<Object>} E206 diagnostics.
 */
function e206 (code) {
  return validateComponentSource(code, 'x-card.html').diagnostics.filter(d => d.code === 'CORALITE-E206')
}

describe('CORALITE-E206: Circular getter dependency', () => {
  test('emits an error when a getter reads state under its own name', () => {
    const diagnostics = e206(component("return { label: 'base' }", "label: ({ state }) => state.label + '!'"))

    assert.strictEqual(diagnostics.length, 1)
    assert.strictEqual(diagnostics[0].severity, 'error')
    assert.strictEqual(diagnostics[0].message, "Getter 'label' has a circular dependency: label → label.")
  })

  test('emits an error for a mutual getter cycle exactly once', () => {
    const diagnostics = e206(component("return { a: 'A', b: 'B' }", 'a: ({ state }) => state.b, b: ({ state }) => state.a'))

    assert.strictEqual(diagnostics.length, 1)
    assert.match(diagnostics[0].message, /a → b → a/)
  })

  test('emits an error for a destructured self read', () => {
    const diagnostics = e206(component("return { label: 'base' }", 'label: ({ state: { label } }) => label'))

    assert.strictEqual(diagnostics.length, 1)
  })

  test('emits an error for a self read through the context parameter', () => {
    const diagnostics = e206(component("return { label: 'base' }", "label: (context) => context.state.label + '!'"))

    assert.strictEqual(diagnostics.length, 1)
  })

  test('does not emit when a getter shares a name with state but reads nothing', () => {
    const diagnostics = e206(component("return { label: 'base' }", "label: () => 'const'"))

    assert.strictEqual(diagnostics.length, 0)
  })

  test('does not emit when getters read other state keys', () => {
    const diagnostics = e206(component("return { label: 'base' }", "other: ({ state }) => state.label + '!'"))

    assert.strictEqual(diagnostics.length, 0)
  })
})
