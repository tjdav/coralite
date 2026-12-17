import '../../setup.js'
import { describe, it, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { createHash, randomUUID } from 'node:crypto'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import http from 'node:http'
import net from 'node:net'
import express from 'express'
import server from '../../../../lib/cli/server.js'
import { createProxyRouter } from '../../../../lib/cli/proxy.js'

function getFreePort () {
  return new Promise((resolve, reject) => {
    const probe = net.createServer()
    probe.once('error', reject)
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address()
      probe.close(() => resolve(address.port))
    })
  })
}

function listenServer (serverInstance) {
  return new Promise((resolve, reject) => {
    serverInstance.once('error', reject)
    serverInstance.listen(0, '127.0.0.1', () => resolve(serverInstance.address().port))
  })
}

function closeServer (serverInstance) {
  return new Promise(resolve => serverInstance.close(() => resolve()))
}

function request (url, options = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(url, {
      method: options.method || 'GET',
      headers: options.headers || {}
    }, (res) => {
      const chunks = []
      res.on('data', chunk => chunks.push(chunk))
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(chunks).toString('utf8')
        })
      })
    })
    req.on('error', reject)
    if (options.body !== undefined) {
      req.write(options.body)
    }
    req.end()
  })
}

function upgradeRequest (port, path, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      host: '127.0.0.1',
      port,
      path,
      headers: {
        Connection: 'Upgrade',
        Upgrade: 'websocket',
        'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==',
        'Sec-WebSocket-Version': '13',
        ...headers
      }
    })

    req.on('upgrade', (res, socket, head) => {
      resolve({
        status: res.statusCode,
        headers: res.headers,
        socket,
        head
      })
    })

    req.on('response', (res) => {
      const chunks = []
      res.on('data', chunk => chunks.push(chunk))
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(chunks).toString('utf8')
        })
      })
    })

    req.on('error', reject)
    req.end()
  })
}

function readSocketChunk (socket) {
  return new Promise((resolve, reject) => {
    const onData = (chunk) => {
      socket.off('error', onError)
      resolve(chunk.toString('utf8'))
    }
    const onError = (error) => {
      socket.off('data', onData)
      reject(error)
    }
    socket.once('data', onData)
    socket.once('error', onError)
  })
}

function createEchoServer (label = 'upstream') {
  const requests = []
  const serverInstance = http.createServer((req, res) => {
    const chunks = []
    req.on('data', chunk => chunks.push(chunk))
    req.on('end', () => {
      const body = Buffer.concat(chunks).toString('utf8')
      const record = {
        method: req.method,
        url: req.url,
        headers: req.headers,
        body
      }
      requests.push(record)
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'X-Upstream': label
      })
      res.end(JSON.stringify({
        label,
        ...record
      }))
    })
  })
  return {
    server: serverInstance,
    requests
  }
}

function createUpgradeServer () {
  const upgrades = []
  const serverInstance = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' })
    res.end('upgrade endpoint')
  })

  serverInstance.on('upgrade', (req, socket) => {
    upgrades.push({
      url: req.url,
      headers: req.headers
    })
    const key = req.headers['sec-websocket-key']
    const accept = createHash('sha1')
      .update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
      .digest('base64')
    socket.write([
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Accept: ${accept}`,
      '',
      ''
    ].join('\r\n'))
    socket.on('data', chunk => socket.write(chunk))
    socket.on('end', () => socket.end())
  })

  return {
    server: serverInstance,
    upgrades
  }
}

describe('Dev server proxy', () => {
  const TEST_DIR = join(tmpdir(), 'coralite-dev-proxy-' + randomUUID())
  const PAGES_DIR = join(TEST_DIR, 'pages')
  const COMPONENTS_DIR = join(TEST_DIR, 'components')
  const OUTPUT_DIR = join(TEST_DIR, 'dist')
  const PUBLIC_DIR = join(TEST_DIR, 'public')
  const openListeners = []

  before(async () => {
    await mkdir(PAGES_DIR, { recursive: true })
    await mkdir(COMPONENTS_DIR, { recursive: true })
    await mkdir(OUTPUT_DIR, { recursive: true })
    await mkdir(PUBLIC_DIR, { recursive: true })
    await writeFile(join(PAGES_DIR, 'index.html'), '<!DOCTYPE html><html><body>Home</body></html>')
    await writeFile(join(PAGES_DIR, 'apix.html'), '<!DOCTYPE html><html><body>Coralite fallback</body></html>')
    await writeFile(join(PAGES_DIR, 'throws.html'), '<!DOCTYPE html><html><body>Page fallback</body></html>')
  })

  after(async () => {
    for (const listener of openListeners) {
      await closeServer(listener)
    }
    await rm(TEST_DIR, {
      recursive: true,
      force: true
    }).catch(() => {
    })
  })

  const startCoralite = async (proxy) => {
    const port = await getFreePort()
    const config = {
      projectRoot: TEST_DIR,
      components: COMPONENTS_DIR,
      pages: PAGES_DIR,
      public: PUBLIC_DIR,
      output: OUTPUT_DIR,
      plugins: [],
      cleanUrls: true,
      server: {
        port,
        proxy
      }
    }
    const listener = await server(config, {}, 'dev')
    openListeners.push(listener)
    return listener
  }

  const startUpstream = async (upstream) => {
    const port = await listenServer(upstream)
    openListeners.push(upstream)
    return port
  }

  it('proxies matched requests before pages and forwards method, query, headers, and body', async () => {
    const upstream = createEchoServer()
    const upstreamPort = await startUpstream(upstream.server)
    const listener = await startCoralite({
      '/api': {
        target: `http://127.0.0.1:${upstreamPort}`,
        rewrite: path => path.replace(/^\/api/, '')
      }
    })
    const port = listener.address().port

    try {
      const response = await request(`http://127.0.0.1:${port}/api/items?limit=2`, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain',
          'X-Incoming': 'yes'
        },
        body: 'hello upstream'
      })

      assert.equal(response.status, 200)
      assert.equal(response.headers['x-upstream'], 'upstream')
      const payload = JSON.parse(response.body)
      assert.equal(payload.method, 'POST')
      assert.equal(payload.url, '/items?limit=2')
      assert.equal(payload.body, 'hello upstream')
      assert.equal(payload.headers['x-incoming'], 'yes')
      assert.equal(upstream.requests.length, 1)

      const fallback = await request(`http://127.0.0.1:${port}/apix`)
      assert.equal(fallback.status, 200)
      assert.match(fallback.body, /Coralite fallback/)
      assert.equal(upstream.requests.length, 1)
    } finally {
      await closeServer(listener)
    }
  })

  it('uses longest matching prefix and joins target base paths', async () => {
    const firstUpstream = createEchoServer('first')
    const secondUpstream = createEchoServer('second')
    const firstPort = await startUpstream(firstUpstream.server)
    const secondPort = await startUpstream(secondUpstream.server)
    const listener = await startCoralite({
      '/api': `http://127.0.0.1:${firstPort}`,
      '/api/v2': `http://127.0.0.1:${secondPort}/base`
    })
    const port = listener.address().port

    try {
      const second = await request(`http://127.0.0.1:${port}/api/v2/thing`)
      assert.equal(second.status, 200)
      const secondPayload = JSON.parse(second.body)
      assert.equal(secondPayload.label, 'second')
      assert.equal(secondPayload.url, '/base/api/v2/thing')

      const first = await request(`http://127.0.0.1:${port}/api/thing`)
      assert.equal(first.status, 200)
      const firstPayload = JSON.parse(first.body)
      assert.equal(firstPayload.label, 'first')
      assert.equal(firstPayload.url, '/api/thing')
    } finally {
      await closeServer(listener)
    }
  })

  it('applies changeOrigin, custom headers, and explicit Host precedence', async () => {
    const upstream = createEchoServer()
    const upstreamPort = await startUpstream(upstream.server)
    const listener = await startCoralite({
      '/origin': {
        target: `http://127.0.0.1:${upstreamPort}`,
        changeOrigin: true
      },
      '/explicit': {
        target: `http://127.0.0.1:${upstreamPort}`,
        changeOrigin: true,
        headers: {
          Host: 'custom.example',
          'X-Proxy': 'coralite'
        }
      }
    })
    const port = listener.address().port

    try {
      const originResponse = await request(`http://127.0.0.1:${port}/origin`, {
        headers: { 'X-Incoming': 'preserved' }
      })
      assert.equal(originResponse.status, 200)
      const originPayload = JSON.parse(originResponse.body)
      assert.equal(originPayload.headers.host, `127.0.0.1:${upstreamPort}`)
      assert.equal(originPayload.headers['x-incoming'], 'preserved')

      const explicitResponse = await request(`http://127.0.0.1:${port}/explicit`, {
        headers: { 'X-Incoming': 'still-preserved' }
      })
      assert.equal(explicitResponse.status, 200)
      const explicitPayload = JSON.parse(explicitResponse.body)
      assert.equal(explicitPayload.headers.host, 'custom.example')
      assert.equal(explicitPayload.headers['x-proxy'], 'coralite')
      assert.equal(explicitPayload.headers['x-incoming'], 'still-preserved')
    } finally {
      await closeServer(listener)
    }
  })

  it('returns 502 on upstream failure and 504 on upstream timeout', async () => {
    const deadPort = await getFreePort()
    const hangingServer = http.createServer((req) => {
      req.resume()
    })
    const hangingPort = await startUpstream(hangingServer)
    const listener = await startCoralite({
      '/dead': `http://127.0.0.1:${deadPort}`,
      '/slow': {
        target: `http://127.0.0.1:${hangingPort}`,
        timeout: 100
      }
    })
    const port = listener.address().port

    try {
      const dead = await request(`http://127.0.0.1:${port}/dead`)
      assert.equal(dead.status, 502)
      assert.equal(dead.body, 'Bad Gateway')

      const timedOut = await request(`http://127.0.0.1:${port}/slow/never`)
      assert.equal(timedOut.status, 504)
      assert.equal(timedOut.body, 'Gateway Timeout')
    } finally {
      await closeServer(listener)
      await closeServer(hangingServer)
    }
  })

  it('returns 500 for rewrite failures without falling through to pages', async () => {
    const upstream = createEchoServer()
    const upstreamPort = await startUpstream(upstream.server)
    const listener = await startCoralite({
      '/throws': {
        target: `http://127.0.0.1:${upstreamPort}`,
        rewrite: () => {
          throw new Error('boom')
        }
      },
      '/invalid': {
        target: `http://127.0.0.1:${upstreamPort}`,
        rewrite: () => 'missing-leading-slash'
      }
    })
    const port = listener.address().port

    try {
      const thrown = await request(`http://127.0.0.1:${port}/throws/page`)
      assert.equal(thrown.status, 500)
      assert.equal(thrown.body, 'Internal Server Error')

      const invalid = await request(`http://127.0.0.1:${port}/invalid/page`)
      assert.equal(invalid.status, 500)
      assert.equal(invalid.body, 'Internal Server Error')
      assert.equal(upstream.requests.length, 0)
    } finally {
      await closeServer(listener)
    }
  })

  it('proxies WebSocket upgrades only when ws is enabled and rejects unmatched upgrades', async () => {
    const upgradeUpstream = createUpgradeServer()
    const upgradePort = await startUpstream(upgradeUpstream.server)
    const echoUpstream = createEchoServer()
    const echoPort = await startUpstream(echoUpstream.server)
    const listener = await startCoralite({
      '/socket': {
        target: `ws://127.0.0.1:${upgradePort}`,
        ws: true,
        rewrite: path => path.replace(/^\/socket/, '/ws')
      },
      '/http-only': `http://127.0.0.1:${echoPort}`
    })
    const port = listener.address().port

    try {
      const upgraded = await upgradeRequest(port, '/socket/chat?token=1', {
        'X-WS-Header': 'present'
      })
      assert.equal(upgraded.status, 101)
      assert.equal(upgradeUpstream.upgrades.length, 1)
      assert.equal(upgradeUpstream.upgrades[0].url, '/ws/chat?token=1')
      assert.equal(upgradeUpstream.upgrades[0].headers['x-ws-header'], 'present')

      const echoed = readSocketChunk(upgraded.socket)
      upgraded.socket.write('ping')
      assert.equal(await echoed, 'ping')
      upgraded.socket.destroy()

      const unmatched = await upgradeRequest(port, '/other')
      assert.equal(unmatched.status, 404)
      assert.equal(unmatched.body, '404 Not Found')

      const httpOnly = await upgradeRequest(port, '/http-only')
      assert.equal(httpOnly.status, 404)
      assert.equal(httpOnly.body, '404 Not Found')
    } finally {
      await closeServer(listener)
    }
  })

  it('does not proxy /__coralite endpoints even under a root catch-all', async () => {
    const upstream = createEchoServer()
    const upstreamPort = await startUpstream(upstream.server)
    const listener = await startCoralite({
      '/': `http://127.0.0.1:${upstreamPort}`
    })
    const port = listener.address().port

    try {
      const devScript = await request(`http://127.0.0.1:${port}/__coralite/rebuild.js`)
      assert.equal(devScript.status, 200)
      assert.match(devScript.body, /EventSource/)
      assert.equal(upstream.requests.length, 0)

      const caught = await request(`http://127.0.0.1:${port}/anything`)
      assert.equal(caught.status, 200)
      const payload = JSON.parse(caught.body)
      assert.equal(payload.url, '/anything')
    } finally {
      await closeServer(listener)
    }
  })

  it('reloads proxy entries when coralite.config.js changes', async () => {
    const firstUpstream = createEchoServer('first')
    const secondUpstream = createEchoServer('second')
    const firstPort = await startUpstream(firstUpstream.server)
    const secondPort = await startUpstream(secondUpstream.server)
    const projectDir = join(TEST_DIR, 'reload-project')
    const pagesDir = join(projectDir, 'pages')
    const componentsDir = join(projectDir, 'components')
    const publicDir = join(projectDir, 'public')
    await mkdir(pagesDir, { recursive: true })
    await mkdir(componentsDir, { recursive: true })
    await mkdir(publicDir, { recursive: true })
    await writeFile(join(pagesDir, 'index.html'), '<!DOCTYPE html><html><body>Home</body></html>')

    const port = await getFreePort()
    const configText = targetPort => `export default {
  output: 'dist',
  components: 'components',
  pages: 'pages',
  public: 'public',
  server: {
    port: ${port},
    proxy: {
      '/api': 'http://127.0.0.1:${targetPort}'
    }
  }
}
`
    const configPath = join(projectDir, 'coralite.config.js')
    await writeFile(configPath, configText(firstPort))

    const cliPath = fileURLToPath(new URL('../../../../bin/coralite.js', import.meta.url))
    const child = spawn(process.execPath, [
      '--experimental-vm-modules',
      '--experimental-import-meta-resolve',
      cliPath,
      'dev'
    ], {
      cwd: projectDir,
      stdio: 'ignore'
    })

    const waitForLabel = async (label) => {
      for (let attempt = 0; attempt < 100; attempt++) {
        try {
          const response = await request(`http://127.0.0.1:${port}/api/reload`)
          if (response.status === 200 && JSON.parse(response.body).label === label) {
            return true
          }
        } catch {
        }
        await new Promise(resolve => setTimeout(resolve, 100))
      }
      return false
    }

    try {
      assert.equal(await waitForLabel('first'), true)

      await writeFile(configPath, configText(secondPort))
      assert.equal(await waitForLabel('second'), true)
    } finally {
      child.kill('SIGTERM')
      await new Promise((resolve) => {
        const timer = setTimeout(() => {
          child.kill('SIGKILL')
          resolve()
        }, 2000)
        child.once('exit', () => {
          clearTimeout(timer)
          resolve()
        })
      })
    }
  })

  it('replaces active proxy entries when the router updates', async () => {
    const firstUpstream = createEchoServer('first')
    const secondUpstream = createEchoServer('second')
    const firstPort = await startUpstream(firstUpstream.server)
    const secondPort = await startUpstream(secondUpstream.server)
    const router = createProxyRouter({
      onWarning: () => {
      },
      onError: () => {
      }
    })
    const app = express()
    app.use(router.middleware)
    app.use((req, res) => res.status(404).send('not proxied'))
    const listener = app.listen(0, '127.0.0.1')
    await new Promise(resolve => listener.once('listening', resolve))
    const port = listener.address().port

    try {
      router.update({ '/api': `http://127.0.0.1:${firstPort}` })
      const first = await request(`http://127.0.0.1:${port}/api/test`)
      assert.equal(JSON.parse(first.body).label, 'first')

      router.update({ '/api': `http://127.0.0.1:${secondPort}` })
      const second = await request(`http://127.0.0.1:${port}/api/test`)
      assert.equal(JSON.parse(second.body).label, 'second')

      router.update(undefined)
      const cleared = await request(`http://127.0.0.1:${port}/api/test`)
      assert.equal(cleared.status, 404)
      assert.equal(cleared.body, 'not proxied')
    } finally {
      await closeServer(listener)
    }
  })
})
