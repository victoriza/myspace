import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, seedReturningUser, type WeatherMock } from './fixtures'

/** v0.24 — un poco más mágico: tonight's sky, sky events, festes, outdoors in Ciudad, the tide, modo vela (the sea sound was removed in v0.28.8). */
// Madrid time: UTC+1 in winter, UTC+2 from the last Sunday of March to the last Sunday of October (enough for these dates).
const madrid = (y: number, mo: number, d: number, h: number, m = 0) => Date.UTC(y, mo - 1, d, h - (mo >= 4 && mo <= 10 ? 2 : 1), m)
const SHOTS = process.env.SHOTS

async function open(page: Page, when: number, path: string, opts: { scheme?: 'light' | 'dark'; reduce?: boolean; weather?: WeatherMock; settings?: Record<string, unknown> } = {}) {
  await page.emulateMedia({ colorScheme: opts.scheme ?? 'light', reducedMotion: opts.reduce ? 'reduce' : 'no-preference' })
  await page.clock.setFixedTime(new Date(when))
  await mockNetwork(page, when)
  if (opts.weather) await mockWeather(page, opts.weather, when)
  await seedReturningUser(page, pkg.version, { city: 'barcelona', ...(opts.settings ?? {}) })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(when).toDateString())
  await page.goto(path)
}
async function axe(page: Page) {
  // v0.43: saving shows a short sign; check the page once it has gone (it fades in and out).
  await page.locator('.toast-host .toast').waitFor({ state: 'detached', timeout: 6000 }).catch(() => undefined)
  await page.waitForTimeout(900)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}
const shot = async (page: Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` })
}

test('the city line opens tonight’s sky: sun, moon, planets and what’s coming', async ({ page }) => {
  await open(page, madrid(2026, 12, 8, 19, 30), '/en/', { weather: 'clear' })
  await page.getByRole('button', { name: /See tonight’s sky/ }).click()
  const sheet = page.getByRole('dialog', { name: 'Tonight’s sky' })
  await expect(sheet).toBeVisible()
  await expect(sheet.getByText('Saturn')).toBeVisible({ timeout: 10_000 })
  await expect(sheet.getByText('Jupiter')).toBeVisible()
  await expect(sheet.getByText(/New moon|Waning crescent/)).toBeVisible()
  await expect(sheet.getByText('Coming up')).toBeVisible()
  await expect(sheet.getByText('Geminids, shooting stars')).toBeVisible()
  if (SHOTS) await page.waitForTimeout(1500)
  await shot(page, 'sheet-night')
  await axe(page)
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  // Focus goes back to the city line.
  await expect(page.getByRole('button', { name: /See tonight’s sky/ })).toBeFocused()
})

test('the Geminids night: the sheet tells it and Hecho por hoy has its line', async ({ page }) => {
  await open(page, madrid(2026, 12, 13, 21, 0), '/en/', { weather: 'clear' })
  await expect(page.locator('.festa-lights')).toHaveCount(1, { timeout: 20_000 })
  // v0.24.1: the city line says what's in the sky tonight.
  await expect(page.locator('button.greeting-place')).toContainText('Geminids tonight', { timeout: 10_000 })
  if (SHOTS) await page.waitForTimeout(2500)
  await shot(page, 'feed-geminids-nadal')
  await page.getByRole('button', { name: /See tonight’s sky/ }).click()
  await expect(page.getByRole('dialog').getByText(/Geminids: a night of shooting stars\. Look in the east from 22:00\./)).toBeVisible({ timeout: 10_000 })
  await page.keyboard.press('Escape')
  await page.goto('/en/hecho')
  await expect(page.locator('.done-skyline')).toContainText('Geminids', { timeout: 10_000 })
  await expect(page.locator('.done-saying blockquote')).toHaveText('By Saint Lucy’s day, the days grow by a flea’s step.')
  await page.waitForTimeout(3500)
  await shot(page, 'done-geminids')
})

test('Sant Jordi: the greeting wishes it with a rose', async ({ page }) => {
  await open(page, madrid(2027, 4, 23, 11, 0), '/en/')
  await expect(page.locator('.greeting')).toContainText('Happy Sant Jordi: a book and a rose.')
  await expect(page.locator('.greeting .rose')).toHaveCount(1)
})

test('Sant Joan: a bonfire glow and fireworks, once a day', async ({ page }) => {
  await open(page, madrid(2027, 6, 23, 23, 0), '/en/')
  await expect(page.locator('.greeting')).toContainText('Happy Sant Joan’s Eve.')
  await expect(page.locator('.festa-bonfire')).toHaveCount(1)
  await expect(page.locator('.sky-fireworks')).toHaveCount(1)
  await page.waitForTimeout(3000)
  await shot(page, 'feed-santjoan')
  await page.reload()
  await expect(page.locator('.greeting')).toBeVisible()
  await expect(page.locator('.sky-fireworks')).toHaveCount(0)
})

test('Ciudad: a sunset spot on a clear afternoon, a walk on a good weekend', async ({ page }) => {
  // Thursday 10 Dec 2026, 14:00: the weekend is Sat 12 – Sun 13.
  await open(page, madrid(2026, 12, 10, 14, 0), '/en/ciudad/', { weather: 'sunny' })
  const card = page.locator('.city-outdoor.k-sunset')
  await expect(card).toBeVisible({ timeout: 20_000 })
  await expect(card).toContainText(/Sunset at 17:\d\d/)
  await shot(page, 'city-sunset')
  // v0.44: the good weekend's walk is one of the plans in «This weekend», on its day.
  const walk = /Escalinatas del MNAC|Tibidabo|Carretera de les Aigües|El paseo marítimo|Los jardines de Montjuïc/
  const more = page.locator('.city-finde .calm-more[aria-expanded="false"]')
  for (let i = 0; i < 3 && !(await page.locator('.city-finde .city-row', { hasText: walk }).count()) && (await more.count()); i++) await more.last().click()
  await expect(page.locator('.city-finde .city-row', { hasText: walk })).toHaveCount(1)
  await shot(page, 'city-walk')
  // Back to the top: scrolled down, the controls sit under the slim frosted bar and axe reads that instead.
  await page.evaluate(() => document.querySelector('.pane:not(.pane-away)')?.scrollTo(0, 0))
  await axe(page)
})

test('Ciudad: no sunset spot when it’s cloudy or after sunset', async ({ page }) => {
  await open(page, madrid(2026, 12, 10, 14, 0), '/en/ciudad/', { weather: 'overcast' })
  await expect(page.locator('.city-day').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.city-outdoor')).toHaveCount(0)
  await open(page, madrid(2026, 12, 10, 18, 0), '/en/ciudad/', { weather: 'sunny' })
  await expect(page.locator('.city-day').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.city-outdoor.k-sunset')).toHaveCount(0)
})

test('v0.28.8: the sea sound is gone (no switches in Tu cielo, no button in Hecho por hoy)', async ({ page }) => {
  await open(page, madrid(2026, 12, 8, 21, 0), '/en/tu/cielo')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('switch', { name: /sea/i })).toHaveCount(0)
  await page.goto('/en/hecho')
  await page.waitForTimeout(1500)
  await expect(page.getByRole('button', { name: /the sea/i })).toHaveCount(0)
})

test('modo vela after 23:00: the evening theme turns warmer', async ({ page }) => {
  await open(page, madrid(2026, 12, 8, 23, 30), '/en/tu')
  await expect(page.locator('html')).toHaveAttribute('data-candle', '')
  await expect(page.getByRole('heading', { level: 1, name: 'You' })).toBeVisible({ timeout: 20_000 })
  if (SHOTS) await page.waitForTimeout(1200)
  await shot(page, 'you-candle')
  await axe(page)
})

test('no modo vela at 22:00', async ({ page }) => {
  await open(page, madrid(2026, 12, 8, 22, 0), '/en/tu')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(await page.locator('html').getAttribute('data-candle')).toBeNull()
})

test('reduce motion: no fireworks, no meteors', async ({ page }) => {
  await open(page, madrid(2027, 6, 23, 23, 0), '/en/', { reduce: true })
  await expect(page.locator('.greeting')).toBeVisible()
  await expect(page.locator('.sky-fireworks')).toHaveCount(0)
})

test.describe('the tide', () => {
  test.use({ hasTouch: true, isMobile: true })
  test('pulling the Feed down at the top lifts the sea and refreshes the feed', async ({ page }) => {
    await open(page, madrid(2026, 12, 8, 11, 0), '/en/')
    await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
    await expect(page.locator('html')).toHaveClass(/tide-page/)
    let fetched = 0
    page.on('request', (r) => {
      if (r.url().includes('/api/relay')) fetched++
    })
    const touch = (type: string, y: number) =>
      page.evaluate(([type, y]) => {
        const t = new Touch({ identifier: 1, target: document.body, clientX: 200, clientY: Number(y) })
        document.body.dispatchEvent(new TouchEvent(String(type), { touches: type === 'touchend' ? [] : [t], changedTouches: [t], bubbles: true }))
      }, [type, y])
    await touch('touchstart', 200)
    await touch('touchmove', 300)
    await touch('touchmove', 400)
    await expect(page.locator('.sky-home')).toHaveClass(/tide-ready/)
    await touch('touchend', 400)
    await expect(page.locator('.sky-home')).toHaveClass(/tide-settling/)
    await expect.poll(() => fetched).toBeGreaterThan(0)
    await expect(page.locator('.sky-home')).not.toHaveClass(/tide-/, { timeout: 15_000 })
  })
})

test('v0.24.1: Tu cielo opens tonight’s sky too', async ({ page }) => {
  await open(page, madrid(2026, 12, 8, 21, 0), '/en/tu/cielo')
  await page.getByRole('button', { name: 'Tonight’s sky' }).click()
  await expect(page.getByRole('dialog', { name: 'Tonight’s sky' }).getByText('Saturn')).toBeVisible({ timeout: 10_000 })
  await axe(page)
})

test('v0.24.1: around new moon only the moon’s faint disc is drawn', async ({ page }) => {
  await open(page, madrid(2026, 12, 9, 21, 0), '/en/', { weather: 'clear' })
  await expect(page.locator('.sky-moon')).toHaveCount(1, { timeout: 20_000 })
  await expect(page.locator('.sky-moon path')).toHaveCount(0)
})
