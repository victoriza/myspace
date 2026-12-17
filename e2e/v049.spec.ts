import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { goInApp, mockNetwork, revealRow, seedReturningUser } from './fixtures'

/** v0.49 — «Before or after»: the closest bar / restaurant on a film, show or room page, and a line under an evening plan in Tu plan. */
const madrid = (y: number, mo: number, d: number, h: number) => Date.UTC(y, mo - 1, d, h - 1, 0)
const when = madrid(2026, 12, 16, 12)
async function open(page: Page, path: string, extra: Record<string, unknown> = {}) {
  await page.clock.setFixedTime(new Date(when))
  await mockNetwork(page, when)
  await seedReturningUser(page, pkg.version, { city: 'barcelona', ...extra })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(when).toDateString())
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(path)
}
async function axe(page: Page) {
  await page.locator('.toast-host .toast').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {})
  await page.waitForTimeout(700)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}
const pane = (page: Page) => page.locator('.pane:not(.pane-away)')

test('A film page offers a bar a short walk away; a saved evening session shows it under the plan', async ({ page }) => {
  await open(page, '/cine/')
  await pane(page).locator('section[data-name="Glòries"] a.city-film-title').first().click({ timeout: 20_000 })
  const near = pane(page).locator('.city-near')
  await expect(near.getByRole('heading', { name: 'Before or after' })).toBeVisible()
  const bar = near.locator('a[href^="/comer-y-beber/bar/"]')
  await expect(bar).toHaveCount(1)
  await expect(bar).toContainText(/\d+ min/)
  await near.scrollIntoViewIfNeeded()
  await page.screenshot({ path: 'test-results/v049-film.png' })
  await axe(page)

  // Save an evening session (17:00 or later), then Tu plan shows «After: <bar> · N min» under it.
  const times = pane(page).locator('.city-film-page .city-time')
  const labels = await times.allInnerTexts()
  const i = labels.findIndex((x) => x.trim() >= '17:00')
  expect(i).toBeGreaterThanOrEqual(0)
  await times.nth(i).click()
  await goInApp(page, '/ciudad/tu-plan')
  const after = pane(page).locator('.city-after')
  await expect(after).toHaveCount(1, { timeout: 10_000 })
  await expect(after).toContainText(/^After: .+ · ≈ \d+ min/)
  await expect(after.locator('a')).toHaveAttribute('href', /^\/comer-y-beber\/bar\//)
  await page.screenshot({ path: 'test-results/v049-plan.png' })
  await axe(page)
})

test('In a pair the restaurant comes first; with friends the bar; Poblenou rooms have somewhere close (v0.49.1)', async ({ page }) => {
  await open(page, '/musica/sala/soda-acustic', { cityCompany: 'pair' })
  const rows = pane(page).locator('.city-near li a')
  await expect(rows).toHaveCount(2, { timeout: 20_000 })
  await expect(rows.first()).toHaveAttribute('href', /^\/comer-y-beber\/(?!bar\/)/)
  await expect(rows.nth(1)).toHaveAttribute('href', /^\/comer-y-beber\/bar\//)
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('sf.settings.v1') || '{}')
    localStorage.setItem('sf.settings.v1', JSON.stringify({ ...s, cityCompany: 'friends' }))
  })
  await page.reload()
  await expect(pane(page).locator('.city-near li a').first()).toHaveAttribute('href', /^\/comer-y-beber\/bar\//, { timeout: 20_000 })
  await goInApp(page, '/musica/sala/razzmatazz')
  await expect(pane(page).getByRole('heading', { level: 1 })).toContainText('Razzmatazz', { timeout: 20_000 })
  await expect(pane(page).locator('.city-near a[href="/comer-y-beber/bar/bodega-marieta"]')).toBeVisible()
})

test('A free plan in Plaça de Catalunya, saved, gets a bar nearby in Tu plan (v0.49.2)', async ({ page }) => {
  await open(page, '/ciudad/', { lang: 'es' })
  const row = await revealRow(page, 'El mercado de las luces')
  await row.locator('.city-save').click()
  await goInApp(page, '/ciudad/tu-plan')
  const after = pane(page).locator('.city-after')
  await expect(after).toHaveCount(1, { timeout: 10_000 })
  await expect(after).toContainText(/^Después: .+ · ≈ \d+ min a pie/)
  await axe(page)
})
