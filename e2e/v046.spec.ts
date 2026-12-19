import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, seedReturningUser, settled } from './fixtures'

/** v0.46 — sharing a Ciudad plan: the header's share icon, links that open the right page for anyone, gone pages, fixed places' own pages. */
const madrid = (y: number, mo: number, d: number, h: number) => Date.UTC(y, mo - 1, d, h - 1, 0)
async function open(page: Page, path: string, { visitor = false, scheme = 'light' as 'light' | 'dark' } = {}) {
  const when = madrid(2026, 12, 16, 12)
  await page.emulateMedia({ colorScheme: scheme })
  await page.clock.setFixedTime(new Date(when))
  await mockNetwork(page, when)
  if (!visitor) await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.addInitScript((d) => {
    localStorage.setItem('sf.morning.v1', d)
    ;(window as unknown as { __shared: unknown[] }).__shared = []
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (x: unknown) => void (window as unknown as { __shared: unknown[] }).__shared.push(x) })
  }, new Date(when).toDateString())
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(path)
}
async function axe(page: Page) {
  await page.locator('.toast-host .toast').waitFor({ state: 'detached', timeout: 6000 }).catch(() => undefined)
  await settled(page)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}
const shared = (page: Page) => page.evaluate(() => (window as unknown as { __shared: { title: string; text: string; url: string }[] }).__shared)

for (const scheme of ['light', 'dark'] as const)
  test(`${scheme}: a show page shares what, where and when, with its link`, async ({ page }) => {
    await open(page, '/en/escena/', { scheme })
    const link = page.locator('.pane:not(.pane-away) main .big-card a[href^="/escena/"]').first()
    await expect(link).toBeVisible({ timeout: 20_000 })
    const href = (await link.getAttribute('href'))!
    await link.click()
    const share = page.locator('header').getByRole('button', { name: 'Share' })
    await expect(share).toBeVisible()
    await share.click()
    const [s] = await shared(page)
    expect(s.url).toBe(`https://www.balco.app${href}`)
    expect(s.text).toMatch(/^«.+» · .+ · \w{3} \d+, \d\d:\d\d$/)
    await axe(page)
  })

test('the film, room, restaurant, bar and book pages can be shared too', async ({ page }) => {
  await open(page, '/en/cine/')
  const film = page.locator('.pane:not(.pane-away) main .cinema a[href^="/cine/"]').first()
  await film.click({ timeout: 20_000 })
  await page.locator('header').getByRole('button', { name: 'Share' }).click()
  expect((await shared(page))[0].url).toMatch(/^https:\/\/www\.balco\.app\/cine\/.+/)
  await page.goto('/musica/sala/harlem')
  await page.locator('header').getByRole('button', { name: 'Share' }).click({ timeout: 20_000 })
  for (const path of ['/comer-y-beber/bar/bodega-jane', '/comer-y-beber/gresca', '/libros/gr-yesteryear']) {
    await page.goto(path)
    await page.locator('header').getByRole('button', { name: 'Share' }).click({ timeout: 20_000 })
  }
  const all = await page.evaluate(() => (window as unknown as { __shared: { text: string; url: string }[] }).__shared)
  expect(all.at(-1)?.url).toBe('https://www.balco.app/libros/gr-yesteryear')
  expect(all.at(-1)?.text).toBe('«Yesteryear» · Caro Claire Burke')
})

test('someone without Balcó opens a shared link and gets that page, with «Make it yours»', async ({ page }) => {
  for (const [path, heading] of [['/musica/sala/harlem', /Harlem/], ['/comer-y-beber/bar/bodega-jane', 'Bodega Jané'], ['/libros/gr-yesteryear', 'Yesteryear']] as const) {
    await open(page, path, { visitor: true })
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible({ timeout: 20_000 })
    await expect(page.locator('.visitor-nav')).toBeVisible()
    // The app itself, not the page's text for search engines.
    await expect(page.locator('#prerender')).toHaveCount(0)
    await expect(page.locator('.pane:not(.pane-away) h1', { hasText: heading })).toBeVisible()
  }
  await axe(page)
})

test('a link to something gone says so and offers its section', async ({ page }) => {
  await open(page, '/en/escena/nope', { visitor: true })
  const gone = page.locator('.gone')
  await expect(gone).toBeVisible({ timeout: 20_000 })
  await gone.getByRole('link').click()
  await expect(page).toHaveURL(/\/escena\/$/)
})

test('a fixed place’s own page carries its name for link previews', async ({ request }) => {
  const html = await (await request.get('/comer-y-beber/bar/bodega-jane/')).text()
  expect(html).toContain('<meta property="og:title" content="Bodega Jané" />')
  expect(html).toContain('/og/comer.png')
  const map = await (await request.get('/sitemap.xml')).text()
  expect(map).toContain('<loc>https://www.balco.app/libros/gr-yesteryear</loc>')
})
