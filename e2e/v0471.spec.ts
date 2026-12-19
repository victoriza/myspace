import { expect, test } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, seedReturningUser } from './fixtures'

/** v0.47.1 — the "New version · Update" bar sits above the sky's sun, so tapping Update never opens tonight's sky instead. */
test('the update bar is above the sun: its button gets the tap', async ({ page }) => {
  const now = Date.UTC(2026, 11, 15, 11, 0) // noon: the sun's tap target is on the sky; the bar is put at its height (as on Victor's phone at 16:06)
  await page.clock.setFixedTime(new Date(now))
  await mockNetwork(page, now)
  await mockWeather(page, 'sunny', now)
  await seedReturningUser(page, pkg.version, { city: 'barcelona', lang: 'ca' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(now).toDateString())
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/')
  const sun = page.locator('.sky-tap').first()
  await expect(sun).toBeAttached({ timeout: 20_000 })
  // The bar as the app draws it when a new version is waiting, at the sun's height.
  await page.evaluate(() => {
    const sun = document.querySelector('.sky-tap') as HTMLElement
    const pill = document.querySelector('.greeting-place')!
    const bar = document.createElement('div')
    bar.className = 'update-bar'
    bar.innerHTML = '<span>Nova versió disponible</span><button class="link-btn strong-ink">Actualitzar</button>'
    pill.after(bar)
    const r = sun.getBoundingClientRect(), b = bar.getBoundingClientRect()
    bar.style.translate = `0 ${r.top + r.height / 2 - b.top - b.height / 2}px`
  })
  // Where the sun sits under the bar, a tap lands on the bar (its button is right there), not on the sky.
  const hit = await page.evaluate(() => {
    const sun = (document.querySelector('.sky-tap') as HTMLElement).getBoundingClientRect()
    const el = document.elementFromPoint(sun.left + sun.width / 2, sun.top + sun.height / 2)
    return Boolean(el?.closest('.update-bar'))
  })
  expect(hit).toBe(true)
})
