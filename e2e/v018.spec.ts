import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, seedReturningUser } from './fixtures'

/**
 * v0.18 — polish and small motion: the chip glides, the tide rises, the card you read softens in place,
 * the sun dot travels between tabs, segments glide, saving lets out a small sun, a toast for copied links,
 * and none of it moves with "reduce motion".
 */
const at = (h: number, m = 0) => Date.UTC(2026, 11, 6, h - 1, m)

async function open(page: Page, path = '/en/', h = 13) {
  await page.clock.setFixedTime(new Date(at(h)))
  await mockNetwork(page, at(h))
  await mockWeather(page, 'clear')
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(at(h)).toDateString())
  await page.goto(path)
}

const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' })

test('Feed: the chip glides, the tide rises, and the card you read stays and softens', async ({ page }) => {
  await open(page)
  await expect(page.locator('.text-card').first()).toBeVisible({ timeout: 20_000 })
  const glide = page.locator('.chip-glide')
  const before = await glide.evaluate((el) => getComputedStyle(el).transform)
  const second = page.locator('.feed-main .chips > .chip:not(.chip-glide)').nth(1)
  await second.click()
  await expect(second).toHaveAttribute('aria-checked', 'true')
  await expect.poll(() => glide.evaluate((el) => getComputedStyle(el).transform)).not.toBe(before)
  await page.locator('.feed-main .chips > .chip:not(.chip-glide)').first().click()

  await expect(page.locator('.tide > span')).toHaveAttribute('style', /scaleX\(0\)/)
  const card = page.locator('.text-card').first()
  const id = await card.getAttribute('data-item')
  await card.click()
  await expect(page.locator('.reader-title')).toBeVisible()
  await page.goBack()
  const again = page.locator(`[data-item="${id}"]`)
  await expect(again).toHaveClass(/just-read/, { timeout: 20_000 })
  await expect(again.locator('.seen-mark')).toBeVisible()
  await expect(page.locator('.tide > span')).not.toHaveAttribute('style', /scaleX\(0\)/)
  // v0.27.2: after a moment it folds gently into "already seen".
  await expect(page.locator(`.stack > [data-item="${id}"]`)).toHaveCount(0, { timeout: 10_000 })
  await expect(page.locator('.seen-toggle')).toBeVisible()
})

test('Tabs: one sun dot under the active tab; it travels from the tab you came from', async ({ page }) => {
  await open(page)
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.tab-dot')).toHaveCount(1)
  await expect(page.locator('.tab-dot')).not.toHaveClass(/travel/)
  await nav(page).getByRole('button', { name: 'You' }).click()
  await expect(page.locator('.tab-dot')).toHaveClass(/travel/)
  const left = await page.locator('.tab-dot').evaluate((el) => (el as HTMLElement).style.left)
  expect(left).toMatch(/^83\.33/) // the third of three tabs
})

test('You: segments glide, switches carry the sun, a copied link says so in a toast', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await open(page, '/en/#/you')
  await expect(page.getByRole('heading', { level: 1, name: 'You' })).toBeVisible({ timeout: 20_000 })
  const glide = page.locator('.you-lang .seg-glide')
  const before = await glide.evaluate((el) => getComputedStyle(el).transform)
  await page.getByRole('radio', { name: 'Català' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Tu' })).toBeVisible()
  await expect.poll(() => glide.evaluate((el) => getComputedStyle(el).transform)).not.toBe(before)
  await page.getByRole('radio', { name: 'English' }).click()
  await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }))
  await page.getByRole('button', { name: /Share Space Feed/ }).click()
  await expect(page.locator('.toast')).toContainText('Link copied')
  await page.waitForTimeout(600)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
  await page.goto('/en/#/you/sky')
  await expect(page.getByRole('switch', { name: 'The sun that keeps you company' })).toHaveAttribute('aria-checked', 'true')
})

test('City: saving lets out a small sun and Weekend shows how many are saved', async ({ page }) => {
  await open(page, '/en/#/city', 11)
  await expect(page.getByRole('heading', { level: 1, name: 'What’s on' })).toBeVisible({ timeout: 20_000 })
  const save = page.locator('.city-day .city-save').first()
  await save.click()
  await expect(save).toHaveClass(/just-saved/)
  await expect(save.locator('.save-rays')).toHaveCount(1)
  await expect(page.getByRole('radio', { name: 'Weekend · 1' })).toBeVisible()
})

test('Reduce motion: nothing glides, travels or rises', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  for (const sel of ['.chip-glide', '.tide > span', '.tab-dot']) {
    const s = await page.locator(sel).first().evaluate((el) => [getComputedStyle(el).transitionDuration, getComputedStyle(el).animationName])
    expect(s, sel).toEqual(['0s', 'none'])
  }
})
