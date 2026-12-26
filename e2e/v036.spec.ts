import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { axeReady, mockNetwork, seedReturningUser, settled } from './fixtures'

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
  // v0.43: saving shows a short sign; check the page once it has gone (it fades in and out).
  await page.locator('.toast-host .toast').waitFor({ state: 'detached', timeout: 6000 }).catch(() => undefined)
  await settled(page)
  await axeReady(page)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

for (const scheme of ['light', 'dark'] as const)
  test(`${scheme}: Food and drink has the three closest bars, nearest first, no hours`, async ({ page }) => {
    await open(page, madrid(2026, 12, 11, 12), '/en/comer-y-beber/', {}, scheme)
    await expect(page.getByRole('heading', { level: 1, name: 'Food and drink' })).toBeVisible({ timeout: 20_000 })
    const list = page.locator('.group:has(#bars-near) li')
    await expect(list).toHaveCount(3)
    await expect(list.first()).toContainText('Bodega Jané')
    await expect(list.first()).toContainText(/Bodega, El Born/)
    await expect(list.first()).toContainText(/≈ \d+ min walk/)
    await expect(page.locator('.group:has(#bars-near)')).not.toContainText(/\d{1,2}[:.]\d{2}|open|closed/i)
    // The week's restaurants come first.
    await expect(page.locator('.group:has(#food-week) .p-comer').first()).toBeVisible()
    await axe(page)
  })

test('a bar page: walk, who recommends it, directions and hours on the map, save for today', async ({ page }) => {
  await open(page, madrid(2026, 12, 11, 12), '/en/comer-y-beber/')
  await page.locator('.group:has(#bars-near) a').first().click()
  await expect(page.getByRole('heading', { level: 1, name: 'Bodega Jané' })).toBeVisible()
  await expect(page.getByText(/Fonollar 24/)).toBeVisible()
  await expect(page.getByText(/from Arc de Triomf/)).toBeVisible()
  await expect(page.getByRole('link', { name: /Time Out Barcelona/ })).toHaveAttribute('href', /timeout\.com\/barcelona\/bars-and-pubs\/bodega-jane/)
  await expect(page.getByRole('link', { name: /Directions/ })).toHaveAttribute('href', /google\.com\/maps\/dir/)
  await expect(page.getByRole('link', { name: /Opening hours, on the map/ })).toHaveAttribute('href', /google\.com\/maps\/search/)
  // v0.43: a bar is kept like a restaurant, with no day ("Whenever you like" in Your plan).
  const save = page.getByRole('button', { name: 'Save “Bodega Jané” to the plan' })
  await save.click()
  await expect(page.getByRole('button', { name: 'Remove “Bodega Jané” from the plan' })).toHaveAttribute('aria-pressed', 'true')
  const plan = await page.evaluate(() => (JSON.parse(localStorage.getItem('sf.cityplan.v2') ?? '{}').barcelona ?? {}))
  expect(plan.items[0]).toMatchObject({ kind: 'comer', title: 'Bodega Jané' })
  expect(plan.items[0].day).toBeUndefined()
  await axe(page)
  // Back goes to Food and drink.
  await page.getByRole('button', { name: 'Back' }).first().click()
  await expect(page.getByRole('heading', { level: 1, name: 'Food and drink' })).toBeVisible()
})

test('v0.54.1: the week names the bar near the evening’s plan, inside that plan', async ({ page }) => {
  await open(page, madrid(2026, 12, 11, 10), '/en/ciudad/')
  const after = page.locator('.plan-row .after')
  await expect(after).toHaveCount(1, { timeout: 20_000 })
  await expect(after).toContainText(/After: .+≈ \d+ min/)
  await expect(page.locator('.bar-row')).toHaveCount(0)
  await expect(after).toHaveAttribute('href', /\/comer-y-beber\/bar\//)
  await after.click()
  await expect(page).toHaveURL(/\/comer-y-beber\/bar\//)
})

test('the starting point moves the bars: from Gràcia, Gràcia bodegas; the whole city: none', async ({ page }) => {
  await open(page, madrid(2026, 12, 11, 12), '/en/comer-y-beber/', { foodFrom: { barcelona: 'gracia' } })
  await expect(page.locator('.group:has(#bars-near) li')).toHaveCount(3, { timeout: 20_000 })
  for (const li of await page.locator('.group:has(#bars-near) li').all()) await expect(li).toContainText('Gràcia')
})

test('with the whole city as the starting point there is no "near", so no bars', async ({ page }) => {
  await open(page, madrid(2026, 12, 11, 12), '/en/comer-y-beber/', { foodFrom: { barcelona: 'all' } })
  await expect(page.getByRole('heading', { level: 1, name: 'Food and drink' })).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.bar-row')).toHaveCount(0)
})

// v0.36.1 — the 40th Mostra de Vins i Caves (11–13 Dec 2026, Arc de Triomf): in the agenda with no category; the
// app must find it, call it a fair, make it the week's "last days" pick and show it in Food and drink.
test('a wine fair in the agenda: the week\'s highlight and the top of Food and drink', async ({ page }) => {
  const when = madrid(2026, 12, 12, 11)
  await open(page, when, '/en/ciudad/')
  await page.route('**/api/relay**', (route) => {
    const target = new URL(route.request().url()).searchParams.get('url') ?? ''
    if (!target.includes('opendata-ajuntament')) return route.fallback()
    const records = [
      { register_id: '﻿99400792371', name: '40a Mostra de Vins i Caves de Catalunya', institution_name: '', addresses_neighborhood_name: 'Sant Pere, Santa Caterina i la Ribera', secondary_filters_name: '', start_date: '2026-12-11T12:00:00', end_date: '2026-12-13T12:00:00' },
      { register_id: '201', name: 'Mostra de manualitats', institution_name: '', addresses_neighborhood_name: 'Gràcia', secondary_filters_name: '', start_date: '2026-12-05T12:00:00', end_date: '2026-12-13T12:00:00' },
      { register_id: '202', name: 'Exposició "Gaudí i la llum"', institution_name: 'La Pedrera', addresses_neighborhood_name: '', secondary_filters_name: '', start_date: '2026-11-01T12:00:00', end_date: '2026-12-18T12:00:00' },
    ]
    return route.fulfill({ status: 200, contentType: 'text/plain', body: JSON.stringify({ success: true, result: { records } }) })
  })
  await page.reload()
  const pick = page.locator('.big-card').filter({ hasText: 'Mostra de Vins' })
  await expect(pick).toBeVisible({ timeout: 20_000 })
  await expect(pick).toContainText('Closes Sunday 13')
  await page.goto('/en/comer-y-beber/')
  const fairs = page.locator('.fairs')
  await expect(fairs.getByRole('heading', { name: 'On in the city this week' })).toBeVisible()
  await expect(fairs).toContainText('40a Mostra de Vins i Caves de Catalunya')
  await expect(fairs).not.toContainText('manualitats')
  await axe(page)
})
