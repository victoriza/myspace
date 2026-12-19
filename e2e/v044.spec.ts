import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, seedReturningUser, settled } from './fixtures'

/** v0.44 — «This weekend» in Ciudad: Friday evening, Saturday and Sunday, a few plans each, where a family plans. */
const madrid = (y: number, mo: number, d: number, h: number) => Date.UTC(y, mo - 1, d, h - 1, 0)
async function open(page: Page, when: number, path = '/en/ciudad/', width = 390) {
  await page.clock.setFixedTime(new Date(when))
  await mockNetwork(page, when)
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(when).toDateString())
  await page.setViewportSize({ width, height: 844 })
  await page.goto(path)
}
async function axe(page: Page) {
  await page.locator('.toast-host .toast').waitFor({ state: 'detached', timeout: 6000 }).catch(() => undefined)
  await settled(page)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

for (const scheme of ['light', 'dark'] as const)
  test(`${scheme}: on a Wednesday, the week shows Friday evening, Saturday and Sunday, up to three plans each`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await open(page, madrid(2026, 12, 16, 12))
    const finde = page.locator('.day', { has: page.locator('h2', { hasText: /^(Friday|Saturday|Sunday)/ }) })
    await expect(finde).toHaveCount(3, { timeout: 20_000 })
    await expect(finde.locator('h2')).toHaveText(['Friday 18, evening', 'Saturday 19', 'Sunday 20'])
    // At most three a day before "See more".
    for (const day of await finde.all()) expect(await day.locator('.plan-row').count()).toBeLessThanOrEqual(3)
    // Friday shows the evening only.
    for (const when of await finde.first().locator('.plan-row .tile').allTextContents()) if (when) expect(when >= '17:00').toBe(true)
    // The other days wait as one line each, without the weekend.
    await expect(page.locator('.day-line .sr-only').filter({ hasText: /^(Friday 18|Saturday 19|Sunday 20)/ })).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    await axe(page)
  })

test('saving a weekend plan keeps it in Your plan on its day', async ({ page }) => {
  await open(page, madrid(2026, 12, 16, 12))
  const row = page.locator('.day', { has: page.locator('h2', { hasText: 'Saturday 19' }) }).locator('.plan-row').first()
  await expect(row).toBeVisible({ timeout: 20_000 })
  const title = (await row.locator('.row-name').innerText()).trim()
  await row.locator('.save-btn').click()
  await page.locator('.toast.with-action').getByRole('button', { name: 'See' }).click()
  await expect(page.locator('.group', { hasText: 'Saturday 19' })).toContainText(title)
  await expect(page.getByRole('heading', { name: 'Ideas for the weekend' })).toHaveCount(0)
})

test('Friday: Saturday and Sunday; Sunday: today only', async ({ page }) => {
  await open(page, madrid(2026, 12, 18, 12))
  const finde = page.locator('.day', { has: page.locator('h2', { hasText: /^(Friday|Saturday|Sunday)/ }) })
  await expect(finde.locator('h2')).toHaveText(['Friday, today', 'Saturday 19', 'Sunday 20'], { timeout: 20_000 })
  await page.clock.setFixedTime(new Date(madrid(2026, 12, 20, 12)))
  await page.reload()
  await expect(finde.locator('h2')).toHaveText(['Sunday, today'], { timeout: 20_000 })
})
