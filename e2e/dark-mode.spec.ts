import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { measure } from './contrast'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, seedReturningUser } from './fixtures'

/**
 * Dark mode (and light mode) at different times of day.
 * Text drawn straight on the home sky can't be checked by axe (the sky is a separate layer behind the page),
 * so these tests hide the text, read the real pixels behind it and compute the WCAG contrast ratio.
 */

const HOURS: [number, number][] = [[7, 30], [11, 0], [15, 0], [19, 40], [22, 30]]
const SCHEMES = ['light', 'dark'] as const
/** Everything that sits on the sky or the sea of the home screen (not inside a card). */
const ON_SKY = ['.feed-main .chip:not(.on)', '.feed-main .chip.on:not(.chip-glide)', '.greeting-hello', '.greeting-line', '.almanac-line', '.status-row .muted', '.listen-pill', '.feed-end .muted', '.finish-link', '.seen-toggle']

async function openFeed(page: Page, scheme: (typeof SCHEMES)[number], h: number, m: number) {
  await page.emulateMedia({ colorScheme: scheme })
  const now = Date.UTC(2026, 10, 19, h - 1, m) // Madrid is UTC+1 in November
  await page.clock.setFixedTime(new Date(now))
  await mockNetwork(page, now)
  await seedReturningUser(page, pkg.version)
  await page.goto('/en/')
  await expect(page.locator('.card').first()).toBeVisible({ timeout: 20_000 })
  await page.waitForTimeout(1200) // cards rise in
}

for (const scheme of SCHEMES) {
  for (const [h, m] of HOURS) {
    const when = `${h}:${String(m).padStart(2, '0')}`
    test(`${scheme} mode at ${when}: text on the sky is readable`, async ({ page }) => {
      await openFeed(page, scheme, h, m)
      // Open one card and come back, so the folded "already seen" line is there too.
      await page.locator('.text-card').first().click()
      await expect(page.locator('.reader-title')).toBeVisible() // v0.18: it opens through a view transition
      await page.goBack()
      await expect(page.locator('.card').first()).toBeVisible()
      // v0.27.2: the card just read folds into "already seen" after a moment; measure once the page is still.
      await expect(page.locator('.stack > .card.just-read, .stack > .card.folding')).toHaveCount(0, { timeout: 8000 })
      await page.waitForTimeout(800)

      const problems: string[] = []
      await page.evaluate(() => (document.querySelector('.pane:not(.pane-away)') ?? window).scrollTo(0, 0))
      for (const sel of ON_SKY) {
        const loc = page.locator(sel).first()
        if (!(await loc.count()) || !(await loc.isVisible())) continue
        const r = await measure(loc)
        if (r.ratio < r.needed) problems.push(`${sel}: ${r.ratio.toFixed(2)}:1 (needs ${r.needed}:1) text rgb(${r.text.map(Math.round)}) on rgb(${r.bg.map(Math.round)})`)
      }
      expect(problems, problems.join('\n')).toEqual([])
    })

    test(`${scheme} mode at ${when}: cards pass axe`, async ({ page }) => {
      await openFeed(page, scheme, h, m)
      const results = await new AxeBuilder({ page }).include('.card').withTags(['wcag2a', 'wcag2aa']).analyze()
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
    })
  }

  test(`${scheme} mode: every other screen passes axe`, async ({ page }) => {
    test.setTimeout(120_000) // 13 screens through axe: slow when the whole suite runs at once
    await openFeed(page, scheme, 11, 0)
    const screens = ['/tu', '/tu/feed', '/tu/ciudad', '/tu/cielo', '/tu/fuentes', '/tu/filtros', '/tu/anadir', '/quien', '/como-funciona', '/novedades', '/empezar', '/unirse/plan/broken']
    const problems: string[] = []
    for (const hash of screens) {
      await page.goto('/en' + hash)
      await page.waitForTimeout(500)
      // Let the page's settle-in (play-once rises and fades) finish: axe reads half-faded text as low contrast.
      await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity || !!(a as Animation & { timeline: unknown }).timeline?.constructor?.name?.includes('Scroll')), undefined, { timeout: 5000 }).catch(() => {})
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
      problems.push(...r.violations.map((v) => `${hash} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`))
    }
    // The reader, opened from the feed.
    await page.goto('/en/')
    await page.locator('.text-card').first().click()
    await page.waitForTimeout(600)
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    problems.push(...r.violations.map((v) => `reader ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`))
    expect(problems).toEqual([])
  })
}
