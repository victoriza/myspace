import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, revealRow, seedReturningUser, settled } from './fixtures'

/**
 * v0.19 — Música en directo: small rooms, their weekly nights (as "Regular night", never as made-up dates),
 * tonight, genre chips, Venues and one venue's page, starring a venue.
 */
/** Sunday 6 December 2026 at h:00 in Madrid (UTC+1). */
const at = (h: number) => Date.UTC(2026, 11, 6, h - 1, 0)

async function open(page: Page, h: number, path: string, scheme: 'light' | 'dark' = 'light') {
  await page.emulateMedia({ colorScheme: scheme })
  await page.clock.setFixedTime(new Date(at(h)))
  await mockNetwork(page, at(h))
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(at(h)).toDateString())
  await page.goto(path)
}

async function axe(page: Page) {
  // v0.43: saving shows a short sign; check the page once it has gone (it fades in and out).
  await page.locator('.toast-host .toast').waitFor({ state: 'detached', timeout: 6000 }).catch(() => undefined)
  await settled(page)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

for (const scheme of ['light', 'dark'] as const) {
  test(`${scheme}: tonight, the week with weekly nights, genres and the honest empty state`, async ({ page }) => {
    await open(page, 17, '/en/musica/', scheme)
    await expect(page.getByRole('heading', { level: 1, name: 'Live music' })).toBeVisible({ timeout: 20_000 })
    // Tonight: a gig at Harlem from the city's open agenda (21:00).
    const tonight = page.locator('.live-tonight')
    await expect(tonight).toContainText('Trío Nocturno')
    await expect(tonight).not.toContainText('via ') // v0.23.1: two-line rows; sources are listed at the bottom
    // Weekly nights are labelled as such, on their weekday (Thursday 10: Soda Jam Session).
    await revealRow(page, 'Soda Jam Session') // v0.22: Thursday is folded into one line until opened
    const thu = page.locator('.city-day').filter({ hasText: 'Soda Jam Session' }).first()
    await expect(thu).toContainText('Regular night')
    // v0.20: the full hint once (on the first weekly night), then just "Regular night".
    await expect(page.getByText('Regular night · check their website')).toHaveCount(1)
    await axe(page)
    // Rock and metal: Ceferino's gig only.
    await page.getByRole('radio', { name: 'Rock and metal' }).click()
    await expect(await revealRow(page, 'Doom de barrio')).toHaveCount(1)
    await expect(page.locator('.city-row').filter({ hasText: 'Soda Jam Session' })).toHaveCount(0)
    // Jazz and blues + free: Big Bang's free weekend jams.
    await page.getByRole('radio', { name: 'Jazz and blues' }).click()
    await page.getByRole('button', { name: 'Free', exact: true }).click()
    // Big Bang's free Friday and Saturday jams: two folded days, one gig each.
    await expect(page.locator('.calm-line')).toHaveCount(2)
    await expect(page.locator('.calm-line').first()).toContainText('1 gig')
    // Punk and hardcore (still free only): nothing → it says so and points to the rooms.
    await page.getByRole('radio', { name: 'Punk and hardcore' }).click()
    await expect(page.locator('.city-empty')).toContainText('nothing in our sources this week')
    await expect(page.locator('.city-empty a').first()).toBeVisible()
    // Links out only.
    await page.getByRole('button', { name: /See all \d+ listings/ }).click() // v0.22: folded to three
    await expect(page.getByRole('link', { name: /Jackson Live/ })).toHaveAttribute('href', 'https://www.jacksonlive.es/barcelona')
  })
}

test('Venues: star a room and it comes first; its page has the weekly nights, the gigs and how to get there', async ({ page }) => {
  await open(page, 11, '/en/musica/salas')
  await expect(page.getByRole('heading', { level: 1, name: 'Venues' })).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.live-venue')).toHaveCount(13) // v0.21: + Freedonia, Meteoro; v0.21.1: + Bóveda, Razzmatazz; v0.24.1: − Jokers House (never confirmed)
  await page.getByRole('button', { name: 'Add Soda Acústic to my venues' }).click()
  await expect(page.getByRole('heading', { name: 'My venues' })).toBeVisible()
  await expect(page.locator('section').filter({ has: page.getByRole('heading', { name: 'My venues' }) }).locator('.live-venue')).toHaveCount(1)
  await axe(page)
  await page.getByRole('link', { name: 'Harlem Jazz Club' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Harlem Jazz Club' })).toBeVisible()
  await expect(page.locator('.live-regular')).toContainText('Tuesday 22:30')
  await expect(page.locator('.live-regular')).toContainText('Blues Jam Session')
  await expect(page.getByRole('link', { name: /Getting there/ })).toHaveAttribute('href', /google\.com\/maps/)
  await expect(page.locator('.city-rows-list')).toContainText('Trío Nocturno')
  await axe(page)
  // Back to the list, the star stays.
  await page.goto('/en/musica/salas')
  await expect(page.getByRole('button', { name: 'Remove Soda Acústic from my venues' })).toBeVisible()
})

test('v0.21: Las Gafas de Mike brings gigs at our rooms (merged with the city agenda), links come in short groups', async ({ page }) => {
  await open(page, 11, '/en/musica/')
  await expect(page.locator('.live-tonight')).toContainText('Trío Nocturno', { timeout: 20_000 })
  // The same Harlem gig from both sources: one row, both labels. (v0.43.1: bigger rooms show too, so count this gig only.)
  await expect(page.locator('.live-tonight .city-row', { hasText: 'Trío Nocturno' })).toHaveCount(1)
  await expect(page.locator('.city-source').filter({ hasText: 'Las Gafas de Mike' })).toBeVisible() // the sources line
  // Sinestesia, from the calendar only; the cancelled gig and the stadium are not there.
  await expect(await revealRow(page, 'Las Olas del Barrio')).toContainText('Sinestesia')
  await expect(page.getByText('Concierto cancelado')).toHaveCount(0)
  await expect(page.getByText('Estrella de estadio')).toHaveCount(0)
  // Outside listings: three to start (v0.22); all of them in four short groups when asked.
  await page.getByRole('button', { name: /See all \d+ listings/ }).click()
  await expect(page.locator('.live-more-group')).toHaveCount(4)
  await expect(page.getByRole('heading', { name: 'Rock and metal', level: 3 })).toBeVisible()
  await expect(page.getByRole('link', { name: /Rockeando BCN/ })).toHaveAttribute('href', 'https://rockeandobcn.com/p/agenda.html')
})

test('v0.21: a concert source that fails is silent', async ({ page }) => {
  await page.clock.setFixedTime(new Date(at(11)))
  await mockNetwork(page, at(11))
  await page.route('**/api/relay**', (route) => {
    const target = new URL(route.request().url()).searchParams.get('url') ?? ''
    return /lasgafasdemike|beteve/.test(target) ? route.fulfill({ status: 500, body: '' }) : route.fallback()
  })
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(at(11)).toDateString())
  await page.goto('/en/musica/')
  await expect(page.locator('.live-tonight')).toContainText('Trío Nocturno', { timeout: 20_000 }) // the city agenda still answers
  await expect(page.locator('.city-note').filter({ hasText: /couldn|didn|not answer|no ha|failed/i })).toHaveCount(0)
})

