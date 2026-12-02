import { test, expect } from '@playwright/test'

test.describe('SPA Router', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await page.waitForFunction(() => window.__shellHydrated__ === true)
  })

  test.afterEach(async ({ page }) => {
    await page.evaluate(() => {
      // Restore native startViewTransition if test 51 mocked it
      if (document.hasOwnProperty('startViewTransition')) {
        delete document.startViewTransition
      }
      // Reset viewTransitions flag
      if (window.__coralite__?.config) {
        delete window.__coralite__.config.viewTransitions
      }
    })
  })

  test('navigates without full page reload and preserves client state', async ({ page }) => {
    await page.click('#increment')
    await expect(page.locator('#counter-display')).toHaveText('1')

    await page.click('#link-about')

    await expect(page).toHaveURL('/about')
    await expect(page.locator('#page-title')).toHaveText('About Page')

    await expect(page.locator('#counter-display')).toHaveText('1')

    const isHydrated = await page.evaluate(() => window.__shellHydrated__)
    expect(isHydrated).toBe(true)
  })

  test('routes are intercepted and guards redirect', async ({ page }) => {
    await page.click('#link-admin')
    await expect(page).toHaveURL('/about')
    await expect(page.locator('#page-title')).toHaveText('About Page')
  })

  test('external links bypass the router', async ({ page }) => {
    const navigationPromise = page.waitForNavigation({ url: 'https://example.com/' })
    await page.click('#link-external')
    await navigationPromise
  })

  test('fires navigating and navigated events', async ({ page }) => {
    await page.evaluate(() => {
      window.__navEvents = []
      window.addEventListener('coralite:navigating', (e) => window.__navEvents.push(`navigating:${e.detail.to}`))
      window.addEventListener('coralite:navigated', (e) => window.__navEvents.push(`navigated:${e.detail.to}`))
    })

    await page.click('#link-about')
    await expect(page).toHaveURL('/about')
    await expect(page.locator('#page-title')).toHaveText('About Page')

    const events = await page.evaluate(() => window.__navEvents)
    expect(events).toContain('navigating:/about')
    expect(events).toContain('navigated:/about')
  })

  test('router navigation triggers startViewTransition when enabled', async ({ page }) => {
    await page.evaluate(() => {
      window.__coralite__ = window.__coralite__ || {}
      window.__coralite__.config = window.__coralite__.config || {}
      window.__coralite__.config.viewTransitions = true
      window.__vtCallCount = 0
      document.startViewTransition = (cb) => {
        window.__vtCallCount++
        const res = Promise.resolve().then(() => (cb ? cb() : null))
        return {
          updateCallbackDone: res,
          finished: res,
          ready: res
        }
      }
    })

    await page.click('#link-about')
    await expect(page).toHaveURL('/about')
    await expect(page.locator('#page-title')).toHaveText('About Page')

    const count = await page.evaluate(() => window.__vtCallCount)
    expect(count).toBe(1)
  })

  test('navigation succeeds when startViewTransition unavailable', async ({ page }) => {
    await page.evaluate(() => {
      window.__coralite__ = window.__coralite__ || {}
      window.__coralite__.config = window.__coralite__.config || {}
      window.__coralite__.config.viewTransitions = true
      Object.defineProperty(document, 'startViewTransition', {
        configurable: true,
        value: undefined
      })
      window.__navigatedFired = false
      window.addEventListener('coralite:navigated', () => {
        window.__navigatedFired = true
      })
    })

    await page.click('#link-about')
    await expect(page).toHaveURL('/about')
    await expect(page.locator('#page-title')).toHaveText('About Page')

    const navigatedFired = await page.evaluate(() => window.__navigatedFired)
    expect(navigatedFired).toBe(true)
  })

  test('navigation falls back to sync when startViewTransition throws', async ({ page }) => {
    const consoleErrors = []
    page.on('console', msg => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text())
      }
    })

    await page.evaluate(() => {
      window.__coralite__ = window.__coralite__ || {}
      window.__coralite__.config = window.__coralite__.config || {}
      window.__coralite__.config.viewTransitions = true
      document.startViewTransition = () => {
        throw new Error('mock failure')
      }
    })

    await page.click('#link-about')
    await expect(page).toHaveURL('/about')
    await expect(page.locator('#page-title')).toHaveText('About Page')

    expect(consoleErrors).toEqual([])
  })

  test('navigates to explicit router-outlet page and preserves client state', async ({ page }) => {
    await page.click('#increment')
    await expect(page.locator('#counter-display')).toHaveText('1')

    await page.click('#link-outlet-element')
    await expect(page).toHaveURL('/outlet-element')
    await expect(page.locator('#page-title')).toHaveText('Outlet Element Page')
    await expect(page.locator('#outlet-content')).toHaveText('Rendered via virtual router-outlet component')

    await expect(page.locator('#counter-display')).toHaveText('1')
    const isHydrated = await page.evaluate(() => window.__shellHydrated__)
    expect(isHydrated).toBe(true)
  })

  test('direct landing on router-outlet renders virtual component and supports outgoing SPA navigation', async ({ page }) => {
    await page.goto('/outlet-element')
    await expect(page.locator('router-outlet')).toBeVisible()
    await expect(page.locator('#page-title')).toHaveText('Outlet Element Page')
    await expect(page.locator('#outlet-content')).toHaveText('Rendered via virtual router-outlet component')

    await page.click('#link-about')
    await expect(page).toHaveURL('/about')
    await expect(page.locator('#page-title')).toHaveText('About Page')
  })

  test('direct landing on auto-wrapped page renders router-outlet and navigates via SPA', async ({ page }) => {
    await page.goto('/auto-wrap')
    await expect(page.locator('router-outlet[data-router-outlet]')).toBeVisible()
    await expect(page.locator('#page-title')).toHaveText('Auto Wrap Page')

    await page.click('#link-about')
    await expect(page).toHaveURL('/about')
    await expect(page.locator('#page-title')).toHaveText('About Page')
  })

  test('router-outlet supports multiple consecutive SPA navigations without losing content or slot identity', async ({ page }) => {
    const consoleErrors = []
    const staleWarnings = []
    page.on('console', msg => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text())
      } else if (msg.type() === 'warning' && msg.text().includes('Stale slot cache detected')) {
        staleWarnings.push(msg.text())
      }
    })

    await page.evaluate(() => {
      window.__initialOutletSlot = document.querySelector('[data-router-outlet] > slot')
    })

    await page.click('#link-outlet-element')
    await expect(page).toHaveURL('/outlet-element')
    await expect(page.locator('#page-title')).toHaveText('Outlet Element Page')

    await page.click('#link-about')
    await expect(page).toHaveURL('/about')
    await expect(page.locator('#page-title')).toHaveText('About Page')

    await page.click('#link-home')
    await expect(page).toHaveURL('/')
    await expect(page.locator('#page-title')).toHaveText('Home Page')

    await page.click('#link-outlet-element')
    await expect(page).toHaveURL('/outlet-element')
    await expect(page.locator('#page-title')).toHaveText('Outlet Element Page')

    const slotPreserved = await page.evaluate(() => {
      const currentSlot = document.querySelector('[data-router-outlet] > slot')
      return Boolean(currentSlot) && currentSlot === window.__initialOutletSlot && currentSlot.isConnected
    })
    expect(slotPreserved).toBe(true)
    expect(await page.evaluate(() => window.__shellHydrated__)).toBe(true)
    expect(consoleErrors).toEqual([])
    expect(staleWarnings).toEqual([])
  })

  test('auto-wrap router-outlet supports multiple consecutive SPA navigations', async ({ page }) => {
    const consoleErrors = []
    const staleWarnings = []
    page.on('console', msg => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text())
      } else if (msg.type() === 'warning' && msg.text().includes('Stale slot cache detected')) {
        staleWarnings.push(msg.text())
      }
    })

    await page.goto('/auto-wrap')
    await expect(page.locator('router-outlet[data-router-outlet]')).toBeVisible()
    await expect(page.locator('#page-title')).toHaveText('Auto Wrap Page')
    await page.waitForFunction(() => {
      const plugins = window.__coralite__?.plugins
      return Boolean(plugins?.router && typeof plugins.router.navigate === 'function')
    })

    await page.evaluate(() => window.__coralite__.plugins.router.navigate('/about'))
    await expect(page).toHaveURL('/about')
    await expect(page.locator('router-outlet #page-title')).toHaveText('About Page')

    await page.evaluate(() => window.__coralite__.plugins.router.navigate('/outlet-element'))
    await expect(page).toHaveURL('/outlet-element')
    await expect(page.locator('router-outlet #page-title')).toHaveText('Outlet Element Page')

    await page.evaluate(() => window.__coralite__.plugins.router.navigate('/'))
    await expect(page).toHaveURL('/')
    await expect(page.locator('router-outlet #page-title')).toHaveText('Home Page')

    await page.evaluate(() => window.__coralite__.plugins.router.navigate('/about'))
    await expect(page).toHaveURL('/about')
    await expect(page.locator('router-outlet #page-title')).toHaveText('About Page')

    expect(consoleErrors).toEqual([])
    expect(staleWarnings).toEqual([])
  })
})
