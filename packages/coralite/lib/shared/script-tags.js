import { Parser } from 'htmlparser2'

function hasIgnoreAttribute (attributes) {
  return Boolean(attributes && Object.prototype.hasOwnProperty.call(attributes, 'coralite-ignore'))
}

function getLineOffset (source, index) {
  let line = 0
  for (let i = 0; i < index && i < source.length; i++) {
    if (source[i] === '\n') {
      line++
    }
  }
  return line
}

/**
 * Extracts inline script tags with exact source offsets.
 *
 * @param {string} source - HTML source
 * @returns {Array<object>} Inline script metadata in document order
 */
export function extractScriptTagsFromHTML (source) {
  const scripts = []
  let ignoreDepth = 0
  const ignoreStack = []
  /** @type {{ attribs: Record<string, string>, content: string, tagStart: number, tagEnd: number, contentStart: number, contentEnd: number, lineOffset: number } | null} */
  let capture = null

  const parser = new Parser({
    onopentag (originalName, attributes) {
      const name = originalName.toLowerCase()
      const ignoreAttr = hasIgnoreAttribute(attributes)
      const ignored = ignoreDepth > 0 || ignoreAttr
      ignoreStack.push(ignoreAttr)

      if (name === 'script' && !ignored) {
        capture = {
          attribs: attributes,
          content: '',
          tagStart: parser.startIndex,
          tagEnd: parser.endIndex + 1,
          contentStart: parser.endIndex + 1,
          contentEnd: parser.endIndex + 1,
          lineOffset: getLineOffset(source, parser.startIndex)
        }
      }

      if (ignoreAttr) {
        ignoreDepth++
      }
    },
    ontext (text) {
      if (capture) {
        capture.content += text
      }
    },
    onclosetag (originalName) {
      if (capture && originalName.toLowerCase() === 'script') {
        capture.contentEnd = parser.startIndex
        capture.tagEnd = parser.endIndex + 1
        scripts.push(capture)
        capture = null
      }
      if (ignoreStack.pop()) {
        ignoreDepth--
      }
    }
  }, { decodeEntities: false })

  parser.write(source)
  parser.end()

  if (capture) {
    capture.contentEnd = source.length
    capture.tagEnd = source.length
    scripts.push(capture)
  }

  return scripts
}
