import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { encodePayload } from '../src/lib/familyshare'
import { mockNetwork, mockWeather, seedReturningUser } from './fixtures'

/**
 * v0.17 — three tabs (Feed · City · You), links to share a plan or a whole setup with the family,
 * the weather on City's days, one line from City on "Done for today", and one moment per open.
 */

/** Sunday 6 December 2026 at h:m in Madrid (UTC+1). */
const at = (h: number, m = 0) => Date.UTC(2026, 11, 6, h - 1, m)

async function setup(page: Page, h: number, opts: { seed?: Record<string, unknown> | false; version?: string; morningSeen?: boolean } = {}) {
  await page.clock.setFixedTime(new Date(at(h)))
  await mockNetwork(page, at(h))
  await mockWeather(page, 'clear')
  if (opts.seed !== false) await seedReturningUser(page, opts.version ?? pkg.version, { city: 'barcelona', ...(opts.seed ?? {}) })
  if (opts.morningSeen !== false) await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(at(h)).toDateString())
}

async function axe(page: Page) {
  await page.waitForTimeout(800)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' })

test('three tabs: Feed · City · You, and You groups the settings', async ({ page }) => {
  await setup(page, 13)
  await page.goto('/en/')
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  await expect(nav(page).getByRole('button')).toHaveText(['Feed', 'City', 'You'])
  await nav(page).getByRole('button', { name: 'You' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'You' })).toBeVisible()
  for (const row of ['Your feed', 'Your city', 'Your sky', 'Pass your feed to someone at home', 'Why it exists']) await expect(page.getByRole('button', { name: new RegExp(row) })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'English' })).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('button', { name: /Your feed/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Your feed' })).toBeVisible()
  await expect(nav(page).getByRole('button', { name: 'You' })).toHaveAttribute('aria-current', 'page')
  // Old links still land somewhere sensible.
  await page.goto('/en/#/customize')
  await expect(page.getByRole('heading', { level: 1, name: 'Your feed' })).toBeVisible()
  await page.goto('/en/#/more')
  await expect(page.getByRole('heading', { level: 1, name: 'You' })).toBeVisible()
})

test('a plan link from someone at home: a new phone adds it, then starts the usual first run', async ({ page }) => {
  const code = await encodePayload({ city: 'barcelona', items: [{ id: 'film-x', kind: 'cine', title: 'Paris, Texas', place: 'Phenomena', placeId: 'phenomena', day: '2026-12-12', time: '20:00', url: 'https://phenomena-experience.com/' }] })
  await setup(page, 13, { seed: false })
  await page.goto(`/en/#/join/plan/${code}`)
  await expect(page.getByRole('heading', { level: 1, name: 'A plan for the weekend' })).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.city-row')).toContainText('Paris, Texas')
  await axe(page)
  await page.getByRole('button', { name: 'Add to my weekend' }).click()
  await expect(page).toHaveURL(/#\/why/)
  const saved = await page.evaluate(() => [JSON.parse(localStorage.getItem('sf.cityplan.v1') ?? 'null'), JSON.parse(localStorage.getItem('sf.settings.v1') ?? '{}').city])
  expect(saved[0].items[0].title).toBe('Paris, Texas')
  expect(saved[1]).toBe('barcelona')
})

test('a plan link on a phone already set up: it lands in City → Weekend, next to what was there', async ({ page }) => {
  const code = await encodePayload({ city: 'barcelona', items: [{ id: 'gig-y', kind: 'musica', title: 'Andrea Motis', place: 'Palau de la Música', day: '2026-12-12', time: '21:00' }] })
  await setup(page, 13)
  await page.addInitScript(() => {
    if (!localStorage.getItem('sf.cityplan.v1')) localStorage.setItem('sf.cityplan.v1', JSON.stringify({ city: 'barcelona', items: [{ id: 'mine', kind: 'expo', title: 'Mine', day: '2026-12-13' }] }))
  })
  await page.goto(`/en/#/join/plan/${code}`)
  await page.getByRole('button', { name: 'Add to my weekend' }).click()
  await expect(page).toHaveURL(/#\/city\/finde/)
  await expect(page.locator('.city-day').filter({ hasText: 'Andrea Motis' }).first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.city-day').filter({ hasText: 'Mine' }).first()).toBeVisible()
})

test('a setup link: a new phone starts with the same feed (its own language)', async ({ page }) => {
  await setup(page, 13, { seed: false })
  // Build the link from a real phone's settings.
  await page.goto('/en/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 })
  const enabled = await page.evaluate(async () => JSON.parse(localStorage.getItem('sf.settings.v1') ?? 'null'))
  const code = await encodePayload({ minutesPerDay: 30, city: 'barcelona', topicsOff: ['games'], enabledSources: enabled?.enabledSources ?? ['positive-news'], lang: 'ca', onboarded: false })
  await page.goto(`/en/#/join/setup/${code}`)
  await expect(page.getByRole('heading', { level: 1, name: 'A Space Feed for you' })).toBeVisible()
  await expect(page.locator('.join-list')).toContainText('30 minutes a day')
  await expect(page.locator('.join-list')).toContainText('City: Barcelona')
  await axe(page)
  await page.getByRole('button', { name: 'Use this feed' }).click()
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('sf.settings.v1') ?? '{}'))
  expect(s).toMatchObject({ onboarded: true, minutesPerDay: 30, city: 'barcelona', lang: 'en' })
})

test('a broken link says so calmly', async ({ page }) => {
  await setup(page, 13)
  await page.goto('/en/#/join/plan/zNOTAPLAN')
  await expect(page.getByText('This link can’t be read')).toBeVisible({ timeout: 20_000 })
})

test('City: each day shows its weather, and a wet weekend gets a quiet word', async ({ page }) => {
  await setup(page, 11)
  await page.unroute(/api\.open-meteo\.com/)
  const days = Array.from({ length: 8 }, (_, i) => `2026-12-${String(6 + i).padStart(2, '0')}`)
  await page.route(/api\.open-meteo\.com/, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({
        current: { temperature_2m: 15, weather_code: 0, cloud_cover: 5, wind_speed_10m: 4 },
        daily: { time: days, weather_code: [0, 1, 2, 3, 0, 1, 61, 2], temperature_2m_max: [15, 16, 14, 13, 15, 14, 12, 13], precipitation_probability_max: [0, 0, 10, 20, 0, 5, 80, 30] },
      }),
    }),
  )
  await page.goto('/en/')
  await expect(page.locator('.greeting-place')).toContainText('°', { timeout: 20_000 })
  await nav(page).getByRole('button', { name: 'City' }).click()
  await expect(page.locator('.city-day').filter({ hasText: 'Today' }).locator('.city-day-weather')).toContainText('15°', { timeout: 20_000 })
  await page.getByRole('radio', { name: 'Weekend' }).click()
  await expect(page.locator('.city-rain-note')).toContainText('It may rain on Saturday')
  await axe(page)
})

test('Done for today carries one line from City: your plan for tonight', async ({ page }) => {
  await setup(page, 18)
  await page.addInitScript(() => localStorage.setItem('sf.cityplan.v1', JSON.stringify({ city: 'barcelona', items: [{ id: 'p', kind: 'cine', title: 'La Odisea', place: 'Phenomena', day: '2026-12-06', time: '21:00' }] })))
  await page.goto('/en/#/done')
  await expect(page.locator('.done-tonight')).toContainText('Your plan for today: 21:00 · La Odisea — Phenomena', { timeout: 20_000 })
  await axe(page)
})

test('one moment per open: after Good morning, the What’s new card waits for the next open', async ({ page }) => {
  await setup(page, 9, { version: '0.16.1', morningSeen: false })
  await page.goto('/en/')
  await expect(page.locator('.morning')).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.whats-new')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.whats-new')).toBeVisible({ timeout: 20_000 })
})
