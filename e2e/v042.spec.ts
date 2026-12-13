import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, seedReturningUser } from './fixtures'

/** v0.42 — "Cómo funciona Balcó": when things appear and change, how sources are chosen and tried. */
test('Tú → How Balcó works: the rhythm with your own hour and minutes, then the rules', async ({ page }) => {
  const now = Date.UTC(2026, 11, 12, 11, 0)
  await page.clock.setFixedTime(new Date(now))
  await mockNetwork(page, now)
  await seedReturningUser(page, pkg.version, { city: 'barcelona', minutesPerDay: 30, openHour: 8 })
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/tu')
  await page.getByRole('button', { name: /How Balcó works/ }).click({ timeout: 20_000 })
  await expect(page).toHaveURL(/\/como-funciona$/)
  await expect(page.getByRole('heading', { level: 1, name: 'How Balcó works' })).toBeVisible()
  for (const h of ['Your feed, every day', 'City, every week', 'How we choose sources', 'How we try them', 'Where the plans come from', 'Your data'])
    await expect(page.getByRole('heading', { level: 2, name: h })).toBeVisible()
  await expect(page.getByText('Every morning at 8 a new one is ready: about 30 minutes')).toBeVisible()
  await expect(page.getByText('Every Monday at 8:')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
})
