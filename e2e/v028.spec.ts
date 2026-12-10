import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, seedReturningUser } from './fixtures'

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
  await open(page, '/#/city/cine')
  await expect(page.getByText('Dune: Parte dos')).toBeVisible()
  const glide = page.locator('.day-glide')
  await page.waitForTimeout(800)
  const x0 = (await glide.boundingBox())!.x
  const mon = page.locator('.city-dayBtn:not(.day-glide)').nth(1)
  await mon.click()
  await expect(mon).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(async () => (await glide.boundingBox())!.x - x0).toBeGreaterThan(30)
  await expect(page.getByText('Dune: Parte dos')).toHaveCount(0)
  await expect(page.locator('.city-cinema.day-arriving').first()).toBeVisible()
})

test('v0.28: a long synopsis opens in place and folds back', async ({ page }) => {
  await open(page, '/#/city/cine')
  const btn = page.locator('.city-synopsis-btn').first()
  await expect(btn).toHaveAttribute('aria-expanded', 'false')
  const h0 = (await btn.boundingBox())!.height
  await btn.click()
  await expect(btn).toHaveAttribute('aria-expanded', 'true')
  await expect.poll(async () => (await btn.boundingBox())!.height).toBeGreaterThan(h0 + 15)
  await btn.click()
  await expect(btn).toHaveAttribute('aria-expanded', 'false')
  // Short synopses stay plain text.
  await expect(page.locator('p.city-synopsis:not(.open)').first()).toBeVisible()
})

test('v0.28: the slim bar names the cinema you are in; saving fills the time', async ({ page }) => {
  await open(page, '/#/city/cine')
  await expect(page.getByText('Dune: Parte dos')).toBeVisible()
  await page.mouse.wheel(0, 250)
  await expect(page.locator('.strip-bar-sub')).toHaveText(/Phenomena/)
  await page.locator('.city-time').first().click()
  await expect(page.locator('.city-time').first()).toHaveClass(/\bon\b/)
  await expect.poll(() => page.locator('.city-time.on').first().evaluate((el) => getComputedStyle(el).backgroundSize)).toBe('100% 100%')
  // Bring Glòries' card just under the bar (the page may be short: then scroll as far as it goes).
  await page.evaluate(() => {
    const el = [...document.querySelectorAll<HTMLElement>('.city-cinema')].find((e) => e.dataset.name?.includes('Glòries'))!
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 90)
  })
  await expect(page.locator('.strip-bar-sub')).toHaveText(/Glòries/)
})

test('v0.28: lights down once in the evening, never with reduce motion', async ({ page }) => {
  await open(page, '/#/city/cine', 21)
  await expect(page.locator('.city-stack.lights-down')).toHaveCount(1)
  await expect(page.locator('.lights-down .city-fmt.print').first()).toBeVisible()
  await page.reload()
  await expect(page.getByText('Dune: Parte dos')).toBeVisible()
  await expect(page.locator('.lights-down')).toHaveCount(0)
})

test('v0.28: no lights down in the morning or with reduce motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, '/#/city/cine', 21)
  await expect(page.getByText('Dune: Parte dos')).toBeVisible()
  await expect(page.locator('.lights-down')).toHaveCount(0)
  await expect(page.locator('.city-time').first()).toHaveCSS('transition-duration', '0s')
})

test('v0.28: Música glides between genres and keeps one Tonight', async ({ page }) => {
  await open(page, '/#/city/musica', 20, 'dark')
  await expect(page.locator('.live-tonight')).toHaveCount(1)
  await expect(page.locator('.moon-glow')).toHaveCount(1)
  const glide = page.locator('.live-chips .chip-glide')
  const x0 = (await glide.boundingBox())!.x
  await page.locator('.live-chips .chip:not(.chip-glide)').nth(2).click()
  await expect.poll(async () => (await glide.boundingBox())!.x).not.toBe(x0)
  await expect(page.locator('.live-tonight')).toHaveCount(1)
  await expect(page.locator('.live-tonight.list-change')).toHaveCount(1)
  const axe = await new AxeBuilder({ page }).include('main').analyze()
  expect(axe.violations).toEqual([])
})

test('v0.28: Cine passes axe in light and dark; nothing wider than the phone', async ({ page }) => {
  for (const scheme of ['light', 'dark'] as const) {
    await open(page, '/#/city/cine', scheme === 'dark' ? 21 : 11, scheme)
    await expect(page.getByText('Dune: Parte dos')).toBeVisible()
    await page.waitForTimeout(3200)
    const axe = await new AxeBuilder({ page }).include('main').analyze()
    expect(axe.violations).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})
