import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import routerPlugin from '../../../plugins/router.js'

describe('Router Plugin Navigate Unit Tests', () => {
  let mockDom
  let mockOutlet
  let mockRuntime
  let mockHistory
  let mockWindow
  let fetchCalls

  beforeEach(() => {
    fetchCalls = []

    mockOutlet = {
      tagName: 'ROUTER-OUTLET',
      childNodes: ['old-child'],
      listeners: {},
      addEventListener (type, fn) {
        this.listeners[type] = fn
      },
      replaceChildren (...nodes) {
        this.childNodes = nodes
      }
    }

    mockHistory = {
      pushed: [],
      replaced: [],
      pushState (state, title, url) {
        this.pushed.push({
          state,
          title,
          url
        })
      },
      replaceState (state, title, url) {
        this.replaced.push({
          state,
          title,
          url
        })
      }
    }

    mockRuntime = {
      config: {},
      state: {
        replaced: null,
        replaceHydration (data) {
          this.replaced = data
        }
      },
      dom: {
        upgraded: [],
        async upgrade (el) {
          this.upgraded.push(el)
        }
      }
    }

    const elementsBySelector = {
      '[data-router-outlet], router-outlet': mockOutlet,
      title: {
        textContent: 'Old Title'
      }
    }

    mockDom = {
      title: 'Old Title',
      head: {
        querySelectorAll () {
          return []
        },
        querySelector () {
          return null
        },
        appendChild () {
        }
      },
      querySelector (sel) {
        return elementsBySelector[sel] || null
      }
    }

    mockWindow = {
      location: {
        origin: 'http://localhost:3000',
        pathname: '/',
        search: '',
        hash: ''
      },
      history: mockHistory,
      listeners: {},
      addEventListener (type, fn) {
        this.listeners[type] = fn
      },
      scrollTo () {
      }
    }

    globalThis.window = mockWindow
    globalThis.document = mockDom
    globalThis.history = mockHistory
    globalThis.location = mockWindow.location
    globalThis.fetch = async (url, opts) => {
      fetchCalls.push({
        url,
        opts
      })
      return {
        ok: true,
        status: 200,
        text: async () => '<router-outlet><h1>Page</h1></router-outlet>'
      }
    }
    globalThis.DOMParser = class {
      parseFromString () {
        return {
          querySelector (sel) {
            if (sel === '[data-router-outlet], router-outlet') {
              return {
                childNodes: ['new-node']
              }
            }
            return null
          },
          head: {
            querySelectorAll () {
              return []
            }
          }
        }
      }
    }
  })

  it('runs init and sets up click listener and router context', async () => {
    const pluginInstance = routerPlugin()
    pluginInstance.client.init({
      config: pluginInstance.config,
      runtime: mockRuntime
    })

    assert.ok(mockOutlet.listeners.click, 'Click listener attached to outlet')
    assert.ok(mockWindow.listeners.popstate, 'Popstate listener attached to window')
    assert.ok(mockWindow.__coralite__?.plugins?.router, 'router exposed on window.__coralite__.plugins.router')

    const phase1 = pluginInstance.client.context
    const phase2 = phase1({})
    const ctx = phase2({})
    assert.strictEqual(typeof ctx.navigate, 'function')
    assert.deepStrictEqual(ctx.current(), {
      path: '/'
    })
  })

  it('delegates click on internal links inside outlet', async () => {
    const pluginInstance = routerPlugin()
    pluginInstance.client.init({
      config: pluginInstance.config,
      runtime: mockRuntime
    })

    const clickListener = mockOutlet.listeners.click

    // 1. Internal link
    let defaultPrevented = false
    const internalAnchor = {
      href: 'http://localhost:3000/about',
      closest (sel) {
        return sel === 'a[href]' ? this : null
      },
      hasAttribute () {
        return false
      }
    }

    clickListener({
      defaultPrevented: false,
      button: 0,
      target: internalAnchor,
      preventDefault () {
        defaultPrevented = true
      }
    })

    assert.ok(defaultPrevented, 'Event default prevented')
    assert.strictEqual(fetchCalls.length, 1)
    assert.strictEqual(fetchCalls[0].url, '/about')

    // 2. External link
    fetchCalls = []
    defaultPrevented = false
    const externalAnchor = {
      href: 'https://example.com/about',
      closest (sel) {
        return sel === 'a[href]' ? this : null
      },
      hasAttribute () {
        return false
      }
    }

    clickListener({
      defaultPrevented: false,
      button: 0,
      target: externalAnchor,
      preventDefault () {
        defaultPrevented = true
      }
    })

    assert.strictEqual(defaultPrevented, false)
    assert.strictEqual(fetchCalls.length, 0)

    // 3. Modifier key click
    fetchCalls = []
    defaultPrevented = false
    clickListener({
      defaultPrevented: false,
      button: 0,
      metaKey: true,
      target: internalAnchor,
      preventDefault () {
        defaultPrevented = true
      }
    })
    assert.strictEqual(defaultPrevented, false)
    assert.strictEqual(fetchCalls.length, 0)

    // 4. Target _blank link
    fetchCalls = []
    defaultPrevented = false
    const blankAnchor = {
      href: 'http://localhost:3000/about',
      target: '_blank',
      closest (sel) {
        return sel === 'a[href]' ? this : null
      },
      hasAttribute () {
        return false
      }
    }
    clickListener({
      defaultPrevented: false,
      button: 0,
      target: blankAnchor,
      preventDefault () {
        defaultPrevented = true
      }
    })
    assert.strictEqual(defaultPrevented, false)
    assert.strictEqual(fetchCalls.length, 0)

    // 5. Download attribute link
    fetchCalls = []
    defaultPrevented = false
    const downloadAnchor = {
      href: 'http://localhost:3000/file.pdf',
      closest (sel) {
        return sel === 'a[href]' ? this : null
      },
      hasAttribute (attr) {
        return attr === 'download'
      }
    }
    clickListener({
      defaultPrevented: false,
      button: 0,
      target: downloadAnchor,
      preventDefault () {
        defaultPrevented = true
      }
    })
    assert.strictEqual(defaultPrevented, false)
    assert.strictEqual(fetchCalls.length, 0)

    // 6. data-router-ignore link
    fetchCalls = []
    defaultPrevented = false
    const ignoreAnchor = {
      href: 'http://localhost:3000/about',
      closest (sel) {
        return sel === 'a[href]' ? this : null
      },
      hasAttribute (attr) {
        return attr === 'data-router-ignore'
      }
    }
    clickListener({
      defaultPrevented: false,
      button: 0,
      target: ignoreAnchor,
      preventDefault () {
        defaultPrevented = true
      }
    })
    assert.strictEqual(defaultPrevented, false)
    assert.strictEqual(fetchCalls.length, 0)
  })

  it('performs navigate cycle successfully (fetch, parse, hydration replace, swap, upgrade, head update)', async () => {
    const pluginInstance = routerPlugin()
    pluginInstance.client.init({
      config: pluginInstance.config,
      runtime: mockRuntime
    })

    const fetchedHtml = `
      <html>
        <head>
          <title>New About Title</title>
          <meta name="description" content="About page">
        </head>
        <body>
          <script data-coralite-hydration type="application/json">{"comp-1": {"count": 10}}</script>
          <router-outlet>
            <h1>About Page Content</h1>
          </router-outlet>
        </body>
      </html>
    `

    fetchCalls = []
    globalThis.fetch = async (url, opts) => {
      fetchCalls.push({
        url,
        opts
      })
      return {
        ok: true,
        status: 200,
        text: async () => fetchedHtml
      }
    }

    const newOutletNode = {
      tagName: 'ROUTER-OUTLET',
      childNodes: ['new-child-1']
    }

    const fetchedDoc = {
      querySelector (sel) {
        if (sel === '[data-router-outlet], router-outlet') {
          return newOutletNode
        }
        if (sel === 'script[data-coralite-hydration]') {
          return {
            textContent: '{"comp-1": {"count": 10}}'
          }
        }
        if (sel === 'title') {
          return {
            textContent: 'New About Title'
          }
        }
        return null
      },
      head: {
        querySelectorAll (sel) {
          if (sel === 'meta[name], meta[property]') {
            return [{
              getAttribute (attr) {
                if (attr === 'name') {
                  return 'description'
                }
                if (attr === 'content') {
                  return 'About page'
                }
                return null
              },
              cloneNode () {
                return this
              }
            }]
          }
          return []
        }
      }
    }

    globalThis.DOMParser = class {
      parseFromString () {
        return fetchedDoc
      }
    }

    await mockWindow.__coralite__.plugins.router.navigate('/about')

    assert.strictEqual(fetchCalls.length, 1)
    assert.strictEqual(fetchCalls[0].url, '/about')
    assert.strictEqual(fetchCalls[0].opts.headers['X-Coralite-Router'], 'true')

    assert.strictEqual(mockHistory.pushed.length, 1)
    assert.strictEqual(mockHistory.pushed[0].url, '/about')

    assert.deepStrictEqual(mockRuntime.state.replaced, {
      'comp-1': {
        count: 10
      }
    })
    assert.deepStrictEqual(mockOutlet.childNodes, ['new-child-1'])
    assert.strictEqual(mockRuntime.dom.upgraded.length, 1)
    assert.strictEqual(mockRuntime.dom.upgraded[0], mockOutlet)
    assert.strictEqual(mockDom.title, 'New About Title')
  })

  it('replaces page config on navigation and clears it when absent', async () => {
    const pluginInstance = routerPlugin()
    pluginInstance.client.init({
      config: pluginInstance.config,
      runtime: mockRuntime
    })

    let inlineScript = `coralite.config.page = Object.assign(
    {},
    coralite.config.page || {},
    {"state":{"title":"About"},"route":{"path":"/about"}}
  );`
    globalThis.DOMParser = class {
      parseFromString () {
        return {
          querySelector (sel) {
            if (sel === '[data-router-outlet], router-outlet') {
              return { childNodes: ['new-node'] }
            }
            return null
          },
          querySelectorAll (sel) {
            if (sel === 'script') {
              return [{ textContent: inlineScript }]
            }
            return []
          },
          head: {
            querySelectorAll () {
              return []
            }
          }
        }
      }
    }

    await mockWindow.__coralite__.plugins.router.navigate('/about')
    assert.deepStrictEqual(mockRuntime.config.page, {
      state: { title: 'About' },
      route: { path: '/about' }
    })

    inlineScript = 'console.log("no page config")'
    await mockWindow.__coralite__.plugins.router.navigate('/other')
    assert.strictEqual(mockRuntime.config.page, null)
  })

  it('aborts prior in-flight navigation on rapid navigate calls', async () => {
    const pluginInstance = routerPlugin()
    pluginInstance.client.init({
      config: pluginInstance.config,
      runtime: mockRuntime
    })

    const signals = []
    globalThis.fetch = async (url, opts) => {
      signals.push(opts.signal)
      if (url === '/slow') {
        await new Promise(resolve => setTimeout(resolve, 50))
      }
      return {
        ok: true,
        status: 200,
        text: async () => `<router-outlet><h1>${url}</h1></router-outlet>`
      }
    }

    const fetchedDoc = {
      querySelector (sel) {
        if (sel === '[data-router-outlet], router-outlet') {
          return {
            childNodes: ['fast-node']
          }
        }
        return null
      },
      head: {
        querySelectorAll () {
          return []
        }
      }
    }

    globalThis.DOMParser = class {
      parseFromString () {
        return fetchedDoc
      }
    }

    const p1 = mockWindow.__coralite__.plugins.router.navigate('/slow')
    const p2 = mockWindow.__coralite__.plugins.router.navigate('/fast')

    await Promise.all([p1, p2])

    assert.strictEqual(signals[0].aborted, true, 'First fetch signal was aborted')
    assert.strictEqual(signals[1].aborted, false, 'Second fetch signal completed')
    assert.deepStrictEqual(mockOutlet.childNodes, ['fast-node'])
  })

  it('handles popstate events by calling navigate with replace: true', async () => {
    const pluginInstance = routerPlugin()
    pluginInstance.client.init({
      config: pluginInstance.config,
      runtime: mockRuntime
    })

    fetchCalls = []
    mockWindow.listeners.popstate()

    assert.strictEqual(mockHistory.replaced.length, 1)
  })

  it('throws error when response is not ok and leaves DOM unchanged', async () => {
    const pluginInstance = routerPlugin()
    pluginInstance.client.init({
      config: pluginInstance.config,
      runtime: mockRuntime
    })

    globalThis.fetch = async () => ({
      ok: false,
      status: 404
    })

    await assert.rejects(
      () => mockWindow.__coralite__.plugins.router.navigate('/invalid'),
      /Navigation to \/invalid failed: 404/
    )

    assert.deepStrictEqual(mockOutlet.childNodes, ['old-child'])
  })

  it('preserves live SSR <slot> across consecutive slotted navigations', async () => {
    const createMockSlot = (initialChildren, hasFallback = false) => {
      const attrs = new Map()
      if (hasFallback) {
        attrs.set('data-coralite-fallback', '')
      }
      return {
        nodeType: 1,
        nodeName: 'SLOT',
        childNodes: initialChildren,
        replaceCalls: 0,
        hasAttribute (name) {
          return attrs.has(name)
        },
        removeAttribute (name) {
          attrs.delete(name)
        },
        replaceChildren (...nodes) {
          this.replaceCalls++
          this.childNodes = nodes
        }
      }
    }

    const liveSlot = createMockSlot(['initial-content'], true)
    let outletReplaceCalls = 0
    mockOutlet.childNodes = [
      {
        nodeType: 3,
        textContent: '\n  '
      },
      liveSlot,
      {
        nodeType: 3,
        textContent: '\n'
      }
    ]
    mockOutlet.replaceChildren = (...nodes) => {
      outletReplaceCalls++
      mockOutlet.childNodes = nodes
    }

    const pluginInstance = routerPlugin()
    pluginInstance.client.init({
      config: pluginInstance.config,
      runtime: mockRuntime
    })

    let routeStep = 0
    globalThis.fetch = async (url) => {
      routeStep++
      return {
        ok: true,
        status: 200,
        text: async () => `<router-outlet><slot><h1>${url}-${routeStep}</h1></slot></router-outlet>`
      }
    }

    globalThis.DOMParser = class {
      parseFromString (html) {
        return {
          querySelector (sel) {
            if (sel === '[data-router-outlet], router-outlet') {
              return {
                childNodes: [
                  {
                    nodeType: 3,
                    textContent: '  '
                  },
                  createMockSlot([`route-${routeStep}-${html.includes('/two') ? 'two' : 'next'}`])
                ]
              }
            }
            return null
          },
          head: {
            querySelectorAll () {
              return []
            }
          }
        }
      }
    }

    await mockWindow.__coralite__.plugins.router.navigate('/one')
    await mockWindow.__coralite__.plugins.router.navigate('/two')
    await mockWindow.__coralite__.plugins.router.navigate('/three')

    assert.strictEqual(outletReplaceCalls, 0)
    assert.strictEqual(liveSlot.replaceCalls, 3)
    assert.strictEqual(liveSlot.hasAttribute('data-coralite-fallback'), false)
    assert.strictEqual(mockOutlet.childNodes[1], liveSlot)
    assert.deepStrictEqual(liveSlot.childNodes, ['route-3-next'])
  })

  it('handles slotted-to-unslotted and unslotted-to-slotted outlet swaps cleanly', async () => {
    const liveSlot = {
      nodeType: 1,
      nodeName: 'SLOT',
      childNodes: ['initial'],
      hasAttribute () {
        return false
      },
      removeAttribute () {
      },
      replaceChildren (...nodes) {
        this.childNodes = nodes
      }
    }
    mockOutlet.childNodes = [liveSlot]

    const pluginInstance = routerPlugin()
    pluginInstance.client.init({
      config: pluginInstance.config,
      runtime: mockRuntime
    })

    globalThis.DOMParser = class {
      parseFromString () {
        return {
          querySelector (sel) {
            if (sel === '[data-router-outlet], router-outlet') {
              return {
                childNodes: ['unslotted-page-heading']
              }
            }
            return null
          },
          head: {
            querySelectorAll () {
              return []
            }
          }
        }
      }
    }

    await mockWindow.__coralite__.plugins.router.navigate('/auto-wrap')
    assert.deepStrictEqual(mockOutlet.childNodes, ['unslotted-page-heading'])

    mockOutlet.childNodes = ['plain-initial']
    globalThis.DOMParser = class {
      parseFromString () {
        return {
          querySelector (sel) {
            if (sel === '[data-router-outlet], router-outlet') {
              return {
                childNodes: [
                  {
                    nodeType: 1,
                    nodeName: 'SLOT',
                    childNodes: ['unwrapped-slot-child']
                  }
                ]
              }
            }
            return null
          },
          head: {
            querySelectorAll () {
              return []
            }
          }
        }
      }
    }

    await mockWindow.__coralite__.plugins.router.navigate('/slotted-target')
    assert.strictEqual(mockOutlet.childNodes.length, 1)
    assert.strictEqual(mockOutlet.childNodes[0].nodeName, 'SLOT')
    assert.deepStrictEqual(mockOutlet.childNodes[0].childNodes, ['unwrapped-slot-child'])
  })
})
