import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, seedReturningUser } from './fixtures'

/**
 * v0.20 — each tab keeps its chips, page and scroll for the day; tapping the tab you're on starts it over;
 * Música shows Tonight, Tomorrow and the next days clearly; "Terminar por hoy" can't be hit by a tab tap,
 * and Hecho por hoy can reopen today; hearing headlines doesn't mark anything seen.
 */
/** Sunday 6 December 2026 at h:00 in Madrid (UTC+1). */
const at = (h: number) => Date.UTC(2026, 11, 6, h - 1, 0)

async function open(page: Page, h: number, path: string) {
  await page.clock.setFixedTime(new Date(at(h)))
  await mockNetwork(page, at(h))
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(at(h)).toDateString())
  await page.goto(path)
}
const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' })

test('City keeps its page, chips and scroll when you come back from the Feed; tapping City again starts it over', async ({ page }) => {
  await open(page, 11, '/en/#/city/musica')
  await expect(page.getByRole('heading', { level: 1, name: 'Live music' })).toBeVisible({ timeout: 20_000 })
  await page.getByRole('radio', { name: 'Jazz and blues' }).click()
  await page.getByRole('button', { name: 'Free', exact: true }).click()
  await page.mouse.wheel(0, 400)
  await page.waitForTimeout(400)
  const y = await page.evaluate(() => window.scrollY)
  expect(y).toBeGreaterThan(20) // v0.23.1: Música is shorter now
  await nav(page).getByRole('button', { name: 'Feed' }).click()
  await expect(page.locator('.card').first()).toBeVisible()
  await nav(page).getByRole('button', { name: 'City' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Live music' })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Jazz and blues' })).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByRole('button', { name: 'Free', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(y - 40)
  // Tapping City while on City: its first page, at the top.
  await nav(page).getByRole('button', { name: 'City' }).click()
  await expect(page).toHaveURL(/#\/city$/)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(5)
})

test('the Feed keeps its chip and the cinema keeps its day', async ({ page }) => {
  await open(page, 11, '/en/#/')
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  const chip = page.locator('.sky-chips .chip:not(.chip-glide)').nth(1)
  const name = (await chip.innerText()).trim()
  await chip.click()
  await nav(page).getByRole('button', { name: 'City' }).click()
  await page.getByRole('navigation', { name: 'Kind of plan' }).getByRole('link', { name: 'Cinema' }).click()
  const third = page.locator('.city-days button').nth(2)
  await third.click()
  await expect(third).toHaveAttribute('aria-pressed', 'true')
  await nav(page).getByRole('button', { name: 'Feed' }).click()
  await expect(page.getByRole('radio', { name })).toHaveAttribute('aria-checked', 'true')
  await nav(page).getByRole('button', { name: 'City' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Cinema' })).toBeVisible()
  await expect(page.locator('.city-days button').nth(2)).toHaveAttribute('aria-pressed', 'true')
})

test('Música: Tonight on top (even when empty), then Tomorrow, then the other days', async ({ page }) => {
  await open(page, 11, '/en/#/city/musica')
  // Sunday: tomorrow (Monday) has nothing in the fixtures, so no Tomorrow block; Tuesday comes as its day.
  const tonight = page.locator('.live-tonight')
  await expect(tonight).toContainText('Tonight', { timeout: 20_000 })
  await expect(tonight).toContainText('Trío Nocturno')
  await expect(tonight.locator('.live-tag')).toHaveCount(0) // short rows
  await expect(page.getByRole('heading', { name: 'The next few days' })).toBeVisible()
  await expect(page.locator('.city-day-label').filter({ hasText: /^Tomorrow · / })).toHaveCount(0)
  // v0.22: Tuesday is not today or tomorrow → one folded line.
  await expect(page.locator('.calm-line').first()).toContainText('Tue 8')
  // No kind chips on this page (as designed): only the genre chips.
  await expect(page.getByRole('navigation', { name: 'Kind of plan' })).toHaveCount(0)
  // A genre with nothing tonight still shows Tonight, saying so.
  await page.getByRole('radio', { name: 'Rock and metal' }).click()
  await expect(tonight).toContainText('nothing tonight in our sources')
})

for (const [w, h] of [[360, 740], [390, 844], [412, 915]] as const) {
  test(`${w}: "Finish for today" sits well clear of the tab bar`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await open(page, 11, '/en/#/')
    await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
    await page.mouse.wheel(0, 50_000)
    await page.waitForTimeout(800)
    const gap = await page.evaluate(() => document.querySelector('nav[aria-label="Main"]')!.getBoundingClientRect().top - document.querySelector('.finish-link')!.getBoundingClientRect().bottom)
    expect(gap).toBeGreaterThanOrEqual(80)
  })
}

test('closing the day can be undone with "Keep reading today"', async ({ page }) => {
  await open(page, 11, '/en/#/')
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  await page.mouse.wheel(0, 50_000)
  await page.locator('.finish-link').click()
  await expect(page).toHaveURL(/#\/done/)
  await page.getByRole('button', { name: /Keep reading today/ }).click()
  await expect(page.locator('.card').first()).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('sf.closed.v1'))).toBe('null')
  await page.reload()
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  await expect(page).not.toHaveURL(/#\/done/)
})

test('Música on a Monday: Tuesday reads "Tomorrow"', async ({ page }) => {
  const mon = Date.UTC(2026, 11, 7, 10, 0)
  await page.clock.setFixedTime(new Date(mon))
  await mockNetwork(page, mon)
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(mon).toDateString())
  await page.goto('/en/#/city/musica')
  await expect(page.locator('.city-day-label').filter({ hasText: /^Tomorrow · Tue 8/ })).toHaveCount(1, { timeout: 20_000 })
  await expect(page.locator('.city-day-label').filter({ hasText: /^Tomorrow · Tue 8/ }).locator('xpath=ancestor::section[1]')).toContainText('Martes Manouche')
})
