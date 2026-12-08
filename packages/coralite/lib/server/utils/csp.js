import { createHash } from 'node:crypto'
import { createCoraliteElement } from './dom.js'
import { CoraliteError } from '../../shared/errors.js'

const ALLOWED_HASH_ALGORITHMS = new Set(['sha256', 'sha384', 'sha512'])

export const META_UNSUPPORTED_DIRECTIVES = new Set([
  'frame-ancestors',
  'report-uri',
  'report-to',
  'sandbox'
])

/**
 * Calculates base64-encoded SRI digest string (e.g. "sha384-...")
 * @param {string|Buffer} content - Asset content
 * @param {string} [algorithm='sha384'] - Hash algorithm ('sha256' | 'sha384' | 'sha512')
 * @returns {string} - Formatted SRI digest e.g. "sha384-abc..."
 */
export function calculateSRIDigest (content, algorithm = 'sha384') {
  if (typeof content !== 'string' && !Buffer.isBuffer(content)) {
    return ''
  }
  if (!ALLOWED_HASH_ALGORITHMS.has(algorithm)) {
    throw new CoraliteError(`Invalid SRI hash algorithm: "${algorithm}". Allowed: sha256, sha384, sha512.`)
  }
  const hash = createHash(algorithm).update(content).digest('base64')
  return `${algorithm}-${hash}`
}

/**
 * Calculates base64-encoded CSP hash for a given content string
 * @param {string} content - Inline script or style content
 * @param {string} [algorithm='sha256'] - Hash algorithm ('sha256' | 'sha384' | 'sha512')
 * @returns {string} - Formatted hash string e.g. "'sha256-abc...'"
 */
export function calculateHash (content, algorithm = 'sha256') {
  if (typeof content !== 'string') {
    return ''
  }
  if (!ALLOWED_HASH_ALGORITHMS.has(algorithm)) {
    throw new CoraliteError(`Invalid CSP hash algorithm: "${algorithm}". Allowed: sha256, sha384, sha512.`)
  }
  const hash = createHash(algorithm).update(content, 'utf8').digest('base64')
  return `'${algorithm}-${hash}'`
}

/**
 * Resolves a nonce value from context, page meta, session, or config
 * @param {object} context - Context object containing build, page, session, or config settings
 * @returns {string|null}
 */
export function resolveNonce (context = {}) {
  const candidates = [
    context.buildOptions?.nonce,
    context.pageContext?.meta?.nonce,
    context.session?.nonce,
    context.config?.csp?.nonce
  ]

  for (let candidate of candidates) {
    if (typeof candidate === 'function') {
      try {
        candidate = candidate(context)
      } catch {
        continue
      }
    }
    if (typeof candidate === 'string' && candidate.trim() !== '') {
      return candidate.trim()
    }
  }

  return null
}

/**
 * Resolves base CSP configuration and active mode overrides.
 * @param {object} [baseCsp={}] - Base CSP configuration object
 * @param {string} [mode='production'] - Active build mode ('development' | 'testing' | 'production')
 * @returns {object} - Resolved CSP object
 */
export function resolveCspConfig (baseCsp = {}, mode = 'production') {
  if (!baseCsp || typeof baseCsp !== 'object') {
    return { enabled: false }
  }
  const override = baseCsp.modes?.[mode] ?? {}
  const base = { ...baseCsp }
  delete base.modes

  const mergedDirectives = {
    ...base.directives,
    ...override.directives
  }

  const res = {
    ...base,
    ...override
  }

  if (base.directives !== undefined || override.directives !== undefined) {
    res.directives = mergedDirectives
  }

  // csp.noInline implies externalScripts: the page bootstrap and import map must
  // never be emitted inline when noInline is enabled.
  if (res.noInline === true) {
    res.externalScripts = true
  }

  return res
}

/**
 * Reports whether a directive source list already allows inline content.
 * @param {string[]|undefined} sources - Directive sources, if configured.
 * @returns {boolean} True when the list contains `'unsafe-inline'`.
 */
function allowsInline (sources) {
  return Boolean(sources && sources.includes("'unsafe-inline'"))
}

const SCRIPT_DIRECTIVE_PATTERN = /^script-src(?:-elem|-attr)?$/

/**
 * Returns whether a CSP source expression is forbidden when no inline script is permitted.
 * Nonces and hashes are forbidden because Manifest V3 rejects them in script directives.
 * @param {string} source - A single CSP source expression.
 * @returns {boolean}
 */
function isForbiddenScriptSource (source) {
  return source === "'unsafe-inline'" || /^'nonce-/.test(source) || /^'sha(?:256|384|512)-/.test(source)
}

/**
 * Splits a directive value into individual source expressions.
 * @param {string|string[]|undefined} value - Directive value as authored in config.
 * @returns {string[]}
 */
export function tokenizeDirectiveSources (value) {
  const values = Array.isArray(value) ? value : [value]
  return values
    .filter(item => item !== undefined && item !== null)
    .flatMap(item => String(item).trim().split(/\s+/))
    .filter(Boolean)
}

/**
 * Lists forbidden sources in script directives when noInline is enabled.
 * @param {Record<string, string|string[]>} [directives={}] - CSP directive map.
 * @returns {Array<{ directive: string, source: string }>}
 */
export function findNoInlineScriptViolations (directives = {}) {
  const violations = []
  for (const [directive, value] of Object.entries(directives)) {
    if (!SCRIPT_DIRECTIVE_PATTERN.test(directive)) {
      continue
    }
    for (const source of tokenizeDirectiveSources(value)) {
      if (isForbiddenScriptSource(source)) {
        violations.push({
          directive,
          source
        })
      }
    }
  }
  return violations
}

/**
 * Formats CSP directives into a single header / meta content string
 * @param {Record<string, string|string[]>} [directives={}] - Map of directive names to source lists
 * @param {object} [options={}] - Options object
 * @param {string[]} [options.scriptHashes=[]] - List of script hashes
 * @param {string[]} [options.styleHashes=[]] - List of style hashes
 * @param {string|null} [options.nonce=null] - Nonce value
 * @param {boolean} [options.forMeta=false] - Whether to filter directives unsupported in HTML meta tags
 * @param {boolean} [options.noInline=false] - Whether to omit hashes/nonces from script-src (strict no-inline mode).
 * @returns {string}
 */
export function formatCSPDirectives (directives = {}, { scriptHashes = [], styleHashes = [], nonce = null, forMeta = false, noInline = false } = {}) {
  const merged = {}
  for (const [k, v] of Object.entries(directives)) {
    if (forMeta && META_UNSUPPORTED_DIRECTIVES.has(k)) {
      continue
    }
    merged[k] = Array.isArray(v) ? [...v] : [v]
  }

  // script-src handling
  // When noInline is set, nonces and hashes are not permitted in script-src, and
  // 'unsafe-inline' must not appear.
  const effectiveNonce = noInline ? null : nonce
  if (effectiveNonce) {
    merged['script-src'] = merged['script-src'] ? [...merged['script-src']] : ["'self'"]
    if (!merged['script-src'].includes("'strict-dynamic'")) {
      merged['script-src'].push("'strict-dynamic'")
    }
    const nonceSrc = `'nonce-${effectiveNonce}'`
    if (!merged['script-src'].includes(nonceSrc)) {
      merged['script-src'].push(nonceSrc)
    }
  } else if (!noInline && scriptHashes.length > 0) {
    merged['script-src'] = merged['script-src'] ? [...merged['script-src']] : ["'self'"]
    for (const h of scriptHashes) {
      if (!merged['script-src'].includes(h)) {
        merged['script-src'].push(h)
      }
    }
  }

  if (noInline) {
    for (const directive of Object.keys(merged)) {
      if (!SCRIPT_DIRECTIVE_PATTERN.test(directive)) {
        continue
      }
      merged[directive] = tokenizeDirectiveSources(merged[directive]).filter(source => !isForbiddenScriptSource(source))
      if (merged[directive].length === 0) {
        delete merged[directive]
      }
    }
    if (!merged['script-src']) {
      merged['script-src'] = ["'self'"]
    }
  }

  // style-src handling
  if (nonce) {
    merged['style-src'] = merged['style-src'] ? [...merged['style-src']] : ["'self'"]
    const nonceSrc = `'nonce-${nonce}'`
    if (!merged['style-src'].includes(nonceSrc)) {
      merged['style-src'].push(nonceSrc)
    }
  } else if (styleHashes.length > 0 && !allowsInline(merged['style-src'])) {
    // CSP treats a hash or nonce in a directive as superseding 'unsafe-inline'.
    // Adding a style hash next to 'unsafe-inline' would therefore block every
    // authored `style` attribute, which cannot be hashed. The hash adds nothing
    // in that case: the inline sheet is already allowed.
    merged['style-src'] = merged['style-src'] ? [...merged['style-src']] : ["'self'"]
    for (const h of styleHashes) {
      if (!merged['style-src'].includes(h)) {
        merged['style-src'].push(h)
      }
    }
  }

  return Object.entries(merged)
    .filter(([_, sources]) => sources.length > 0)
    .map(([directive, sources]) => `${directive} ${sources.join(' ')}`)
    .join('; ')
}

/**
 * Injects a <meta http-equiv="Content-Security-Policy"> tag into document <head> or root
 * @param {object} root - AST root node
 * @param {object|null} head - AST head element node
 * @param {string} cspContent - Formatted CSP directive string
 * @param {boolean} [reportOnly=false] - Whether to use Content-Security-Policy-Report-Only
 */
export function injectCSPMeta (root, head, cspContent, reportOnly = false) {
  if (!cspContent || typeof cspContent !== 'string' || cspContent.trim() === '') {
    return
  }
  const metaElement = createCoraliteElement({
    type: 'tag',
    name: 'meta',
    parent: head || root,
    attribs: {
      'http-equiv': reportOnly ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy',
      content: cspContent
    },
    children: []
  })

  if (head) {
    head.children.unshift(metaElement)
  } else {
    root.children.unshift(metaElement)
  }
}
