import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, seedReturningUser } from './fixtures'

/** v0.34.2 — pulling the Feed later in the day keeps the day's list; it only fills time the day hasn't used. */
const morning = Date.UTC(2026, 11, 11, 9, 0) // 10:00 in Madrid
test.use({ hasTouch: true, isMobile: true })

const fresh = (host: string, at: number) =>
  `<?xml version="1.0"?><rss version="2.0"><channel><title>${host}</title><language>en</language>${[1, 2, 3]
    .map((i) => `<item><title>Afternoon story ${i} · ${host.split('.')[0]}</title><link>https://example.org/pm/${host}/${i}</link><guid>pm-${host}-${i}</guid><pubDate>${new Date(at - i * 60_000).toUTCString()}</pubDate><description>Afternoon story ${i}. ${'A calm sentence about something that works. '.repeat(14)}</description></item>`)
    .join('')}</channel></rss>`

async function open(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.clock.setFixedTime(new Date(morning))
  await mockNetwork(page, morning)
  await mockWeather(page, 'sunny', morning)
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(morning).toDateString())
  await page.goto('/en/#/feed')
  await page.locator('.card').nth(2).waitFor({ timeout: 20_000 })
  await page.waitForTimeout(1500)
}
async function pull(page: Page) {
  await page.locator('.pane:not(.pane-away)').evaluate((el) => el.scrollTo(0, 0))
  const touch = (type: string, y: number) =>
    page.evaluate(([type, y]) => {
      const t = new Touch({ identifier: 1, target: document.body, clientX: 200, clientY: Number(y) })
      document.body.dispatchEvent(new TouchEvent(String(type), { touches: type === 'touchend' ? [] : [t], changedTouches: [t], bubbles: true }))
    }, [type, y])
  await touch('touchstart', 200)
  await touch('touchmove', 300)
  await touch('touchmove', 400)
  await touch('touchend', 400)
  await expect(page.locator('.sky-home')).not.toHaveClass(/tide-/, { timeout: 15_000 })
}
const dayIds = (page: Page) => page.evaluate(() => (JSON.parse(localStorage.getItem('sf.today.v1') ?? '{}').items ?? []).map((i: { id: string }) => i.id) as string[])

test('the afternoon pull keeps the day as it was: new stories wait for tomorrow', async ({ page }) => {
  await open(page)
  const before = await dayIds(page)
  expect(before.length).toBeGreaterThan(3)
  // Hours later, every source has new stories.
  const later = morning + 5 * 3_600_000
  await page.clock.setFixedTime(new Date(later))
  let refetched = 0
  await page.route('**/api/relay**', (route) => {
    const target = new URL(route.request().url()).searchParams.get('url') ?? ''
    if (/youtube\.com/.test(target)) return route.fallback()
    refetched++
    return route.fulfill({ status: 200, contentType: 'text/plain', body: fresh(new URL(target).hostname, later) })
  })
  await pull(page)
  expect(refetched).toBeGreaterThan(0)
  expect(await dayIds(page)).toEqual(before)
  await expect(page.getByText(/Afternoon story/)).toHaveCount(0)
})

test('a thin morning (sources failed) is filled up to the day\'s time by a later pull', async ({ page }) => {
  await page.route('**/api/relay**', (route) => {
    const target = new URL(route.request().url()).searchParams.get('url') ?? ''
    // Only the city's plans answer; every news source fails this morning.
    if (/opendata|phenomena|sensacine|beteve|gafas|secreta|gigamesh|lacentral|calendar\.google/.test(target)) return route.fallback()
    return route.fulfill({ status: 503, body: '' })
  })
  // Sources the phone reads directly (Wikipedia, Hacker News) fail too.
  await page.route(/wikipedia\.org|wikimedia\.org|firebaseio\.com|ycombinator\.com/, (route) => route.fulfill({ status: 503, body: '' }))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.clock.setFixedTime(new Date(morning))
  await mockWeather(page, 'sunny', morning)
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(morning).toDateString())
  await page.goto('/en/#/feed')
  await page.waitForTimeout(4000)
  const thin = (await dayIds(page)).length
  expect(thin).toBeLessThan(3)
  // Later the sources answer again.
  await page.unrouteAll({ behavior: 'ignoreErrors' })
  const later = morning + 2 * 3_600_000
  await page.clock.setFixedTime(new Date(later))
  await mockNetwork(page, later)
  await pull(page)
  await expect.poll(() => dayIds(page).then((ids) => ids.length)).toBeGreaterThan(thin + 2)
})
