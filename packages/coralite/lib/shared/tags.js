import { CoraliteError } from './errors.js'

export const BOOLEAN_ATTRIBUTES = new Set([
  'allowfullscreen',
  'allowpaymentrequest',
  'async',
  'autofocus',
  'autoplay',
  'checked',
  'compact',
  'controls',
  'credentialless',
  'declare',
  'default',
  'defer',
  'disabled',
  'disablepictureinpicture',
  'disableremoteplayback',
  'formnovalidate',
  'hidden',
  'inert',
  'ismap',
  'itemscope',
  'loop',
  'multiple',
  'muted',
  'nohref',
  'nomodule',
  'noresize',
  'noshade',
  'novalidate',
  'nowrap',
  'open',
  'playsinline',
  'readonly',
  'required',
  'reversed',
  'scoped',
  'seamless',
  'selected',
  'shadowrootclonable',
  'shadowrootdelegatesfocus',
  'shadowrootserializable',
  'truespeed',
  'typemustmatch',
  'webkitdirectory'
])

/**
 * Checks whether an attribute name is a WAI-ARIA attribute (starts with "aria-").
 * @param {string} name - The attribute name to check.
 * @returns {boolean} - True if the attribute starts with "aria-", false otherwise.
 */
export function isAriaAttribute (name) {
  return typeof name === 'string' && name.toLowerCase().startsWith('aria-')
}

export const ARIA_BOOLEAN_STATES = new Set([
  'aria-expanded',
  'aria-pressed',
  'aria-checked',
  'aria-selected'
])

/**
 * Checks whether an attribute is a WAI-ARIA state attribute that must output "true" or "false"
 * rather than being stripped when falsy.
 * @param {string} name - Attribute name.
 * @returns {boolean}
 */
export function isAriaBooleanState (name) {
  return typeof name === 'string' && ARIA_BOOLEAN_STATES.has(name.toLowerCase())
}

/**
 * Whether a value removes a standard boolean attribute when rendered.
 * `'0'` and `0` are treated as falsy for authoring convenience.
 * @param {any} value - Attribute value.
 * @returns {boolean}
 */
export function isFalsyBooleanAttributeValue (value) {
  return value === 'false' || value === 'null' || value === 'undefined' || value === '0' || value === 0 || value === '' || value === false || value === null || value === undefined
}

/**
 * Whether a value removes a non-boolean ARIA attribute when rendered.
 * Numeric zero is a meaningful ARIA value (e.g. `aria-valuenow="0"`) and is kept.
 * @param {any} value - Attribute value.
 * @returns {boolean}
 */
export function isFalsyAriaValue (value) {
  return value === 'false' || value === 'null' || value === 'undefined' || value === '' || value === false || value === null || value === undefined
}

/**
 * Resolves the string value for an ARIA boolean/tri-state attribute.
 * Returns null if the attribute should be removed.
 * @param {any} value - Attribute value.
 * @returns {string|null}
 */
export function resolveAriaBooleanState (value) {
  if (value === null || value === undefined || value === '' || value === 'null' || value === 'undefined') {
    return null
  }

  if (value === 'mixed') {
    return 'mixed'
  }

  if (value === false || value === 'false' || value === 0 || value === '0') {
    return 'false'
  }

  return 'true'
}

/**
 * Resolves representation for boolean and ARIA attributes across SSR and client runtimes.
 *
 * @param {string} attrName - Name of the attribute.
 * @param {any} rawVal - The raw evaluated value of the single token.
 * @param {boolean} [isBooleanCustom=false] - Whether the attribute is a custom element boolean attribute.
 * @returns {{ isHandled: true, shouldRemove: boolean, value: string } | { isHandled: false }}
 */
export function resolveBooleanOrAriaAttribute (attrName, rawVal, isBooleanCustom = false) {
  const lower = attrName.toLowerCase()
  if (BOOLEAN_ATTRIBUTES.has(lower) || isBooleanCustom) {
    const isFalsy = rawVal === 'false' || rawVal === 'null' || rawVal === 'undefined' || rawVal === '0' || rawVal === 0 || rawVal === '' || rawVal === false || rawVal === null || rawVal === undefined
    return {
      isHandled: true,
      shouldRemove: isFalsy,
      value: ''
    }
  }
  if (isAriaBooleanState(lower)) {
    const targetVal = resolveAriaBooleanState(rawVal)
    return {
      isHandled: true,
      shouldRemove: targetVal === null,
      value: targetVal ?? ''
    }
  }
  if (isAriaAttribute(lower)) {
    const isFalsy = rawVal === 'false' || rawVal === 'null' || rawVal === 'undefined' || rawVal === '' || rawVal === false || rawVal === null || rawVal === undefined
    return {
      isHandled: true,
      shouldRemove: isFalsy,
      value: isFalsy ? '' : String(rawVal)
    }
  }
  return { isHandled: false }
}

/**
 * Applies a bound attribute value to an SSR AST attribs dictionary.
 *
 * @param {Record<string, string>} attribs - The AST element attributes object.
 * @param {string} attrName - The attribute name.
 * @param {any} rawVal - The raw token value.
 * @param {Function} [fallbackRender] - Lazy fallback string interpolation.
 * @param {boolean} [isBooleanCustom=false] - Whether the attribute is a custom element boolean.
 */
export function applyAstBoundAttribute (attribs, attrName, rawVal, fallbackRender, isBooleanCustom = false) {
  const resolved = resolveBooleanOrAriaAttribute(attrName, rawVal, isBooleanCustom)
  if (resolved.isHandled) {
    if (resolved.shouldRemove) {
      delete attribs[attrName]
    } else {
      attribs[attrName] = resolved.value
    }
  } else {
    attribs[attrName] = typeof fallbackRender === 'function' ? fallbackRender() : String(rawVal ?? '')
  }
}

/**
 * Applies a bound attribute value to a live browser DOM element.
 *
 * @param {Element} element - The live DOM element.
 * @param {string} attrName - The attribute name.
 * @param {any} rawVal - The raw token value.
 * @param {Function} [fallbackRender] - Lazy fallback string interpolation.
 * @param {boolean} [isBooleanCustom=false] - Whether the attribute is a custom element boolean.
 */
export function applyDomBoundAttribute (element, attrName, rawVal, fallbackRender, isBooleanCustom = false) {
  const resolved = resolveBooleanOrAriaAttribute(attrName, rawVal, isBooleanCustom)
  if (resolved.isHandled) {
    if (resolved.shouldRemove) {
      if (element.hasAttribute(attrName)) {
        element.removeAttribute(attrName)
      }
    } else if (!element.hasAttribute(attrName) || element.getAttribute(attrName) !== resolved.value) {
      element.setAttribute(attrName, resolved.value)
    }
  } else {
    const next = typeof fallbackRender === 'function' ? fallbackRender() : String(rawVal ?? '')
    if (element.getAttribute(attrName) !== next) {
      element.setAttribute(attrName, next)
    }
  }
}

/**
 * Classifies an attribute name into an integer kind:
 * 0 = standard
 * 1 = boolean
 * 2 = aria-boolean
 * 3 = aria-string
 * @param {string} name - Attribute name
 * @param {boolean} [isSingleToken=false] - Whether the binding contains exactly one token
 * @returns {number}
 */
export function classifyAttribute (name, isSingleToken = false) {
  if (!name || typeof name !== 'string') {
    return 0
  }
  const lower = name.toLowerCase()
  if (BOOLEAN_ATTRIBUTES.has(lower)) {
    return 1
  }
  if (isSingleToken) {
    if (isAriaBooleanState(lower)) {
      return 2
    }
    if (isAriaAttribute(lower)) {
      return 3
    }
  }
  return 0
}

export const VALID_TAGS = {
  a: true,
  abbr: true,
  acronym: true,
  address: true,
  area: true,
  article: true,
  aside: true,
  audio: true,
  b: true,
  base: true,
  bdi: true,
  bdo: true,
  big: true,
  blockquote: true,
  body: true,
  br: true,
  button: true,
  canvas: true,
  caption: true,
  center: true,
  cite: true,
  code: true,
  col: true,
  colgroup: true,
  data: true,
  datalist: true,
  dd: true,
  del: true,
  details: true,
  dfn: true,
  dialog: true,
  dir: true,
  div: true,
  dl: true,
  dt: true,
  em: true,
  embed: true,
  fencedframe: true,
  fieldset: true,
  figcaption: true,
  figure: true,
  font: true,
  footer: true,
  form: true,
  frame: true,
  frameset: true,
  h1: true,
  h2: true,
  h3: true,
  h4: true,
  h5: true,
  h6: true,
  head: true,
  header: true,
  hgroup: true,
  hr: true,
  html: true,
  i: true,
  iframe: true,
  img: true,
  input: true,
  ins: true,
  kbd: true,
  label: true,
  legend: true,
  li: true,
  link: true,
  main: true,
  map: true,
  mark: true,
  marquee: true,
  menu: true,
  meta: true,
  meter: true,
  nav: true,
  nobr: true,
  noembed: true,
  noframes: true,
  noscript: true,
  object: true,
  ol: true,
  optgroup: true,
  option: true,
  output: true,
  p: true,
  param: true,
  picture: true,
  plaintext: true,
  portal: true,
  pre: true,
  progress: true,
  q: true,
  rb: true,
  rp: true,
  rt: true,
  rtc: true,
  ruby: true,
  s: true,
  samp: true,
  script: true,
  search: true,
  section: true,
  select: true,
  slot: true,
  small: true,
  source: true,
  span: true,
  strike: true,
  strong: true,
  style: true,
  sub: true,
  summary: true,
  sup: true,
  table: true,
  tbody: true,
  td: true,
  template: true,
  textarea: true,
  tfoot: true,
  th: true,
  thead: true,
  time: true,
  title: true,
  tr: true,
  track: true,
  tt: true,
  u: true,
  ul: true,
  var: true,
  video: true,
  wbr: true,
  xmp: true,
  // svg
  svg: true,
  animate: true,
  animatemotion: true,
  animatetransform: true,
  circle: true,
  clippath: true,
  defs: true,
  desc: true,
  ellipse: true,
  feblend: true,
  fecolormatrix: true,
  fecomponenttransfer: true,
  fecomposite: true,
  feconvolvematrix: true,
  fediffuselighting: true,
  fedisplacementmap: true,
  fedistantlight: true,
  fedropshadow: true,
  feflood: true,
  fefunca: true,
  fefuncb: true,
  fefuncg: true,
  fefuncr: true,
  fegaussianblur: true,
  feimage: true,
  femerge: true,
  femergenode: true,
  femorphology: true,
  feoffset: true,
  fepointlight: true,
  fespecularlighting: true,
  fespotlight: true,
  fetile: true,
  feturbulence: true,
  filter: true,
  foreignobject: true,
  g: true,
  image: true,
  line: true,
  lineargradient: true,
  marker: true,
  mask: true,
  metadata: true,
  mpath: true,
  path: true,
  pattern: true,
  polygon: true,
  polyline: true,
  radialgradient: true,
  rect: true,
  set: true,
  stop: true,
  switch: true,
  symbol: true,
  text: true,
  textpath: true,
  tspan: true,
  use: true,
  view: true
}

export const RESERVED_ELEMENT_NAMES = {
  'annotation-xml': true,
  'color-profile': true,
  'font-face': true,
  'font-face-src': true,
  'font-face-uri': true,
  'font-face-format': true,
  'font-face-name': true,
  'missing-glyph': true
}

const CUSTOM_ELEMENT_TAG = /^[a-z](?:[-.\w\u00B7\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u037D\u037F-\u1FFF\u200C-\u200D\u203F-\u2040\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD])*?-(?:[-.\w\u00B7\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u037D\u037F-\u1FFF\u200C-\u200D\u203F-\u2040\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD])*$/

/**
 * Validates a custom element name
 * @param {string} name - The custom element name to validate
 * @param {number} [maxLength=100] - Max length of the tag name
 * @returns {boolean} - True if valid, false otherwise
 * @throws {Error} - If the element name is reserved
 */
export function isValidCustomElementName (name, maxLength = 100) {
  // Check if string is empty or not a string
  if (!name || typeof name !== 'string') {
    return false
  }

  // Check against reserved names first (case-insensitive)
  if (RESERVED_ELEMENT_NAMES[name.toLowerCase()]) {
    throw new CoraliteError('Element name is reserved: "'+ name +'"')
  }

  // Length check to prevent ReDoS
  if (name.length > maxLength) {
    return false
  }

  // check for obviously invalid patterns that could cause backtracking
  if (name.includes('--') || name.startsWith('-') || name.endsWith('-')) {
    return false
  }

  // Test against the regex
  return CUSTOM_ELEMENT_TAG.test(name)
}
