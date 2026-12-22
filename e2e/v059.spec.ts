import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, morningSeen, seedReturningUser } from './fixtures'

/** v0.59 — «Para más tarde»: save a story from Hoy, find it at the end of the page, open it on another day. */
const at = (d: number, h = 11) => Date.UTC(2026, 11, d, h - 1)
for (const width of [360, 412])
  test(`save for later, then read it the next day (${width})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 })
    await page.clock.setFixedTime(new Date(at(22)))
    await mockNetwork(page, at(22))
    await mockWeather(page, 'sunny', at(22))
    await seedReturningUser(page, pkg.version, { city: 'barcelona' })
    await morningSeen(page)
    await page.goto('/en/')
    const row = page.locator('.pane .feed-list .list-row.story').filter({ has: page.locator('.save-btn') }).first()
    await expect(row).toBeVisible({ timeout: 20_000 })
    const title = (await row.locator('.row-name').textContent())!.trim()
    const save = row.locator('.save-btn')
    expect((await save.boundingBox())!.width).toBeGreaterThanOrEqual(44)
    await save.click()
    await expect(save).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.toast')).toContainText('Saved for later')
    const group = page.locator('section[aria-labelledby="feed-later"]')
    await expect(group).toContainText('For later')
    await expect(group.locator('.row-name')).toHaveText([title])
    // Saving doesn't open or mark it read.
    await expect(page.locator('.item-layer')).toHaveCount(0)
    await page.locator('.toast').waitFor({ state: 'detached', timeout: 10_000 }).catch(() => {})
    const r = await new AxeBuilder({ page }).include('section[aria-labelledby="feed-later"]').withTags(['wcag2a', 'wcag2aa']).analyze()
    expect(r.violations.map((v) => v.id)).toEqual([])
    if (process.env.SHOTS) await group.screenshot({ path: `test-results/later-${width}.png` })

    // Two days later, with another day's list: still there, opens whole, Back closes it.
    await page.evaluate(() => {
      const t = JSON.parse(localStorage.getItem('sf.today.v1')!)
      localStorage.setItem('sf.today.v1', JSON.stringify({ ...t, day: '2026-12-24', items: [] }))
    })
    await page.clock.setFixedTime(new Date(at(24)))
    await page.reload()
    const again = page.locator('section[aria-labelledby="feed-later"] .list-row')
    await expect(again).toHaveCount(1, { timeout: 20_000 })
    await again.locator('.row-main').click()
    await expect(page.locator('.reader-title')).toHaveText(title)
    await expect(page.locator('.reader-header .save-btn')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.next-bar')).toHaveCount(0)
    if (process.env.SHOTS) await page.screenshot({ path: `test-results/later-reader-${width}.png` })
    await page.locator('.reader-header .save-btn').click()
    await expect(page.locator('.reader-header .save-btn')).toHaveAttribute('aria-pressed', 'false')
  })
