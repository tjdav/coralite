# Coralite Configuration Reference

> Configuration schema and options for `coralite.config.js`.

## 1. Minimal Setup

Author configuration using `export default defineConfig({ ... })` imported from `'coralite'`:

```javascript
import { defineConfig } from 'coralite'

export default defineConfig({
  public: 'public',
  output: 'dist',
  pages: 'src/pages',
  components: 'src/components'
})
```

## 2. Full Options Reference

```javascript
import { defineConfig } from 'coralite'
import sitemapPlugin from './plugins/sitemap.js'

export default defineConfig({
  // Root directories
  public: 'public',             // Static assets directory copied to output
  output: 'dist',               // Production output directory
  pages: 'src/pages',           // HTML route files
  components: 'src/components', // Custom element HTML files

  // Build & Server Options
  mode: 'production',           // 'development' | 'production' | 'testing'
  cleanUrls: true,              // Emits clean folder URLs (/about/index.html instead of /about.html)
  sourceMaps: false,            // Enable JS/CSS source maps

  // Content Security Policy
  csp: {
    enabled: true,
    injectMeta: true,
    hashAlgorithm: 'sha256',
    noInline: false, // strict no-inline output (implies externalScripts)
    directives: {
      'default-src': ["'self'"],
      'script-src': ["'self'", 'https://esm.sh'],
      'style-src': ["'self'"],
      'img-src': ["'self'", 'data:', 'https:']
    }
  },

  // Dev server
  dev: {
    watch: {
      ignored: ['**/large-generated-dir/**'] // merged with node_modules/.git defaults
    }
  },

  // Test fixtures & exclusions
  fixtures: 'tests/fixtures',   // Directory containing test fixture pages (or { pages, components, prefix })
  exclude: ['**/drafts/**'],    // Custom glob patterns excluded from page discovery

  // Styles processing
  styles: {
    input: ['src/css/styles.css'],
    processors: {
      postcss: {
        plugins: []
      }
    }
  },

  // Plugins
  plugins: [
    sitemapPlugin()
  ]
})
```

CSP note: Coralite serializes page getters, style functions, and client controllers as static function code in the generated page module script. Strict `script-src` policies do not require `'unsafe-eval'`; pair them with generated hashes, a nonce, or external scripts.

## 3. Test Fixtures & Production Exclusions

- `fixtures: 'tests/fixtures'` isolates component test fixtures outside `src/pages/` and `src/components/` (supporting `{ pages, components, prefix }`).
- In `coralite dev` and `coralite test`, fixture pages are served under `/__fixtures__/<name>` and fixture components (`tests/fixtures/components`) are registered into `app.components`.
- In `coralite build`, fixtures and test directories/files (`__test__`, `__tests__`, `*.test.html`, `*.spec.html`, `*.fixture.html`) are strictly excluded from both pages and components and never emitted to `dist/`.

## 4. Plugins Configuration

- `plugins: [...]` registers plugins created with `definePlugin(...)`.
- Injects resolved `server.context` into Component `server()` and Page `server()` handlers.
- Injects resolved `client.context` into Component `client()` and Page `client()` handlers.
- Plugin context is never injected into isomorphic getters.
