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
  test(`${scheme}: on a Wednesday, «This weekend» sits under Don’t miss with Friday evening, Saturday and Sunday`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await open(page, madrid(2026, 12, 16, 12))
    const finde = page.locator('.city-finde')
    await expect(finde.getByRole('heading', { name: 'This weekend', level: 2 })).toBeVisible({ timeout: 20_000 })
    const labels = await finde.locator('.city-day-label').allTextContents()
    expect(labels.map((l) => l.replace(/\d+°.*$/, '').trim())).toEqual(['18 Friday, evening', '19 Saturday', '20 Sunday'])
    // At most three a day before "See more".
    for (const day of await finde.locator('.city-day').all()) expect(await day.locator('.city-row').count()).toBeLessThanOrEqual(3)
    // Friday shows the evening only.
    for (const when of await finde.locator('.city-day').first().locator('.city-row-when').allTextContents()) if (when) expect(when >= '17:00').toBe(true)
    // It comes after «Don’t miss» and before «Day by day», which no longer repeats the weekend.
    const top = async (name: string) => page.getByRole('heading', { name, level: 2 }).evaluate((h) => h.getBoundingClientRect().top)
    expect(await top('This weekend')).toBeLessThan(await top('Day by day'))
    await expect(page.locator('.calm-line-day, .city-main > .city-stack > .city-day .city-day-label').filter({ hasText: /^(18|19|20) / })).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    await axe(page)
  })

test('saving a weekend plan keeps it in Your plan on its day', async ({ page }) => {
  await open(page, madrid(2026, 12, 16, 12))
  const row = page.locator('.city-finde .city-day').nth(1).locator('.city-row').first()
  await expect(row).toBeVisible({ timeout: 20_000 })
  const title = (await row.locator('.city-row-title').innerText()).trim()
  await row.locator('.city-save').click()
  await page.locator('.toast.with-action').getByRole('button', { name: 'See' }).click()
  await expect(page.locator('.city-day', { hasText: '19 Saturday' })).toContainText(title)
  await expect(page.getByRole('heading', { name: 'Ideas for the weekend' })).toHaveCount(0)
})

test('Friday: Saturday and Sunday; Sunday: no «This weekend»', async ({ page }) => {
  await open(page, madrid(2026, 12, 18, 12))
  const finde = page.locator('.city-finde')
  await expect(finde).toBeVisible({ timeout: 20_000 })
  await expect(finde.locator('.city-day-label').first()).toContainText('19 Saturday')
  await expect(finde).not.toContainText('Friday')
  await page.clock.setFixedTime(new Date(madrid(2026, 12, 20, 12)))
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Day by day', level: 2 })).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.city-finde')).toHaveCount(0)
})
