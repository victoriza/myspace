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
      // From 17:00 the big card is tonight's plan and the rest of the evening follows.
      await expect(page.locator('.big-card')).toContainText(h === 11 ? 'La Odisea' : 'Tonight at 21:')
      await expect(page.locator('.day').first()).toContainText(h === 11 ? 'Dune: Parte dos' : 'Also tonight')
      expect(await page.locator('.group:has(#city-eat-read) .p-comer').count()).toBeLessThanOrEqual(3)
      await expect(page.locator('.group:has(#city-eat-read) .p-comer').first()).toBeVisible()
      await expect(page.getByRole('radio', { name: 'For two' })).toHaveCount(0) // "plans for" lives in Personalizar
      await expect(page.locator('.end-mark')).toBeVisible()
      await axe(page)

      // Cinema: both cinemas, a row a film; its bookmark saves the session shown.
      await page.getByRole('navigation', { name: 'Kind of plan' }).getByRole('link', { name: 'Cinema' }).click()
      await expect(page.getByRole('heading', { level: 1, name: 'Cinema' })).toBeVisible()
      await expect(page.locator('.cinema')).toHaveCount(2)
      await expect(page.locator('.cinema').first()).toContainText('La vida de Brian')
      await expect(page.locator('.cinema').last()).toContainText('Club Kid')
      await expect(page.locator('.cinema').last().locator('.plan-row', { hasText: 'Club Kid' })).toContainText(h === 11 ? '18:40' : '21:20')
      await page.getByRole('button', { name: 'Save “Club Kid” to the plan' }).click()
      await expect(page.getByRole('button', { name: 'Remove “Club Kid” from the plan' })).toHaveAttribute('aria-pressed', 'true')
      await axe(page)

      // Music: free filter. (v0.54: the sections stay under the balcony, one tap from each other.)
      await page.getByRole('navigation', { name: 'Kind of plan' }).getByRole('link', { name: 'Music' }).click()
      await expect(page.getByRole('heading', { level: 1, name: 'Live music' })).toBeVisible()
      // v0.43.1: every concert by default; "Small room" is a choice.
      await expect(page.getByRole('button', { name: 'Small room', exact: true })).toHaveAttribute('aria-pressed', 'false')
      await expect(await revealRow(page, 'Love of Lesbian')).toHaveCount(1)
      await page.getByRole('button', { name: 'Free', exact: true }).click()
      await expect(await revealRow(page, 'Xiula')).toHaveCount(1)
      await expect(page.locator('.plan-row').filter({ hasText: 'Love of Lesbian' })).toHaveCount(0)
      await axe(page)

      // Food: two a week, never more than three.
      await page.getByRole('navigation', { name: 'Kind of plan' }).getByRole('link', { name: 'Food' }).click()
      await expect(page.locator('.group:has(#food-week) .plan-row').first()).toBeVisible()
      expect(await page.locator('.group:has(#food-week) .plan-row').count()).toBeLessThanOrEqual(3)
      await axe(page)
    })
  }
}

test('saved things make the weekend plan; "for two" changes the words', async ({ page }) => {
  await open(page, 11, 'light', '/en/ciudad/', { cityCompany: 'pair' })
  await expect(page.getByRole('heading', { level: 1, name: 'Your city' })).toBeVisible({ timeout: 20_000 })
  await revealRow(page, 'Love of Lesbian')
  await page.getByRole('button', { name: 'Save “Love of Lesbian” to the plan' }).click()
  await page.getByRole('link', { name: 'The plan' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Our plan' })).toBeVisible()
  await expect(page.locator('.group').first()).toContainText('Love of Lesbian')
  await expect(page.getByRole('button', { name: 'Share' })).toBeVisible()
  await axe(page)
  // Unsave: the plan is empty again.
  await page.getByRole('button', { name: 'Remove “Love of Lesbian” from the plan' }).first().click()
  await expect(page.locator('.page-empty')).toBeVisible()
})

test('the week ends with quiet links to more plans outside Balcó', async ({ page }) => {
  await open(page, 11, 'light')
  const out = page.getByRole('navigation', { name: 'More plans outside Balcó' })
  await expect(out).toBeVisible({ timeout: 20_000 })
  await expect(out.getByRole('link', { name: /Concerts\s*Songkick/ })).toHaveAttribute('href', /songkick\.com/)
})
