import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, seedReturningUser, settled } from './fixtures'

// v0.28 — Ciudad in motion: gliding day, calm film change, cinema in the bar, synopsis in place,
// sunrise fill on save, lights down in the evening, series that snap, Música with the same rhythm.
const at = (h: number) => Date.UTC(2026, 11, 6, h - 1, 0) // Madrid = UTC+1 in December

async function open(page: Page, path: string, h = 11, scheme: 'light' | 'dark' = 'light') {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ colorScheme: scheme })
  await page.clock.install({ time: new Date(at(h)) })
  await mockNetwork(page, at(h))
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(at(h)).toDateString())
  await page.goto(path)
}

test('v0.28: the day glides and the films change calmly', async ({ page }) => {
  await open(page, '/cine/')
  await expect(page.getByText('Dune: Parte dos')).toBeVisible()
  const glide = page.locator('.day-glide')
  await page.waitForTimeout(800)
  const x0 = (await glide.boundingBox())!.x
  const mon = page.locator('.day-btn').nth(1)
  await mon.click()
  await expect(mon).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(async () => (await glide.boundingBox())!.x - x0).toBeGreaterThan(30)
  await expect(page.getByText('Dune: Parte dos')).toHaveCount(0)
  await expect(page.locator('.cinema.day-arriving').first()).toBeVisible()
})

test('v0.54: a film row shows the session you saved; changing Música’s genre changes its days calmly', async ({ page }) => {
  await open(page, '/cine/')
  const row = page.locator('.cinema .plan-row', { hasText: 'Dune: Parte dos' })
  await row.locator('.save-btn').click()
  await expect(row.locator('.save-btn')).toHaveAttribute('aria-pressed', 'true')
  await page.locator('.tabs').getByRole('link', { name: 'Music' }).click()
  await expect(page.locator('.big-card')).toBeVisible({ timeout: 20_000 })
  await page.getByRole('radio', { name: 'Jazz and blues' }).click()
  await expect(page.locator('.list-change')).toHaveCount(1)
  await expect(page.locator('.big-card')).toHaveCount(1)
  await settled(page)
  const axe = await new AxeBuilder({ page }).include('main').analyze()
  expect(axe.violations).toEqual([])
})

test('v0.28: Cine passes axe in light and dark; nothing wider than the phone', async ({ page }) => {
  for (const scheme of ['light', 'dark'] as const) {
    await open(page, '/cine/', scheme === 'dark' ? 21 : 11, scheme)
    await expect(page.getByText('La vida de Brian')).toBeVisible()
    await page.waitForTimeout(3200)
    const axe = await new AxeBuilder({ page }).include('main').analyze()
    expect(axe.violations).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})
