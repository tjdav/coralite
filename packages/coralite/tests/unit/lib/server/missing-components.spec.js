import { describe, it, beforeEach, afterEach } from 'node:test'
import { strict as assert } from 'node:assert'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createCoralite } from '../../../../lib/server/create.js'

describe('createCoralite missing components directory', () => {
  let root
  let pagesDir
  let componentsDir
  let outputDir

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'coralite-missing-components-'))
    pagesDir = join(root, 'pages')
    componentsDir = join(root, 'components')
    outputDir = join(root, 'dist')
    await mkdir(pagesDir, { recursive: true })
    await writeFile(
      join(pagesDir, 'index.html'),
      '<!DOCTYPE html><html><body><h1>Plain page</h1></body></html>'
    )
  })

  afterEach(async () => {
    await rm(root, {
      recursive: true,
      force: true
    })
  })

  it('warns and continues with an empty local component collection', async () => {
    const warnings = []
    const errors = []
    const app = await createCoralite({
      components: componentsDir,
      pages: pagesDir,
      output: outputDir,
      mode: 'production',
      incremental: false,
      onError: (data) => {
        if (data.level === 'WARN') {
          warnings.push(data)
        } else if (data.level === 'ERR') {
          errors.push(data)
        }
      }
    })

    assert.equal(errors.length, 0)
    assert.equal(warnings.length, 1)
    assert.equal(warnings[0].filePath, componentsDir)
    assert.match(warnings[0].message, /Components directory not found/)
    assert.match(warnings[0].message, /empty component collection/)

    const localComponents = app.components.list.filter(item => {
      return String(item.path?.pathname || '').startsWith(componentsDir)
    })
    assert.equal(localComponents.length, 0)
    assert.equal(app.options.path.components, componentsDir)

    const results = await app.build()
    assert.equal(results.length, 1)
    assert.match(results[0].content, /Plain page/)
  })

  it('still throws when the pages directory is missing', async () => {
    const missingPages = join(root, 'missing-pages')
    await assert.rejects(
      () => createCoralite({
        components: componentsDir,
        pages: missingPages,
        output: outputDir,
        onError: () => {
        }
      }),
      /Root directory was not found/
    )
  })
})
