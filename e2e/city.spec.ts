import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { measure } from './contrast'
import { mockNetwork, seedReturningUser } from './fixtures'

/**
 * v0.14 — Tu ciudad: picking Barcelona brings its local sources, the City tab (v0.15.1: plans live there, not in the Feed),
 * and a sky (and evening theme) that follows Barcelona's real sunset.
 */

/** 5 December 2026 at h:m in Madrid (UTC+1). */
const at = (h: number, m = 0) => Date.UTC(2026, 11, 5, h - 1, m)

async function open(page: Page, when: number, scheme: 'light' | 'dark', settings: Record<string, unknown> = {}) {
  await page.emulateMedia({ colorScheme: scheme })
  await page.clock.setFixedTime(new Date(when))
  await mockNetwork(page, when)
  await seedReturningUser(page, pkg.version, settings)
  await page.goto('/en/')
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
}

/** Pick Barcelona in You → Your city, then go back to the feed. */
async function pickBarcelona(page: Page) {
  await page.goto('/en/#/you/city')
  await page.getByRole('radio', { name: 'Barcelona' }).click()
  await expect(page.getByRole('switch', { name: 'Sources from Barcelona' })).toBeVisible()
  await page.getByRole('navigation').getByRole('link', { name: 'Feed' }).or(page.getByRole('navigation').getByRole('button', { name: 'Feed' })).first().click()
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  await page.waitForTimeout(800)
  await expect(page.locator('.preparing')).toHaveCount(0, { timeout: 15_000 }) // the calm "preparing" scene
  await page.waitForTimeout(600)
}

test('at 18:00 in December the sky follows Barcelona’s real sunset (17:23): evening theme', async ({ page }) => {
  await open(page, at(18), 'light')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'day') // the sky's own day: sunset ≈ 20:30
  await pickBarcelona(page)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
  await expect(page.locator('.greeting-place')).toContainText(/Barcelona · (15° · cloudy|the sun set at 17:2)/) // v0.31.1: with weather, the sun's time lives in tonight's sky
  // And before the app's code runs on the next visit (no bright flash).
  await page.reload()
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('night')
})

for (const scheme of ['light', 'dark'] as const) {
  for (const [h, label] of [[11, 'morning'], [18, 'after sunset']] as const) {
    test(`${scheme} mode, ${label}: Barcelona's local tags are readable, the Feed has no plans, City is a tab`, async ({ page }) => {
      await open(page, at(h), scheme)
      await pickBarcelona(page)
      await expect(page.locator('.angle-city').filter({ hasText: 'Barcelona' }).first()).toBeVisible()
      await expect(page.locator('.plans-card')).toHaveCount(0) // news here; plans in City
      await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'City' })).toBeVisible()

      // Text straight on the sky (the city line) by real pixels; the cards with axe.
      await page.evaluate(() => (document.querySelector('.pane:not(.pane-away)') ?? window).scrollTo(0, 0))
      const r = await measure(page.locator('.greeting-place'))
      expect(r.ratio, `greeting-place ${r.ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(r.needed)
      const results = await new AxeBuilder({ page }).include('.card').withTags(['wcag2a', 'wcag2aa']).analyze()
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
    })
  }

  test(`${scheme} mode: Your city and Your sky with a city pass axe`, async ({ page }) => {
    await open(page, at(11), scheme)
    await page.goto('/en/#/you/city')
    await page.getByRole('radio', { name: 'Another city…' }).click()
    await page.getByLabel('Pick your city').selectOption('madrid')
    await expect(page.getByText('No sources or plans for Madrid yet')).toBeVisible()
    await expect(page.getByRole('switch', { name: 'City tab' })).toHaveCount(0) // only cities with a City tab
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
    await page.goto('/en/#/you/sky')
    await expect(page.getByRole('switch', { name: 'Your real sky' })).toBeVisible()
    await page.waitForTimeout(800) // let the soft page fade-in finish
    const r2 = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    expect(r2.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
  })
}

test('You → Your city: the City tab switch and "Plans for"', async ({ page }) => {
  await open(page, at(11), 'light')
  await page.goto('/en/#/you/city')
  await page.getByRole('radio', { name: 'Barcelona' }).click()
  await page.getByRole('radio', { name: 'For two' }).click()
  await expect(page.getByRole('radio', { name: 'For two' })).toHaveAttribute('aria-checked', 'true')
  await page.waitForTimeout(800) // v0.18: let the segment's glide settle before checking contrast
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
  await page.getByRole('switch', { name: 'City tab' }).click()
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('button')).toHaveCount(2) // Feed · You
  await expect(page.getByRole('radio', { name: 'For two' })).toHaveCount(0)
})
