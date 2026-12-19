import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, seedReturningUser, settled } from './fixtures'

/** v0.45 — Libros: a Goodreads turn (hand-picked Choice Awards winners), a short synopsis, «See on Goodreads» on every book. */
const madrid = (y: number, mo: number, d: number, h: number) => Date.UTC(y, mo - 1, d, h - 1, 0)
async function open(page: Page, when: number, scheme: 'light' | 'dark' = 'light') {
  await page.emulateMedia({ colorScheme: scheme })
  await page.clock.setFixedTime(new Date(when))
  await mockNetwork(page, when)
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(when).toDateString())
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/en/libros/')
  const link = page.locator('.pane:not(.pane-away) main .group:has(#book-week) a').first()
  await expect(link).toBeVisible({ timeout: 20_000 })
  await link.click()
  await expect(page.locator('.detail-head')).toBeVisible()
}
async function axe(page: Page) {
  await settled(page)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

for (const scheme of ['light', 'dark'] as const)
  test(`${scheme}: Goodreads' week — readers' pick, the award and category, our synopsis, no shop to buy from`, async ({ page }) => {
    await open(page, madrid(2026, 12, 28, 12), scheme)
    const book = page.locator('.page-main')
    await expect(book.locator('.detail-head .row-meta')).toHaveText('Recommended by Goodreads readers')
    await expect(book).toContainText('Goodreads Choice Awards 2026')
    await expect(book).toContainText(/Winner/)
    await expect(book.locator('.synopsis')).toHaveText(/.{60,}/)
    await expect(book.getByRole('link', { name: /See on Goodreads/ })).toHaveAttribute('href', /^https:\/\/www\.goodreads\.com\/search\?q=/)
    await expect(book.getByRole('link', { name: /^Buy it/ })).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    await axe(page)
  })

test('a shop’s book gets «See on Goodreads» too', async ({ page }) => {
  await open(page, madrid(2026, 12, 8, 12))
  await expect(page.locator('.detail-head .row-meta')).toContainText('Gigamesh')
  await expect(page.getByRole('link', { name: /See on Goodreads/ })).toBeVisible()
})
