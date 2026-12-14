import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, seedReturningUser } from './fixtures'

/** v0.30 — Libros: one book a week from a different bookshop (drawn, never a cover), a few readings, links only. */
const madrid = (y: number, mo: number, d: number, h: number) => Date.UTC(y, mo - 1, d, h - 1, 0)
const SHOTS = process.env.SHOTS

async function open(page: Page, when: number, path: string, scheme: 'light' | 'dark' = 'light', shopsDown = false) {
  await page.emulateMedia({ colorScheme: scheme })
  await page.clock.setFixedTime(new Date(when))
  await mockNetwork(page, when)
  // Registered after mockNetwork, so it answers first.
  if (shopsDown) await page.route(/api\/relay.*(gigamesh|lacentral)/, (r) => r.fulfill({ status: 502, body: '' }))
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(when).toDateString())
  await page.goto(path)
}
async function axe(page: Page) {
  // v0.43: saving shows a short sign; check the page once it has gone (it fades in and out).
  await page.locator('.toast-host .toast').waitFor({ state: 'detached', timeout: 6000 }).catch(() => undefined)
  await page.waitForTimeout(1000)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}
const shot = async (page: Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true })
}

for (const scheme of ['light', 'dark'] as const)
  test(`${scheme}: Books shows one book from this week's shop, drawn, with who recommends it and the readings`, async ({ page }) => {
    // Thu 10 Dec 2026 — the week of 7 Dec is Gigamesh's turn.
    await open(page, madrid(2026, 12, 10, 12), '/en/libros/', scheme)
    await expect(page.getByRole('heading', { level: 1, name: 'Books' })).toBeVisible({ timeout: 20_000 })
    await expect(page.locator('.city-book')).toHaveCount(1)
    await expect(page.locator('.city-book')).toContainText('Recommended by Gigamesh')
    await expect(page.locator('.city-book-title')).toHaveText(/El zoo de papel|Cómo vender una casa encantada|Gideon la Novena/)
    await expect(page.locator('.city-book img')).toHaveCount(0) // drawn, never a cover
    await expect(page.locator('.book-spine')).toHaveAttribute('aria-hidden', 'true')
    await expect(page.getByRole('heading', { name: 'Read aloud this week' })).toBeVisible()
    await expect(page.locator('.city-readings .city-row')).toHaveCount(3)
    await expect(page.locator('.city-readings')).not.toContainText('Nadal')
    await shot(page, `books-${scheme}`)
    await axe(page)
  })

test('the book stays the same all week, and next week another shop has its turn', async ({ page }) => {
  await open(page, madrid(2026, 12, 10, 12), '/en/libros/')
  const title = await page.locator('.city-book-title').textContent({ timeout: 20_000 })
  await page.clock.setFixedTime(new Date(madrid(2026, 12, 15, 12)))
  await page.reload()
  await expect(page.locator('.city-book')).toContainText('Recommended by La Central', { timeout: 20_000 })
  await expect(page.locator('.city-book-title')).not.toHaveText(title ?? '')
  // Last week's book is folded below.
  await page.getByRole('button', { name: /Earlier weeks/ }).click()
  await expect(page.locator('.city-food-past + .city-rows-list')).toContainText(title ?? '')
  await expect(page.locator('.city-food-past + .city-rows-list')).toContainText('Last week · Gigamesh')
})

test("a book's page: links to the shop and the library catalogue, save it for the weekend", async ({ page }) => {
  await open(page, madrid(2026, 12, 10, 12), '/en/libros/')
  await page.locator('.city-book-title a').click({ timeout: 20_000 })
  await expect(page.locator('.city-book-hero')).toBeVisible()
  await expect(page.getByRole('link', { name: /Borrow it from a library/ })).toHaveAttribute('href', /aladi\.diba\.cat/)
  await expect(page.getByRole('link', { name: /Buy it at Gigamesh/ })).toHaveAttribute('href', /gigamesh\.com/)
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Saved', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await shot(page, 'book-page')
  await axe(page)
  // v0.43: in Your plan it sits under "Whenever you like".
  await page.goto('/en/ciudad/tu-plan')
  await expect(page.locator('.city-day', { hasText: 'Whenever you like' })).toBeVisible({ timeout: 20_000 })
})

test("the week shows the book in one line and the chip; «This weekend» has the weekend's reading", async ({ page }) => {
  await open(page, madrid(2026, 12, 10, 12), '/en/ciudad/')
  await expect(page.locator('.city-chips').getByRole('link', { name: 'Books' }).or(page.locator('.city-chips').getByRole('button', { name: 'Books' }))).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('heading', { name: 'Book of the week · Gigamesh' })).toBeVisible()
  // v0.44: the reading is one of Saturday's plans in «This weekend».
  const saturday = page.locator('.city-finde .city-day', { hasText: 'Saturday 12' })
  const row = saturday.locator('.city-row', { hasText: 'Club de lectura de dissabte' })
  await expect(saturday).toBeVisible({ timeout: 20_000 })
  if (!(await row.count())) await saturday.locator('.calm-more').click()
  await expect(row).toHaveCount(1)
})

test('when both shops fail, the prize list fills the week quietly', async ({ page }) => {
  await open(page, madrid(2026, 12, 10, 12), '/en/libros/', 'light', true)
  await expect(page.locator('.city-book')).toContainText('Premi', { timeout: 20_000 })
  await expect(page.locator('.city-note')).toHaveCount(0)
})
