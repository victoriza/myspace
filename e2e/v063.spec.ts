import { expect, test } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, morningSeen, seedReturningUser } from './fixtures'

/** v0.63 — a title with only a link is never a story: the phone reads the article's own page, or leaves it out. */
const now = Date.UTC(2026, 11, 22, 10)
const article = `<html><head><title>Gardens</title></head><body><article><h1>How a city grew its gardens</h1>${Array.from({ length: 8 }, (_, k) => `<p>${Array.from({ length: 60 }, (_, i) => `garden${k}x${i}`).join(' ')}.</p>`).join('')}</article></body></html>`

test('a teaser that links to a readable page comes in as a full article; one with nothing to read stays out', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.clock.setFixedTime(new Date(now))
  await mockNetwork(page, now)
  await mockWeather(page, 'sunny', now)
  const when = new Date(now - 600_000).toUTCString()
  const feed = `<?xml version="1.0"?><rss version="2.0"><channel><title>Garden Notes</title>${[1, 2].map((id) => `<item><title>${id === 1 ? 'How a city grew its gardens' : 'A link with nothing to read'}</title><link>https://pages.test/${id}</link><guid>https://pages.test/${id}</guid><pubDate>${when}</pubDate><description>A short note.</description></item>`).join('')}</channel></rss>`
  await page.route('**/api/relay**', (r) => {
    const url = new URL(r.request().url()).searchParams.get('url')
    if (url === 'https://teasers.test/feed') return r.fulfill({ status: 200, contentType: 'text/plain', body: feed })
    if (url === 'https://pages.test/1') return r.fulfill({ status: 200, contentType: 'text/html', body: article })
    return r.fallback()
  })
  const notes = { id: 'custom-notes', name: 'Garden Notes', lang: 'en', type: 'news', kind: 'rss', url: 'https://teasers.test/feed', topic: 'society', custom: true }
  await seedReturningUser(page, pkg.version, { customSources: [notes], enabledSources: ['custom-notes', 'ethic'], topicsOff: [], minutesPerDay: 30, types: { news: true, newsletter: true, tech: true, picture: true, video: true } })
  await morningSeen(page)
  await page.goto('/en/')
  await expect(page.locator('.pane .feed-list .list-row, .pane .feed-list .big-card').first()).toBeVisible({ timeout: 20_000 })
  const today = await page.evaluate(() => JSON.parse(localStorage.getItem('sf.today.v1')!))
  const titles = today.items.map((i: { title: string }) => i.title)
  expect(titles).toContain('How a city grew its gardens')
  expect(titles).not.toContain('A link with nothing to read')
  const read = today.items.find((i: { title: string }) => i.title === 'How a city grew its gardens')
  expect(read.words).toBeGreaterThan(400)
  await page.locator('.pane .list-row', { hasText: 'How a city grew its gardens' }).click()
  await expect(page.locator('.item-layer .reader-content')).toContainText('garden0x0')
  await expect(page.locator('.item-layer')).not.toContainText('pages.test/1')
})
