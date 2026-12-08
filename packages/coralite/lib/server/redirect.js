import { CoraliteBuildError } from '../shared/errors.js'

/**
 * Validates and normalizes a __redirect declaration.
 *
 * @param {any} redirect - The __redirect value from page state.
 * @param {string} filePath - Page file path or output path for error messages.
 * @returns {{ to: string, status: number }} Normalized redirect configuration.
 * @throws {CoraliteBuildError} On shape, to, or status validation errors.
 */
export function validateAndNormalizeRedirect (redirect, filePath) {
  if (!redirect || typeof redirect !== 'object' || Array.isArray(redirect)) {
    throw new CoraliteBuildError(
      `Page "${filePath}": invalid "__redirect" field - must be a plain object.`,
      { filePath }
    )
  }

  const { to, status = 302 } = redirect

  if (typeof to !== 'string' || to.trim() === '') {
    throw new CoraliteBuildError(
      `Page "${filePath}": invalid "to" field in __redirect - must be a non-empty string.`,
      { filePath }
    )
  }

  if (!to.startsWith('/') && !to.startsWith('http://') && !to.startsWith('https://')) {
    throw new CoraliteBuildError(
      `Page "${filePath}": invalid "to" field in __redirect ("${to}") - must start with "/", "http://", or "https://".`,
      { filePath }
    )
  }

  if (status !== 301 && status !== 302) {
    throw new CoraliteBuildError(
      `Page "${filePath}": invalid "status" field in __redirect (${status}) - must be 301 or 302.`,
      { filePath }
    )
  }

  return {
    to,
    status
  }
}

/**
 * Escapes a value for HTML text and quoted attribute contexts.
 *
 * @param {string} value - Raw value.
 * @returns {string} Escaped value.
 */
function escapeHtml (value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * Serializes a value as a single-quoted inline-script string literal.
 * Escapes script-closing sequences and line separators so the value cannot
 * terminate the surrounding script or break the string.
 *
 * @param {string} value - Raw value.
 * @returns {string} Safe JavaScript string literal.
 */
function serializeScriptString (value) {
  const escaped = String(value)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
  return `'${escaped}'`
}

/**
 * Generates the minimal HTML redirect stub.
 *
 * @param {string} to - Target URL or path.
 * @param {{ noInline?: boolean }} [options] - Optional settings; when `noInline` is true the inline
 *   `location.replace` script is omitted (no inline scripts).
 * @returns {string} Minimal HTML redirect stub string.
 */
export function generateRedirectStub (to, options = {}) {
  const htmlTo = escapeHtml(to)
  const inlineScript = options.noInline === true
    ? ''
    : `
  <script>location.replace(${serializeScriptString(to)})</script>`

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta http-equiv="refresh" content="0; url=${htmlTo}">
  <link rel="canonical" href="${htmlTo}">
  <title>Redirecting...</title>${inlineScript}
</head>
<body>
  <p>Redirecting to <a href="${htmlTo}">${htmlTo}</a></p>
</body>
</html>`
}
