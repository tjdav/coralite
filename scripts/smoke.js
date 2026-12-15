import { execSync, execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync, readdirSync, existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'

const ROOT_DIR = process.cwd()
const PACKAGES_DIR = resolve(ROOT_DIR, 'packages')

// Helper to get package name from argument
const args = process.argv.slice(2)
const targetPackageName = args[0]

if (!targetPackageName) {
  console.error('Usage: node scripts/smoke.js <package-name>')
  process.exit(1)
}

const PACKAGE_ROOT = resolve(PACKAGES_DIR, targetPackageName)
const TEMP_DIR = join(tmpdir(), `${targetPackageName}-smoke-${Date.now()}`)

if (!existsSync(PACKAGE_ROOT)) {
  console.error(`Package directory not found: ${PACKAGE_ROOT}`)
  process.exit(1)
}

console.log(`Running smoke test for ${targetPackageName}...`)
console.log(`Package Root: ${PACKAGE_ROOT}`)
console.log(`Repo Root: ${ROOT_DIR}`)

function cleanup () {
  try {
    if (TEMP_DIR && existsSync(TEMP_DIR)) {
      console.log('Cleaning up temp dir...')
      rmSync(TEMP_DIR, {
        recursive: true,
        force: true,
        maxRetries: 5,
        retryDelay: 100
      })
    }
    // Remove generated tarballs in package root
    const tarballs = readdirSync(PACKAGE_ROOT).filter(f => f.endsWith('.tgz'))
    for (const file of tarballs) {
      rmSync(join(PACKAGE_ROOT, file), { force: true })
    }

  } catch (e) {
    console.error('Error during cleanup:', e)
  }
}

try {
  // Build the package
  console.log(`Building ${targetPackageName}...`)
  try {
    const pkgJsonPath = join(PACKAGE_ROOT, 'package.json')
    if (existsSync(pkgJsonPath)) {
      const pkgJson = JSON.parse(readFileSync(pkgJsonPath, 'utf8'))
      if (pkgJson.scripts && pkgJson.scripts.build) {
        console.log(`Found build script, executing...`)
        execSync('pnpm run build', {
          cwd: PACKAGE_ROOT,
          stdio: 'inherit'
        })
      } else {
        console.log(`No build script found for ${targetPackageName}, skipping build.`)
      }
    }
  } catch (e) {
    console.warn(`Could not run build for ${targetPackageName}: ${e.message}`)
  }

  // Pack the current package
  console.log(`Packing ${targetPackageName}...`)
  // Use pnpm pack to handle workspace:* resolution
  const packOutput = execSync('pnpm pack', { cwd: PACKAGE_ROOT }).toString().trim()
  const tarballName = packOutput.split(/\r?\n/).pop().trim()
  const tarballPath = resolve(PACKAGE_ROOT, tarballName)

  if (!tarballName || !tarballName.endsWith('.tgz')) {
    throw new Error(`Failed to pack package. Output: ${packOutput}`)
  }
  console.log(`Packed: ${tarballPath}`)

  // Create temp environment
  console.log(`Creating temp env at ${TEMP_DIR}...`)
  mkdirSync(TEMP_DIR, { recursive: true })
  execSync('npm init -y', {
    cwd: TEMP_DIR,
    stdio: 'ignore'
  })

  // Install
  console.log('Installing package(s)...')
  const allTarballs = `"${tarballPath}"`
  // Use npm install to verify package integrity
  execSync(`npm install ${allTarballs}`, {
    cwd: TEMP_DIR,
    stdio: 'inherit'
  })

  // Determine binary name according to OS platform
  const binName = process.platform === 'win32' ? `${targetPackageName}.cmd` : targetPackageName

  // Specific Verification Logic
  if (targetPackageName === 'coralite') {
    // Verify CLI
    console.log('Verifying CLI...')
    const cliPath = join(TEMP_DIR, 'node_modules', '.bin', binName)
    const helpOutput = execSync(`"${cliPath}" --help`, { cwd: TEMP_DIR }).toString()
    if (!helpOutput.includes('Usage: Coralite') && !helpOutput.includes('Usage: coralite')) {
      throw new Error(`CLI help output verification failed. Output: ${helpOutput}`)
    }
    console.log('CLI verification passed.')

    // Verify Import & Instantiation
    console.log('Verifying Library Import & Instantiation...')
    mkdirSync(join(TEMP_DIR, 'pages'), { recursive: true })
    mkdirSync(join(TEMP_DIR, 'components'), { recursive: true })
    const testScriptPath = join(TEMP_DIR, 'test-import.mjs')
    const testScriptContent = `
        import { createCoralite } from 'coralite';
        console.log('Import successful:', typeof createCoralite);
        const app = await createCoralite({ pages: './pages', components: './components' });
        if (!app) throw new Error('createCoralite returned undefined');
        console.log('SMOKE OK: createCoralite() instantiated without error');
      `
    writeFileSync(testScriptPath, testScriptContent)
    const importOutput = execSync(`node "${testScriptPath}"`, { cwd: TEMP_DIR }).toString()
    if (!importOutput.includes('Import successful') || !importOutput.includes('SMOKE OK')) {
      throw new Error('Library import & instantiation verification failed')
    }
    console.log('Library import & instantiation verification passed.')

    // Verify the packaged client runtime resolves the store module and reacts
    console.log('Verifying store runtime from the packaged build...')
    const tempPkgPath = join(TEMP_DIR, 'package.json')
    const tempPkg = JSON.parse(readFileSync(tempPkgPath, 'utf8'))
    tempPkg.type = 'module'
    writeFileSync(tempPkgPath, JSON.stringify(tempPkg, null, 2))
    writeFileSync(join(TEMP_DIR, 'pages', 'index.html'), `<!DOCTYPE html>
<html lang="en">
<head><title>{{ label }}</title></head>
<body><h1 id="probe">{{ label }}</h1></body>
</html>

<script type="module">
  export const getters = {
    label: ({ store }) => 'store:' + store.probe
  }
</script>
`)
    writeFileSync(join(TEMP_DIR, 'coralite.config.js'), `import { defineConfig } from 'coralite'

export default defineConfig({
  output: 'dist',
  components: 'components',
  pages: 'pages',
  store: { probe: 'ok' }
})
`)
    execSync(`"${cliPath}" build`, {
      cwd: TEMP_DIR,
      stdio: 'pipe'
    })

    const builtHtml = readFileSync(join(TEMP_DIR, 'dist', 'index.html'), 'utf8')
    if (!builtHtml.includes('store:ok')) {
      throw new Error('Store-enabled build did not render the server store value')
    }
    const assetsDir = join(TEMP_DIR, 'dist', 'assets', 'js')
    // One copy of the signals implementation means this marker appears once
    // across the emitted client assets; a duplicate module would double it.
    const signalsMarker = 'Maximum reactive subscriber depth exceeded'
    const markerCount = readdirSync(assetsDir)
      .filter(file => file.endsWith('.js'))
      .reduce((count, file) => count + (readFileSync(join(assetsDir, file), 'utf8').split(signalsMarker).length - 1), 0)
    if (markerCount !== 1) {
      throw new Error(`Expected one signals implementation in the client runtime, found ${markerCount}`)
    }
    execFileSync(process.execPath, [
      join(PACKAGE_ROOT, 'tests', 'scripts', 'dist-runtime-check.mjs'),
      join(TEMP_DIR, 'node_modules', 'coralite')
    ], { stdio: 'inherit' })
    console.log('Store runtime verification passed.')
  } else if (targetPackageName === 'create-coralite') {
    console.log('Verifying CLI...')
    const cliPath = join(TEMP_DIR, 'node_modules', '.bin', binName)
    const helpOutput = execSync(`"${cliPath}" --help`, { cwd: TEMP_DIR }).toString()
    if (!helpOutput.includes('Usage: create-coralite')) {
      throw new Error(`CLI help output verification failed. Output: ${helpOutput}`)
    }
    console.log('CLI verification passed.')
  } else {
    throw new Error(`Unknown package: ${targetPackageName}`)
  }

  console.log(`Smoke test passed for ${targetPackageName}!`)

} catch (error) {
  console.error(`Smoke test failed for ${targetPackageName}:`, error)
  process.exit(1)
} finally {
  cleanup()
}
