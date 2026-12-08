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
