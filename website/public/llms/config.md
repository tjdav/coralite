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
  components: 'src/components', // Custom element HTML files (optional directory; missing emits a warning)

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
  server: {
    port: 3000,
    host: 'localhost',
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      },
      '/socket': {
        target: 'ws://localhost:8080',
        ws: true
      },
      '/media': 'http://localhost:9000'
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
- Top-level plugin `context` is injected into `server()`, `getters`, `client()`, `slots`, and `style`.
- Injects resolved `server.context` only into Component `server()` and Page `server()` handlers.
- Injects resolved `client.context` only into Component `client()` and Page `client()` handlers.
- Environment-specific `server.context` and `client.context` are never injected into isomorphic getters.

## 5. Server Options & Development Proxy (`server.proxy`)

The `server` block configures the servers started by `coralite dev` and `coralite test`. Production builds (`coralite build`) ignore it.

- `port` — starting port (default `3000`; nearby ports are tried when busy).
- `host` — bind hostname or IP address (defaults to all interfaces).
- `proxy` — map of path prefixes to upstream targets. Values may be a target URL string shorthand or an entry object:
  `{ target, changeOrigin = false, secure = true, ws = false, rewrite, headers, timeout }`.
  - `target` (required): upstream `http:`, `https:`, `ws:`, or `wss:` URL; optional base pathname is joined with the request path; query strings and hashes are rejected; `ws`/`wss` normalize to HTTP/HTTPS transports.
  - `changeOrigin` (default `false`): rewrite upstream `Host` to the target host. Explicit `headers.Host` always wins.
  - `secure` (default `true`): verify upstream TLS certificates.
  - `ws` (default `false`): also proxy WebSocket upgrade requests for the prefix.
  - `rewrite`: synchronous `(path) => string` receiving path + query, must return a `/`-prefixed path; throws or invalid results log an error and return `500` without page fallthrough.
  - `headers`: `Record<string, string>` extra upstream headers, merged over incoming headers case-insensitively.
  - `timeout`: positive upstream inactivity timeout in milliseconds for HTTP proxy requests (no timeout when omitted; WebSocket tunnels are not timed out); expiry returns `504` (or terminates an in-progress response stream).
- Matching is path-segment prefix with longest prefix winning; `/` is a catch-all; trailing slashes normalize except `/`; duplicate normalized prefixes and unknown keys are rejected by `defineConfig`.
- Matched requests proxy before static files, `public/`, and page routes. `/__coralite/*` is never proxied, even under `/`.
- WebSocket upgrades are proxied only for entries with `ws: true`; unmatched upgrades or upgrades matching a non-`ws` entry receive `HTTP/1.1 404 Not Found` and close. Upgrade errors destroy the socket and log a warning.
- Upstream HTTP failures return `502 Bad Gateway`; configured timeouts return `504 Gateway Timeout`; warnings are logged and the server does not crash.
- Proxy entries hot-reload when `coralite.config.js` changes.

Example:

```javascript
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080/backend',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      },
      '/socket': {
        target: 'ws://localhost:8080',
        ws: true
      },
      '/media': 'http://localhost:9000'
    }
  }
})
```

Full guide: https://coralite.dev/docs/guide/proxying/
