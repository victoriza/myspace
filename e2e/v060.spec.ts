import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, morningSeen, seedReturningUser } from './fixtures'

/** v0.60 — the library: fills the time the new stories leave; when it can't be read, nothing shows but its source line. */
const now = Date.UTC(2026, 11, 22, 10)
const DAY = 24 * 3600e3
const text = '<p>' + Array.from({ length: 700 }, (_, i) => 'word' + i).join(' ') + '</p>'
const story = (id: string, sourceId: string, sourceName: string, daysAgo: number) => ({ id, sourceId, sourceName, type: 'news', title: `Library story ${id}`, link: `https://x.test/${id}`, date: now - daysAgo * DAY, summary: 'A calm piece that lasts.', content: text })

async function open(page: Page, library?: object) {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.clock.setFixedTime(new Date(now))
  await mockNetwork(page, now)
  await mockWeather(page, 'sunny', now)
  if (library) await page.route('**/api/library', (r) => r.fulfill({ json: library }))
  await seedReturningUser(page, pkg.version, { city: 'barcelona', minutesPerDay: 30 })
  await morningSeen(page)
  await page.goto('/en/')
  await expect(page.locator('.pane .feed-list .list-row').first()).toBeVisible({ timeout: 20_000 })
}

test('library stories fill the day after the new ones; a switched-off source stays out; old ones say their month', async ({ page }) => {
  await open(page, { version: 1, builtAt: now, items: [story('nuvol-1', 'nuvol', 'Núvol', 20), story('dez-1', 'dezeen', 'Dezeen', 2), { id: 'bad' }] })
  const today = await page.evaluate(() => JSON.parse(localStorage.getItem('sf.today.v1')!).items as { id: string; library?: boolean }[])
  const lib = today.filter((i) => i.library).map((i) => i.id)
  expect(lib).toEqual(['nuvol-1']) // Dezeen isn't switched on; the broken entry is dropped
  expect(today.findIndex((i) => i.library)).toBeGreaterThan(0)
  await expect(page.locator('.pane .list-row', { hasText: 'Library story nuvol-1' })).toContainText('Núvol, December')
  // Kept on the phone for offline days.
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sf.library.v1')!).items.length)).toBe(2)
})

test('no library: the day is built as before, and Sources just says it isn’t answering', async ({ page }) => {
  await open(page)
  const today = await page.evaluate(() => JSON.parse(localStorage.getItem('sf.today.v1')!).items as { library?: boolean }[])
  expect(today.length).toBeGreaterThan(0)
  expect(today.some((i) => i.library)).toBe(false)
  await page.goto('/tu/fuentes')
  const row = page.locator('.source-row', { hasText: 'Biblioteca' })
  await expect(row).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('heading', { name: 'For any day' })).toBeVisible()
})
