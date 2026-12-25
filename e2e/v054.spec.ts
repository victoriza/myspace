import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, morningSeen, seedReturningUser, still, weatherIn } from './fixtures'

/**
 * v0.54 — one system (Victor: "super unified and consistent"): the same card, row, heading and distances on every
 * screen. If a page fails here, it has a margin, a box or a size of its own: build it from components/Rows.tsx.
 */
const EDGE = 6
const TEXT = 12
const GAP = 22
const UNDER = 8
const madrid = (h: number) => Date.UTC(2026, 11, 19, h - 1) // a Saturday
async function open(page: Page, path: string, { h = 11, width = 390, settings = {} as Record<string, unknown> } = {}) {
  const when = madrid(h)
  await still(page)
  await page.setViewportSize({ width, height: 844 })
  await page.clock.setFixedTime(new Date(when))
  await mockNetwork(page, when)
  await mockWeather(page, 'sunny', when)
  await seedReturningUser(page, pkg.version, { city: 'barcelona', ...settings })
  await morningSeen(page)
  await page.addInitScript(() => localStorage.setItem('sf.cityplan.v2', JSON.stringify({ barcelona: { city: 'barcelona', items: [{ id: 'a', kind: 'musica', title: 'Trío Nocturno', place: 'Harlem Jazz Club', placeId: 'harlem', day: '2026-12-19', time: '21:00' }, { id: 'c', kind: 'comer', title: 'Casa Amàlia', place: 'Ptge. del Mercat 4' }] } })))
  await page.goto(path)
  await page.locator('.pane:not(.pane-away) .card').first().waitFor({ timeout: 20_000 })
  await weatherIn(page)
}

const TABS = ['/', '/ciudad/', '/cine/', '/escena/', '/musica/', '/comer-y-beber/', '/libros/', '/expos/', '/tu']
const PAGES = ['/ciudad/tu-plan', '/musica/salas', '/musica/sala/harlem', '/comer-y-beber/mantis', '/comer-y-beber/bar/bodega-jane', '/tu/feed', '/tu/ciudad', '/tu/cielo', '/tu/fuentes', '/tu/filtros']

for (const width of [360, 390, 412])
  test(`${width}: every screen has the same edges, corners, rows and distances`, async ({ page }) => {
    test.setTimeout(150_000)
    const odd: string[] = []
    for (const path of [...TABS, ...PAGES]) {
      await open(page, path, { width })
      const found = await page.evaluate(
        ({ EDGE, TEXT, GAP, UNDER, width }) => {
          const root = document.querySelector('.pane:not(.pane-away)')!
          const out: string[] = []
          const seen = (e: Element) => e.getClientRects().length > 0
          const near = (a: number, b: number) => Math.abs(a - b) <= 0.6
          const check = (what: string, e: Element, got: number, want: number) => near(got, want) || out.push(`${what} ${got.toFixed(1)} (not ${want}): ${e.textContent?.slice(0, 40)}`)
          for (const c of root.querySelectorAll('main .card')) {
            if (!seen(c)) continue
            const r = c.getBoundingClientRect()
            check('card left', c, r.left, EDGE)
            check('card right', c, width - r.right, EDGE)
            check('card corner', c, parseFloat(getComputedStyle(c).borderTopLeftRadius), 20)
          }
          for (const t of root.querySelectorAll('main .tile')) {
            const r = t.getBoundingClientRect()
            check('tile width', t, r.width, 60)
            check('tile height', t, r.height, 60)
            check('tile left', t, r.left, EDGE * 2)
            check('tile corner', t, parseFloat(getComputedStyle(t).borderTopLeftRadius), 14)
          }
          for (const g of root.querySelectorAll('main .group')) {
            const head = g.querySelector('.group-head')
            if (!head) continue
            const h = head.querySelector('h2')!
            check('heading left', h, h.getBoundingClientRect().left, TEXT)
            check('heading to card', h, g.querySelector('.card')!.getBoundingClientRect().top - head.getBoundingClientRect().bottom, UNDER)
            const before = g.previousElementSibling
            if (before?.matches('.group, .big-card')) check('gap between groups', h, g.getBoundingClientRect().top - before.getBoundingClientRect().bottom, GAP)
          }
          for (const e of root.querySelectorAll('main .section-label')) check('label left', e, e.getBoundingClientRect().left, TEXT)
          for (const e of root.querySelectorAll('main .row-name')) check('title size', e, parseFloat(getComputedStyle(e).fontSize), 16.5)
          for (const e of root.querySelectorAll('main :is(.group-head h2, .section-label)')) check('heading size', e, parseFloat(getComputedStyle(e).fontSize), 20)
          if (document.documentElement.scrollWidth > width) out.push('wider than the phone')
          return out
        },
        { EDGE, TEXT, GAP, UNDER, width },
      )
      odd.push(...found.map((x) => `${path} — ${x}`))
    }
    expect(odd).toEqual([])
  })

for (const [h, appearance] of [[11, 'sky'], [20, 'sky'], [11, 'dark']] as const)
  test(`every screen passes axe at ${h}:00, look «${appearance}»`, async ({ page }) => {
    test.setTimeout(150_000)
    const bad: string[] = []
    for (const path of [...TABS, ...PAGES]) {
      await open(page, path, { h, settings: { appearance } })
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      bad.push(...r.violations.flatMap((v) => v.nodes.map((n) => `${path} ${v.id}: ${n.target.join(' ')} ${n.any[0]?.message ?? ''}`)))
    }
    expect(bad).toEqual([])
  })

test('Hoy: one picture first, then the stories in groups with their minutes; «Siguiente» follows the page', async ({ page }) => {
  await open(page, '/en/')
  const big = page.locator('.story-card')
  if (await big.count()) expect(await big.count()).toBe(1)
  await expect(page.locator('#feed-good')).toHaveText('Good news')
  await expect(page.locator('.group:has(#feed-good) .group-side')).toHaveText(/^\d+ min$/)
  const ids = await page.locator('.feed-list [data-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-item')))
  await page.locator('.feed-list .story .row-main').first().click()
  const first = await page.locator('.item-layer .next-title').innerText()
  const second = await page.locator(`.feed-list [data-item="${ids[(await big.count()) + 1]}"] .row-name`).textContent()
  expect(first).toBe(second)
})

test('Ciudad: by day what can’t wait, from 17:00 tonight; changing section keeps the balcony', async ({ page }) => {
  await open(page, '/en/ciudad/')
  await expect(page.locator('.big-card')).not.toContainText('Tonight')
  await page.locator('.balcony').evaluate((e) => e.setAttribute('data-mark', 'same'))
  await page.locator('.tabs').getByRole('link', { name: 'Stage' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Stage' })).toHaveCount(1)
  await expect(page.locator('.balcony[data-mark="same"]')).toHaveCount(1)
  await open(page, '/en/ciudad/', { h: 20 })
  await expect(page.locator('.big-card')).toContainText('Tonight at 2')
  await expect(page.locator('.day h2').first()).toHaveText('Also tonight')
  for (const time of await page.locator('.day').first().locator('.plan-row .tile').allTextContents()) expect(time >= '20:00').toBe(true)
})
