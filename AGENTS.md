# Coralite Agent Invariants

Read this file before starting any task. Rules apply to every task.

## 1. Language and file extension policy

All source is `.js` (ESM). No `.ts`, `.tsx`, `.jsx`, or `.mjs` in the source tree. Type declarations are `.d.ts` only and are generated.

## 2. Authoring pattern

- **Components**: Use top-level named exports (`export function`, `export const`). Never use `defineComponent` for new components (`defineComponent` is retained strictly for legacy backwards compatibility).
- **Pages**: Use top-level named exports (`export function server`, `export const getters`, …). `export default definePage({...})` is retained strictly for legacy backwards compatibility. **Plugins**: Use `definePlugin` (`export default definePlugin({...})`). Never bare objects.
- **Page export form rule**: Handlers use `export function` (`paths`, `server`, `client`, `onError`). Configuration declarations use `export const` (`meta`, `getters`, `style`, `provide`). Component-only exports (`attributes`, `slots`, `consume`, `formAssociated`) are rejected on pages; pages use `meta` for declared page information and default state.
- **Test fixtures**: Author testing fixtures under `tests/fixtures/` (`tests/fixtures/pages` for test pages, `tests/fixtures/components` for mock/harness components) and configure `fixtures` in `coralite.config.js`. Never author test fixtures inside `src/pages/` or `src/components/` (e.g. `__test__`, `*.test.html`, `*.fixture.html`). In development and testing servers (`coralite dev` / `coralite test`), fixture pages are routed at `/__fixtures__/<name>` and fixture components are registered in `app.components`. Production builds (`coralite build`) strictly exclude test fixture patterns (`DEFAULT_TEST_EXCLUSIONS`) from both pages and components output.
- **Component export form rule**: Handlers use `export function` (`server`, `client`, `onError`). Configuration declarations use `export const` (`attributes`, `getters`, `style`, `slots`, `provide`, `consume`, `formControl`, `listStrategy`). Extra/helper exports are ignored by the compiler and preserved in module scope.
- Templates use flat `{{ token }}` only. No expressions, dot notation, or function calls.
- No inline event handlers. Bind in `client()` with `refs()` + `{ signal }`.
- Getter signature: `({ state, route, ...pluginContext })` or `(context) => context.state...`. Plugin helpers are available by name (e.g. `({ state, $t })`).
- Style function signature: `({ state }) => ...` or `(context) => context.state...`.
- Slots function signature: `({ nodes, state }) => ...` or `(context) => context.nodes`.
- **Plugin context injection targets**: Top-level `context` is ubiquitous across Component and Page `server`, `getters`, `client`, `slots`, and `style`. `server.context` is injected into Component `server()` and Page `server`. `client.context` is injected into Component `client()` and Page `client`. Core framework keys (`route`, `app`, `session`, `signal`, `store`, `page`) take precedence over plugin keys.
- **Getter isomorphism invariant**: Getters are isomorphic pure derivation functions that evaluate synchronously during SSR and reactive browser updates. Getters strictly receive `{ state, route, root, refs, slots, isServer, signal, store }` plus any ubiquitous properties provided by top-level plugin `context` (e.g. `({ state, $t })`). Getters **never** receive environment-specific plugin context (`server.context` or `client.context`). To use data from `server.context`, perform plugin operations in `server()`, persist to `state`, and read from `state` in getters.
- **Plugin context cheatsheet**: Top-level plugin `context` is isomorphic and appears in `getters`, `slots`, `style`, `server()` and `client()` under the plugin's name. `server.context` / `client.context` only appear in their own handler - to use them in getters, persist to `state` in `server()`. `provide` / `consume` is component context, not plugin context.

### Zero-JS static components

A component is **static** when its definition serializes zero client lifecycle code: `client: null`, `getters: {}`, no `server`, no reactive `state` mutations. This is the correct meaning of "zero-JS" in Coralite — the component module is still bundled into `dist/assets/js/` for imperative hydration, but no `client()` handler runs in the browser.

Purely static components do not require a `<script>` tag at all when they only define markup and styles:

```html
<template id="ui-card">
  <div class="card">
    <slot></slot>
  </div>
</template>

<style>
  :host { display: block }
</style>
```

When attributes or types are needed, author a `<script type="module">` exporting `attributes` (or `style`). Both emit 0 bytes of browser runtime lifecycle code. If a `<script type="module">` is included (e.g., for authoring uniformity, comments, or module helpers), no dummy placeholder exports like `export const attributes = {}` are needed — export-free scripts natively evaluate to Zero-JS static components.

```html
<template id="ui-button">
  <button type="{{ type }}" disabled="{{ disabled }}">
    <slot></slot>
  </button>
</template>

<script type="module">
  export const attributes = {
    type: { type: String, default: 'button' },
    disabled: { type: Boolean, default: false }
  }
</script>
```

Key properties:
- `{{ type }}` and `{{ disabled }}` render directly from `state` at SSR time — no getter, no `client()`.
- Native boolean attributes (`disabled`, `readonly`, `required`, `checked`) reflect automatically (`attr=""` when truthy, omitted when falsy).
- Native button/keyboard/form semantics work directly because Coralite renders Light DOM.

### Getters are for derived state, not passthroughs

`getters` compute **derived** values — things not directly present in `state`. A getter whose body is literally `({ state }) => state.someField` is dead code: the field is already available as a flat template token `{{ someField }}`.

Rule of thumb: *If the getter body could be replaced by a raw `{{ token }}` in the template, delete the getter.*

**Forbidden — passthrough getter:**
```html
<template id="bad-example">
  <button type="{{ buttonType }}">…</button>
</template>
<script type="module">
  export const attributes = { type: { type: String, default: 'button' } }
  export const getters = {
    // ❌ passthrough
    buttonType: ({ state }) => state.type
  }
</script>
```

**Required — direct flat token:**
```html
<template id="good-example">
  <button type="{{ type }}">…</button>
</template>
<script type="module">
  export const attributes = { type: { type: String, default: 'button' } }
  // no getters block
</script>
```

**Legitimate getter examples:**
- Combining fields: `fullName: ({ state }) => `${state.firstName} ${state.lastName}``
- Fallback chains: `displayValue: ({ state }) => state.value || state.placeholder || '—'`
- Slot presence: `hasIcon: ({ slots }) => slots.has('icon')`

### Imperative custom elements and dependency tracking

Coralite scans and rewrites imperative DOM creation in component/page `client()` and plugin client functions (`client.context`, `client.init`, and client lifecycle hooks). Prefer literal tags such as `document.createElement('x-card')` because they are recorded in page/component metadata.

- Do not create custom elements inside dynamically imported helper modules. They are bundled but not scanned. Keep helpers pure or use the public runtime fallbacks.
- Production emits no DOM prototype patches; development and testing do. Add a production-build test when creation is not statically visible.
- Public fallback: `window.__coralite__.dom.createElement(tag)` or `await window.__coralite__.dom.loadComponent(tag)`.
- Phase 1 of `client.context` runs before the component loader is ready; create elements in phase 2 or `client.init`.
- Canonical reference: `website/src/pages/docs/reference/imperative-components.html`.

### Ref pragmas for phased component evolution (`CORALITE-W402`)

When authoring UI components incrementally (e.g., Step 1 builds static markup `<button ref="button">`, Step 2 wires events in `client()`), the validator emits `CORALITE-W402: Element ref 'button' defined in template but never accessed`.

Do NOT delete the `ref` attribute, and do NOT add an empty `client({ refs }) { refs('button') }` handler (which breaks zero-JS static status). Instead, suppress the warning with a scoped pragma comment `<!-- coralite-ignore <refName> -->` immediately following `<template>`:

```html
<template id="ui-button">
  <!-- coralite-ignore button -->
  <button ref="button" type="{{ type }}">
    <slot></slot>
  </button>
</template>
```

### Opting out with `coralite-ignore`

Coralite processes page and component HTML by default: template tokens, custom-element compilation, hydration, validator checks, and page-controller script extraction all run. The only opt-out is the `coralite-ignore` attribute.

- On a page element (`<div coralite-ignore>...</div>`), Coralite emits the element and subtree as authored: no token interpolation, no custom-element compilation, no hydration, no validator diagnostics, and no page-controller extraction inside it. The attribute remains in the output.
- On a custom element, the element itself is also not compiled.
- On a component template element, component token extraction/replacement, nested custom-element compilation, and validator diagnostics are suppressed for that subtree.
- On `<slot coralite-ignore>`, projected content stays literal (no tokens, compilation, hydration, or validation). Slot fallback content is authored component content and is processed normally. The directive is stripped from the rendered slot.
- `<script>` and `<style>` text is never token-interpolated.
- Do not use `data-coralite-ignore` or a `coralite-interpolate` directive.

`coralite-ignore` is also the prefix for validator pragma comments (`<!-- coralite-ignore E107 -->`, `<!-- coralite-ignore button -->`). The attribute and the comment pragma are separate mechanisms.

Code-example components must mark their projection slot:

```html
<template id="code-block">
  <pre><code><slot coralite-ignore></slot></code></pre>
</template>
```

Pages may declare exactly one Coralite page controller `<script>` (one exporting page blocks or `definePage`). It is removed from rendered output. Normal inline/external scripts are allowed alongside it and are never evaluated as page modules. More than one controller fails the page with `CORALITE-E107`.

### Style and script placement

`<style>` and `<script type="module">` are canonically siblings of `<template>`:

```html
<template id="my-component">
  <div>...</div>
</template>

<script type="module">
  export const attributes = {}

  export async function client ({ refs, signal }) {
    // client-side logic
  }
</script>

<style>
  :host { display: block }
</style>
```

The native Web Components form — `<style>` and `<script>` inside `<template>` —
is also accepted and normalized to the canonical form by the parser:

```html
<template id="my-component">
  <style>:host { display: block }</style>
  <div>...</div>
  <script type="module">
    export const attributes = {}

    export async function client ({ refs, signal }) {
      // client-side logic
    }
  </script>
</template>
```

Both produce identical output. Prefer the sibling form in hand-written code;
use whichever form you prefer in generated code.

## 3. Import rule

Top-level imports are reserved for page configuration modules / `definePlugin` and modules used by isomorphic code (getters, style, slots). Modules used by `server()`, `client()`, or `paths()` are loaded with `await import()` inside the block. Components author logic via named exports and do not import `defineComponent`.

- **Lazy dependency stylesheets (`await import('*.css')`)**: Third-party or local dependency CSS files are loaded lazily inside component and page `client()` blocks (or transitive client `.js` helper modules) using native dynamic `await import('pkg/styles.css', options)`. Coralite bundles local and bare-package CSS files at build time via esbuild + PostCSS into hashed `assets/css/` assets, injects `<link rel="stylesheet">` into `<head>` in deterministic manifest order at runtime, deduplicates concurrent callers, and resolves to `{ default: link.sheet ?? null, link }`. Both flat options (`{ media, nonce, crossorigin, referrerPolicy, signal, force }`) and standard Import Attributes (`{ with: { type: 'css', media, nonce, crossorigin, referrerPolicy }, signal, force }`) are supported. Static top-level `.css` imports or dynamic `.css` imports outside `client()` throw `CORALITE-E109`; missing or unresolvable local/package `.css` specifiers throw `CORALITE-E403`.

## 4. Serialization boundary & runtime globals

- `server` runs at build time, stripped from the browser bundle.
- `client` runs in the browser, cannot reference module scope.
- Module-scope imports in `client` require `await import()`.
- Enforced by `no-restricted-imports` in `eslint.config.js` — see `**/lib/client/**` block.
- **Single global namespace (`__coralite__`)**: Never attach ad-hoc properties directly to `window` or `globalThis` (e.g. `window.__coralite_*` or bare helpers). All browser runtime globals must live under the non-enumerable `window.__coralite__` namespace organized by domain (`config`, `state`, `dom`, `plugins`, `lifecycle`, `devtools`, `test`), and all Node VM sandbox globals must live under `globalThis.__coralite__`.

## 5. No defensive guards in deterministic blocks

`client()` runs in the browser. `server()` runs in Node at build time. Getters, style, and slots run in both. The context the framework provides is guaranteed. Every destructured context key is always present.

Do not guard context keys.

```js
// Wrong — the guard hides a real bug
client({ lists }) {
  if (!lists) return
  lists.bind(...)
}

// Correct — if lists is undefined, the build should fail
client({ lists }) {
  lists.bind(...)
}
```

Do not check for browser globals in `client()`:

```js
// Wrong — always false, always dead code
client() {
  if (typeof window === 'undefined') return
}

// Correct — no check needed
client() {
  window.addEventListener(...)
}
```

Do not check for browser globals in `server()`:

```js
// Wrong — window is never defined during SSR
server() {
  if (typeof window !== 'undefined') { ... }
}

// Correct — use isServer to branch explicitly
getters: {
  greeting: ({ isServer }) => isServer ? 'SSR' : 'Client'
}
```

If you find yourself writing a defensive guard, stop. The framework's contract is that context keys are present. If they are not, the bug is elsewhere — in plugin registration, in the build, in the config. Guard clauses make that bug invisible.

## 6. Code style

### Factory functions over classes

Default to factory functions (`createCoralite`, `createRenderer`, `createCollection`).
No bare classes. Classes are allowed only when extending a base class:
`extends Error`, `extends HTMLElement`, `extends CoraliteCollection`.

### No `this` outside classes

`this` is only valid inside a class body. In `defineComponent`, `definePage`, page named exports, and
`definePlugin` blocks, use the destructured context instead:

- `this.state` → `state`
- `this.refs` → `refs`
- `this.emit` → `emit`
- `this.querySelector(...)` → `refs('name')` or `root.querySelector(...)`

If a factory returns an object with methods, those methods use closures, not `this`.

### Factories start with `create`

`createCoralite`, `createRenderer`, `createCollection`. Not `makeX`, `buildX`, or
`XFactory`.

## 7. Non-fixable lint rules

The list of rules `lint:format` cannot auto-fix:

- `no-inline-comments` — no `//` comments on the same line as code.
- `no-nested-ternary` — refactor into if/else.
- `no-restricted-syntax` — no triple-nested optional chaining (`a?.b?.c?.d`).
- `no-restricted-syntax` — no bare classes, no `this` outside ClassBody.
- `jsdoc/require-jsdoc` — every exported function needs a JSDoc block.
- `jsdoc/require-param-type` — every `@param` needs a type.
- `jsdoc/require-param-description` — every `@param` needs a description.
- `no-restricted-comment-patterns` — no `---` separators, no numbered step comments, no stacked single-line comments.
- `no-shadow` — no variable names that shadow outer scope.
- `consistent-return` — all code paths in a function must return, or none must.

## 8. Workflow

Ordered verification commands:
1. `pnpm lint:format`
2. `pnpm lint`
3. `pnpm build`
4. `pnpm build:html:dev`
5. `pnpm --filter coralite test:smoke`

All must exit clean for per-task verification (`pnpm test:unit` runs on merge to `v1`).

## 9. Naming

- Commits: Conventional Commits, scope required. Types: `feat`, `fix`, `refactor`, `perf`, `docs`, `test`, `build`, `ci`, `chore`, `revert`. Scopes: `plugin`, `page`, `component`, `router`, `compiler`, `renderer`, `manifest`, `config`, `signals`, `hydration`, `validator`, `cli`, `test`, `docs`.
- Branch: `{type}/{task-id}-{slug}` (e.g. `docs/p0-00c-agent-documentation`).
- PR title format: match the primary commit title.

## 10. Verification

- Every task starts by verifying its Prerequisites checklist. If any check fails, author an exploration task. Do not proceed.
- Spec drift is a bug: if the code and the spec disagree and the code is right, update the spec.
- Do not use `git reset`, `git restore`, or `git checkout -- <file>` to discard work.

## 11. Execution mode

Autonomous. Do not pause mid-task. Do not emit progress updates. Do not ask clarifying questions. Do not discard work. Stop conditions are the acceptance criteria passing or a hard blocker.

## 12. Benchmark results

Performance tasks (Phase 3 tasks) must record and commit benchmark results.

Internal benchmarks for regression gates (fast, per-task). External benchmarks for release validation (slow, per-release). See `benchmarks/README.md` for the full internal-vs-external split.

- Run internal benchmarks using `pnpm bench:internal --task-id <task-id> --phase <before|after> --save`.
- Results are saved to `benchmarks/results/<task-id>.json`.
- Performance task PRs must commit their `before` and `after` benchmark result files to `benchmarks/results/`.
- The reference baseline is maintained at `benchmarks/results/baseline.json` and updated only when explicitly instructed by maintainers.

**External benchmark verification:** Before release, run `pnpm bench:external` to validate against the canonical external harnesses. This clones the external repos into `.bench-cache/` (gitignored) on first run, and caches across subsequent runs. Results are written to `benchmarks/results/external/` when invoked with `--save`. See `benchmarks/README.md` for details.

## 13. Dev server proxy

Development and test server proxying (`server.proxy`) is implemented in `lib/cli/proxy.js` with config validation in `lib/server/config.js`, types in `types/core.js`, and the `http-proxy-3` dependency. Keep `website/src/pages/docs/guide/proxying.html`, `website/src/pages/docs/reference/config.html`, `website/public/llms.txt`, `website/public/llms/config.md`, `website/public/llms-full.txt`, and the create-coralite agent templates in sync when proxy semantics change.
