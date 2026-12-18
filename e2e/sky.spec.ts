import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { measure } from './contrast'
import { mockNetwork, mockWeather, seedReturningUser, type WeatherMock, still, settled } from './fixtures'

/**
 * v0.16 — a living sky everywhere: Barcelona's real weather on the sky (Open-Meteo, mocked here), a sky strip
 * on every screen, the day's arc in the bottom bar, and the two moments (Buenos días, Hecho por hoy).
 */

/** 6 December 2026 at h:m in Madrid (UTC+1). */
const at = (h: number, m = 0) => Date.UTC(2026, 11, 6, h - 1, m)

async function open(page: Page, when: number, weather: WeatherMock, opts: { scheme?: 'light' | 'dark'; path?: string; settings?: Record<string, unknown>; morningSeen?: boolean } = {}) {
  await page.emulateMedia({ colorScheme: opts.scheme ?? 'light' })
  await page.clock.setFixedTime(new Date(when))
  await mockNetwork(page, when)
  await mockWeather(page, weather)
  await seedReturningUser(page, pkg.version, { city: 'barcelona', ...(opts.settings ?? {}) })
  if (opts.morningSeen !== false) await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(when).toDateString())
  await page.goto(opts.path ?? '/en/')
}

async function feedReady(page: Page) {
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.sky-weather').first()).toBeAttached()
  await page.waitForTimeout(150) // the (mocked) weather answers
  await settled(page) // …and fades in over ≈2.6 s
}

for (const weather of ['overcast', 'rain', 'fog'] as const) {
  for (const [h, m] of [[9, 0], [13, 15], [17, 10], [23, 0]] as const) {
    test(`${weather} at ${h}:${String(m).padStart(2, '0')}: the sky shows it and every text on it stays readable`, async ({ page }) => {
      await still(page)
      await open(page, at(h, m), weather)
      await feedReady(page)
      await expect(page.locator('.sky-weather').first()).toHaveCSS('opacity', '1')
      await expect(page.locator('.greeting-place')).toContainText('°')
      for (const sel of ['.greeting-hello', '.greeting-place', '.almanac-line']) {
        const r = await measure(page.locator(sel).first())
        expect(r.ratio, `${sel} ${r.ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(r.needed)
      }
      // The same sky on another screen, as a strip.
      await page.goto('/en/tu')
      await expect(page.locator('.sky-strip h1')).toBeVisible()
      await settled(page)
      {
        const r = await measure(page.locator('.sky-strip h1').first())
        expect(r.ratio, `.sky-strip h1 ${r.ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(r.needed)
      }
      // v0.23.1: Tú has no subtitle any more; the strip's second line is checked on Ciudad (its dates).
      await page.goto('/en/ciudad/')
      await expect(page.locator('.sky-strip .city-sub-hero')).toBeVisible({ timeout: 20_000 })
      await settled(page)
      for (const sel of ['.sky-strip h1', '.sky-strip .city-sub-hero']) {
        const r = await measure(page.locator(sel).first())
        expect(r.ratio, `${sel} ${r.ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(r.needed)
      }
    })
  }
}

test('Open-Meteo fails: a clear sky, and the line says nothing about the weather', async ({ page }) => {
  await open(page, at(13), 'fail')
  await feedReady(page)
  await expect(page.locator('.greeting-place')).toHaveText(/Barcelona · sun until 17:2\d/)
  await expect(page.locator('.sky-weather').first()).toHaveCSS('opacity', '0')
})

test('Open-Meteo never answers: the feed doesn’t wait for it', async ({ page }) => {
  await open(page, at(13), 'hang')
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 8_000 })
  await expect(page.locator('.greeting-place')).not.toContainText('°')
})

test('a recent answer is shown at once on the next visit (no jump), even if Open-Meteo is down then', async ({ page }) => {
  await open(page, at(13), 'rain')
  await feedReady(page)
  await mockWeather(page, 'fail')
  await page.reload()
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.greeting-place')).toContainText('rain')
  await expect(page.locator('.sky-rain')).toBeVisible()
})

test('switching the weather off in Personalizar: clear sky, no request', async ({ page }) => {
  let asked = 0
  await open(page, at(13), 'rain', { settings: { cityWeather: false } })
  page.on('request', (r) => { if (r.url().includes('open-meteo')) asked++ })
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  await page.waitForTimeout(1500)
  expect(asked).toBe(0)
  await expect(page.locator('.greeting-place')).not.toContainText('°')
  await page.goto('/en/tu/cielo')
  await expect(page.getByRole('switch', { name: 'Weather in the sky' })).toHaveAttribute('aria-checked', 'false')
})

test('the day’s arc: the sun by day, the moon at night', async ({ page }) => {
  await open(page, at(13), 'clear')
  await feedReady(page)
  await expect(page.locator('.bottom-nav .day-arc .arc-sun')).toBeVisible()
  await page.clock.setFixedTime(new Date(at(23)))
  await page.reload()
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.bottom-nav .day-arc .arc-moon')).toBeVisible()
})

test('Buenos días plays on the first morning open only, and a tap skips it', async ({ page }) => {
  await open(page, at(9), 'clear', { morningSeen: false })
  await expect(page.getByRole('heading', { name: 'Good morning' })).toBeVisible()
  await expect(page.locator('.morning')).toContainText('The sun rose in Barcelona at 8:0')
  await expect(page.locator('.morning')).toContainText('Today, 15° · clear.')
  await expect(page.locator('.morning-skyline')).toBeVisible()
  // While the feed gets ready it says so; then "Start" appears.
  await page.getByRole('button', { name: 'Start' }).click({ timeout: 15_000 })
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  await page.reload()
  await expect(page.locator('.morning')).toHaveCount(0)
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
})

test('Hecho por hoy: tomorrow’s sunrise and weather', async ({ page }) => {
  await open(page, at(21), 'overcast', { path: '/en/hecho' })
  await expect(page.locator('.done-tomorrow')).toContainText(/Sunrise at 8:0\d · clear, 15°/, { timeout: 20_000 })
})

test('reading: the sky band on the reader is accessible', async ({ page }) => {
  await open(page, at(13), 'clear')
  await feedReady(page)
  await page.locator('.text-card').first().click()
  await expect(page.locator('.reader-strip')).toBeVisible()
  await page.waitForTimeout(1200) // the page slides in
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
})

test('reduce motion: the weather is drawn still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, at(13), 'rain')
  await feedReady(page)
  await expect(page.locator('.sky-rain')).toHaveCSS('animation-name', 'none')
})

test('the morning goes on by itself a moment after the feed is ready', async ({ page }) => {
  await open(page, at(9), 'clear', { morningSeen: false })
  await expect(page.getByRole('heading', { name: 'Good morning' })).toBeVisible()
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
})

test('Hecho por hoy: the sun sets into the sea, then tomorrow appears', async ({ page }) => {
  await open(page, at(21), 'overcast', { path: '/en/hecho' })
  await expect(page.getByRole('heading', { level: 1, name: 'Done for today' })).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.done-tomorrow')).toContainText('Tomorrow’s will be ready at 7:00.')
  await page.waitForTimeout(5000)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
})

test('City: Barcelona’s skyline lights its windows after dark', async ({ page }) => {
  await open(page, at(19), 'clear', { path: '/en/ciudad/' })
  await expect(page.locator('.sky-strip .sky-skyline')).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.sky-skyline .sky-window').first()).toBeAttached()
  await page.clock.setFixedTime(new Date(at(12)))
  await page.reload()
  await expect(page.locator('.sky-strip .sky-skyline')).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.sky-skyline .sky-window')).toHaveCount(0)
})

test('the weather’s icon in the city line', async ({ page }) => {
  await open(page, at(13), 'rain')
  await feedReady(page)
  await expect(page.locator('.greeting-place svg')).toHaveAttribute('width', '17')
})

test('You → Your sky: switching the sun off hides the day’s arc', async ({ page }) => {
  await open(page, at(13), 'clear', { path: '/en/tu/cielo' })
  await expect(page.locator('.bottom-nav .day-arc')).toBeVisible({ timeout: 20_000 })
  await page.getByRole('switch', { name: 'The sun that keeps you company' }).click()
  await expect(page.locator('.bottom-nav .day-arc')).toHaveCount(0)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
})

test('the browser tab’s icon follows the sky: sun by day, moon at night', async ({ page }) => {
  await open(page, at(13), 'clear')
  await feedReady(page)
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/favicon.svg')
  await page.clock.setFixedTime(new Date(at(23)))
  await page.reload()
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/favicon-night.svg')
  const svg = await page.request.get('/favicon-night.svg')
  expect(svg.ok()).toBe(true)
})
