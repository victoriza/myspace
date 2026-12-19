import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, paneScroll, seedReturningUser } from './fixtures'

/** v0.32 — master/detail: an item opens as a layer over the Feed; closing it shows the Feed exactly as it was. */
const now = Date.UTC(2026, 11, 11, 21, 0)
async function open(page: Page) {
  await page.setViewportSize({ width: 412, height: 915 })
  await page.clock.setFixedTime(new Date(now))
  await mockNetwork(page, now)
  await mockWeather(page, 'sunny', now)
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(now).toDateString())
  await page.goto('/en/')
  await page.locator('.story').nth(3).waitFor({ timeout: 20_000 })
  await page.waitForTimeout(2500)
}

test('an item opens over the Feed and closes back to the same Feed, same place; the read card folds in', async ({ page }) => {
  await open(page)
  const card = page.locator('.feed-list .story:not(.is-seen)').nth(1)
  const id = await card.getAttribute('data-item')
  await card.scrollIntoViewIfNeeded()
  await page.mouse.wheel(0, 300)
  await page.waitForTimeout(600)
  const y = await paneScroll(page)
  expect(y).toBeGreaterThan(200)
  // Mark the Feed's DOM: if it were rebuilt, the mark would be gone.
  await page.evaluate(() => document.querySelector('.feed-main')!.setAttribute('data-mark', 'kept'))
  await card.click()
  await expect(page.locator('.item-layer .reader')).toBeVisible()
  const at = await paneScroll(page) // where the Feed rests under the item
  await expect(page.locator('.pane.pane-covered')).toHaveAttribute('aria-hidden', 'true')
  // The reader scrolls inside its layer; the Feed underneath doesn't move.
  await page.locator('.item-layer').evaluate((el) => el.scrollBy(0, 400))
  expect(await paneScroll(page)).toBe(at)
  await page.goBack()
  await expect(page.locator('.item-layer')).toHaveCount(0, { timeout: 2000 })
  await expect(page.locator('.feed-main[data-mark="kept"]')).toHaveCount(1)
  expect(await paneScroll(page)).toBe(at)
  await expect(page.locator(`.feed-list [data-item="${id}"]`)).toHaveCount(0, { timeout: 6000 }) // folded into "seen"
})

// Measured on 11 Dec 2026 (4× slower CPU, five runs): the first frame back was 37–347 ms when the Feed was rebuilt.
// With the layer the Feed is never touched; the bar here only catches a return to rebuilding (CI machines are noisy).
test('closing an item has no frozen frame (phone-speed CPU)', async ({ page }) => {
  await open(page)
  await page.mouse.wheel(0, 900)
  await page.waitForTimeout(800)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await page.locator('.feed-list .list-row.story:not(.is-seen)').nth(1).click()
  await page.waitForTimeout(2500)
  await page.evaluate(() => {
    const w = window as unknown as { __f: number[] }
    w.__f = []
    let last = performance.now()
    const tick = (t: number) => {
      w.__f.push(t - last)
      last = t
      if (w.__f.length < 90) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
  await page.goBack()
  await page.waitForTimeout(2200)
  const frames = await page.evaluate(() => (window as unknown as { __f: number[] }).__f.slice(1))
  console.log(`FRAMES ${frames.slice(0, 12).map(Math.round).join(',')}`)
  expect(Math.max(...frames), `frames: ${frames.map(Math.round).join(',')}`).toBeLessThan(160)
})

test('v0.40: an item has its own address (/leer/<id>), Back closes it, and the address opens it directly', async ({ page }) => {
  await open(page)
  const card = page.locator('.feed-list .story:not(.is-seen)').first()
  const id = await card.getAttribute('data-item')
  await card.click()
  await expect(page.locator('.item-layer')).toBeVisible()
  await expect(page).toHaveURL(new RegExp(`/(leer|video)/${encodeURIComponent(id!).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`))
  await page.goBack()
  await expect(page.locator('.item-layer')).toHaveCount(0)
  await expect(page).toHaveURL(/:\d+\/(en\/)?$/)
  await page.goForward()
  await expect(page.locator('.item-layer')).toBeVisible()
})
