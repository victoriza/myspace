import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, morningSeen, seedReturningUser, still, weatherIn } from './fixtures'

/** v0.52 — Hoy as a front page: picture, good news on the only tint, a story with its photo, the short ones together. */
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
  await page.locator('.story').nth(5).waitFor({ timeout: 20_000 })
  await weatherIn(page)
}

test('the page opens with the picture framed inside the margins, then the good news on the only tint, then the short ones together', async ({ page }) => {
  await open(page, 13)
  const first = page.locator('.story').first()
  await expect(first).toHaveClass(/picture-card is-lead/)
  const img = (await first.locator('.picture').boundingBox())!
  expect([Math.round(img.x), Math.round(img.width)]).toEqual([20, 350])
  await expect(page.locator('.story').nth(1)).toHaveClass(/is-good/)
  await expect(page.locator('.is-good')).toHaveCount(1)
  // The photo sits beside its story's title.
  const story = page.locator('.story.text-card:has(.story-photo)').first()
  const [title, photo] = [(await story.locator('.title').boundingBox())!, (await story.locator('.story-photo').boundingBox())!]
  expect(photo.x).toBeGreaterThanOrEqual(title.x + title.width)
  await expect(page.getByRole('heading', { name: 'In under a minute' })).toHaveCount(1)
  expect(await page.locator('.briefs .story').count()).toBeLessThanOrEqual(3)
})

test('reading a short story leaves the rest where it was, and «Next» follows the page', async ({ page }) => {
  await open(page, 13)
  const ids = () => page.locator('.story').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.item))
  const before = await ids()
  const read = await page.locator('.briefs .story').first().getAttribute('data-item')
  await page.locator('.briefs .story').first().click()
  const layer = page.locator('.item-layer')
  await expect(layer).toBeVisible()
  const nextTitle = await page.locator(`.story[data-item="${before[before.indexOf(read!) + 1]}"] .title`).textContent()
  await expect(layer.locator('.next-bar')).toContainText(nextTitle!)
  await page.goBack()
  await expect(layer).toHaveCount(0)
  await expect.poll(ids).toEqual(before.filter((i) => i !== read))
  await expect(page.locator('.is-good')).toHaveCount(1)
})

test('a photo that doesn’t load leaves no gap', async ({ page }) => {
  await open(page, 13, { images: false })
  const photo = page.locator('.story-photo').first()
  await page.locator('.story:has(.story-photo)').first().scrollIntoViewIfNeeded()
  await expect(photo).toBeHidden()
})

for (const [h, width, dark] of [[8, 360, false], [13, 390, false], [18, 412, false], [22, 390, false], [13, 390, true]] as const)
  test(`good contrast and nothing too wide at ${h}:00, ${width} px${dark ? ', dark' : ''}`, async ({ page }) => {
    await open(page, h, { width, dark })
    await page.locator('.story').first().click()
    await page.goBack()
    await expect(page.locator('.item-layer')).toHaveCount(0)
    await page.locator('.seen-toggle').click()
    expect(await page.locator('.stack :is(.title, .card-top, .seen-row)').evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().right > innerWidth).length)).toBe(0)
    const r = await new AxeBuilder({ page }).include('.stack').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ') + ' ' + (n.any[0]?.message ?? '')).join(' | ')}`)).toEqual([])
  })

test('a visitor’s «Make it yours» is readable at night', async ({ page }) => {
  await open(page, 22)
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('sf.settings.v1')!)
    localStorage.setItem('sf.settings.v1', JSON.stringify({ ...s, onboarded: false }))
  })
  await page.addInitScript(() => {
    const s = JSON.parse(localStorage.getItem('sf.settings.v1') ?? '{}')
    localStorage.setItem('sf.settings.v1', JSON.stringify({ ...s, onboarded: false }))
  })
  await page.reload()
  await page.locator('.visitor-start').waitFor({ timeout: 20_000 })
  const r = await new AxeBuilder({ page }).include('.visitor-nav').withTags(['wcag2aa']).analyze()
  expect(r.violations.map((v) => v.id)).toEqual([])
})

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
