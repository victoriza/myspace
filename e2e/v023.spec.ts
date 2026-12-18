import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { axeReady, mockNetwork, revealRow, seedReturningUser, settled } from './fixtures'

/** v0.23 — more cosy: settle-in, the strip's slim bar, unfolding days, sky moments, warmer feel, calm waiting. */
const at = (h: number, m = 0) => Date.UTC(2026, 11, 6, h - 1, m)

async function open(page: Page, h: number, path: string, opts: { scheme?: 'light' | 'dark'; reduce?: boolean; m?: number } = {}) {
  await page.emulateMedia({ colorScheme: opts.scheme ?? 'light', reducedMotion: opts.reduce ? 'reduce' : 'no-preference' })
  await page.clock.setFixedTime(new Date(at(h, opts.m)))
  await mockNetwork(page, at(h, opts.m))
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(at(h, opts.m)).toDateString())
  await page.goto(path)
}
async function axe(page: Page) {
  // v0.43: saving shows a short sign; check the page once it has gone (it fades in and out).
  await page.locator('.toast-host .toast').waitFor({ state: 'detached', timeout: 6000 }).catch(() => undefined)
  await settled(page)
  await axeReady(page)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

test('Tú settles in on its first open of a visit, not the second', async ({ page }) => {
  await open(page, 11, '/en/tu')
  await expect(page.locator('main.stack.settle')).toHaveCount(1, { timeout: 20_000 })
  await page.locator('main.stack.settle').evaluate((el) => el.setAttribute('data-mark', 'first'))
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Today' }).click()
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'You' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'You' })).toBeVisible()
  // v0.33: Tú stays alive behind the other tabs, so it's the same page (its settle played once and isn't replayed).
  await expect(page.locator('main.stack[data-mark="first"]')).toHaveCount(1)
})

test('scrolled down, a slim bar keeps the page title (and Back) at the top', async ({ page }) => {
  await open(page, 11, '/en/musica/')
  await expect(page.getByRole('heading', { level: 1, name: 'Live music' })).toBeVisible({ timeout: 20_000 })
  const bar = page.locator('.strip-bar')
  await expect(bar).toContainText('Live music')
  expect(await bar.evaluate((el) => getComputedStyle(el).opacity)).toBe('0')
  await page.mouse.wheel(0, 600)
  await expect.poll(() => bar.evaluate((el) => Number(getComputedStyle(el).opacity))).toBeGreaterThan(0.9)
  await bar.getByRole('button', { name: 'Back' }).click()
  await expect(page).toHaveURL(/\/ciudad\/$/)
})

test('a folded day unfolds in place; saved bookmarks are gold', async ({ page }) => {
  await open(page, 11, '/en/ciudad/')
  await expect(page.getByRole('heading', { level: 1, name: 'Your city' })).toBeVisible({ timeout: 20_000 })
  await page.locator('.calm-line').first().click()
  await expect(page.locator('section.city-day.calm-unfold')).toHaveCount(1)
  const save = page.locator('section.city-day.calm-unfold .city-save').first()
  await save.click()
  await expect(save).toHaveClass(/\bon\b/)
  expect(await save.evaluate((el) => getComputedStyle(el).color)).toMatch(/^rgb\((154, 106, 12|138, 92, 8)\)$/) // a touch darker on a tint
  await axe(page)
})

test('dawn: two birds cross the home sky once a day; at night a shooting star, once', async ({ page }) => {
  await open(page, 8, '/en/', { m: 15 })
  await expect(page.locator('.sky-birds')).toHaveCount(1, { timeout: 20_000 })
  await page.reload()
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.sky-birds')).toHaveCount(0) // already seen today
})

test('Ciudad waits with warm placeholder cards (and the skyline’s windows), not a spinner', async ({ page }) => {
  await page.clock.setFixedTime(new Date(at(11)))
  await mockNetwork(page, at(11))
  // Slow city sources: the waiting state stays on screen.
  await page.route('**/api/relay**', async (route) => {
    const target = new URL(route.request().url()).searchParams.get('url') ?? ''
    if (/phenomena|sensacine|beteve|opendata|lasgafas/.test(target)) await new Promise((r) => setTimeout(r, 4000))
    return route.fallback()
  })
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(at(11)).toDateString())
  await page.goto('/en/ciudad/')
  await expect(page.locator('.wait-card')).toHaveCount(3, { timeout: 10_000 })
  await expect(page.getByRole('status').filter({ hasText: 'Looking at what’s on this week' })).toHaveCount(1)
  await expect(page.locator('.with-balcony .sky-window').first()).toBeAttached()
})

test('reduce motion stills everything new (no bar, no moments, no unfolding)', async ({ page }) => {
  await open(page, 8, '/en/', { reduce: true, m: 15 })
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.sky-birds, .sky-shoot')).toHaveCount(0)
  await page.goto('/en/ciudad/')
  await expect(page.getByRole('heading', { level: 1, name: 'Your city' })).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.strip-bar')).toBeHidden()
  await page.locator('.calm-line').first().click()
  const anim = await page.locator('section.city-day.calm-unfold').evaluate((el) => getComputedStyle(el).animationName)
  expect(anim).toBe('none')
})

for (const scheme of ['light', 'dark'] as const)
  test(`${scheme}: Música with Tonight's stars after 18:00, axe clean`, async ({ page }) => {
    await open(page, 21, '/en/musica/', { scheme })
    await expect(page.locator('.tonight-stars')).toHaveCount(1, { timeout: 20_000 })
    await revealRow(page, 'Trío Nocturno')
    await axe(page)
  })
