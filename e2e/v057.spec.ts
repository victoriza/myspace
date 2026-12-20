import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, morningSeen, seedReturningUser } from './fixtures'

/* v0.57 — a smooth opening: a small sun turns while today gets ready, and the page is already built when the balcony goes up. */
const madrid = (h: number, m = 0) => Date.UTC(2026, 11, 20, h - 1, m)
async function setup(page: Page, at: number, morning = false) {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.clock.setFixedTime(new Date(at))
  await mockNetwork(page, at)
  await mockWeather(page, 'sunny', at)
  await seedReturningUser(page, pkg.version, { city: 'barcelona' }, { glide: true })
  if (!morning) await morningSeen(page)
}
async function slowly(page: Page) {
  let go = () => {}
  const gate = new Promise<void>((r) => (go = r))
  await page.route('**/api/relay**', async (route) => { await gate; await route.fallback() })
  return () => go()
}

for (const [h, m, morning] of [[7, 38, true], [11, 0, false], [17, 20, false], [22, 0, false]] as const)
  test(`the sun turns while today gets ready (${h}:${m})`, async ({ page }) => {
    await setup(page, madrid(h, m), morning)
    const go = await slowly(page)
    await page.goto('/en/')
    const sun = page.locator('.opening .sun-spinner')
    await expect(sun).toBeVisible()
    // Only a rotation: nothing to lay out or paint again while the phone is busy.
    expect(await sun.evaluate((e) => e.getAnimations().map((a) => Object.keys((a.effect as KeyframeEffect).getKeyframes()[1]).filter((k) => !['offset', 'easing', 'composite', 'computedOffset'].includes(k))))).toEqual([['transform']])
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    expect(r.violations.map((v) => v.id)).toEqual([])
    if (process.env.SHOTS) await page.screenshot({ path: `test-results/sun-${h}.png` })
    go()
    if (morning) {
      await expect(page.getByRole('button', { name: 'Start' })).toBeVisible({ timeout: 15_000 })
      await expect(sun).toHaveCount(0)
      // Hoy is already there, under the morning, out of reach until it's shown.
      await expect(page.locator('.pane .feed-main')).toBeAttached()
      await expect(page.locator('.pane')).toHaveAttribute('inert', '')
      await page.getByRole('button', { name: 'Start' }).click()
    }
    await expect(page.locator('.opening')).toHaveCount(0, { timeout: 15_000 })
    await expect(page.locator('.pane')).not.toHaveAttribute('inert', '')
  })

test('the sky holds still while you scroll', async ({ page }) => {
  await setup(page, madrid(11))
  await page.goto('/en/')
  await expect(page.locator('.opening')).toHaveCount(0, { timeout: 20_000 })
  const state = () => page.locator('.pane .sky-wave').first().evaluate((e) => getComputedStyle(e).animationPlayState)
  expect(await state()).toBe('running')
  await page.evaluate(() => document.documentElement.classList.add('is-scrolling'))
  expect(await state()).toBe('paused')
})
