import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, seedReturningUser, settled } from './fixtures'

/** v0.69 — «Tu viaje»: Edinburgh's one-time trip plan, an extra word under the balcony only while the trip lasts. */
const london = (y: number, mo: number, d: number, h: number) => Date.UTC(y, mo - 1, d, h, 0)
const SHOTS = process.env.SHOTS

async function open(page: Page, when: number, path: string, scheme: 'light' | 'dark' = 'light') {
  await page.emulateMedia({ colorScheme: scheme })
  await page.clock.setFixedTime(new Date(when))
  await mockNetwork(page, when)
  await seedReturningUser(page, pkg.version, { city: 'edinburgh', homeCity: 'barcelona' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(when).toDateString())
  await page.goto(path)
}

for (const scheme of ['light', 'dark'] as const)
  test(`${scheme}: Your trip shows the days, the big night, places to keep and saves a stop`, async ({ page }) => {
    await open(page, london(2026, 12, 29, 9), '/en/viaje/', scheme)
    await expect(page.getByRole('heading', { level: 2, name: 'Castle, Old Town and torches' })).toBeVisible({ timeout: 20_000 })
    // The 28th has passed: it's gone; the 29th is first.
    await expect(page.getByRole('heading', { name: 'Arrival, Old Town and Christmas' })).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'New Year’s Eve: pick one' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Places to keep' })).toBeVisible()
    await expect(page.locator('.tabs, [role=tablist], nav').getByText('Your trip').first()).toBeVisible()
    const torch = page.locator('.plan-row', { hasText: 'Torchlight Procession' })
    await expect(torch).toContainText('18:30')
    await torch.getByRole('button').click()
    await expect(torch.getByRole('button')).toHaveAttribute('aria-pressed', 'true')
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(wide).toBeLessThanOrEqual(0)
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/trip-${scheme}.png`, fullPage: true })
    await page.locator('.toast-host .toast').waitFor({ state: 'detached', timeout: 6000 }).catch(() => undefined)
    await settled(page)
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
  })

test('the word is gone after the trip and in Barcelona', async ({ page }) => {
  await open(page, london(2027, 1, 1, 12), '/en/ciudad/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText('Your trip')).toHaveCount(0)
})
