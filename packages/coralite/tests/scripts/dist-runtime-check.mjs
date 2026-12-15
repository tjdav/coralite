/**
 * Verifies the packaged browser runtime against a real install of the package.
 *
 * Run after `pnpm build` with the package root as the first argument (the
 * directory containing `dist/`, e.g. the installed copy inside a smoke-test
 * temp environment). Requires happy-dom, so run it from this package.
 *
 * Checks:
 * 1. `dist/utils/store.js` exists and shares the signals implementation with
 *    the client element runtime (a store read inside a component getter must
 *    be tracked, so mutating the store updates the derived value).
 * 2. No chunk reachable from the browser-facing entries imports a Node-only
 *    builtin.
 */

import { Window } from 'happy-dom'
import { pathToFileURL } from 'node:url'
import { join, resolve, dirname, relative } from 'node:path'
import { existsSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const packageRoot = process.argv[2]
if (!packageRoot) {
  console.error('Usage: node dist-runtime-check.mjs <package-root>')
  process.exit(1)
}

const distRoot = resolve(packageRoot, 'dist')
const elementEntry = join(distRoot, 'lib', 'client', 'element.js')
const storeEntry = join(distRoot, 'utils', 'store.js')

for (const entry of [elementEntry, storeEntry]) {
  if (!existsSync(entry)) {
    console.error(`Expected built entry at ${entry}. Run the package build first.`)
    process.exit(1)
  }
}

const window = new Window()
globalThis.window = window
globalThis.document = window.document
globalThis.HTMLElement = window.HTMLElement
globalThis.CustomEvent = window.CustomEvent
globalThis.MutationObserver = window.MutationObserver
globalThis.Node = window.Node
globalThis.customElements = window.customElements

const { createCoraliteClass } = await import(pathToFileURL(elementEntry).href)
const { createStore } = await import(pathToFileURL(storeEntry).href)

const store = createStore({ probe: 'ok' })
window.__coralite__ = { state: { store } }

const tag = 'store-probe-' + Math.random().toString(36).slice(2, 8)
customElements.define(tag, createCoraliteClass({
  componentId: tag,
  getters: {
    label: ({ store: s }) => 'store:' + s.probe
  }
}))
const element = document.createElement(tag)
document.body.appendChild(element)

assert.equal(element._state.label, 'store:ok', 'store should be readable from a getter')
store.probe = 'changed'
assert.equal(
  element._state.label,
  'store:changed',
  'store mutations must be tracked by the element runtime; a duplicated signals module is the usual cause'
)

const browserEntries = [
  join(distRoot, 'lib', 'client', 'element.js'),
  join(distRoot, 'client', 'utils', 'inject.js'),
  join(distRoot, 'client', 'utils', 'devtools.js'),
  join(distRoot, 'client', 'utils', 'stylesheets.js'),
  join(distRoot, 'utils', 'store.js'),
  join(distRoot, 'shared', 'index.js')
]

const nodeBuiltins = new Set([
  'fs', 'path', 'os', 'crypto', 'url', 'module', 'process', 'util',
  'events', 'stream', 'worker_threads', 'child_process', 'vm'
])
const seen = new Set()
const offenders = []
const queue = browserEntries.map(entry => resolve(entry))

while (queue.length > 0) {
  const file = queue.pop()
  if (seen.has(file) || !existsSync(file)) {
    continue
  }
  seen.add(file)
  const code = readFileSync(file, 'utf8')
  for (const match of code.matchAll(/from\s+["']([^"']+)["']/g)) {
    const specifier = match[1]
    if (specifier.startsWith('.')) {
      queue.push(resolve(dirname(file), specifier))
    } else if (specifier.startsWith('node:') || nodeBuiltins.has(specifier)) {
      offenders.push(`${relative(distRoot, file)} -> ${specifier}`)
    }
  }
}

assert.deepEqual(
  offenders,
  [],
  `Browser-facing chunks must not import Node-only modules:\n  ${offenders.join('\n  ')}`
)

console.log('Dist runtime check passed (store reactivity + browser chunk graph).')
