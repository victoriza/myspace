import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, seedReturningUser } from './fixtures'

// v0.29 — the almanac line under the city line, and the home-screen shortcuts.
const at = (d: number, h: number) => Date.UTC(2026, 11, d, h - 1, 0) // Madrid = UTC+1 in December

async function open(page: Page, path: string, now: number, city: string | null = 'barcelona') {
  await page.clock.setFixedTime(new Date(now))
  await mockNetwork(page, now)
  await mockWeather(page, 'clear', now)
  await seedReturningUser(page, pkg.version, city ? { city } : {})
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(now).toDateString())
  await page.goto(path)
}

test('v0.29: the almanac line shows the daylight on even days…', async ({ page }) => {
  await open(page, '/en/#/feed', at(10, 11))
  await expect(page.locator('.almanac-line')).toHaveText(/^9 h 1\d min of daylight · 1 min less than yesterday$/, { timeout: 20_000 })
})

test('v0.29: …and what’s in season on odd days (Barcelona)', async ({ page }) => {
  await open(page, '/en/#/feed', at(11, 11))
  await expect(page.locator('.almanac-line')).toHaveText(/^In season: .+ and .+$/, { timeout: 20_000 })
})

test('v0.29: no city, no almanac line', async ({ page }) => {
  await open(page, '/en/#/feed', at(10, 11), null)
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.almanac-line')).toHaveCount(0)
})

test('v0.29: the manifest has the four shortcuts; #/sky opens tonight’s sky over the Feed', async ({ page, request }) => {
  const res = await request.get('/manifest.webmanifest')
  const manifest = await res.json()
  expect(manifest.shortcuts.map((s: { url: string }) => s.url)).toEqual(['/#/feed', '/#/city', '/#/city/musica', '/#/sky'])
  await open(page, '/en/#/sky', at(10, 21))
  await expect(page.locator('dialog[open]')).toBeVisible({ timeout: 20_000 })
  await expect(page).toHaveURL(/#\/feed$/)
  await expect(page.locator('.card').first()).toBeVisible()
})
