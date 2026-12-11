import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, seedReturningUser } from './fixtures'
import { measure } from './contrast'

/** v0.34 — Aspecto: with the sky (default), Clara, Oscura. The phone's dark mode no longer decides. */
const noon = Date.UTC(2026, 11, 11, 11, 0)
const night = Date.UTC(2026, 11, 11, 22, 0)
async function open(page: Page, at: number, settings: Record<string, unknown> = {}, path = '/en/#/feed') {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.clock.setFixedTime(new Date(at))
  await mockNetwork(page, at)
  await mockWeather(page, 'sunny', at)
  await seedReturningUser(page, pkg.version, { city: 'barcelona', ...settings })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(at).toDateString())
  await page.goto(path)
}
const theme = (page: Page) => page.evaluate(() => document.documentElement.dataset.theme)

test('with the sky (default): light at noon even with the phone in dark mode; evening at night', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await open(page, noon, { appearance: 'sky' })
  await page.locator('.card').first().waitFor({ timeout: 20_000 })
  expect(await theme(page)).toBe('day')
  await expect(page.locator('.sky-home')).not.toHaveClass(/sky-dark/)
})

test('Oscura: the evening theme at noon, the Feed sky dimmed to match, text readable', async ({ page }) => {
  await open(page, noon, { appearance: 'dark' })
  // Set before the app's code runs.
  expect(await theme(page)).toBe('night')
  await page.locator('.card').first().waitFor({ timeout: 20_000 })
  await expect(page.locator('.sky-home')).toHaveClass(/sky-dark/)
  await page.waitForTimeout(3000)
  for (const sel of ['.greeting-hello', '.status-row .muted', '.feed-main .chip:not(.on)']) {
    const r = await measure(page.locator(sel).first())
    expect(r.ratio, `${sel} ${JSON.stringify(r)}`).toBeGreaterThanOrEqual(r.needed)
  }
})

test('Clara: light pages at night (the sky still turns to night)', async ({ page }) => {
  await open(page, night, { appearance: 'light' }, '/en/#/you')
  await expect(page.getByRole('heading', { level: 1, name: 'You' })).toBeVisible({ timeout: 20_000 })
  expect(await theme(page)).toBe('day')
})

test('the switch in Your sky changes the look at once', async ({ page }) => {
  await open(page, noon, {}, '/en/#/you/sky')
  const look = page.getByRole('radiogroup', { name: 'Look' })
  await expect(look.getByRole('radio', { name: 'With the sky' })).toHaveAttribute('aria-checked', 'true')
  expect(await theme(page)).toBe('day')
  await look.getByRole('radio', { name: 'Dark' }).click()
  await expect.poll(() => theme(page)).toBe('night')
  await look.getByRole('radio', { name: 'Light' }).click()
  await expect.poll(() => theme(page)).toBe('day')
})
