import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, seedReturningUser } from './fixtures'

/** v0.25 — Comer: two a week (+1 worth the walk every other week), who recommends them, walks from a public place. */
const madrid = (y: number, mo: number, d: number, h: number) => Date.UTC(y, mo - 1, d, h - 1, 0)
const SHOTS = process.env.SHOTS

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
  await page.waitForTimeout(900)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}
const shot = async (page: Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true })
}

for (const scheme of ['light', 'dark'] as const)
  test(`${scheme}: Food shows this week's two near places and, on an even week, one worth the walk`, async ({ page }) => {
    // Tue 8 Dec 2026 — week of 7 Dec (an even week: a third place).
    await open(page, madrid(2026, 12, 8, 12), '/en/comer-y-beber/', {}, scheme)
    await expect(page.getByRole('heading', { level: 1, name: 'Food and drink' })).toBeVisible({ timeout: 20_000 })
    await expect(page.getByRole('heading', { name: /This week/ })).toBeVisible()
    await expect(page.locator('.city-food:not(.far)')).toHaveCount(2)
    await expect(page.getByRole('heading', { name: 'Worth the walk' })).toBeVisible()
    await expect(page.locator('.city-food.far')).toHaveCount(1)
    await expect(page.locator('.city-food').first()).toContainText(/≈ \d+ min walk/)
    await expect(page.locator('.city-food').first().locator('.city-food-src span').first()).toBeVisible()
    await shot(page, `food-week-${scheme}`)
    await axe(page)
    // Earlier weeks: one quiet line that opens in place.
    await page.getByRole('button', { name: /Earlier weeks/ }).click()
    await expect(page.locator('.city-food-past + .city-rows-list .city-row').first()).toBeVisible()
  })

test('an odd week has only the two near places', async ({ page }) => {
  await open(page, madrid(2026, 12, 15, 12), '/en/comer-y-beber/')
  await expect(page.locator('.city-food').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.city-food')).toHaveCount(2)
  await expect(page.getByRole('heading', { name: 'Worth the walk' })).toHaveCount(0)
})

test('a place: cuisine, walk from the Arc de Triomf, who recommends it with links, save it for the weekend', async ({ page }) => {
  await open(page, madrid(2026, 12, 8, 12), '/en/comer-y-beber/alkimia')
  await expect(page.getByRole('heading', { level: 1, name: 'Alkimia' })).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.city-food-facts')).toContainText('from Arc de Triomf')
  await expect(page.getByRole('link', { name: /Time Out Barcelona.*The 50 best · no\. 4/ })).toHaveAttribute('href', /timeout/)
  await expect(page.getByRole('link', { name: /Guía Michelin.*One star/ })).toBeVisible()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Saved', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await shot(page, 'food-place')
  await axe(page)
  await page.getByRole('button', { name: 'Back' }).first().click()
  await expect(page.getByRole('heading', { level: 1, name: 'Food and drink' })).toBeVisible()
})

test('the starting point lives in You → Your city; "the whole city" shows no minutes and no third', async ({ page }) => {
  await open(page, madrid(2026, 12, 8, 12), '/en/tu/ciudad')
  const select = page.getByLabel('Eating: walking from')
  await expect(select).toHaveValue('arc')
  await select.selectOption('all')
  await page.goto('/en/comer-y-beber/')
  await expect(page.locator('.city-food').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.city-food.far')).toHaveCount(0)
  await expect(page.locator('.city-food').first()).not.toContainText('min walk')
})

test('the week and the weekend carry the week’s places', async ({ page }) => {
  await open(page, madrid(2026, 12, 8, 12), '/en/ciudad/')
  await expect(page.locator('.city-food-mini .city-row')).toHaveCount(3, { timeout: 20_000 })
  await page.getByRole('radio', { name: 'Your plan' }).click()
  await expect(page.locator('.city-food-mini').filter({ hasText: 'To eat' }).locator('.city-row')).toHaveCount(1)
})

test('v0.27.1: a saved restaurant stays saved after the app reloads', async ({ page }) => {
  await open(page, madrid(2026, 12, 8, 12), '/en/comer-y-beber/alkimia')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Saved', exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Saved', exact: true })).toBeVisible({ timeout: 20_000 })
  await page.goto('/en/ciudad/tu-plan')
  await expect(page.locator('.city-day').filter({ hasText: 'Alkimia' }).first()).toBeVisible({ timeout: 20_000 })
})
