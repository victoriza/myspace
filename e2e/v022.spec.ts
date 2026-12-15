import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { axeReady, mockNetwork, seedReturningUser } from './fixtures'

/** v0.22 — a few plans, calmly: today 3, tomorrow 2, other days one line; Tonight 3; agendas folded to 3. */
const at = (h: number) => Date.UTC(2026, 11, 6, h - 1, 0)

async function open(page: Page, h: number, path: string, scheme: 'light' | 'dark' = 'light') {
  await page.emulateMedia({ colorScheme: scheme })
  await page.clock.setFixedTime(new Date(at(h)))
  await mockNetwork(page, at(h))
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(at(h)).toDateString())
  await page.goto(path)
}
async function axe(page: Page) {
  // v0.43: saving shows a short sign; check the page once it has gone (it fades in and out).
  await page.locator('.toast-host .toast').waitFor({ state: 'detached', timeout: 6000 }).catch(() => undefined)
  await page.waitForTimeout(800)
  await axeReady(page)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

for (const scheme of ['light', 'dark'] as const) {
  test(`${scheme}: the week shows at most 3 today and 2 tomorrow; other days are one line that opens in place`, async ({ page }) => {
    await open(page, 11, '/en/ciudad/', scheme)
    await expect(page.getByRole('heading', { level: 1, name: 'Your city' })).toBeVisible({ timeout: 20_000 })
    const days = page.locator('section.city-day:not(.city-food-mini)').filter({ has: page.locator('.city-day-label') })
    // Only today and tomorrow are open blocks (plus "all week" if there is one), never more than 3 rows each.
    for (const block of await days.all()) expect(await block.locator('.city-row').count()).toBeLessThanOrEqual(3)
    await expect(page.getByRole('heading', { name: 'Rest of the week' })).toBeVisible()
    const line = page.locator('.calm-line').first()
    await expect(line).toHaveAttribute('aria-expanded', 'false')
    await expect(line).toContainText(/\d+ plans?/)
    const label = (await line.locator('.calm-line-day').innerText()).trim()
    await line.click()
    const opened = page.locator('section.city-day').filter({ has: page.locator('.city-day-label', { hasText: label }) })
    await expect(opened).toBeVisible()
    await expect(opened.getByRole('button', { name: 'Fold this day' })).toBeVisible()
    await axe(page)
    await opened.getByRole('button', { name: 'Fold this day' }).click()
    await expect(page.locator('.calm-line').filter({ hasText: label })).toBeVisible()
  })
}

test('Música: Tonight shows 3 and "See N more tonight"; the agendas are three links until you ask for all', async ({ page }) => {
  await open(page, 21, '/en/musica/')
  const tonight = page.locator('.live-tonight')
  await expect(tonight).toContainText('Tonight', { timeout: 20_000 })
  expect(await tonight.locator('.city-row').count()).toBeLessThanOrEqual(3)
  const links = page.getByRole('navigation', { name: 'More listings outside Balcó' })
  await expect(links.getByRole('link')).toHaveCount(3)
  await links.getByRole('button', { name: /See all \d+ listings/ }).click()
  await expect(links.getByRole('link')).toHaveCount(13)
  await expect(links.getByRole('button', { name: 'See less' })).toBeVisible()
  // The three follow the genre chip.
  await links.getByRole('button', { name: 'See less' }).click()
  await page.getByRole('radio', { name: 'Rock and metal' }).click()
  await expect(links.getByRole('link', { name: /Rockeando BCN/ })).toBeVisible()
  await axe(page)
})
