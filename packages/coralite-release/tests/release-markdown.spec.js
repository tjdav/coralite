import { describe, it } from 'node:test'
import assert from 'node:assert'
import { normalizeReleaseMarkdown } from '../lib/release-markdown.js'

describe('Release markdown code-fence normalization', () => {
  it('decodes HTML entities only inside fenced code blocks', () => {
    const markdown = [
      'Use &lt;template&gt; in prose.',
      '',
      '```html',
      '&lt;template id=&quot;card&quot;&gt;',
      '  &lt;p&gt;Tom &amp; Jerry&#39;s &#x2F; guide&lt;/p&gt;',
      '&lt;/template&gt;',
      '```'
    ].join('\n')

    const normalized = normalizeReleaseMarkdown(markdown)
    assert.ok(normalized.includes('Use &lt;template&gt; in prose.'))
    assert.ok(normalized.includes('<template id="card">'))
    assert.ok(normalized.includes("<p>Tom & Jerry's / guide</p>"))
    assert.ok(normalized.includes('</template>'))
  })

  it('keeps raw HTML inside fenced code blocks unchanged', () => {
    const markdown = [
      '```html',
      '<template id="card">',
      '  <script type="module">export const attributes = {}</script>',
      '</template>',
      '```'
    ].join('\n')

    assert.strictEqual(normalizeReleaseMarkdown(markdown), markdown)
  })

  it('is idempotent after normalization', () => {
    const markdown = [
      'Prose &lt;untouched&gt;',
      '',
      '```js',
      'const card = &lt;template&gt;',
      'if (a &amp;&amp; b &lt;= c) {}',
      '```'
    ].join('\n')

    const normalized = normalizeReleaseMarkdown(markdown)
    assert.strictEqual(normalizeReleaseMarkdown(normalized), normalized)
  })

  it('handles empty input', () => {
    assert.strictEqual(normalizeReleaseMarkdown(''), '')
    assert.strictEqual(normalizeReleaseMarkdown(null), '')
  })
})
