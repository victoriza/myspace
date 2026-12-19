import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, seedReturningUser } from './fixtures'

/**
 * v0.39/v0.40 — one public page per part of Ciudad. Since v0.40 each is the app's own address: the built page carries
 * its title, canonical address, places and links (what Google reads), and someone using Balcó gets the app right there.
 */
for (const [path, h1, place] of [
  ['/escena/', 'Comedia, impro y teatro en salas pequeñas', 'Teatreneu'],
  ['/en/musica/', 'Live music in small venues', '23 Robadors'],
  ['/ca/comer-y-beber/', 'Una canya a prop, i on menjar', 'Bodega'],
  ['/cine/', 'Cine en Barcelona, día a día', 'Phenomena'],
  ['/en/libros/', 'A book a week', 'Gigamesh'],
  ['/ciudad/', 'Barcelona, esta semana, con calma', 'Escena'],
  ['/ca/expos/', 'Exposicions i fires', 'Fira de Barcelona'],
] as const)
  test(`${path} is served with its own title, text and links`, async ({ request }) => {
    const html = await (await request.get(path)).text()
    expect(html).toContain(`<h1>${h1}</h1>`)
    expect(html).toContain(place)
    expect(html).toContain(`<link rel="canonical" href="https://www.balco.app${path}" />`)
    expect(html).toContain('class="pre-nav"')
  })

test('the text pages read well on a phone (no app yet, as Google sees them)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.route(/\/assets\/.*\.js$/, (r) => r.abort())
  await page.goto('/escena/')
  await expect(page.getByRole('heading', { level: 1, name: 'Comedia, impro y teatro en salas pequeñas' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
})

test('someone using Balcó who opens /escena/ gets the app at Escena', async ({ page }) => {
  const now = Date.UTC(2026, 11, 12, 18, 0)
  await page.clock.setFixedTime(new Date(now))
  await mockNetwork(page, now)
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(now).toDateString())
  await page.goto('/en/escena/')
  await expect(page.locator('.page-main .plan-row.p-escena').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('#prerender')).toHaveCount(0)
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'City' })).toHaveAttribute('aria-current', 'page')
})

test('the landing page (as served, before the app starts) links to every Ciudad page', async ({ request }) => {
  const html = await (await request.get('/')).text()
  for (const p of ['/ciudad/', '/escena/', '/musica/', '/cine/', '/comer-y-beber/', '/libros/', '/expos/']) expect(html).toContain(`href="${p}"`)
})

test('the sitemap lists the 24 public pages, the fixed places (v0.46) and nothing from inside the app', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text()
  const locs = [...xml.matchAll(/<loc>https:\/\/www\.balco\.app([^<]*)<\/loc>/g)].map((m) => m[1])
  expect(locs.filter((l) => !/^\/(musica\/sala|comer-y-beber(\/bar)?|libros)\/[^/]+$/.test(l))).toHaveLength(24)
  expect(locs.length).toBeGreaterThan(70)
  expect(locs.filter((l) => /^\/(leer|tu|unirse|hecho|escena\/.|cine\/.)/.test(l))).toEqual([])
})

test('v0.40.1: someone new who finds /escena/ gets Escena right there, and one quiet way to start', async ({ page }) => {
  const now = Date.UTC(2026, 11, 12, 18, 0)
  await page.clock.setFixedTime(new Date(now))
  await mockNetwork(page, now)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/escena/')
  await expect(page.locator('.page-main .plan-row.p-escena').first()).toBeVisible({ timeout: 20_000 })
  await expect(page).toHaveURL(/\/escena\/$/)
  const bar = page.getByRole('navigation', { name: 'Balcó' })
  await expect(bar).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
  await bar.getByRole('button', { name: 'Make it yours' }).click()
  await expect(page.getByRole('dialog', { name: 'Make it yours' })).toBeVisible()
})

test('v0.41: someone new on the landing gets today’s Feed, and makes it theirs in one sheet', async ({ page }) => {
  const now = Date.UTC(2026, 11, 12, 11, 0)
  await page.clock.setFixedTime(new Date(now))
  await mockNetwork(page, now)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/en/')
  const bar = page.getByRole('navigation', { name: 'Balcó' })
  await expect(bar).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.feed-list .card').first()).toBeVisible({ timeout: 20_000 })
  await expect(page).toHaveURL(/:\d+\/en\/$/)
  await bar.getByRole('button', { name: 'Make it yours' }).click()
  const sheet = page.getByRole('dialog', { name: 'Make it yours' })
  await expect(sheet).toBeVisible()
  await expect(sheet.getByRole('radio', { name: 'Barcelona' })).toHaveAttribute('aria-checked', 'true')
  await expect(sheet.getByRole('button', { name: 'Science' })).toHaveAttribute('aria-pressed', 'true')
  await sheet.getByRole('button', { name: 'History' }).click()
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
  await sheet.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible({ timeout: 20_000 })
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('sf.settings.v1') ?? '{}'))
  expect(s.onboarded).toBe(true)
  expect(s.city).toBe('barcelona')
  expect(s.topicsOff).not.toContain('history')
})

test('v0.41.3: coming back to the app after 6 hours reads Ciudad’s week again (once)', async ({ page }) => {
  const now = Date.UTC(2026, 11, 12, 9, 0)
  await page.clock.setFixedTime(new Date(now))
  await mockNetwork(page, now)
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  let reads = 0
  page.on('request', (r) => {
    if (/phenomena/i.test(decodeURIComponent(r.url()))) reads++
  })
  await page.goto('/ciudad/')
  await expect.poll(() => reads, { timeout: 20_000 }).toBeGreaterThan(0)
  await page.waitForTimeout(1500)
  const first = reads
  const back = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await back()
  await page.waitForTimeout(1500)
  expect(reads).toBe(first) // still fresh: nothing read again
  await page.clock.setFixedTime(new Date(now + 7 * 3600_000))
  await back()
  await expect.poll(() => reads, { timeout: 20_000 }).toBeGreaterThan(first)
})
