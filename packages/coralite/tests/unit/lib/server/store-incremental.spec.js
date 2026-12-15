import { describe, it } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createTestProject } from '../../utils/project.js'

describe('store incremental invalidation', () => {
  it('rebuilds pages without a runtime chunk when store defaults change', async () => {
    const project = await createTestProject()

    try {
      await project.writeComponent('store-static.html', `
<template id="store-static">
  <p>{{ label }}</p>
</template>
<script type="module">
  export function server ({ store }) {
    return { label: \`store:\${store.theme}\` }
  }
</script>
`)
      await project.writePage('index.html', '<!DOCTYPE html><html><body><store-static no-hydration></store-static></body></html>')

      const firstApp = await project.createCoralite({ store: { theme: 'light' } })
      await firstApp.save()

      const manifestPath = join(project.testDir, '.coralite', 'manifest.json')
      const firstManifest = JSON.parse(await readFile(manifestPath, 'utf8'))
      const firstPageMeta = Object.values(firstManifest.physical).find(meta => meta.runtimeChunk === null)
      assert.ok(firstPageMeta, 'page should be cached without a runtime chunk')
      assert.equal(typeof firstManifest.storeHash, 'string')

      const firstStoreHash = firstManifest.storeHash
      const firstOutput = await readFile(join(project.outputDir, 'index.html'), 'utf8')
      assert.ok(firstOutput.includes('store:light'))

      const secondApp = await project.createCoralite({ store: { theme: 'dark' } })
      await secondApp.save()

      const secondOutput = await readFile(join(project.outputDir, 'index.html'), 'utf8')
      assert.ok(secondOutput.includes('store:dark'))

      const secondManifest = JSON.parse(await readFile(manifestPath, 'utf8'))
      assert.notEqual(secondManifest.storeHash, firstStoreHash)
    } finally {
      await project.cleanup()
    }
  })
})
