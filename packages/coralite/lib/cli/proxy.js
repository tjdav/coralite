/**
 * @import {IncomingMessage, ServerResponse} from 'node:http'
 * @import {Socket} from 'node:net'
 * @import {CoraliteProxyConfig} from '../../types/index.js'
 */
import { createProxyServer } from 'http-proxy-3'
import { displayError, displayWarning } from './build-utils.js'

const DEV_ENDPOINT_PREFIX = '/__coralite'

/**
 * Checks whether a pathname belongs to Coralite's internal dev endpoints.
 *
 * @param {string} pathname - Request pathname without query string.
 * @returns {boolean} True when the path is a dev endpoint.
 */
function isDevEndpoint (pathname) {
  return pathname === DEV_ENDPOINT_PREFIX || pathname.startsWith(`${DEV_ENDPOINT_PREFIX}/`)
}

/**
 * Extracts the pathname from a request URL without query string.
 *
 * @param {string|undefined} url - Incoming request URL.
 * @returns {string} Normalized request pathname.
 */
function getPathname (url) {
  if (typeof url !== 'string' || url === '') {
    return '/'
  }
  const queryIndex = url.indexOf('?')
  const hashIndex = url.indexOf('#')
  let end = url.length
  if (queryIndex !== -1 && queryIndex < end) {
    end = queryIndex
  }
  if (hashIndex !== -1 && hashIndex < end) {
    end = hashIndex
  }
  const pathname = url.slice(0, end)
  if (pathname === '') {
    return '/'
  }
  return pathname.startsWith('/') ? pathname : `/${pathname}`
}

/**
 * Removes trailing slashes from a proxy prefix while preserving root.
 *
 * @param {string} prefix - Configured proxy prefix.
 * @returns {string} Normalized prefix.
 */
function normalizePrefix (prefix) {
  if (prefix === '/') {
    return '/'
  }
  const trimmed = prefix.replace(/\/+$/, '')
  return trimmed === '' ? '/' : trimmed
}

/**
 * Checks whether a pathname matches a path-segment prefix.
 *
 * @param {string} prefix - Normalized path prefix.
 * @param {string} pathname - Request pathname.
 * @returns {boolean} True when the prefix matches.
 */
function matchesPrefix (prefix, pathname) {
  if (prefix === '/') {
    return true
  }
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

/**
 * Finds the longest proxy entry matching a pathname.
 *
 * @param {Array<{prefix: string, proxy: any, rewrite: ((path: string) => string)|undefined, ws: boolean, target: string}>} entries - Normalized proxy entries.
 * @param {string} pathname - Request pathname.
 * @returns {{prefix: string, proxy: any, rewrite: ((path: string) => string)|undefined, ws: boolean, target: string}|null} Matching entry or null.
 */
function findEntry (entries, pathname) {
  for (const entry of entries) {
    if (matchesPrefix(entry.prefix, pathname)) {
      return entry
    }
  }
  return null
}

/**
 * Applies a configured rewrite callback to the incoming request URL.
 *
 * @param {{prefix: string, rewrite: ((path: string) => string)|undefined}} entry - Matching proxy entry.
 * @param {IncomingMessage} req - Incoming request.
 * @returns {void}
 */
function applyRewrite (entry, req) {
  if (!entry.rewrite) {
    return
  }
  const originalUrl = req.url || '/'
  let rewritten
  try {
    rewritten = entry.rewrite(originalUrl)
  } catch (error) {
    throw new Error(`Proxy rewrite failed for "${entry.prefix}": ${error.message}`, {
      cause: error
    })
  }
  if (typeof rewritten !== 'string' || !rewritten.startsWith('/')) {
    throw new Error(`Proxy rewrite for "${entry.prefix}" must return a path starting with "/"`)
  }
  req.url = rewritten
}

/**
 * Writes a raw HTTP response on an upgrade socket and closes it.
 *
 * @param {Socket} socket - Incoming upgrade socket.
 * @param {number} statusCode - HTTP status code.
 * @param {string} statusMessage - HTTP status message.
 * @returns {void}
 */
function rejectUpgrade (socket, statusCode, statusMessage) {
  if (socket.destroyed) {
    return
  }
  const body = `${statusCode} ${statusMessage}`
  const response = [
    `HTTP/1.1 ${statusCode} ${statusMessage}`,
    'Connection: close',
    'Content-Type: text/plain; charset=utf-8',
    `Content-Length: ${Buffer.byteLength(body)}`,
    '',
    body
  ].join('\r\n')
  socket.end(response)
}

/**
 * Creates the proxy router used by the development and testing servers.
 *
 * @param {Object} [options={}] - Router options.
 * @param {(message: string) => void} [options.onWarning] - Warning logger.
 * @param {(message: string, error?: Error) => void} [options.onError] - Error logger.
 * @returns {{
 *   update: (proxyConfig: CoraliteProxyConfig | undefined) => void,
 *   middleware: (req: IncomingMessage, res: ServerResponse, next: Function) => void,
 *   handleUpgrade: (req: IncomingMessage, socket: Socket, head: Buffer) => void
 * }} Proxy router with update, HTTP middleware, and upgrade handlers.
 */
export function createProxyRouter ({
  onWarning = displayWarning,
  onError = displayError
} = {}) {
  let entries = []

  const handleProxyError = (entry, error, req, res) => {
    const requestMethod = req.method || 'GET'
    const requestUrl = req.url || entry.prefix
    onWarning(`Proxy error for ${requestMethod} ${requestUrl} -> ${entry.target}: ${error.message}`)

    const isHttpResponse = res && typeof res.setHeader === 'function'
    if (!isHttpResponse) {
      if (res && !res.destroyed) {
        res.destroy()
      }
      return
    }

    const isTimeout = error && error.code === 'ETIMEDOUT'
    const statusCode = isTimeout ? 504 : 502
    const statusText = isTimeout ? 'Gateway Timeout' : 'Bad Gateway'

    if (res.headersSent) {
      if (!res.writableEnded) {
        res.destroy()
      }
      return
    }

    res.statusCode = statusCode
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.setHeader('Content-Length', Buffer.byteLength(statusText))
    res.end(statusText)
  }

  const createEntry = (prefix, rawEntry) => {
    const config = typeof rawEntry === 'string' ? { target: rawEntry } : rawEntry
    const target = new URL(config.target)
    if (target.protocol === 'ws:') {
      target.protocol = 'http:'
    } else if (target.protocol === 'wss:') {
      target.protocol = 'https:'
    }

    /** @type {Record<string, string>} */
    const headers = {}
    if (config.headers) {
      for (const [name, value] of Object.entries(config.headers)) {
        headers[name.toLowerCase()] = value
      }
    }
    const hasExplicitHost = Object.prototype.hasOwnProperty.call(headers, 'host')
    const proxy = createProxyServer({
      target,
      changeOrigin: config.changeOrigin === true && !hasExplicitHost,
      secure: config.secure !== false,
      headers: Object.keys(headers).length > 0 ? headers : undefined
    })

    if (config.timeout !== undefined) {
      proxy.on('proxyReq', (proxyReq) => {
        proxyReq.setTimeout(config.timeout, () => {
          const timeoutError = Object.assign(new Error('Upstream request timed out'), {
            code: 'ETIMEDOUT'
          })
          proxyReq.destroy(timeoutError)
        })
      })
    }

    const entry = {
      prefix,
      proxy,
      rewrite: config.rewrite,
      ws: config.ws === true,
      target: target.href
    }

    proxy.on('error', (error, req, res) => {
      handleProxyError(entry, error, req, res)
    })

    return entry
  }

  /**
   * Replaces the active proxy table.
   *
   * @param {CoraliteProxyConfig | undefined} proxyConfig - Proxy configuration map.
   * @returns {void}
   */
  const update = (proxyConfig) => {
    if (!proxyConfig) {
      entries = []
      return
    }
    entries = Object.entries(proxyConfig)
      .map(([prefix, rawEntry]) => createEntry(normalizePrefix(prefix), rawEntry))
      .sort((left, right) => right.prefix.length - left.prefix.length)
  }

  /**
   * Proxies matching HTTP requests before static and page handlers run.
   *
   * @param {IncomingMessage} req - Incoming request.
   * @param {ServerResponse} res - Server response.
   * @param {Function} next - Express next callback.
   * @returns {void}
   */
  const middleware = (req, res, next) => {
    const pathname = getPathname(req.url)
    if (isDevEndpoint(pathname)) {
      next()
      return
    }
    const entry = findEntry(entries, pathname)
    if (!entry) {
      next()
      return
    }
    try {
      applyRewrite(entry, req)
    } catch (error) {
      onError(error.message, error)
      res.statusCode = 500
      res.setHeader('Content-Type', 'text/plain; charset=utf-8')
      res.end('Internal Server Error')
      return
    }
    entry.proxy.web(req, res)
  }

  /**
   * Routes WebSocket upgrades to matching entries with ws enabled.
   *
   * @param {IncomingMessage} req - Upgrade request.
   * @param {Socket} socket - Upgrade socket.
   * @param {Buffer} head - First packet of the upgraded stream.
   * @returns {void}
   */
  const handleUpgrade = (req, socket, head) => {
    const pathname = getPathname(req.url)
    if (isDevEndpoint(pathname)) {
      rejectUpgrade(socket, 404, 'Not Found')
      return
    }
    const entry = findEntry(entries, pathname)
    if (!entry || !entry.ws) {
      rejectUpgrade(socket, 404, 'Not Found')
      return
    }
    try {
      applyRewrite(entry, req)
    } catch (error) {
      onError(error.message, error)
      rejectUpgrade(socket, 500, 'Internal Server Error')
      return
    }
    entry.proxy.ws(req, socket, head)
  }

  return {
    update,
    middleware,
    handleUpgrade
  }
}
