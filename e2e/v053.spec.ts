import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, morningSeen, seedReturningUser, still } from './fixtures'

/**
 * v0.53 — one system: every card on every page has the same margin, the same gap and the same corners, and headings
 * the same room. Distances come from the tokens in 00-base.css; a page that needs its own is a page to redesign.
 */
const EDGE = 16
const GAP = 12
const SECTION = 28
const PAGES = ['/', '/ciudad/', '/ciudad/tu-plan', '/cine/', '/escena/', '/musica/', '/musica/salas', '/musica/sala/harlem', '/comer-y-beber/', '/comer-y-beber/bar/jane', '/libros/', '/expos/', '/tu', '/tu/feed', '/tu/ciudad', '/tu/cielo', '/tu/fuentes', '/tu/filtros']

async function open(page: Page, path: string, hour: number, width = 390) {
  const now = Date.UTC(2026, 11, 17, hour - 1)
  await still(page)
  await page.setViewportSize({ width, height: 844 })
  await page.clock.setFixedTime(new Date(now))
  await mockNetwork(page, now)
  await mockWeather(page, 'sunny', now)
  await seedReturningUser(page, pkg.version, { city: 'barcelona', lang: 'en' })
  await morningSeen(page)
  await page.goto(path)
  await page.locator('.pane:not(.pane-away) :is(.card, .live-tonight, .city-empty)').first().waitFor({ timeout: 20_000 })
  await page.waitForLoadState('networkidle')
}

/** Every card and heading from top to bottom, as you see them. */
const blocks = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector('.pane:not(.pane-away) main') ?? document.querySelector('main')!
    const cards = [...root.querySelectorAll<HTMLElement>('.card, .live-tonight')].filter((e) => !e.parentElement!.closest('.card, .live-tonight'))
    const heads = [...root.querySelectorAll<HTMLElement>('h2, h3')].filter((e) => !e.closest('.card, .live-tonight, .sr-only') && !e.classList.contains('sr-only'))
    return [...cards.map((e) => ({ e, card: true })), ...heads.map((e) => ({ e, card: false }))]
      .map(({ e, card }) => ({ card, r: e.getBoundingClientRect(), radius: getComputedStyle(e).borderTopLeftRadius, name: `${e.className || e.tagName} «${(e.textContent ?? '').trim().slice(0, 24)}»` }))
      .filter((b) => b.r.height > 0)
      .map((b) => ({ card: b.card, name: b.name, radius: b.radius, left: Math.round(b.r.left), right: Math.round(innerWidth - b.r.right), top: b.r.top, bottom: b.r.bottom }))
      .sort((a, b) => a.top - b.top)
  })

for (const path of PAGES)
  for (const [hour, width] of [[13, 390], [21, 360]] as const)
    test(`one system: ${path} at ${hour}:00, ${width} px`, async ({ page }) => {
      await open(page, path, hour, width)
      const all = await blocks(page)
      const wrong: string[] = []
      all.forEach((b, i) => {
        if (b.left !== EDGE) wrong.push(`${b.name}: left ${b.left}`)
        if (b.card && !b.name.includes('city-cycle') && b.right !== EDGE) wrong.push(`${b.name}: right ${b.right}`)
        if (b.card && b.radius !== '22px') wrong.push(`${b.name}: corner ${b.radius}`)
        const before = all[i - 1]
        if (!before) return
        const gap = Math.round(b.top - before.bottom)
        if (gap < 0) return // side by side
        if (b.card && before.card && gap < SECTION && gap !== GAP) wrong.push(`${before.name} → ${b.name}: ${gap}`)
        if (b.card && !before.card && gap < SECTION && gap !== GAP) wrong.push(`heading ${before.name} → ${b.name}: ${gap}`)
        if (!b.card && before.card && gap < 40 && gap !== SECTION) wrong.push(`${before.name} → heading ${b.name}: ${gap}`)
      })
      expect(wrong).toEqual([])
    })

test('the cinema times are readable at night', async ({ page }) => {
  await open(page, '/cine/', 21)
  const r = await new AxeBuilder({ page }).include('.city-main').withTags(['wcag2aa']).analyze()
  expect(r.violations.map((v) => v.id)).toEqual([])
})
