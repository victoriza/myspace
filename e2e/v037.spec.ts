import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { axeReady, mockNetwork, seedReturningUser } from './fixtures'

/** v0.37 — Escena (stand-up, impro and theatre in small rooms), each section's drawing in its strip, Barcelona first. */
const madrid = (y: number, mo: number, d: number, h: number) => Date.UTC(y, mo - 1, d, h - 1, 0)
const SAT = madrid(2026, 12, 12, 19)

async function open(page: Page, when: number, path: string, settings: Record<string, unknown> = {}, scheme: 'light' | 'dark' = 'light') {
  await page.emulateMedia({ colorScheme: scheme })
  await page.clock.setFixedTime(new Date(when))
  await mockNetwork(page, when)
  await seedReturningUser(page, pkg.version, { city: 'barcelona', ...settings })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(when).toDateString())
  await page.goto(path)
}
async function axe(page: Page) {
  // v0.43: saving shows a short sign; check the page once it has gone (it fades in and out).
  await page.locator('.toast-host .toast').waitFor({ state: 'detached', timeout: 6000 }).catch(() => undefined)
  await page.waitForTimeout(900)
  await axeReady(page)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

for (const scheme of ['light', 'dark'] as const)
  test(`${scheme}: Stage — tonight in small rooms, a curtain for a sky, kinds and room size as filters`, async ({ page }) => {
    await open(page, SAT, '/en/escena/', {}, scheme)
    await expect(page.getByRole('heading', { level: 1, name: 'Stage' })).toBeVisible({ timeout: 20_000 })
    await expect(page.locator('.sky-strip .art-escena')).toHaveCount(1)
    const tonight = page.locator('.stage-tonight')
    await expect(tonight).toContainText('Impro Show')
    await expect(tonight).toContainText('20:30')
    await expect(tonight).toContainText('also 22:30')
    await expect(tonight).toContainText('Teatreneu · Gràcia · from €14')
    await expect(tonight).toContainText('Quería ser maricón pero nací sudaca')
    // v0.43.1: every room by default (a bigger one too); "Small room" leaves it out; kids' shows never.
    await expect(page.getByRole('button', { name: 'Small room' })).toHaveAttribute('aria-pressed', 'false')
    await expect(tonight).toContainText('Corta el cable rojo')
    await expect(page.locator('.city-stack')).not.toContainText('La Bella i la Bèstia')
    await axe(page)
    await page.getByRole('button', { name: 'Small room' }).click()
    await expect(page.locator('.city-stack')).not.toContainText('Corta el cable rojo')
    await page.getByRole('button', { name: 'Small room' }).click()
    await page.getByRole('radio', { name: 'Impro' }).click()
    await expect(tonight).toContainText('Impro Show')
    await expect(tonight).not.toContainText('Quería ser')
    // Tomorrow's stand-up, in the days below.
    await page.getByRole('radio', { name: 'Comedy' }).click()
    await expect(page.locator('.live-days')).toContainText('Monólogos & vermut')
  })

test('a show’s page: its week, price and length, save a session, the room and its tickets', async ({ page }) => {
  await open(page, SAT, '/en/escena/')
  await page.locator('.stage-tonight a', { hasText: 'Impro Show' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Impro Show' })).toBeVisible()
  await expect(page.locator('.show-page')).toContainText('75 min')
  await expect(page.locator('.show-page')).toContainText('from €14')
  await expect(page.locator('.show-session').first()).toContainText('20:30')
  await page.locator('.show-session').first().getByRole('button').first().click()
  const plan = await page.evaluate(() => JSON.parse(localStorage.getItem('sf.cityplan.v1') ?? '{}'))
  expect(plan.items[0]).toMatchObject({ kind: 'escena', title: 'Impro Show', day: '2026-12-12', time: '20:30', place: 'Teatreneu' })
  await expect(page.getByRole('link', { name: /Tickets on their site/ })).toHaveAttribute('href', 'https://www.teatreneu.com/')
  await expect(page.getByRole('link', { name: /Teatreneu/ })).toHaveAttribute('href', /google\.com\/maps\/search/)
  await axe(page)
  await page.getByRole('button', { name: 'Back' }).first().click()
  await expect(page.getByRole('heading', { level: 1, name: 'Stage' })).toBeVisible()
})

test('Ciudad: Stage sits next to Cinema, and a show is a plan like any other in the week', async ({ page }) => {
  await open(page, madrid(2026, 12, 12, 10), '/en/ciudad/')
  const chips = page.locator('.city-chips .chip')
  await expect(chips).toHaveText(['All', 'Cinema', 'Stage', 'Music', 'Food', 'Books', 'Exhibitions'], { timeout: 20_000 })
  await expect(page.locator('.city-row.k-escena').first()).toBeVisible()
})

const SECTION_PATH = { cine: '/cine/', musica: '/musica/', comer: '/comer-y-beber/', escena: '/escena/' }
for (const [view, art] of [['cine', 'cine'], ['musica', 'musica'], ['comer', 'comer'], ['escena', 'escena']] as const)
  test(`${view}: the page draws its own strip, and nothing makes the page wider than the phone`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await open(page, SAT, `/en${SECTION_PATH[view]}`)
    await expect(page.locator(`.sky-strip .art-${art}`)).toHaveCount(1, { timeout: 20_000 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  })

test('first run: new people start in Barcelona and can change it in one tap', async ({ page }) => {
  await page.clock.setFixedTime(new Date(SAT))
  await mockNetwork(page, SAT)
  await page.goto('/en/')
  await page.getByRole('navigation', { name: 'Balcó' }).getByRole('button', { name: 'Make it yours' }).click({ timeout: 20_000 })
  await expect(page.getByRole('dialog', { name: 'Make it yours' })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Barcelona' })).toHaveAttribute('aria-checked', 'true')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sf.settings.v1') ?? '{}').city)).toBe('barcelona')
  await page.getByRole('radio', { name: 'None' }).click()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sf.settings.v1') ?? '{}').city)).toBeUndefined()
  await page.getByRole('radio', { name: 'Barcelona' }).click()
  await expect(page.getByRole('radio', { name: 'Barcelona' })).toHaveAttribute('aria-checked', 'true')
  await axe(page)
})
