import { expect, test } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, morningSeen, seedReturningUser } from './fixtures'

/** v0.63 — a title with only a link is never a story: the phone reads the article's own page, or leaves it out. */
const now = Date.UTC(2026, 11, 22, 10)
const article = `<html><head><title>Gardens</title></head><body><article><h1>How a city grew its gardens</h1>${Array.from({ length: 8 }, (_, k) => `<p>${Array.from({ length: 60 }, (_, i) => `garden${k}x${i}`).join(' ')}.</p>`).join('')}</article></body></html>`

test('Hacker News: the readable link comes in as a full article; the link-only one stays out', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.clock.setFixedTime(new Date(now))
  await mockNetwork(page, now)
  await mockWeather(page, 'sunny', now)
  await page.route(/firebaseio\.com/, (r) => {
    const url = r.request().url()
    const cors = { 'access-control-allow-origin': '*' }
    if (url.includes('topstories')) return r.fulfill({ json: [1, 2], headers: cors })
    const id = Number(url.match(/item\/(\d+)/)?.[1])
    return r.fulfill({ headers: cors, json: { id, type: 'story', title: id === 1 ? 'How a city grew its gardens' : 'A link with nothing to read', url: `https://pages.test/${id}`, time: now / 1000 - 600 } })
  })
  await page.route('**/api/relay**', (r) => (new URL(r.request().url()).searchParams.get('url') === 'https://pages.test/1' ? r.fulfill({ status: 200, contentType: 'text/html', body: article }) : r.fallback()))
  await seedReturningUser(page, pkg.version, { enabledSources: ['hn', 'ethic'], topicsOff: [], minutesPerDay: 30, types: { news: true, newsletter: true, tech: true, picture: true, video: true } })
  await morningSeen(page)
  await page.goto('/en/')
  await expect(page.locator('.pane .feed-list .list-row, .pane .feed-list .big-card').first()).toBeVisible({ timeout: 20_000 })
  const today = await page.evaluate(() => JSON.parse(localStorage.getItem('sf.today.v1')!))
  const ids = today.items.map((i: { id: string }) => i.id)
  expect(ids).toContain('hn::1')
  expect(ids).not.toContain('hn::2')
  const read = today.items.find((i: { id: string }) => i.id === 'hn::1')
  expect(read.words).toBeGreaterThan(400)
  await page.locator('.pane .list-row', { hasText: 'How a city grew its gardens' }).click()
  await expect(page.locator('.item-layer .reader-content')).toContainText('garden0x0')
  await expect(page.locator('.item-layer')).not.toContainText('pages.test/1')
})
