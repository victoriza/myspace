import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { goInApp, mockNetwork, seedReturningUser, settled } from './fixtures'

/** v0.48 — news languages: Tú → Today → «News languages»; sources in a language that's off fold away in Sources. */
const when = Date.UTC(2026, 11, 16, 9, 0)
async function open(page: Page, path: string, extra: Record<string, unknown> = {}) {
  await page.clock.setFixedTime(new Date(when))
  await mockNetwork(page, when)
  await seedReturningUser(page, pkg.version, extra)
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(when).toDateString())
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(path)
}
async function axe(page: Page) {
  await settled(page)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}
const sw = (page: Page, name: string) => page.getByRole('switch', { name, exact: true })

test('News languages: turning English off leaves English news out of Today, pictures stay; one always stays on', async ({ page }) => {
  await open(page, '/tu/feed')
  await expect(page.getByRole('heading', { name: 'News languages' })).toBeVisible({ timeout: 20_000 })
  for (const l of ['Español', 'Català', 'English']) await expect(sw(page, l)).toHaveAttribute('aria-checked', 'true')
  await sw(page, 'English').click()
  await expect(sw(page, 'English')).toHaveAttribute('aria-checked', 'false')
  await expect(page.locator('.news-lang', { hasText: 'English' })).toContainText('pictures still show')
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('sf.settings.v1') || '{}').newsLangs?.join() === 'es,ca')
  await page.screenshot({ path: 'test-results/v048-langs.png', fullPage: false })
  await axe(page)

  // Today: no English news, the pictures still there.
  await goInApp(page, '/')
  await page.waitForFunction(() => {
    const items = (JSON.parse(localStorage.getItem('sf.today.v1') || '{}').items ?? []) as { sourceId: string }[]
    return items.length > 0 && !items.some((i) => i.sourceId === 'optimist-daily')
  }, undefined, { timeout: 20_000 })
  const today = await page.evaluate(() => JSON.parse(localStorage.getItem('sf.today.v1') || '{}').items as { sourceId: string; type: string }[])
  expect(today.some((i) => i.type === 'picture')).toBe(true)
  await expect(page.getByText('Positive News')).toHaveCount(0)

  // At least one language stays on.
  await goInApp(page, '/tu/feed')
  await sw(page, 'Español').click()
  await expect(sw(page, 'Español')).toHaveAttribute('aria-checked', 'false')
  await sw(page, 'Català').click()
  await expect(sw(page, 'Català')).toHaveAttribute('aria-checked', 'true')
})

test('Sources: each one shows its language; those in a language that is off fold into «In other languages»', async ({ page }) => {
  await open(page, '/tu/fuentes', { newsLangs: ['es', 'ca'] })
  const fold = page.getByRole('button', { name: /In other languages · \d+/ })
  await expect(fold).toBeVisible({ timeout: 20_000 })
  await expect(fold).toContainText('English')
  await expect(fold).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('.source-row', { hasText: 'Reasons to be Cheerful' })).toHaveCount(0)
  await expect(page.locator('.lang-tag', { hasText: 'ES' }).first()).toBeVisible()
  await fold.click()
  await expect(fold).toHaveAttribute('aria-expanded', 'true')
  const row = page.locator('.source-row', { hasText: 'Reasons to be Cheerful' })
  await expect(row).toBeVisible()
  await expect(row.locator('.lang-tag')).toHaveText('EN')
  await page.screenshot({ path: 'test-results/v048-sources.png', fullPage: true })
  await axe(page)
})
