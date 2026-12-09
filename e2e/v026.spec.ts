import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, seedReturningUser } from './fixtures'

/** v0.26 — the app left open since yesterday: coming back is a new open (Buenos días in the morning, else "preparing"). */
const madrid = (d: number, h: number, m = 0) => Date.UTC(2026, 11, d, h - 1, m)

async function backToApp(page: Page, when: number) {
  await page.clock.setFixedTime(new Date(when))
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })
    document.dispatchEvent(new Event('visibilitychange'))
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' })
    document.dispatchEvent(new Event('visibilitychange'))
  })
}

async function openYesterday(page: Page, path = '/en/') {
  const when = madrid(8, 21)
  await page.clock.setFixedTime(new Date(when))
  await mockNetwork(page, when)
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.goto(path)
}

test('left open since last night, back at 8:00: Buenos días, then today’s Feed from the top', async ({ page }) => {
  await openYesterday(page, '/en/#/city/musica')
  await expect(page.getByRole('heading', { level: 1, name: 'Live music' })).toBeVisible({ timeout: 20_000 })
  const yesterday = await page.evaluate(() => JSON.parse(localStorage.getItem('sf.today.v1') ?? '{}').day)
  await backToApp(page, madrid(9, 8))
  await expect(page.locator('.loading.morning')).toBeVisible()
  await expect(page.locator('.loading.morning.is-ready')).toBeVisible({ timeout: 20_000 })
  await page.locator('.loading.morning').click()
  await expect(page.locator('.feed-header h1, .greeting h1').first()).toBeVisible()
  expect(await page.evaluate(() => location.hash)).toMatch(/^#?\/?$/)
  const today = await page.evaluate(() => JSON.parse(localStorage.getItem('sf.today.v1') ?? '{}').day)
  expect(today).not.toBe(yesterday)
})

test('back on a new day in the afternoon: no sunrise, the Feed prepares today', async ({ page }) => {
  await openYesterday(page)
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  await backToApp(page, madrid(9, 16))
  await expect(page.locator('.loading.morning')).toHaveCount(0)
  await expect(page.locator('.preparing')).toBeVisible()
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
})

test('back later on the same day: nothing changes', async ({ page }) => {
  await openYesterday(page, '/en/#/city/musica')
  await expect(page.getByRole('heading', { level: 1, name: 'Live music' })).toBeVisible({ timeout: 20_000 })
  await backToApp(page, madrid(8, 22, 30))
  await page.waitForTimeout(800)
  await expect(page.locator('.loading.morning')).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 1, name: 'Live music' })).toBeVisible()
})
