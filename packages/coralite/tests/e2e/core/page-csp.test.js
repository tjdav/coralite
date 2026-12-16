import { test, expect } from '@playwright/test'
import { waitForHydration } from '../helpers.js'

test.describe('Strict CSP page runtime', () => {
  test('runs page getters, styles, and client controller without unsafe-eval', async ({ page }) => {
    const cspViolations = []
    page.on('console', (message) => {
      if (message.type() === 'error' && /Content Security Policy/i.test(message.text())) {
        cspViolations.push(message.text())
      }
    })

    await page.goto('/page-csp/')
    await waitForHydration(page)

    await expect(page.getByTestId('csp-title')).toHaveText('Strict CSP Page')
    await expect(page.getByTestId('csp-count')).toHaveText('count: 0')
    await expect(page.getByTestId('csp-client')).toBeVisible()
    await expect(page.getByTestId('csp-client')).toHaveText('client ready')

    await page.getByTestId('csp-increment').click()
    await expect(page.getByTestId('csp-count')).toHaveText('count: 1')
    await expect(page.getByTestId('csp-client')).toHaveText('client count: 1')

    expect(cspViolations).toEqual([])
  })
})
