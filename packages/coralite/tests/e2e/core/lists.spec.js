import { test, expect } from '@playwright/test'

test.describe('Lists Plugin', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/lists-app/')
    await page.waitForFunction(() => window.__virtualListReady__ === true)
  })

  test('virtualization renders a subset of items', async ({ page }) => {
    const container = page.locator('.container').first()
    const items = container.locator('.list-item')

    await expect(items.first()).toBeVisible()
    const count = await items.count()
    expect(count).toBeLessThan(50)
  })

  test('chat timeline anchors to end and follows new messages', async ({ page }) => {
    const chatContainer = page.locator('.chat-container')

    const scrollTop = await chatContainer.evaluate(el => el.scrollTop)
    const scrollHeight = await chatContainer.evaluate(el => el.scrollHeight)
    const clientHeight = await chatContainer.evaluate(el => el.clientHeight)

    expect(scrollTop + clientHeight).toBeGreaterThanOrEqual(scrollHeight - 5)

    await page.click('#add-msg')

    await page.waitForTimeout(100)

    const newScrollTop = await chatContainer.evaluate(el => el.scrollTop)
    expect(newScrollTop).toBeGreaterThan(scrollTop)
  })
})

test.describe('Lists Plugin - table layout', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/lists-table/')
  })

  test('mounts the table layout and renders windowed rows with column cells', async ({ page }) => {
    const rows = page.locator('.table-row')
    await expect(rows.first()).toBeVisible()

    const count = await rows.count()
    expect(count).toBeGreaterThan(0)
    expect(count).toBeLessThan(50)

    const firstRowCells = rows.first().locator('.table-cell')
    await expect(firstRowCells).toHaveCount(3)
    await expect(firstRowCells.nth(0)).toHaveText('#0')
    await expect(firstRowCells.nth(1)).toHaveText('User 0')
    await expect(firstRowCells.nth(2)).toHaveText('Admin')
  })
})

test.describe('Lists Plugin - horizontal non-virtual layout', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/lists-horizontal/')
    await page.waitForFunction(() => window.__horizontalReady__ === true)
  })

  test('renders one horizontal row with fixed widths, inline headers, and restore on destroy', async ({ page }) => {
    const container = page.locator('.horizontal-container')
    const computed = await container.evaluate((el) => {
      const style = getComputedStyle(el)
      return {
        display: style.display,
        flexDirection: style.flexDirection,
        flexWrap: style.flexWrap,
        alignItems: style.alignItems,
        overflowX: style.overflowX
      }
    })
    expect(computed).toEqual({
      display: 'flex',
      flexDirection: 'row',
      flexWrap: 'nowrap',
      alignItems: 'flex-start',
      overflowX: 'auto'
    })

    await expect(container.locator(':scope > *')).toHaveText([
      'Alpha',
      'Alpha 1',
      'Alpha 2',
      'Beta',
      'Beta 1',
      'Beta 2'
    ])

    const boxes = await container.locator(':scope > *').evaluateAll((elements) => {
      return elements.map((el) => {
        const rect = el.getBoundingClientRect()
        return {
          className: el.className,
          left: rect.left,
          right: rect.right,
          top: rect.top,
          width: rect.width
        }
      })
    })

    for (let index = 1; index < boxes.length; index++) {
      expect(boxes[index].left).toBeGreaterThan(boxes[index - 1].left)
      expect(Math.abs(boxes[index].top - boxes[index - 1].top)).toBeLessThanOrEqual(1)
      expect(Math.abs((boxes[index].left - boxes[index - 1].right) - 10)).toBeLessThanOrEqual(1)
    }

    for (const box of boxes.filter(box => String(box.className).includes('horizontal-item'))) {
      expect(Math.abs(box.width - 120)).toBeLessThanOrEqual(1)
    }

    const scrollMetrics = await container.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      scrollLeft: el.scrollLeft
    }))
    expect(scrollMetrics.scrollWidth).toBeGreaterThan(scrollMetrics.clientWidth)
    expect(scrollMetrics.scrollLeft).toBe(0)

    await page.evaluate(() => {
      window.__horizontalStore__.append({
        id: 'alpha-3',
        group: 'Alpha',
        text: 'Alpha 3'
      })
    })

    await expect(container.locator(':scope > *')).toHaveText([
      'Alpha',
      'Alpha 1',
      'Alpha 2',
      'Alpha 3',
      'Beta',
      'Beta 1',
      'Beta 2'
    ])

    await page.evaluate(() => {
      window.__horizontalHandle__.destroy()
    })

    const restored = await container.evaluate((el) => ({
      display: el.style.display,
      flexDirection: el.style.flexDirection,
      flexWrap: el.style.flexWrap,
      alignItems: el.style.alignItems,
      overflowX: el.style.overflowX
    }))
    expect(restored).toEqual({
      display: '',
      flexDirection: '',
      flexWrap: '',
      alignItems: '',
      overflowX: ''
    })
  })

  test('warns once for RTL horizontal containers and continues with LTR geometry', async ({ page }) => {
    const warnings = []
    page.on('console', (message) => {
      if (message.type() === 'warning' && message.text().includes('assume left-to-right')) {
        warnings.push(message.text())
      }
    })

    const result = await page.evaluate(() => {
      const container = document.createElement('div')
      container.dir = 'rtl'
      container.style.width = '240px'
      document.body.appendChild(container)

      const store = window.__horizontalLists__.createStore({
        key: 'id',
        initial: [
          {
            id: 'rtl-1',
            text: 'RTL 1'
          },
          {
            id: 'rtl-2',
            text: 'RTL 2'
          },
          {
            id: 'rtl-3',
            text: 'RTL 3'
          },
          {
            id: 'rtl-4',
            text: 'RTL 4'
          }
        ]
      })
      const create = (item) => {
        const el = document.createElement('div')
        el.textContent = item.text
        return el
      }
      const first = window.__horizontalLists__.bind({
        container,
        store,
        layout: 'horizontal',
        size: 100,
        gap: 8,
        create
      })
      first.destroy()
      const second = window.__horizontalLists__.bind({
        container,
        store,
        layout: 'horizontal',
        size: 100,
        gap: 8,
        create
      })
      const children = Array.from(container.children).map(el => el.textContent)
      const scrollWidth = container.scrollWidth
      second.destroy()
      container.remove()
      return {
        children,
        scrollWidth
      }
    })

    expect(result.children).toEqual(['RTL 1', 'RTL 2', 'RTL 3', 'RTL 4'])
    expect(result.scrollWidth).toBeGreaterThan(240)
    expect(warnings.length).toBe(1)
  })
})

test.describe('Lists Plugin - horizontal anchor and infinite scroll', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/lists-horizontal-anchor/')
    await page.waitForFunction(() => window.__horizontalAnchorReady__ === true)
  })

  test('keeps natural widths, follows appends from the end, and triggers horizontal reach callbacks', async ({ page }) => {
    const container = page.locator('.horizontal-anchor-container')
    const chipBoxes = await container.locator('.horizontal-chip').evaluateAll((elements) => {
      return elements.map((el) => {
        const rect = el.getBoundingClientRect()
        return {
          width: rect.width,
          styleWidth: el.style.width
        }
      })
    })
    expect(chipBoxes.length).toBeGreaterThan(0)
    for (const box of chipBoxes) {
      expect(Math.abs(box.width - 90)).toBeLessThanOrEqual(1)
      expect(box.styleWidth).toBe('')
    }

    const initialMetrics = await container.evaluate((el) => ({
      scrollLeft: el.scrollLeft,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth
    }))
    expect(initialMetrics.scrollLeft).toBeGreaterThan(0)
    expect(initialMetrics.scrollLeft + initialMetrics.clientWidth).toBeGreaterThanOrEqual(initialMetrics.scrollWidth - 2)
    await expect.poll(() => page.evaluate(() => window.__horizontalReachEndCount__)).toBeGreaterThan(0)

    const initialScrollLeft = initialMetrics.scrollLeft
    await page.evaluate(() => {
      window.__horizontalAnchorStore__.append({
        id: 'chip-12',
        text: 'Chip 12'
      })
    })

    await expect(container.locator('.horizontal-chip').last()).toHaveText('Chip 12')
    await expect.poll(async () => {
      return container.evaluate(el => el.scrollLeft)
    }).toBeGreaterThan(initialScrollLeft)

    const followedMetrics = await container.evaluate((el) => ({
      scrollLeft: el.scrollLeft,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth
    }))
    expect(followedMetrics.scrollLeft + followedMetrics.clientWidth).toBeGreaterThanOrEqual(followedMetrics.scrollWidth - 2)

    await container.evaluate((el) => {
      el.scrollLeft = 0
    })
    await expect.poll(() => page.evaluate(() => window.__horizontalReachStartCount__)).toBeGreaterThan(0)
  })
})

test.describe('Lists Plugin - horizontal windowed layout', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/lists-horizontal-window/')
    await page.waitForFunction(() => window.__horizontalWindowReady__ === true)
  })

  test('virtualizes along x, anchors to the end, follows appends, and scrolls to keys', async ({ page }) => {
    const container = page.locator('.horizontal-window-container')
    const items = container.locator('.horizontal-window-item')

    expect(await items.count()).toBeGreaterThan(0)
    expect(await items.count()).toBeLessThan(30)
    await expect(items.filter({ hasText: 'Window 299' })).toBeVisible()

    const initialWidths = await items.evaluateAll((elements) => {
      return elements.map(el => ({
        styleWidth: el.style.width,
        width: el.getBoundingClientRect().width
      }))
    })
    for (const box of initialWidths) {
      expect(box.styleWidth).toBe('120px')
      expect(Math.abs(box.width - 120)).toBeLessThanOrEqual(1)
    }

    const initialMetrics = await container.evaluate((el) => ({
      scrollLeft: el.scrollLeft,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth
    }))
    expect(initialMetrics.scrollLeft).toBeGreaterThan(0)
    expect(initialMetrics.scrollLeft + initialMetrics.clientWidth).toBeGreaterThanOrEqual(initialMetrics.scrollWidth - 4)
    await expect.poll(() => page.evaluate(() => window.__horizontalWindowReachEndCount__)).toBeGreaterThan(0)

    await page.click('#horizontal-add-btn')
    await expect(items.filter({ hasText: 'Window 300' })).toBeVisible()
    await expect.poll(async () => {
      return container.evaluate(el => el.scrollLeft)
    }).toBeGreaterThan(initialMetrics.scrollLeft)

    const followedMetrics = await container.evaluate((el) => ({
      scrollLeft: el.scrollLeft,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth
    }))
    expect(followedMetrics.scrollLeft + followedMetrics.clientWidth).toBeGreaterThanOrEqual(followedMetrics.scrollWidth - 4)

    await page.evaluate(() => {
      window.__horizontalWindowHandle__.scrollToKey('window-0', { align: 'start' })
    })
    await expect.poll(async () => {
      return container.evaluate(el => el.scrollLeft)
    }).toBeLessThan(5)
    await expect(items.filter({ hasText: 'Window 0' }).first()).toBeVisible()
    expect(await items.count()).toBeLessThan(30)
    await expect.poll(() => page.evaluate(() => window.__horizontalWindowReachStartCount__)).toBeGreaterThan(0)

    const endCountBeforeMiddle = await page.evaluate(() => window.__horizontalWindowReachEndCount__)
    await container.evaluate((el) => {
      el.scrollLeft = el.scrollWidth
    })
    await expect.poll(() => page.evaluate(() => window.__horizontalWindowReachEndCount__)).toBeGreaterThan(endCountBeforeMiddle)

    await container.evaluate((el) => {
      el.scrollLeft = Math.floor(el.scrollWidth / 2)
    })
    await expect.poll(async () => {
      return items.first().textContent()
    }).not.toBe('Window 0')
    expect(await items.count()).toBeLessThan(30)

    await page.evaluate(() => {
      window.__horizontalWindowHandle__.destroy()
    })
    const restored = await container.evaluate((el) => ({
      display: el.style.display,
      flexDirection: el.style.flexDirection,
      flexWrap: el.style.flexWrap,
      alignItems: el.style.alignItems,
      overflowX: el.style.overflowX,
      position: el.style.position
    }))
    expect(restored).toEqual({
      display: '',
      flexDirection: '',
      flexWrap: '',
      alignItems: '',
      overflowX: '',
      position: ''
    })
  })
})

test.describe('Lists Plugin - hidden horizontal scrollToKey', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/lists-horizontal-window-hidden/')
    await page.waitForFunction(() => window.__hiddenWindowReady__ === true)
  })

  test('defers centered scrollToKey while hidden across viewport widths', async ({ page }) => {
    for (const width of [390, 1024, 1440]) {
      await page.evaluate(({ width }) => {
        const shell = document.querySelector('.hidden-shell')
        const container = document.querySelector('.hidden-window-container')
        shell.style.display = 'none'
        container.style.width = `${width}px`
        window.__hiddenWindowHandle__.scrollToKey('item-60', {
          align: 'center'
        })
      }, { width })

      const hiddenWidth = await page.locator('.hidden-window-container').evaluate(el => el.clientWidth)
      expect(hiddenWidth).toBe(0)

      await page.evaluate(() => {
        document.querySelector('.hidden-shell').style.display = 'block'
      })

      await expect.poll(async () => {
        return page.evaluate(() => {
          const container = document.querySelector('.hidden-window-container')
          const target = Array.from(document.querySelectorAll('.hidden-window-item'))
            .find(el => el.textContent === 'Item 60')
          if (!target) {
            return 999
          }
          const containerRect = container.getBoundingClientRect()
          const targetRect = target.getBoundingClientRect()
          return Math.abs(
            (targetRect.left + (targetRect.width / 2)) -
            (containerRect.left + (containerRect.width / 2))
          )
        })
      }).toBeLessThanOrEqual(1)
    }
  })

  test('keeps the latest valid hidden request', async ({ page }) => {
    await page.evaluate(() => {
      const handle = window.__hiddenWindowHandle__
      handle.scrollToKey('item-20', { align: 'center' })
      handle.scrollToKey('item-80', { align: 'center' })
      document.querySelector('.hidden-shell').style.display = 'block'
    })

    await expect.poll(async () => {
      return page.evaluate(() => {
        const container = document.querySelector('.hidden-window-container')
        const target = Array.from(document.querySelectorAll('.hidden-window-item'))
          .find(el => el.textContent === 'Item 80')
        if (!target) {
          return 999
        }
        const containerRect = container.getBoundingClientRect()
        const targetRect = target.getBoundingClientRect()
        return Math.abs(
          (targetRect.left + (targetRect.width / 2)) -
          (containerRect.left + (containerRect.width / 2))
        )
      })
    }).toBeLessThanOrEqual(1)
  })

  test('preserves a pending request when a missing key is requested', async ({ page }) => {
    await page.evaluate(() => {
      const handle = window.__hiddenWindowHandle__
      handle.scrollToKey('item-20', { align: 'center' })
      handle.scrollToKey('missing-key', { align: 'start' })
      document.querySelector('.hidden-shell').style.display = 'block'
    })

    await expect.poll(async () => {
      return page.evaluate(() => {
        const container = document.querySelector('.hidden-window-container')
        const target = Array.from(document.querySelectorAll('.hidden-window-item'))
          .find(el => el.textContent === 'Item 20')
        if (!target) {
          return 999
        }
        const containerRect = container.getBoundingClientRect()
        const targetRect = target.getBoundingClientRect()
        return Math.abs(
          (targetRect.left + (targetRect.width / 2)) -
          (containerRect.left + (containerRect.width / 2))
        )
      })
    }).toBeLessThanOrEqual(1)
  })

  test('drops a pending key removed before reveal', async ({ page }) => {
    await page.evaluate(() => {
      window.__hiddenWindowHandle__.scrollToKey('item-60', { align: 'center' })
      window.__hiddenWindowStore__.remove('item-60')
      document.querySelector('.hidden-shell').style.display = 'block'
    })

    await page.evaluate(() => {
      return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })

    const containerState = await page.locator('.hidden-window-container').evaluate((el) => ({
      scrollLeft: el.scrollLeft,
      hasRemovedItem: Array.from(el.querySelectorAll('.hidden-window-item'))
        .some(item => item.textContent === 'Item 60')
    }))
    expect(containerState.scrollLeft).toBe(0)
    expect(containerState.hasRemovedItem).toBe(false)
  })

  test('cancels pending work on destroy and still scrolls immediately when visible', async ({ page }) => {
    await page.evaluate(() => {
      window.__hiddenWindowHandle__.scrollToKey('item-60', { align: 'center' })
      window.__hiddenWindowHandle__.destroy()
      document.querySelector('.hidden-shell').style.display = 'block'
    })

    await page.evaluate(() => {
      return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
    const scrollLeftAfterDestroy = await page.locator('.hidden-window-container').evaluate(el => el.scrollLeft)
    expect(scrollLeftAfterDestroy).toBe(0)

    await page.goto('/lists-horizontal-window-hidden/')
    await page.waitForFunction(() => window.__hiddenWindowReady__ === true)
    await page.evaluate(() => {
      document.querySelector('.hidden-shell').style.display = 'block'
    })
    await expect.poll(async () => {
      return page.locator('.hidden-window-container').evaluate(el => el.clientWidth)
    }).toBeGreaterThan(0)

    await page.evaluate(() => {
      window.__hiddenWindowHandle__.scrollToKey('item-60', { align: 'center' })
    })

    const centerDelta = await page.locator('.hidden-window-container').evaluate((container) => {
      const target = Array.from(document.querySelectorAll('.hidden-window-item'))
        .find(el => el.textContent === 'Item 60')
      if (!target) {
        return 999
      }
      const containerRect = container.getBoundingClientRect()
      const targetRect = target.getBoundingClientRect()
      return Math.abs(
        (targetRect.left + (targetRect.width / 2)) -
        (containerRect.left + (containerRect.width / 2))
      )
    })
    expect(centerDelta).toBeLessThanOrEqual(1)
  })
})

test.describe('Lists Plugin - hidden horizontal measured scrollToKey', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/lists-horizontal-window-hidden-measured/')
    await page.waitForFunction(() => window.__hiddenMeasuredReady__ === true)
  })

  test('flushes after measured item widths settle', async ({ page }) => {
    await page.evaluate(() => {
      window.__hiddenMeasuredHandle__.scrollToKey('measured-2', { align: 'center' })
      document.querySelector('.hidden-measured-shell').style.display = 'block'
    })

    await expect.poll(async () => {
      return page.evaluate(() => {
        const container = document.querySelector('.hidden-measured-container')
        const target = Array.from(document.querySelectorAll('.hidden-measured-item'))
          .find(el => el.textContent === 'Measured 2')
        if (!target) {
          return 999
        }
        const containerRect = container.getBoundingClientRect()
        const targetRect = target.getBoundingClientRect()
        return Math.abs(
          (targetRect.left + (targetRect.width / 2)) -
          (containerRect.left + (containerRect.width / 2))
        )
      })
    }).toBeLessThanOrEqual(1)
  })
})

test.describe('Lists Plugin - horizontal measured widths and inline headers', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/lists-horizontal-window-measured/')
    await page.waitForFunction(() => window.__horizontalMeasuredReady__ === true)
  })

  test('measures authored widths, keeps headers inline, and ignores sticky groups', async ({ page }) => {
    const container = page.locator('.horizontal-measured-container')
    const items = container.locator('.horizontal-measured-item')
    const headers = container.locator('.horizontal-measured-header')

    expect(await headers.count()).toBeGreaterThan(0)
    await expect(container.locator('.lists-sticky-header-container')).toHaveCount(0)

    await expect(items.first()).toHaveText('Measured 0')
    await expect(headers.first()).toHaveText('Group 1')

    const itemBoxes = await items.evaluateAll((elements) => {
      return elements.map(el => ({
        className: el.className,
        width: el.getBoundingClientRect().width,
        styleWidth: el.style.width
      }))
    })
    expect(itemBoxes.length).toBeGreaterThan(0)
    for (const box of itemBoxes) {
      expect(box.styleWidth).toBe('')
      const expected = box.className.includes('wide') ? 140 : 90
      expect(Math.abs(box.width - expected)).toBeLessThanOrEqual(1)
    }

    await expect.poll(async () => {
      const width = await headers.first().evaluate(el => el.getBoundingClientRect().width)
      return width
    }).toBeGreaterThan(40)
    const headerStyleWidth = await headers.first().evaluate(el => el.style.width)
    expect(headerStyleWidth).toBe('')

    await expect.poll(async () => {
      const boxes = await container.locator('.horizontal-measured-item, .horizontal-measured-header').evaluateAll((elements) => {
        return elements
          .map(el => {
            const rect = el.getBoundingClientRect()
            return {
              left: rect.left,
              right: rect.right,
              top: rect.top
            }
          })
          .sort((a, b) => a.left - b.left)
      })
      if (boxes.length < 2) {
        return -1
      }
      let minimumGap = Infinity
      for (let index = 1; index < boxes.length; index++) {
        minimumGap = Math.min(minimumGap, boxes[index].left - boxes[index - 1].right)
      }
      return minimumGap
    }).toBeGreaterThanOrEqual(7)

    const allChildren = container.locator('.horizontal-measured-item, .horizontal-measured-header')
    const firstClasses = await allChildren.evaluateAll(elements => elements.slice(0, 3).map(el => el.className))
    expect(firstClasses[0]).toContain('horizontal-measured-header')
    expect(firstClasses[1]).toContain('horizontal-measured-item')
    expect(firstClasses[2]).toContain('horizontal-measured-item')

    const tops = await allChildren.evaluateAll((elements) => {
      return elements.map(el => el.getBoundingClientRect().top)
    })
    for (let index = 1; index < tops.length; index++) {
      expect(Math.abs(tops[index] - tops[0])).toBeLessThanOrEqual(1)
    }

    await container.evaluate((el) => {
      el.scrollLeft = 1500
    })
    await expect.poll(async () => {
      return allChildren.first().textContent()
    }).not.toBe('Group 1')
    expect(await allChildren.count()).toBeLessThan(20)
  })
})
