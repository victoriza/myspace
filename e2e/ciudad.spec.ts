import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { revealRow, mockNetwork, seedReturningUser, morningSeen, settled, still } from './fixtures'

/**
 * v0.15 — Ciudad: with Barcelona picked, a "City" tab shows the week (films at Phenomena and Glòries,
 * concerts, the city's agenda, two places to eat) and the weekend plan you build by saving things.
 */

/** Sunday 6 December 2026 at h:00 in Madrid (UTC+1). */
const at = (h: number) => Date.UTC(2026, 11, 6, h - 1, 0)

async function open(page: Page, h: number, scheme: 'light' | 'dark', path = '/en/ciudad/', settings: Record<string, unknown> = {}) {
  await still(page)
  await page.emulateMedia({ colorScheme: scheme })
  await page.clock.setFixedTime(new Date(at(h)))
  await mockNetwork(page, at(h))
  await seedReturningUser(page, pkg.version, { city: 'barcelona', ...settings })
  await morningSeen(page)
  await page.goto(path)
}

async function axe(page: Page) {
  // v0.43: saving shows a short sign; check the page once it has gone (it fades in and out).
  await page.locator('.toast-host .toast').waitFor({ state: 'detached', timeout: 6000 }).catch(() => undefined)
  await settled(page)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

test('the City tab is only there with a city that has one', async ({ page }) => {
  await open(page, 11, 'light', '/en/', { city: 'madrid' })
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('button')).toHaveCount(2) // Feed · You
})

for (const scheme of ['light', 'dark'] as const) {
  for (const h of [11, 21]) {
    test(`${scheme} mode at ${h}:00: week, cinema, music, food and the weekend plan`, async ({ page }) => {
      await open(page, h, scheme)
      await expect(page.getByRole('heading', { level: 1, name: 'Your city' })).toBeVisible({ timeout: 20_000 })
      await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'City' })).toHaveAttribute('aria-current', 'page')
      // Week: highlights (the one-off 70 mm print), today's films and concerts, the week's 2 places to eat (+1 every other week).
      await expect(page.locator('.city-pick').first()).toContainText('La Odisea')
      // v0.51: from 17:00 the evening's plans sit in «Tonight», at the top.
      if (h < 17) await expect(page.locator('.city-day').filter({ hasText: 'Today' }).first()).toContainText('Dune: Parte dos')
      else await expect(page.locator('.week-tonight .city-row').first()).toBeVisible()
      await expect(page.locator('.city-food-mini .city-row').first()).toBeVisible()
      expect(await page.locator('.city-food-mini .city-row').count()).toBeLessThanOrEqual(3)
      await expect(page.getByRole('radio', { name: 'For two' })).toHaveCount(0) // "plans for" lives in Personalizar
      await expect(page.locator('.city-end')).toBeVisible()
      await axe(page)

      // Cinema: both cinemas, synopses, tap a time to save it.
      await page.getByRole('navigation', { name: 'Kind of plan' }).getByRole('link', { name: 'Cinema' }).click()
      await expect(page.getByRole('heading', { level: 1, name: 'Cinema' })).toBeVisible()
      await expect(page.locator('.city-cinema')).toHaveCount(2)
      await expect(page.locator('.city-cinema').first()).toContainText('La vida de Brian')
      await expect(page.locator('.city-cinema').last()).toContainText('Club Kid')
      await page.locator('.city-cinema').last().getByRole('button', { name: '18:40' }).click()
      await expect(page.locator('.city-cinema').last().getByRole('button', { name: '18:40' })).toHaveAttribute('aria-pressed', 'true')
      await axe(page)

      // Music: free filter. (v0.43: section pages don't repeat the City chips — back to the week first.)
      await page.locator('header').getByRole('button').first().click()
      await page.getByRole('navigation', { name: 'Kind of plan' }).getByRole('link', { name: 'Music' }).click()
      await expect(page.getByRole('heading', { level: 1, name: 'Live music' })).toBeVisible()
      // v0.43.1: every concert by default; "Small room" is a choice.
      await expect(page.getByRole('button', { name: 'Small room', exact: true })).toHaveAttribute('aria-pressed', 'false')
      await expect(await revealRow(page, 'Love of Lesbian')).toHaveCount(1)
      await page.getByRole('button', { name: 'Free', exact: true }).click()
      await expect(await revealRow(page, 'Xiula')).toHaveCount(1)
      await expect(page.locator('.city-row').filter({ hasText: 'Love of Lesbian' })).toHaveCount(0)
      await axe(page)

      // Food: two a week, never more than three. (v0.20: Música has no kind chips, as designed — back to the week first.)
      await page.locator('header').getByRole('button').first().click()
      await page.getByRole('navigation', { name: 'Kind of plan' }).getByRole('link', { name: 'Food' }).click()
      await expect(page.locator('.city-food').first()).toBeVisible()
      expect(await page.locator('.city-food').count()).toBeLessThanOrEqual(3)
      await axe(page)
    })
  }
}

test('saved things make the weekend plan; "for two" changes the words', async ({ page }) => {
  await open(page, 11, 'light', '/en/ciudad/', { cityCompany: 'pair' })
  await expect(page.getByRole('heading', { level: 1, name: 'Your city' })).toBeVisible({ timeout: 20_000 })
  await revealRow(page, 'Love of Lesbian')
  await page.getByRole('button', { name: 'Save “Love of Lesbian” to the plan' }).click()
  await page.getByRole('link', { name: 'Our plan' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Our plan' })).toBeVisible()
  await expect(page.locator('.city-day').first()).toContainText('Love of Lesbian')
  await expect(page.getByRole('button', { name: 'Share' })).toBeVisible()
  await axe(page)
  // Unsave: the plan is empty again.
  await page.getByRole('button', { name: 'Remove “Love of Lesbian” from the plan' }).first().click()
  await expect(page.locator('.city-empty')).toBeVisible()
})

test('the week ends with quiet links to more plans outside Balcó', async ({ page }) => {
  await open(page, 11, 'light')
  const out = page.getByRole('navigation', { name: 'More plans outside Balcó' })
  await expect(out).toBeVisible({ timeout: 20_000 })
  await expect(out.getByRole('link', { name: /Concerts · Songkick/ })).toHaveAttribute('href', /songkick\.com/)
})
