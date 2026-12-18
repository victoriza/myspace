import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, morningSeen, seedReturningUser, still, weatherIn } from './fixtures'

/** Hoy's page colour: cream or navy as the theme says, whatever the hour (kept from v0.52.1). */
const madrid = (h: number) => Date.UTC(2026, 11, 18, h - 1)
const WORDS = [140, 500, 60, 420, 60, 60] // how long each of a source's six stories is
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
async function open(page: Page, h: number, { width = 390, dark = false, images = true, look = 'sky' as 'sky' | 'light' | 'dark' } = {}) {
  const when = madrid(h)
  await still(page)
  if (dark) await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.setViewportSize({ width, height: 844 })
  await page.clock.setFixedTime(new Date(when))
  await mockNetwork(page, when)
  await mockWeather(page, 'clear', when)
  let n = 0
  await page.route('**/api/relay**', (route) => {
    const target = new URL(route.request().url()).searchParams.get('url') ?? ''
    if (!/rss|feed|xml|atom/i.test(target) || /youtube|barcelonasecreta/.test(target)) return route.fallback()
    const s = n++
    const items = WORDS.map((w, i) => `<item><title>Story ${i} from source ${s}</title><link>https://e.org/${s}/${i}</link><guid>${s}-${i}</guid><pubDate>${new Date(when - (i + 1) * 3_600_000 - s * 60_000).toUTCString()}</pubDate><description>${'calm '.repeat(w)}</description><enclosure url="https://img.test/${s}-${i}.png" type="image/png" length="1"/></item>`)
    return route.fulfill({ status: 200, contentType: 'text/plain', body: `<?xml version="1.0"?><rss version="2.0"><channel><title>S</title>${items.join('')}</channel></rss>` })
  })
  await page.route('https://img.test/**', (route) => (images ? route.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }) : route.fulfill({ status: 404, body: '' })))
  await seedReturningUser(page, pkg.version, { city: 'barcelona', ...(look === 'sky' ? {} : { appearance: look }) })
  await morningSeen(page)
  await page.goto('/en/')
  await page.locator('.sky-home .card').nth(5).waitFor({ timeout: 20_000 })
  await weatherIn(page)
}

/** v0.52.1 — the page is cream or navy, as the theme says (never the sky's in-between grey), whatever the hour. */
const CREAM = ['rgb(247, 243, 234)', 'rgb(248, 239, 230)', 'rgb(239, 235, 241)']
const NAVY = ['rgb(19, 26, 53)']
for (const look of ['sky', 'light', 'dark'] as const)
  for (const [h, m] of [[7, 30], [8, 0], [8, 20], [13, 0], [17, 10], [17, 30], [17, 45], [21, 30]] as const)
    test(`Look «${look}» at ${h}:${String(m).padStart(2, '0')}: the right page colour, readable, the same as City's`, async ({ page }) => {
      await open(page, h + m / 60, { look })
      const theme = await page.evaluate(() => document.documentElement.dataset.theme)
      if (look !== 'sky') expect(theme).toBe(look === 'dark' ? 'night' : 'day')
      else if (h === 13 || h === 21) expect(theme).toBe(h === 21 ? 'night' : 'day')
      const ground = (sel: string) => page.locator(sel).evaluate((e) => getComputedStyle(e).backgroundColor)
      expect(theme === 'night' ? NAVY : CREAM).toContain(await ground('.feed-main'))
      const r = await new AxeBuilder({ page }).include('.feed-main').withTags(['wcag2aa']).analyze()
      expect(r.violations.flatMap((v) => v.nodes.map((n) => n.target.join(' ') + ' ' + (n.any[0]?.message ?? '')))).toEqual([])
      const today = await ground('.feed-main')
      await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'City' }).click()
      await page.locator('.city-chips').waitFor({ timeout: 20_000 })
      expect(await ground('.city-chips')).toBe(today)
    })
