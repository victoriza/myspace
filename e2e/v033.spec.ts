import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, paneScroll, seedReturningUser } from './fixtures'

/** v0.33 — tabs stay alive: Feed, Ciudad and Tú each keep their page, their place and their DOM. */
const now = Date.UTC(2026, 11, 11, 17, 0)
const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' })
async function open(page: Page, at = now) {
  await page.setViewportSize({ width: 412, height: 915 })
  await page.clock.setFixedTime(new Date(at))
  await mockNetwork(page, at)
  await mockWeather(page, 'sunny', at)
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(at).toDateString())
  await page.goto('/en/#/feed')
  await page.locator('.card').nth(3).waitFor({ timeout: 20_000 })
  await page.waitForTimeout(2000)
}

test('switching tabs keeps each tab as it was (same DOM, same place); one tab bar', async ({ page }) => {
  await open(page)
  await page.mouse.wheel(0, 700)
  await page.waitForTimeout(500)
  const y = await paneScroll(page)
  expect(y).toBeGreaterThan(300)
  await page.evaluate(() => document.querySelector('.feed-main')!.setAttribute('data-mark', 'kept'))
  await nav(page).getByRole('button', { name: 'City' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'What’s on' })).toBeVisible()
  expect(await paneScroll(page)).toBe(0)
  await nav(page).getByRole('button', { name: 'You' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'You' })).toBeVisible()
  await nav(page).getByRole('button', { name: 'Feed' }).click()
  await expect(page.locator('.feed-main[data-mark="kept"]')).toBeVisible()
  expect(await paneScroll(page)).toBe(y)
  await expect(page.locator('.bottom-nav')).toHaveCount(1)
  // The hidden tabs are out of reach (and out of the accessibility tree).
  await expect(page.locator('.pane.pane-away')).toHaveCount(2)
  await expect(page.locator('.pane.pane-away').first()).toHaveAttribute('inert', '')
  // Tapping Feed while on it: back to the top.
  await nav(page).getByRole('button', { name: 'Feed' }).click()
  await expect.poll(() => paneScroll(page)).toBeLessThan(5)
})

test('the Feed remembers its place for the day when the app opens again', async ({ page }) => {
  await open(page)
  await page.mouse.wheel(0, 600)
  await page.waitForTimeout(500)
  const y = await paneScroll(page)
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.reload()
  await page.locator('.card').nth(3).waitFor({ timeout: 20_000 })
  await expect.poll(() => paneScroll(page), { timeout: 5000 }).toBeGreaterThan(y - 40)
})

// Measured (4× slower CPU): switching back to the Feed is showing a kept pane, never a rebuild.
test('switching back to the Feed has no frozen frame (phone-speed CPU)', async ({ page }) => {
  await open(page)
  await nav(page).getByRole('button', { name: 'City' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'What’s on' })).toBeVisible()
  await page.waitForTimeout(1500)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await page.evaluate(() => {
    const w = window as unknown as { __f: number[] }
    w.__f = []
    let last = performance.now()
    const tick = (t: number) => {
      w.__f.push(t - last)
      last = t
      if (w.__f.length < 60) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
  await nav(page).getByRole('button', { name: 'Feed' }).click()
  await page.waitForTimeout(1500)
  const frames = await page.evaluate(() => (window as unknown as { __f: number[] }).__f.slice(1))
  console.log(`TABFRAMES ${frames.slice(0, 14).map(Math.round).join(',')}`)
  expect(Math.max(...frames), `frames: ${frames.map(Math.round).join(',')}`).toBeLessThan(160)
})

test('v0.33.1: phone in dark mode under a day sky, the Feed tab bar keeps readable labels', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await open(page, Date.UTC(2026, 11, 11, 11, 0)) // midday: a light sky
  const colors = await nav(page).evaluate((el) => ({
    bg: getComputedStyle(el).backgroundColor,
    active: getComputedStyle(el.querySelector('button.active')!).color,
    other: getComputedStyle(el.querySelector('button:not(.active)')!).color,
  }))
  expect(colors.bg).toMatch(/^rgba\(252, 250, 246, 0\.98/)
  expect(colors.active).toBe('rgb(23, 32, 54)')
  expect(colors.other).toBe('rgb(91, 98, 117)')
  // Ciudad's own bar follows the evening theme as before.
  await nav(page).getByRole('button', { name: 'City' }).click()
  await expect.poll(() => nav(page).evaluate((el) => getComputedStyle(el.querySelector('button.active')!).color)).toBe('rgb(255, 255, 255)')
})

test('v0.33.1: on a wide window (Mac) every tab stays in the centred 520 px column', async ({ page }) => {
  await open(page)
  await page.setViewportSize({ width: 1200, height: 900 })
  for (const tab of ['Feed', 'City', 'You']) {
    await nav(page).getByRole('button', { name: tab }).click()
    await page.waitForTimeout(400)
    const box = await page.locator('.pane:not(.pane-away) > .page').boundingBox()
    expect(box!.width, tab).toBeLessThanOrEqual(520)
    expect(Math.abs(box!.x - (1200 - box!.width) / 2), tab).toBeLessThan(2)
  }
})
