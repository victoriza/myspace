import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { axeReady, mockNetwork, seedReturningUser } from './fixtures'

/** v0.36 — Una caña cerca: the three closest classic bars to Comer's starting point; a bar's page; a line today. */
const madrid = (y: number, mo: number, d: number, h: number) => Date.UTC(y, mo - 1, d, h - 1, 0)

async function open(page: Page, when: number, path: string, settings: Record<string, unknown> = {}, scheme: 'light' | 'dark' = 'light') {
  await page.emulateMedia({ colorScheme: scheme })
  await page.clock.setFixedTime(new Date(when))
  await mockNetwork(page, when)
  await seedReturningUser(page, pkg.version, { city: 'barcelona', ...settings })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(when).toDateString())
  await page.goto(path)
}
async function axe(page: Page) {
  await page.waitForTimeout(900)
  await axeReady(page)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

for (const scheme of ['light', 'dark'] as const)
  test(`${scheme}: Food and drink starts with the three closest bars, nearest first, no hours`, async ({ page }) => {
    await open(page, madrid(2026, 12, 11, 12), '/en/#/city/comer', {}, scheme)
    await expect(page.getByRole('heading', { level: 1, name: 'Food and drink' })).toBeVisible({ timeout: 20_000 })
    const list = page.locator('.city-bars-list li')
    await expect(list).toHaveCount(3)
    await expect(list.first()).toContainText('Bodega Jané')
    await expect(list.first()).toContainText(/Bodega · El Born/)
    await expect(list.first()).toContainText(/≈ \d+ min walk/)
    await expect(page.locator('.city-bars')).not.toContainText(/\d{1,2}[:.]\d{2}|open|closed/i)
    // The week's restaurants are still there, under the bars.
    await expect(page.locator('.city-food:not(.far)')).toHaveCount(2)
    await axe(page)
  })

test('a bar page: walk, who recommends it, directions and hours on the map, save for today', async ({ page }) => {
  await open(page, madrid(2026, 12, 11, 12), '/en/#/city/comer')
  await page.locator('.city-bars-list a').first().click()
  await expect(page.getByRole('heading', { level: 1, name: 'Bodega Jané' })).toBeVisible()
  await expect(page.getByText('Fonollar 24')).toBeVisible()
  await expect(page.getByText(/from Arc de Triomf/)).toBeVisible()
  await expect(page.getByRole('link', { name: /Time Out Barcelona/ })).toHaveAttribute('href', /timeout\.com\/barcelona\/bars-and-pubs\/bodega-jane/)
  await expect(page.getByRole('link', { name: /Directions/ })).toHaveAttribute('href', /google\.com\/maps\/dir/)
  await expect(page.getByRole('link', { name: /Opening hours, on the map/ })).toHaveAttribute('href', /google\.com\/maps\/search/)
  const save = page.getByRole('button', { name: 'For today' })
  await save.click()
  await expect(page.getByRole('button', { name: 'In today’s plan' })).toHaveAttribute('aria-pressed', 'true')
  const plan = await page.evaluate(() => JSON.parse(localStorage.getItem('sf.cityplan.v1') ?? '{}'))
  expect(plan.items[0]).toMatchObject({ kind: 'plan', title: 'Bodega Jané', day: '2026-12-11' })
  await axe(page)
  // Back goes to Food and drink.
  await page.getByRole('button', { name: 'Back' }).first().click()
  await expect(page.getByRole('heading', { level: 1, name: 'Food and drink' })).toBeVisible()
})

test('the week: one line at the foot of today, at any hour, leading to the closest bar', async ({ page }) => {
  await open(page, madrid(2026, 12, 11, 10), '/en/#/city')
  const line = page.locator('.city-bar-line')
  await expect(line).toHaveCount(1, { timeout: 20_000 })
  await expect(line).toContainText(/A beer nearby · Bodega Jané, ≈ \d+ min walk/)
  await line.click()
  await expect(page.getByRole('heading', { level: 1, name: 'Bodega Jané' })).toBeVisible()
})

test('the starting point moves the bars: from Gràcia, Gràcia bodegas; the whole city: none', async ({ page }) => {
  await open(page, madrid(2026, 12, 11, 12), '/en/#/city/comer', { foodFrom: 'gracia' })
  await expect(page.locator('.city-bars-list li')).toHaveCount(3, { timeout: 20_000 })
  for (const li of await page.locator('.city-bars-list li').all()) await expect(li).toContainText('Gràcia')
})

test('with the whole city as the starting point there is no "near", so no bars', async ({ page }) => {
  await open(page, madrid(2026, 12, 11, 12), '/en/#/city/comer', { foodFrom: 'all' })
  await expect(page.getByRole('heading', { level: 1, name: 'Food and drink' })).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.city-bars')).toHaveCount(0)
  await expect(page.locator('.city-bar-line')).toHaveCount(0)
})
