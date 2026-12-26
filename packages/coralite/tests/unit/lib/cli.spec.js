import { test, describe, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync, mkdtempSync, rmSync, existsSync, readFileSync, readdirSync, lstatSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const cliBin = join(fileURLToPath(import.meta.url), '../../../../bin/coralite.js')
let tmpDir

function runCli (args, options = {}) {
  return execSync(`node --conditions=development "${cliBin}" ${args}`, options)
}

describe('CLI Integration Tests (coralite.js)', () => {
  beforeEach(() => {
    tmpDir = mkdtempSync(join(tmpdir(), 'coralite-cli-test-'))
  })

  afterEach(() => {
    rmSync(tmpDir, {
      recursive: true,
      force: true
    })
  })

  describe('no subcommand', () => {
    test('prints help and exits with code 1 when invoked without subcommands', () => {
      assert.throws(() => {
        runCli('', {
          cwd: tmpDir,
          stdio: 'pipe'
        })
      }, (err) => {
        assert.strictEqual(err.status, 1)
        const stdout = err.stdout.toString()
        assert.match(stdout, /Usage: coralite/)
        assert.match(stdout, /Commands:/)
        return true
      })
    })
  })

  describe('coralite --help', () => {
    test('displays merged command list', () => {
      const output = runCli('--help', { cwd: tmpDir }).toString()
      assert.match(output, /dev/)
      assert.match(output, /test/)
      assert.match(output, /build/)
      assert.match(output, /check/)
      assert.match(output, /fix/)
      assert.match(output, /init-agent/)
      assert.match(output, /validate-components/)
      assert.match(output, /validate-pages/)
      assert.match(output, /validate-plugins/)
    })
  })

  describe('coralite dev --help and coralite test --help', () => {
    test('coralite dev --help displays dev options', () => {
      const output = runCli('dev --help', { cwd: tmpDir }).toString()
      assert.match(output, /Run development server/)
      assert.match(output, /-v, --verbose/)
      assert.match(output, /-c, --clean/)
      assert.match(output, /-a, --assets/)
    })

    test('coralite test --help displays test options', () => {
      const output = runCli('test --help', { cwd: tmpDir }).toString()
      assert.match(output, /Run testing server/)
      assert.match(output, /-v, --verbose/)
      assert.match(output, /-c, --clean/)
      assert.match(output, /-a, --assets/)
    })

    test('coralite build --help displays build options', () => {
      const output = runCli('build --help', { cwd: tmpDir }).toString()
      assert.match(output, /Build site for production/)
      assert.match(output, /-v, --verbose/)
      assert.match(output, /-c, --clean/)
      assert.match(output, /-a, --assets/)
      assert.match(output, /-w, --workers/)
      assert.match(output, /--no-incremental/)
    })
  })

  describe('coralite init-agent', () => {
    test('scaffolds AGENTS.md in project root', () => {
      runCli('init-agent', { cwd: tmpDir })
      const agentsPath = join(tmpDir, 'AGENTS.md')
      assert.strictEqual(existsSync(agentsPath), true)
      const content = readFileSync(agentsPath, 'utf8')
      assert.match(content, /Dumb Template Invariant/)
      assert.match(content, /Serialization Boundary/)
      assert.match(content, /Attribute Primitives/)
      assert.match(content, /Two-Phase Plugin Context/)
      assert.match(content, /`export function` for `paths`, `server`/)
      assert.match(content, /Page Composition & Component Reuse/)
      assert.match(content, /Standard HTML is First-Class/)
      assert.match(content, /Reuse Existing Components/)
      assert.match(content, /When to Create Components/)
      assert.match(content, /Respect Slots/)
    })

    test('supports --cursor and --claude flags', () => {
      runCli('init-agent --cursor --claude', { cwd: tmpDir })
      assert.strictEqual(existsSync(join(tmpDir, 'AGENTS.md')), true)
      assert.strictEqual(existsSync(join(tmpDir, '.cursorrules')), true)
      assert.strictEqual(existsSync(join(tmpDir, '.cursor/rules/coralite.mdc')), true)
      assert.strictEqual(existsSync(join(tmpDir, 'CLAUDE.md')), true)

      const cursorContent = readFileSync(join(tmpDir, '.cursorrules'), 'utf8')
      assert.match(cursorContent, /Page Composition & Component Reuse/)
      const claudeContent = readFileSync(join(tmpDir, 'CLAUDE.md'), 'utf8')
      assert.match(claudeContent, /Page Composition & Component Reuse/)
    })
  })

  describe('coralite check', () => {
    test('runs unified check and returns json format', () => {
      const compDir = join(tmpDir, 'components')
      mkdirSync(compDir, { recursive: true })
      writeFileSync(join(compDir, 'test-card.html'), `
<template id="test-card">
  <div>{{ title }}</div>
</template>
<script type="module">
  import { defineComponent } from 'coralite'
  export default defineComponent({
    getters: {
      title: () => 'Hello World'
    }
  })
</script>
`)

      const output = runCli('check -c components --format json --no-types --no-interactive', { cwd: tmpDir }).toString()
      const json = JSON.parse(output)
      assert.ok(json.components)
      assert.ok(json.summary)
      assert.strictEqual(json.summary.totalFiles, 1)
      assert.strictEqual(json.summary.validFiles, 1)
      assert.strictEqual(json.summary.errorCount, 0)
    })

    test('exits with code 0 when only warnings exist in standard mode, and code 1 in --strict mode', () => {
      const pageDir = join(tmpDir, 'pages')
      mkdirSync(pageDir, { recursive: true })
      writeFileSync(join(pageDir, 'index.html'), `
<!DOCTYPE html>
<html>
  <body>
    <unknown-element></unknown-element>
  </body>
</html>
`)

      // Standard mode: exits with code 0 even with warnings
      const output = runCli('check --pages pages --no-types --no-interactive', { cwd: tmpDir }).toString()
      assert.match(output, /1 warning\(s\)/)

      // Strict mode: exits with code 1 when warnings exist
      assert.throws(() => {
        runCli('check --pages pages --strict --no-types --no-interactive', {
          cwd: tmpDir,
          stdio: 'pipe'
        })
      })
    })

    test('exits with code 1 when errors exist in unified check', () => {
      const compDir = join(tmpDir, 'components')
      mkdirSync(compDir, { recursive: true })
      writeFileSync(join(compDir, 'bad-comp.html'), `
<template id="bad-comp">
  <div>{{ title + ' invalid' }}</div>
</template>
`)

      assert.throws(() => {
        runCli('check -c components --no-types --no-interactive', {
          cwd: tmpDir,
          stdio: 'pipe'
        })
      })
    })
  })

  describe('coralite fix', () => {
    test('supports --dry-run without modifying files', () => {
      const compDir = join(tmpDir, 'components')
      mkdirSync(compDir, { recursive: true })
      const compPath = join(compDir, 'fixable-comp.html')
      const initialCode = `
<template id="fixable-comp">
  <div>{{ count + 1 }}</div>
</template>
`
      writeFileSync(compPath, initialCode)

      const output = runCli('fix -c components --dry-run --no-interactive', { cwd: tmpDir }).toString()
      assert.match(output, /Dry-run complete/)
      const codeAfter = readFileSync(compPath, 'utf8')
      assert.strictEqual(codeAfter, initialCode)
    })

    test('applies fixes to disk when run without --dry-run', () => {
      const plugDir = join(tmpDir, 'plugins')
      mkdirSync(plugDir, { recursive: true })
      const plugPath = join(plugDir, 'my-plugin.js')
      const initialCode = `
export default {
  name: 'my-plugin',
  server: {
    context: (ctx) => ({ foo: 'bar' })
  }
}
`
      writeFileSync(plugPath, initialCode)

      runCli('fix -p plugins --no-interactive', {
        cwd: tmpDir,
        stdio: 'pipe'
      })
      const fixedCode = readFileSync(plugPath, 'utf8')
      assert.match(fixedCode, /definePlugin/)
      assert.match(fixedCode, /\(ctx\) => \(instanceContext\)/)
    })
  })

  describe('coralite validate-pages', () => {
    test('validates pages directory and outputs console report', () => {
      const pageDir = join(tmpDir, 'pages')
      mkdirSync(pageDir, { recursive: true })
      writeFileSync(join(pageDir, 'index.html'), `
<!DOCTYPE html>
<html>
  <body>
    <div>Valid Page</div>
  </body>
</html>
`)

      const output = runCli('validate-pages --pages pages --no-interactive', { cwd: tmpDir }).toString()
      assert.match(output, /📄 Coralite Page Validation Report/)
      assert.match(output, /✔ VALID/)
      assert.match(output, /Summary: 1 page\(s\) validated/)
    })

    test('supports --format json', () => {
      const pageDir = join(tmpDir, 'pages')
      mkdirSync(pageDir, { recursive: true })
      writeFileSync(join(pageDir, 'index.html'), `
<!DOCTYPE html>
<html>
  <body>
    <div>Valid Page</div>
  </body>
</html>
`)

      const output = runCli('validate-pages --pages pages --format json --no-interactive', { cwd: tmpDir }).toString()
      const json = JSON.parse(output)
      assert.ok(json.pages)
      assert.ok(json.summary)
      assert.strictEqual(json.summary.totalPages, 1)
      assert.strictEqual(json.summary.validPages, 1)
    })
  })

  describe('validate-plugins --fix and --dry-run', () => {
    test('validate-plugins --fix applies AST plugin fixes', () => {
      const plugDir = join(tmpDir, 'plugins')
      mkdirSync(plugDir, { recursive: true })
      const plugPath = join(plugDir, 'test-plugin.js')
      writeFileSync(plugPath, `
export default {
  name: 'test-plugin',
  server: {
    context: (ctx) => ({ val: 1 })
  }
}
`)

      runCli('validate-plugins -p plugins --fix --no-interactive', {
        cwd: tmpDir,
        stdio: 'pipe'
      })
      const fixedCode = readFileSync(plugPath, 'utf8')
      assert.match(fixedCode, /definePlugin/)
    })
  })

  describe('coralite build (high-level)', () => {
    test('runs high-level build reading coralite.config.js', () => {
      const compDir = join(tmpDir, 'components')
      const pageDir = join(tmpDir, 'pages')
      const publicDir = join(tmpDir, 'public')
      const distDir = join(tmpDir, 'dist')
      mkdirSync(compDir, { recursive: true })
      mkdirSync(pageDir, { recursive: true })
      mkdirSync(publicDir, { recursive: true })
      writeFileSync(join(tmpDir, 'coralite.config.js'), `
export default {
  components: 'components',
  pages: 'pages',
  output: 'dist',
  public: 'public'
}
`)
      writeFileSync(join(compDir, 'hello-card.html'), `
<template id="hello-card">
  <div>Hello {{ title }}</div>
</template>
<script type="module">
  import { defineComponent } from 'coralite'
  export default defineComponent({
    getters: {
      title: () => 'World'
    }
  })
</script>
`)
      writeFileSync(join(pageDir, 'index.html'), '<!DOCTYPE html><html><body><hello-card></hello-card></body></html>')

      runCli('build', {
        cwd: tmpDir,
        stdio: 'pipe'
      })

      const outFile = join(distDir, 'index.html')
      assert.strictEqual(existsSync(outFile), true)
      const content = readFileSync(outFile, 'utf8')
      assert.ok(content.includes('>Hello <c-token data-coralite-bind="b0" data-coralite-bind-owner="hello-card-0">World</c-token><'))
    })

    test('injects configured externalStyles into built pages', () => {
      const pageDir = join(tmpDir, 'pages')
      const compDir = join(tmpDir, 'components')
      const distDir = join(tmpDir, 'dist')
      mkdirSync(pageDir, { recursive: true })
      mkdirSync(compDir, { recursive: true })
      writeFileSync(join(tmpDir, 'coralite.config.js'), `
export default {
  components: 'components',
  pages: 'pages',
  output: 'dist',
  externalStyles: ['/css/currentStyle.css']
}
`)
      writeFileSync(join(pageDir, 'index.html'), '<!DOCTYPE html><html lang="en"><head><title>Home</title></head><body><h1>Home</h1></body></html>')

      runCli('build', {
        cwd: tmpDir,
        stdio: 'pipe'
      })

      const content = readFileSync(join(distDir, 'index.html'), 'utf8')
      assert.match(content, /<link[^>]*rel="stylesheet"[^>]*href="\/css\/currentStyle\.css"/)
    })

    test('forwards configured store to server, getters, and client runtime', () => {
      const compDir = join(tmpDir, 'components')
      const pageDir = join(tmpDir, 'pages')
      const distDir = join(tmpDir, 'dist')
      mkdirSync(compDir, { recursive: true })
      mkdirSync(pageDir, { recursive: true })
      writeFileSync(join(tmpDir, 'coralite.config.js'), `
export default {
  components: 'components',
  pages: 'pages',
  output: 'dist',
  store: {
    theme: 'dark',
    counter: 0
  }
}
`)
      writeFileSync(join(compDir, 'store-card.html'), `
<template id="store-card">
  <span>{{ themeLabel }}</span>
</template>
<script type="module">
  export const getters = {
    themeLabel: ({ store }) => \`component:\${store.theme}\`
  }
</script>
`)
      writeFileSync(join(pageDir, 'index.html'), `<!DOCTYPE html><html><body><p>{{ themeFromServer }}</p><store-card></store-card></body></html>
<script type="module">
  export function server ({ store }) {
    return { themeFromServer: \`server:\${store.theme}\` }
  }
</script>`)

      runCli('build', {
        cwd: tmpDir,
        stdio: 'pipe'
      })

      const content = readFileSync(join(distDir, 'index.html'), 'utf8')
      assert.ok(content.includes('server:dark'))
      assert.ok(content.includes('component:dark'))

      const jsDir = join(distDir, 'assets', 'js')
      const runtimeSource = readdirSync(jsDir)
        .map(file => readFileSync(join(jsDir, file), 'utf8'))
        .find(source => source.includes('window.__coralite__.state.store'))
      assert.ok(runtimeSource, 'runtime asset should expose the store on window.__coralite__')
      assert.match(runtimeSource, /theme\s*:\s*["']dark["']/)
    })

    test('forwards configured store to worker-thread builds', () => {
      const compDir = join(tmpDir, 'components')
      const pageDir = join(tmpDir, 'pages')
      const distDir = join(tmpDir, 'dist')
      mkdirSync(compDir, { recursive: true })
      mkdirSync(pageDir, { recursive: true })
      writeFileSync(join(tmpDir, 'coralite.config.js'), `
export default {
  components: 'components',
  pages: 'pages',
  output: 'dist',
  store: {
    role: 'admin'
  }
}
`)
      const pageSource = `<!DOCTYPE html><html><body><h1>{{ roleFromStore }}</h1></body></html>
<script type="module">
  export function server ({ store }) {
    return { roleFromStore: store.role }
  }
</script>`
      writeFileSync(join(pageDir, 'index.html'), pageSource)
      writeFileSync(join(pageDir, 'about.html'), pageSource)

      runCli('build --workers 2', {
        cwd: tmpDir,
        stdio: 'pipe'
      })

      assert.ok(readFileSync(join(distDir, 'index.html'), 'utf8').includes('admin'))
      assert.ok(readFileSync(join(distDir, 'about/index.html'), 'utf8').includes('admin'))
    })

    test('preserves configured data-testid in production builds', () => {
      const compDir = join(tmpDir, 'components')
      const pageDir = join(tmpDir, 'pages')
      const distDir = join(tmpDir, 'dist')
      mkdirSync(compDir, { recursive: true })
      mkdirSync(pageDir, { recursive: true })
      writeFileSync(join(tmpDir, 'coralite.config.js'), `
export default {
  components: 'components',
  pages: 'pages',
  output: 'dist',
  preserveTestId: true
}
`)
      writeFileSync(join(compDir, 'test-card.html'), `
<template id="test-card">
  <div data-testid="card-root">Card</div>
</template>
`)
      writeFileSync(join(pageDir, 'index.html'), '<!DOCTYPE html><html><body><div data-testid="page-root"><test-card></test-card></div></body></html>')

      runCli('build', {
        cwd: tmpDir,
        stdio: 'pipe'
      })

      const content = readFileSync(join(distDir, 'index.html'), 'utf8')
      assert.match(content, /data-testid="page-root"/)
      assert.match(content, /data-testid="card-root"/)
    })

    test('preserves unchanged pages across incremental builds and deletes stale files when source is removed', () => {
      const compDir = join(tmpDir, 'components')
      const pageDir = join(tmpDir, 'pages')
      const distDir = join(tmpDir, 'dist')

      mkdirSync(compDir, { recursive: true })
      mkdirSync(pageDir, { recursive: true })
      writeFileSync(join(tmpDir, 'coralite.config.js'), `
export default {
  components: 'components',
  pages: 'pages',
  output: 'dist'
}
`)
      writeFileSync(join(compDir, 'test-card.html'), `
<template id="test-card">
  <div>Card</div>
</template>
`)
      writeFileSync(join(pageDir, 'index.html'), '<!DOCTYPE html><html><body><test-card></test-card></body></html>')
      writeFileSync(join(pageDir, 'about.html'), '<!DOCTYPE html><html><body><h1>About</h1></body></html>')

      /* Initial full build */
      runCli('build --verbose', {
        cwd: tmpDir,
        stdio: 'pipe'
      })

      assert.strictEqual(existsSync(join(distDir, 'index.html')), true)
      assert.strictEqual(existsSync(join(distDir, 'about/index.html')), true)

      /* Incremental build without changes: pages must be skipped and preserved */
      const build2 = runCli('build --verbose', {
        cwd: tmpDir,
        stdio: 'pipe'
      }).toString()

      assert.match(build2, /\[-\] cached:/)
      assert.strictEqual(existsSync(join(distDir, 'index.html')), true, 'index.html must not be deleted on incremental build')
      assert.strictEqual(existsSync(join(distDir, 'about/index.html')), true, 'about/index.html must not be deleted on incremental build')

      /* Remove source page */
      rmSync(join(pageDir, 'about.html'))

      /* Next build must clean up removed page from dist */
      const build3 = runCli('build --verbose', {
        cwd: tmpDir,
        stdio: 'pipe'
      }).toString()

      assert.strictEqual(existsSync(join(distDir, 'index.html')), true, 'index.html remains')
      assert.strictEqual(existsSync(join(distDir, 'about/index.html')), false, 'about/index.html must be deleted as stale file')
      assert.strictEqual(existsSync(join(distDir, 'about')), false, 'empty about directory must be removed')
      assert.match(build3, /Deleted stale file/)
    })

    test('regenerates outputs deleted while keeping the incremental cache', () => {
      const compDir = join(tmpDir, 'components')
      const pageDir = join(tmpDir, 'pages')
      const distDir = join(tmpDir, 'dist')
      const manifestPath = join(tmpDir, '.coralite', 'build', 'manifest.json')

      mkdirSync(compDir, { recursive: true })
      mkdirSync(pageDir, { recursive: true })
      writeFileSync(join(tmpDir, 'coralite.config.js'), `
export default {
  components: 'components',
  pages: 'pages',
  output: 'dist'
}
`)
      writeFileSync(join(compDir, 'hello-card.html'), `
<template id="hello-card">
  <div>Hello World</div>
</template>
<script type="module">
  export async function client ({ root }) {
    root.dataset.hydrated = 'true'
  }
</script>
`)
      writeFileSync(join(pageDir, 'index.html'), '<!DOCTYPE html><html><body><hello-card></hello-card></body></html>')

      /* Initial full build */
      runCli('build', {
        cwd: tmpDir,
        stdio: 'pipe'
      })

      const componentAssets = () => readdirSync(join(distDir, 'assets', 'js')).filter(file => file.startsWith('hello-card-'))

      assert.strictEqual(existsSync(join(distDir, 'index.html')), true)
      assert.strictEqual(existsSync(manifestPath), true)
      assert.ok(componentAssets().length > 0, 'initial build must emit the component asset')

      /* Delete the whole output directory but keep the incremental cache */
      rmSync(distDir, {
        recursive: true,
        force: true
      })

      const rebuild = runCli('build --verbose', {
        cwd: tmpDir,
        stdio: 'pipe'
      }).toString()

      assert.strictEqual(existsSync(manifestPath), true, 'incremental cache must be retained')
      assert.strictEqual(existsSync(join(distDir, 'index.html')), true, 'deleted page output must be regenerated')
      assert.match(readFileSync(join(distDir, 'index.html'), 'utf8'), /Hello World/)
      assert.ok(componentAssets().length > 0, 'deleted component asset must be regenerated')
      assert.doesNotMatch(rebuild, /\[-\] cached: .*index\.html/)

      /* Delete a single page output while leaving the rest of dist intact */
      rmSync(join(distDir, 'index.html'))

      runCli('build', {
        cwd: tmpDir,
        stdio: 'pipe'
      })

      assert.strictEqual(existsSync(join(distDir, 'index.html')), true, 'single deleted page output must be regenerated')
    })

    test('syncs only changed public files and removes stale public outputs', () => {
      const compDir = join(tmpDir, 'components')
      const pageDir = join(tmpDir, 'pages')
      const publicDir = join(tmpDir, 'public')
      const distDir = join(tmpDir, 'dist')

      mkdirSync(compDir, { recursive: true })
      mkdirSync(pageDir, { recursive: true })
      mkdirSync(join(publicDir, 'images'), { recursive: true })
      writeFileSync(join(tmpDir, 'coralite.config.js'), `
export default {
  components: 'components',
  pages: 'pages',
  output: 'dist',
  public: 'public'
}
`)
      writeFileSync(join(compDir, 'hello-card.html'), `
<template id="hello-card">
  <div>Hello</div>
</template>
`)
      writeFileSync(join(pageDir, 'index.html'), '<!DOCTYPE html><html><body><hello-card></hello-card></body></html>')
      writeFileSync(join(publicDir, 'robots.txt'), 'User-agent: *')
      writeFileSync(join(publicDir, 'images', 'logo.txt'), 'v1')
      writeFileSync(join(publicDir, 'keep.txt'), 'keep')

      runCli('build --verbose', {
        cwd: tmpDir,
        stdio: 'pipe'
      })

      const robotsOut = join(distDir, 'robots.txt')
      const logoOut = join(distDir, 'images', 'logo.txt')
      const keepOut = join(distDir, 'keep.txt')
      const logoInode = lstatSync(logoOut).ino
      const keepInode = lstatSync(keepOut).ino

      const second = runCli('build --verbose', {
        cwd: tmpDir,
        stdio: 'pipe'
      }).toString()

      assert.match(second, /0 copied, 3 unchanged/)
      assert.equal(lstatSync(logoOut).ino, logoInode)
      assert.equal(lstatSync(keepOut).ino, keepInode)

      writeFileSync(join(publicDir, 'images', 'logo.txt'), 'version-two')
      writeFileSync(join(publicDir, 'new.txt'), 'new')
      rmSync(join(publicDir, 'robots.txt'))

      const third = runCli('build --verbose', {
        cwd: tmpDir,
        stdio: 'pipe'
      }).toString()

      assert.match(third, /2 copied, 1 unchanged/)
      assert.equal(readFileSync(logoOut, 'utf8'), 'version-two')
      assert.equal(readFileSync(join(distDir, 'new.txt'), 'utf8'), 'new')
      assert.equal(existsSync(robotsOut), false)
      assert.equal(readFileSync(keepOut, 'utf8'), 'keep')
      assert.equal(lstatSync(keepOut).ino, keepInode)
      assert.notEqual(lstatSync(logoOut).ino, logoInode)

      const clean = runCli('build --clean --verbose', {
        cwd: tmpDir,
        stdio: 'pipe'
      }).toString()

      assert.match(clean, /3 copied, 0 unchanged/)
      assert.equal(readFileSync(logoOut, 'utf8'), 'version-two')
      assert.equal(existsSync(robotsOut), false)
    })

    test('keeps public files winning over generated outputs and protects symlink targets during cleanup', (t) => {
      const compDir = join(tmpDir, 'components')
      const pageDir = join(tmpDir, 'pages')
      const publicDir = join(tmpDir, 'public')
      const distDir = join(tmpDir, 'dist')
      const externalDir = join(tmpDir, 'external')

      mkdirSync(compDir, { recursive: true })
      mkdirSync(pageDir, { recursive: true })
      mkdirSync(publicDir, { recursive: true })
      mkdirSync(externalDir, { recursive: true })
      writeFileSync(join(externalDir, 'keep.txt'), 'external')
      writeFileSync(join(tmpDir, 'coralite.config.js'), `
export default {
  components: 'components',
  pages: 'pages',
  output: 'dist',
  public: 'public'
}
`)
      writeFileSync(join(compDir, 'hello-card.html'), `
<template id="hello-card">
  <div>Hello</div>
</template>
`)
      writeFileSync(join(pageDir, 'index.html'), '<!DOCTYPE html><html><body><hello-card></hello-card></body></html>')
      writeFileSync(join(publicDir, 'index.html'), 'public index wins')

      try {
        symlinkSync(externalDir, join(publicDir, 'external-link'))
      } catch {
        t.skip('symlink creation is not available on this platform')
        return
      }

      runCli('build', {
        cwd: tmpDir,
        stdio: 'pipe'
      })

      assert.equal(readFileSync(join(distDir, 'index.html'), 'utf8'), 'public index wins')
      assert.equal(lstatSync(join(distDir, 'external-link')).isSymbolicLink(), true)
      assert.equal(existsSync(join(externalDir, 'keep.txt')), true)

      runCli('build', {
        cwd: tmpDir,
        stdio: 'pipe'
      })
      assert.equal(existsSync(join(externalDir, 'keep.txt')), true)

      rmSync(join(publicDir, 'external-link'))
      runCli('build', {
        cwd: tmpDir,
        stdio: 'pipe'
      })
      assert.equal(existsSync(join(distDir, 'external-link')), false)
      assert.equal(existsSync(join(externalDir, 'keep.txt')), true)
    })

    test('builds with a warning when the configured components directory is missing', () => {
      const pageDir = join(tmpDir, 'pages')
      const distDir = join(tmpDir, 'dist')

      mkdirSync(pageDir, { recursive: true })
      writeFileSync(join(tmpDir, 'coralite.config.js'), `
export default {
  components: 'components',
  pages: 'pages',
  output: 'dist'
}
`)
      writeFileSync(join(pageDir, 'index.html'), '<!DOCTYPE html><html><body><h1>No components yet</h1></body></html>')

      const output = runCli('build --verbose', {
        cwd: tmpDir,
        stdio: 'pipe'
      }).toString()

      assert.match(output, /Components directory not found/)
      assert.match(output, /empty component collection/)
      const outFile = join(distDir, 'index.html')
      assert.equal(existsSync(outFile), true)
      assert.match(readFileSync(outFile, 'utf8'), /No components yet/)
    })

    test('errors when invoked with retired low-level flags -p or -o', () => {
      assert.throws(() => {
        runCli('build -c components -p pages -o dist', {
          cwd: tmpDir,
          stdio: 'pipe'
        })
      })
    })
  })

  describe('coralite validate-components', () => {
    test('validates a valid component and reports success', () => {
      const compDir = join(tmpDir, 'components')
      mkdirSync(compDir, { recursive: true })
      writeFileSync(join(compDir, 'ok-card.html'), `
<template id="ok-card">
  <div>{{ title }}</div>
</template>
<script type="module">
  import { defineComponent } from 'coralite'
  export default defineComponent({
    getters: {
      title: () => 'Hello World'
    }
  })
</script>
`)

      const output = runCli('validate-components -c components --no-interactive', { cwd: tmpDir }).toString()
      assert.match(output, /ok-card/)
      assert.match(output, /VALID|valid/i)
    })
  })

  describe('diagnostics', () => {
    test('lists every catalogued code as JSON', () => {
      const output = runCli('diagnostics --format json').toString()
      const report = JSON.parse(output)

      assert.equal(report.total, 55)
      assert.equal(report.errors + report.warnings, report.total)
      assert.equal(report.fixable, report.codes.filter(entry => entry.fixable).length)

      for (const entry of report.codes) {
        assert.match(entry.code, /^CORALITE-[A-Z]+-?\d+$/)
        assert.equal(typeof entry.title, 'string')
        assert.equal(typeof entry.summary, 'string')
        assert.equal(entry.summary.length > 0, true)
      }
    })

    test('filters by family and fixability', () => {
      const output = runCli('diagnostics --family plugin --fixable').toString()
      assert.match(output, /CORALITE-P201/)
      assert.match(output, /CORALITE-P401/)
      assert.doesNotMatch(output, /CORALITE-E201/)
      assert.match(output, /2 code\(s\)/)
    })

    test('rejects an unknown family', () => {
      assert.throws(() => runCli('diagnostics --family nope'))
    })
  })

  describe('configuration loading', () => {
    test('fails check when coralite.config.js throws during evaluation', () => {
      writeFileSync(join(tmpDir, 'coralite.config.js'), `throw new Error('config boom')\n`)
      mkdirSync(join(tmpDir, 'components'), { recursive: true })
      writeFileSync(join(tmpDir, 'components', 'ok-card.html'), '<template id="ok-card"><div>ok</div></template>')

      assert.throws(() => {
        runCli('check --no-interactive', {
          cwd: tmpDir,
          stdio: 'pipe'
        })
      }, (err) => {
        assert.notStrictEqual(err.status, 0)
        const stderr = err.stderr.toString()
        assert.match(stderr, /config boom/)
        assert.match(stderr, /coralite\.config\.js/)
        return true
      })
    })

    test('fails build when coralite.config.js throws during evaluation', () => {
      writeFileSync(join(tmpDir, 'coralite.config.js'), `throw new Error('config boom')\n`)
      mkdirSync(join(tmpDir, 'components'), { recursive: true })
      mkdirSync(join(tmpDir, 'pages'), { recursive: true })
      writeFileSync(join(tmpDir, 'pages', 'index.html'), '<!DOCTYPE html><html><body>ok</body></html>')

      assert.throws(() => {
        runCli('build', {
          cwd: tmpDir,
          stdio: 'pipe'
        })
      }, (err) => {
        assert.notStrictEqual(err.status, 0)
        const stderr = err.stderr.toString()
        assert.match(stderr, /config boom/)
        assert.match(stderr, /coralite\.config\.js/)
        return true
      })
    })

    test('does not evaluate coralite.config.js for diagnostics', () => {
      writeFileSync(join(tmpDir, 'coralite.config.js'), `throw new Error('config boom')\n`)

      const output = runCli('diagnostics --format json', {
        cwd: tmpDir,
        stdio: 'pipe'
      }).toString()
      const report = JSON.parse(output)
      assert.equal(report.total, 55)
    })

    test('uses config paths for check', () => {
      mkdirSync(join(tmpDir, 'custom-components'), { recursive: true })
      writeFileSync(join(tmpDir, 'custom-components', 'ok-card.html'), '<template id="ok-card"><div>ok</div></template>')
      writeFileSync(join(tmpDir, 'coralite.config.js'), `export default { components: 'custom-components', pages: 'custom-pages', output: 'dist' }\n`)

      const output = runCli('check --no-interactive', {
        cwd: tmpDir,
        stdio: 'pipe'
      }).toString()
      assert.match(output, /ok-card/)
    })
  })

})
