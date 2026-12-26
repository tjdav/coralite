const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'"
}

/**
 * Decodes one layer of common HTML entities used in escaped code samples.
 * @param {string} value - Raw code block line.
 * @returns {string} Line with recognized entities decoded once.
 */
function decodeHtmlEntities (value) {
  return value.replace(
    /&(amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);/gi,
    (entity, body) => {
      const lower = body.toLowerCase()
      if (lower in NAMED_ENTITIES) {
        return NAMED_ENTITIES[lower]
      }

      if (lower.startsWith('#x')) {
        const codePoint = Number.parseInt(lower.slice(2), 16)
        if (Number.isFinite(codePoint) && codePoint <= 0x10FFFF) {
          return String.fromCodePoint(codePoint)
        }
        return entity
      }

      if (lower.startsWith('#')) {
        const codePoint = Number.parseInt(lower.slice(1), 10)
        if (Number.isFinite(codePoint) && codePoint <= 0x10FFFF) {
          return String.fromCodePoint(codePoint)
        }
      }

      return entity
    }
  )
}

/**
 * Normalizes HTML entities inside fenced markdown code blocks while leaving
 * prose and fence delimiters untouched.
 * @param {string} markdown - Release notes markdown.
 * @returns {string} Markdown with literal code samples inside fences.
 */
export function normalizeReleaseMarkdown (markdown) {
  if (!markdown || typeof markdown !== 'string') {
    return ''
  }

  const lines = markdown.split('\n')
  let inCodeBlock = false

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line.trim().startsWith('```')) {
      inCodeBlock = !inCodeBlock
      continue
    }

    if (inCodeBlock) {
      lines[i] = decodeHtmlEntities(line)
    }
  }

  return lines.join('\n')
}
