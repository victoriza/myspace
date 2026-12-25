import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { measure } from './contrast'
import { mockNetwork, mockWeather, seedReturningUser, type WeatherMock, still, weatherIn } from './fixtures'

/** v0.50 — the balcony: the sky, the sea or the city over a railing, and Ciudad's sections in one row that stays. */
const madrid = (mo: number, d: number, h: number, m = 0) => Date.UTC(2026, mo - 1, d, h - 1, m)
async function open(page: Page, when: number, path: string, { weather = 'clear' as WeatherMock, width = 390, settings = {} as Record<string, unknown>, saved = 0 } = {}) {
  await page.setViewportSize({ width, height: 844 })
  await page.clock.setFixedTime(new Date(when))
  await mockNetwork(page, when)
  await mockWeather(page, weather, when)
  await seedReturningUser(page, pkg.version, { city: 'barcelona', ...settings })
  await page.addInitScript(([d, n]) => {
    localStorage.setItem('sf.morning.v1', d as string)
    if (n) localStorage.setItem('sf.cityplan.v2', JSON.stringify({ barcelona: { city: 'barcelona', items: Array.from({ length: n as number }, (_, i) => ({ id: `comer-x${i}`, kind: 'comer', title: `Place ${i}` })) } }))
  }, [new Date(when).toDateString(), saved] as const)
  await page.goto(path)
  await page.locator('.pane .balcony').first().waitFor({ timeout: 20_000 })
  await expect(page.locator('.opening')).toHaveCount(0, { timeout: 20_000 }) // v0.57: the page is there before the opening ends
}

test('Hoy: the balcony looks out to sea, and the page starts right under it', async ({ page }) => {
  await open(page, madrid(12, 18, 13), '/en/')
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.pane .balcony-pot.is-poinsettia')).toHaveCount(1)
  await expect(page.getByRole('heading', { level: 1, name: 'Your Balcó' })).toHaveCount(1)
  const box = async (s: string) => (await page.locator(s).first().boundingBox())!
  const rail = await box('.balcony')
  const main = await box('.feed-main')
  expect(Math.abs(rail.y + rail.height - main.y)).toBeLessThanOrEqual(1)
  // No lights by day; the city line keeps clear of the railing.
  await expect(page.locator('.festa-lights')).toHaveCount(0)
  const pill = await box('.greeting-place')
  expect(pill.y + pill.height).toBeLessThan(rail.y + 55)
})

test('Hoy: the sky and the balcony scroll with the page', async ({ page }) => {
  await open(page, madrid(12, 18, 13), '/en/')
  await expect(page.locator('.story').nth(4)).toBeAttached({ timeout: 20_000 })
  const top = () => page.evaluate(() => ['.balcony', '.sky-sun', '.greeting-hello', '.feed-main'].map((s) => document.querySelector(s)!.getBoundingClientRect().top))
  const before = await top()
  await page.evaluate(() => document.querySelector('.pane:not(.pane-away)')!.scrollTo(0, 90))
  await page.waitForTimeout(400)
  for (const [i, y] of (await top()).entries()) expect(Math.abs(before[i] - y - 90)).toBeLessThanOrEqual(1)
})

test('Christmas evenings hang the lights on the railing', async ({ page }) => {
  await open(page, madrid(12, 18, 20), '/en/ciudad/')
  await expect(page.locator('.pane .balcony .festa-bulb').first()).toBeAttached()
  await page.clock.setFixedTime(new Date(madrid(11, 18, 20)))
  await page.reload()
  await expect(page.locator('.pane .balcony')).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.festa-bulb')).toHaveCount(0)
})

test('Ciudad: the first plan starts higher than before, and the sections stay at the top as you scroll', async ({ page }) => {
  await open(page, madrid(12, 18, 13), '/en/ciudad/')
  const first = page.locator('.page-main .card:not(.wait-rows .card)').first()
  await expect(first).toBeVisible({ timeout: 20_000 })
  expect((await first.boundingBox())!.y).toBeLessThan(270)
  await page.mouse.move(195, 500)
  await page.mouse.wheel(0, 900)
  await page.waitForTimeout(500)
  const row = (await page.locator('.tabs').boundingBox())!
  expect(Math.round(row.y)).toBe(0)
  await page.locator('.tabs').getByRole('link', { name: 'Music' }).click()
  await expect(page).toHaveURL(/\/musica\/$/)
})

test('«Your plan» is a button on the sky, with how many you keep; its page leads back to the week', async ({ page }) => {
  await open(page, madrid(12, 18, 13), '/en/ciudad/', { saved: 2 })
  await page.getByRole('link', { name: 'The plan · 2' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Your plan' })).toBeVisible()
  await page.getByRole('link', { name: 'This week' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Your city' })).toBeVisible()
})

test('planning with someone, its page and the save message say «El nostre pla»', async ({ page }) => {
  await open(page, madrid(12, 18, 13), '/ciudad/', { settings: { lang: 'ca', cityCompany: 'pair' } })
  await page.locator('.save-btn').first().click({ timeout: 20_000 })
  await expect(page.locator('.toast.with-action')).toContainText('Desat a El nostre pla')
  await page.getByRole('link', { name: 'El pla · 1' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'El nostre pla' })).toBeVisible()
})

for (const width of [360, 390, 412])
  for (const lang of ['es', 'ca', 'en'])
    test(`${lang} at ${width}: the title and «Tu plan» never touch`, async ({ page }) => {
      for (const path of ['/ciudad/', '/ciudad/tu-plan']) {
        await open(page, madrid(12, 18, 13), path, { width, settings: { lang, cityCompany: 'friends' }, saved: 12 })
        const gap = await page.evaluate(() => {
          const r = document.createRange()
          r.selectNodeContents(document.querySelector('.pane .sky-strip .head-title')!)
          const b = document.querySelector('.plan-link')!.getBoundingClientRect()
          return { gap: b.left - r.getBoundingClientRect().right, lines: r.getClientRects().length, height: b.height }
        })
        expect(gap.gap).toBeGreaterThanOrEqual(4)
        expect(gap.lines).toBe(1)
        expect(gap.height).toBeGreaterThanOrEqual(44)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      }
    })

for (const weather of ['clear', 'overcast', 'rain', 'fog'] as const)
  test(`${weather}: Ciudad's title and dates are readable over the city at any hour`, async ({ page }) => {
    await still(page)
    const bad: string[] = []
    for (const [h, m] of [[7, 45], [11, 0], [16, 30], [17, 20], [17, 45], [22, 0]]) {
      await open(page, madrid(12, 18, h, m), '/en/ciudad/', { weather })
      await weatherIn(page)
      for (const sel of ['.sky-strip .head-title', '.sky-strip .head-sub']) {
        const r = await measure(page.locator(sel))
        if (r.ratio < r.needed) bad.push(`${h}:${m} ${sel} ${r.ratio.toFixed(2)} (needs ${r.needed})`)
      }
    }
    expect(bad).toEqual([])
  })

for (const appearance of ['light', 'dark'])
  test(`${appearance}: Ciudad and Hoy pass axe`, async ({ page }) => {
    await still(page)
    for (const path of ['/en/', '/en/ciudad/', '/en/ciudad/tu-plan']) {
      await open(page, madrid(12, 18, 13), path, { settings: { appearance } })
      await expect(page.locator(path === '/en/' ? '.card' : '.page-main > *').first()).toBeVisible({ timeout: 20_000 })
      await weatherIn(page)
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      expect(r.violations.map((v) => `${path} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
    }
  })
