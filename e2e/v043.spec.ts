import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, seedReturningUser } from './fixtures'

/** v0.43 — one way to save (the bookmark everywhere), everything kept in "Your plan", a gentle sign when saving. */
const madrid = (y: number, mo: number, d: number, h: number) => Date.UTC(y, mo - 1, d, h - 1, 0)
async function open(page: Page, when: number, path: string) {
  await page.clock.setFixedTime(new Date(when))
  await mockNetwork(page, when)
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(when).toDateString())
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(path)
}
async function axe(page: Page) {
  // v0.43: saving shows a short sign; check the page once it has gone (it fades in and out).
  await page.locator('.toast-host .toast').waitFor({ state: 'detached', timeout: 6000 }).catch(() => undefined)
  await page.waitForTimeout(900)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

test('City: "Don’t miss" can be saved; the sign leads to Your plan, where it sits on its day', async ({ page }) => {
  await open(page, madrid(2026, 12, 8, 12), '/en/ciudad/')
  await expect(page.getByRole('heading', { level: 1, name: 'City' })).toBeVisible({ timeout: 20_000 })
  const pick = page.locator('.city-pick.with-save').first()
  await expect(pick).toBeVisible({ timeout: 20_000 })
  const title = (await pick.locator('.city-pick-title').textContent())!.trim()
  await pick.locator('.city-save').click()
  await expect(pick.locator('.city-save')).toHaveAttribute('aria-pressed', 'true')
  const sign = page.locator('.toast.with-action')
  await expect(sign).toContainText('Saved to Your plan')
  await sign.getByRole('button', { name: 'See' }).click()
  await expect(page).toHaveURL(/\/ciudad\/tu-plan$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Your plan' })).toBeVisible()
  await expect(page.locator('.city-day', { hasText: title }).first()).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Your plan · 1' })).toBeVisible()
  await axe(page)
})

test('Your plan: things with a day by day, places and books under "Whenever you like", ideas after their heading', async ({ page }) => {
  await open(page, madrid(2026, 12, 11, 12), '/en/comer-y-beber/bar/bodega-jane')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.goto('/en/ciudad/tu-plan')
  const anytime = page.locator('.city-day', { hasText: 'Whenever you like' })
  await expect(anytime).toContainText('Bodega Jané', { timeout: 20_000 })
  // Nothing that is only an idea sits above "Ideas for the weekend".
  const ideasTop = await page.getByRole('heading', { name: 'Ideas for the weekend' }).evaluate((h) => h.getBoundingClientRect().top)
  const anytimeTop = await anytime.evaluate((h) => h.getBoundingClientRect().top)
  expect(anytimeTop).toBeLessThan(ideasTop)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await axe(page)
})

test('a chosen session wears the same gold bookmark; section pages don’t repeat the City chips', async ({ page }) => {
  await open(page, madrid(2026, 12, 8, 12), '/en/cine/')
  await expect(page.locator('.city-time').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.city-chips')).toHaveCount(0)
  const time = page.locator('.city-time').first()
  await time.click()
  await expect(time).toHaveAttribute('aria-pressed', 'true')
  await expect(time.locator('.bookmark')).toHaveCount(1)
})

test('v0.43.1: a saved concert opens its room from Your plan', async ({ page }) => {
  await open(page, madrid(2026, 12, 16, 12), '/en/musica/')
  const tonight = page.locator('.live-tonight')
  await expect(tonight).toContainText('Trío Nocturno', { timeout: 20_000 })
  await tonight.locator('.city-row', { hasText: 'Trío Nocturno' }).locator('.city-save').click()
  await page.locator('.toast.with-action').getByRole('button', { name: 'See' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Your plan' })).toBeVisible()
  const row = page.locator('.city-row', { hasText: 'Trío Nocturno' })
  await expect(row.locator('a.city-row-link')).toHaveAttribute('href', '/musica/sala/harlem')
  await row.locator('a.city-row-link').click()
  await expect(page).toHaveURL(/\/musica\/sala\/harlem$/)
  await expect(page.getByRole('heading', { level: 1, name: /Harlem/ })).toBeVisible()
})
