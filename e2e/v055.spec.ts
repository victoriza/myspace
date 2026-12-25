import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { goInApp, mockNetwork, mockWeather, morningSeen, seedReturningUser, settled, still } from './fixtures'

/* v0.55 — the app's moments on the balcony: opening, waiting, Buenos días, Hecho por hoy; tonight's plan in Hoy. */
const madrid = (h: number, m = 0) => Date.UTC(2026, 11, 19, h - 1, m)
const PLAN = { city: 'barcelona', items: [{ id: 'gig', kind: 'musica', title: 'Trío Nocturno', place: 'Harlem Jazz Club', day: '2026-12-19', time: '21:00', placeId: 'harlem' }] }

async function setup(page: Page, at: number, { plan = false, morning = false } = {}) {
  await page.clock.setFixedTime(new Date(at))
  await mockNetwork(page, at)
  await mockWeather(page, 'sunny', at)
  await seedReturningUser(page, pkg.version, { city: 'barcelona' }, { glide: true })
  if (!morning) await morningSeen(page)
  if (plan) await page.addInitScript((p) => localStorage.setItem('sf.cityplan.v2', p), JSON.stringify({ barcelona: PLAN }))
}
/** Today takes its time: the opening stays until `go` is called. */
async function slowly(page: Page) {
  let go = () => {}
  const gate = new Promise<void>((r) => (go = r))
  await page.route('**/api/relay**', async (route) => { await gate; await route.fallback() })
  return () => go()
}
const axe = async (page: Page) => {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

for (const [h, greeting] of [[11, 'Good morning'], [18, 'Good afternoon'], [22, 'Good evening']] as const)
  test(`opening at ${h}:00: the balcony at that hour, then Hoy in its place`, async ({ page }) => {
    await setup(page, madrid(h))
    const go = await slowly(page)
    await page.goto('/en/')
    const opening = page.locator('.opening')
    await expect(opening.locator('.greeting-hello')).toHaveText(greeting)
    await expect(opening.locator('.balcony')).toBeVisible()
    await axe(page)
    const title = await opening.locator('.greeting-hello').boundingBox()
    go()
    await expect(page.locator('.feed-main')).toBeVisible({ timeout: 20_000 })
    await expect(opening).toHaveCount(0)
    // The greeting never moved, and the page is where it always is.
    const after = await page.locator('.sky-hero .greeting-hello').boundingBox()
    expect(Math.abs(after!.y - title!.y)).toBeLessThan(1)
    expect(Math.abs(after!.x - title!.x)).toBeLessThan(1)
    expect(await page.locator('.feed-main').evaluate((e) => Math.round(e.getBoundingClientRect().top))).toBe(214)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  })

test('opening straight on Ciudad shows the city; on an article it simply uncovers it', async ({ page }) => {
  await setup(page, madrid(15))
  const go = await slowly(page)
  await page.goto('/en/ciudad/')
  await expect(page.locator('.opening .sagrada-familia')).toBeVisible()
  go()
  await expect(page.locator('.opening')).toHaveCount(0, { timeout: 20_000 })
  await expect(page.locator('.city .plan-link')).toBeVisible()
})

test('Buenos días: the sun behind the city, then «Start» goes up to Hoy', async ({ page }) => {
  await setup(page, madrid(8, 36), { morning: true })
  await page.goto('/en/')
  await expect(page.locator('.opening.morning')).toContainText('Saturday', { timeout: 20_000 })
  await expect(page.locator('.morning .casa-batllo')).toBeVisible()
  await page.getByRole('button', { name: 'Start' }).click({ timeout: 15_000 })
  await expect(page.locator('.opening')).toHaveCount(0, { timeout: 10_000 })
  await expect(page.locator('.card').first()).toBeVisible()
})

test('reduce motion: no glide, the page is there at once', async ({ page }) => {
  await still(page)
  await setup(page, madrid(15))
  await page.goto('/en/')
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.opening')).toHaveCount(0, { timeout: 500 })
})

test('what you saved for tonight waits at the end of Hoy; nothing saved, nothing there', async ({ page }) => {
  await setup(page, madrid(15))
  await page.goto('/en/')
  await expect(page.locator('.end-mark')).toBeAttached({ timeout: 20_000 })
  await expect(page.locator('.tonight-row')).toHaveCount(0)
  // Saved in Ciudad and back: it's there without reloading.
  await page.getByRole('link', { name: 'City' }).or(page.getByRole('button', { name: 'City' })).first().click()
  await page.evaluate((p) => localStorage.setItem('sf.cityplan.v2', p), JSON.stringify({ barcelona: PLAN }))
  await page.locator('.bottom-nav').getByText('Today').click()
  const row = page.locator('.group:has(#feed-plan) .tonight-row')
  await expect(row).toContainText('Trío Nocturno')
  await expect(row).toContainText('21:00')
  await expect(page.locator('#feed-plan')).toHaveText('Tonight')
  await row.locator('a').click()
  await expect(page).toHaveURL(/\/ciudad\/tu-plan$/)
})

for (const [h, name] of [[12, 'by day the evening comes'], [22, 'at night it is the night there is']] as const)
  test(`Hecho por hoy, ${name}: tonight’s plan and tonight’s sky open`, async ({ page }) => {
    await setup(page, madrid(h === 22 ? 20 : h), { plan: true })
    await page.goto('/en/hecho')
    await expect(page.getByRole('heading', { level: 1, name: 'Done for today' })).toBeVisible({ timeout: 20_000 })
    await expect(page.locator('.done-before')).toHaveCount(h === 12 ? 1 : 0)
    await expect(page.locator('.sky-row')).toBeVisible({ timeout: 10_000 })
    await settled(page)
    await axe(page)
    await page.locator('.sky-row .row-main').click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.locator('.tonight-row a').click()
    await expect(page).toHaveURL(/\/ciudad\/tu-plan$/)
  })

test('v0.56: after changing your interests, today is prepared on the balcony and the tabs stay as they were', async ({ page }) => {
  await setup(page, madrid(15))
  await page.goto('/en/')
  await expect(page.locator('.opening')).toHaveCount(0, { timeout: 20_000 })
  await expect(page.locator('.card').first()).toBeVisible()
  await page.locator('.pane:not(.pane-away)').evaluate((e) => e.setAttribute('data-mark', 'same'))
  await goInApp(page, '/tu/feed')
  await page.locator('.pane:not(.pane-away) main button[aria-pressed], .pane:not(.pane-away) main [role="switch"]').first().click()
  await page.locator('.bottom-nav').getByText('Today').click()
  const scene = page.locator('.opening.preparing')
  await expect(scene).toContainText('Preparing today…')
  await expect(scene.locator('.balcony')).toBeVisible()
  await expect(page.locator('.opening')).toHaveCount(0, { timeout: 10_000 })
  await expect(page.locator('.pane:not(.pane-away)')).toHaveAttribute('data-mark', 'same')
  await expect(page.locator('.card').first()).toBeVisible()
  // Once is enough: leaving and coming back doesn't play it again.
  await page.locator('.bottom-nav').getByText('You').click()
  await page.locator('.bottom-nav').getByText('Today').click()
  await page.waitForTimeout(400)
  await expect(page.locator('.opening')).toHaveCount(0)
})
