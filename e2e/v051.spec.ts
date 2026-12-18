import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, morningSeen, seedReturningUser, still } from './fixtures'

/** v0.51 — Ciudad and its sections in one style: day numbers, plain rows, one tint a day, one strong thing per screen. */
const madrid = (d: number, h: number, m = 0) => Date.UTC(2026, 11, d, h - 1, m)
async function open(page: Page, when: number, path: string, { width = 390, settings = {} as Record<string, unknown> } = {}) {
  await still(page)
  await page.setViewportSize({ width, height: 844 })
  await page.clock.setFixedTime(new Date(when))
  await mockNetwork(page, when)
  await mockWeather(page, 'sunny', when)
  await seedReturningUser(page, pkg.version, { city: 'barcelona', ...settings })
  await morningSeen(page)
  await page.goto(path)
}

test('by day one poster, inside the margins; from 17:00 «Tonight» comes first and the poster is a line', async ({ page }) => {
  await open(page, madrid(17, 12), '/en/ciudad/')
  const poster = page.locator('.poster')
  await expect(poster).toHaveCount(1, { timeout: 20_000 })
  const box = (await poster.boundingBox())!
  expect([Math.round(box.x), Math.round(box.width)]).toEqual([20, 350])
  await expect(page.locator('.week-tonight')).toHaveCount(0)
  await page.clock.setFixedTime(new Date(madrid(17, 18, 10)))
  await page.reload()
  const tonight = page.locator('.week-tonight')
  await expect(tonight.getByRole('heading', { name: 'Tonight' })).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.poster')).toHaveCount(0)
  await expect(page.locator('.city-pick')).not.toHaveCount(0)
  // Nothing that has already started.
  for (const at of await tonight.locator('.city-row-when').allTextContents()) if (at) expect(at >= '18:10').toBe(true)
  // Today's evening isn't repeated in «Day by day».
  const title = await tonight.locator('.city-row-title').first().innerText()
  await expect(page.locator('.city-day').filter({ has: page.locator('.day-name', { hasText: /^Today$/ }) }).filter({ hasText: title })).toHaveCount(0)
})

test('each day has one plan on a tint, in its place by time; what you save takes it', async ({ page }) => {
  await open(page, madrid(17, 12), '/en/ciudad/')
  const day = page.locator('.city-finde .city-day').nth(1)
  await expect(day).toBeVisible({ timeout: 20_000 })
  for (const d of await page.locator('.city-finde .city-day').all()) await expect(d.locator('.city-row.lead')).toHaveCount(1)
  const times = (await day.locator('.city-row-when').allTextContents()).filter(Boolean)
  expect(times).toEqual([...times].sort())
  const other = day.locator('.city-row:not(.lead)').first()
  const title = await other.locator('.city-row-title').innerText()
  await other.locator('.city-save').click()
  await expect(day.locator('.city-row.lead .city-row-title')).toHaveText(title)
})

for (const [h, lang, width] of [[12, 'ca', 360], [20, 'es', 390]] as const)
  test(`no overflow and good contrast at ${h}:00, ${width} px, ${lang}`, async ({ page }) => {
    test.slow()
    const base = lang === 'es' ? '' : `/${lang}`
    await open(page, madrid(17, h), `${base}/ciudad/`, { width, settings: { lang, cityCompany: 'pair' } })
    for (const path of ['/ciudad/', '/cine/', '/musica/', '/escena/', '/comer-y-beber/', '/libros/', '/expos/', '/musica/salas', '/musica/sala/harlem', '/ciudad/tu-plan']) {
      if (path === '/ciudad/tu-plan') {
        await page.goto(`${base}/ciudad/`)
        await page.locator('.city-save').first().waitFor()
        for (const i of [0, 2, 5]) await page.locator('.city-save').nth(i).click()
      }
      await page.goto(path)
      await page.locator('.city-main :is(.city-save, .city-time, .live-star-btn)').first().waitFor({ timeout: 20_000 })
      const wide = await page.evaluate(() => {
        const pane = document.querySelector('.pane:not(.pane-away)')!
        return [...pane.querySelectorAll('.city-main :is(h2, h3, li, .poster, .city-row-text, .calm-line)')].filter((e) => !e.closest('.city-days, .live-filters') && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.className || e.textContent)
      })
      expect(wide, path).toEqual([])
      const r = await new AxeBuilder({ page }).include('.city-main').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      expect(r.violations.map((v) => `${path} ${v.id}: ${v.nodes.map((n) => n.target.join(' ') + ' ' + (n.any[0]?.message ?? '')).join(' | ')}`)).toEqual([])
    }
  })
