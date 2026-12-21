import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, morningSeen, seedReturningUser } from './fixtures'

/** v0.58 — «Amagat avui» grouped by source: one busy source never hides the rest. */
test('hidden today: a group per source that opens in place, single ones as rows', async ({ page }) => {
  const now = Date.UTC(2026, 11, 21, 11, 0)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.clock.setFixedTime(new Date(now))
  await mockNetwork(page, now)
  await mockWeather(page, 'sunny', now)
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await morningSeen(page)
  await page.addInitScript((t) => {
    const it = (id: string, sourceName: string) => ({ id, sourceId: sourceName, sourceName, type: 'tech', title: 'Story ' + id, link: 'https://x.test/' + id, date: t, summary: '' })
    const filtered = [
      ...Array.from({ length: 14 }, (_, i) => ({ item: it('hn' + i, 'Hacker News'), kind: 'thin' })),
      { item: it('esa1', 'ESA'), kind: 'hype', word: 'breakthrough' },
    ]
    localStorage.setItem('sf.today.v1', JSON.stringify({ day: '2026-12-21', items: [], filtered }))
  }, now)
  await page.goto('/tu/filtros')
  const list = page.locator('section[aria-labelledby="hidden-today"]')
  await expect(list.getByRole('heading')).toContainText('15')
  const group = list.locator('.hidden-group summary')
  await expect(group).toContainText('Hacker News')
  await expect(group).toContainText('14')
  const inside = list.locator('.hidden-group .hidden-row button')
  await expect(inside.first()).toBeHidden() // closed
  await expect(list.locator('.hidden-row').filter({ hasText: 'Story esa1' })).toContainText('ESA')
  await group.click()
  await expect(inside).toHaveCount(14)
  await expect(inside.first()).toBeVisible()
  expect((await group.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(r.violations.map((v) => v.id)).toEqual([])
})
