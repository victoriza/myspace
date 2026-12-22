import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, morningSeen, seedReturningUser } from './fixtures'

/** v0.60 — the library: fills the time the new stories leave; when it can't be read, nothing shows but its source line. */
const now = Date.UTC(2026, 11, 22, 10)
const DAY = 24 * 3600e3
const text = '<p>' + Array.from({ length: 700 }, (_, i) => 'word' + i).join(' ') + '</p>'
const story = (id: string, sourceId: string, sourceName: string, daysAgo: number) => ({ id, sourceId, sourceName, type: 'news', title: `Library story ${id}`, link: `https://x.test/${id}`, date: now - daysAgo * DAY, summary: 'A calm piece that lasts.', content: text })

const KEY = 'family-key-for-tests-0123'

async function open(page: Page, library?: object, home = true) {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.clock.setFixedTime(new Date(now))
  await mockNetwork(page, now)
  await mockWeather(page, 'sunny', now)
  if (library) await page.route('**/api/library', (r) => (r.request().headers()['x-balco-key'] === KEY ? r.fulfill({ json: library }) : r.fulfill({ status: 404, body: '{}' })))
  if (home) await page.addInitScript((k) => localStorage.setItem('sf.home.v1', k), KEY)
  await seedReturningUser(page, pkg.version, { city: 'barcelona', minutesPerDay: 30 })
  await morningSeen(page)
  await page.goto('/en/')
  await expect(page.locator('.pane .feed-list .list-row').first()).toBeVisible({ timeout: 20_000 })
}

test('library stories fill the day after the new ones; a switched-off source stays out; old ones say their month', async ({ page }) => {
  await open(page, { version: 1, builtAt: now, items: [story('pn-1', 'positive-news', 'Positive News', 20), story('dez-1', 'dezeen', 'Dezeen', 2), { id: 'bad' }] })
  const today = await page.evaluate(() => JSON.parse(localStorage.getItem('sf.today.v1')!).items as { id: string; library?: boolean }[])
  const lib = today.filter((i) => i.library).map((i) => i.id)
  expect(lib).toEqual(['pn-1']) // Dezeen isn't switched on; the broken entry is dropped
  expect(today.findIndex((i) => i.library)).toBeGreaterThan(0)
  await expect(page.locator('.pane .list-row', { hasText: 'Library story pn-1' })).toContainText('Positive News, December')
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

test('without the family key there is no library: not asked for, not listed; the home link brings it', async ({ page }) => {
  let asked = 0
  page.on('request', (r) => r.url().includes('/api/library') && asked++)
  await open(page, { version: 1, builtAt: now, items: [story('pn-1', 'positive-news', 'Positive News', 20)] }, false)
  expect(asked).toBe(0)
  const today = await page.evaluate(() => JSON.parse(localStorage.getItem('sf.today.v1')!).items as { library?: boolean }[])
  expect(today.some((i) => i.library)).toBe(false)
  await page.goto('/tu/fuentes')
  await expect(page.locator('.source-row').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.source-row', { hasText: 'Biblioteca' })).toHaveCount(0)
  // The home link: the key stays on the phone and the day is made again with the library.
  await page.goto(`/unirse/casa/${KEY}`)
  await expect(page.locator('.toast')).toBeVisible({ timeout: 20_000 })
  expect(await page.evaluate(() => localStorage.getItem('sf.home.v1'))).toBe(KEY)
  await expect.poll(async () => page.evaluate(() => (JSON.parse(localStorage.getItem('sf.today.v1')!).items as { library?: boolean }[]).some((i) => i.library)), { timeout: 20_000 }).toBe(true)
})

test('v0.61: one story a day from the library, in its own place at the end of Avui', async ({ page }) => {
  const tale = { ...story('story:es:El rubí', 'story-es', 'Rubén Darío', 3), title: 'El rubí', story: true }
  const other = { ...story('story:ca:El pati blau', 'story-ca', 'Santiago Rusiñol', 3), title: 'El pati blau', story: true }
  await page.addInitScript(() => {
    const s = JSON.parse(localStorage.getItem('sf.settings.v1') || '{}')
    localStorage.setItem('sf.settings.v1', JSON.stringify({ ...s, newsLangs: ['es', 'en'] }))
  })
  await open(page, { version: 1, builtAt: now, items: [tale, other] })
  const group = page.locator('section[aria-labelledby="feed-story"]')
  await expect(group).toBeVisible()
  await expect(group.locator('.list-row')).toHaveCount(1)
  await expect(group).toContainText('El rubí') // Catalan is off: the Catalan story isn't offered
  await expect(group).toContainText('Rubén Darío')
  const today = await page.evaluate(() => JSON.parse(localStorage.getItem('sf.today.v1')!))
  expect(today.items.some((i: { story?: boolean }) => i.story)).toBe(false) // not part of the day's minutes
  await group.locator('.list-row').first().click()
  await expect(page.locator('.item-layer h1')).toContainText('El rubí')
})
