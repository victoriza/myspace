import { expect, test, devices } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, seedReturningUser } from './fixtures'

/** v0.20.1 — no page is ever wider than the phone (the sub-page slide-in used to widen it on Android, pushing the tab bar's labels off-screen). */
test.use({ ...devices['Pixel 7'] })
const at = Date.UTC(2026, 11, 7, 9, 30)

for (const path of ['/en/#/', '/en/#/city', '/en/#/city/musica', '/en/#/city/salas', '/en/#/city/sala/harlem', '/en/#/city/cine', '/en/#/you', '/en/#/you/feed', '/en/#/you/city'])
  test(`${path}: as wide as the phone, tab bar fully on screen`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.clock.setFixedTime(new Date(at))
    await mockNetwork(page, at)
    await seedReturningUser(page, pkg.version, { city: 'barcelona' })
    await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(at).toDateString())
    await page.goto('/en/#/')
    await page.waitForTimeout(1500)
    await page.goto(path) // arrive the way people do, through the slide-in
    await page.waitForTimeout(1500)
    const r = await page.evaluate(() => {
      const nav = document.querySelector('nav[aria-label="Main"]')!.getBoundingClientRect()
      const labels = [...document.querySelectorAll('nav[aria-label="Main"] button')].map((b) => b.getBoundingClientRect().bottom)
      return { sw: document.documentElement.scrollWidth, iw: window.innerWidth, vh: window.visualViewport!.height, navBottom: nav.bottom, labelBottom: Math.max(...labels) }
    })
    expect(r.sw).toBe(412)
    expect(r.iw).toBe(412)
    expect(r.labelBottom).toBeLessThanOrEqual(r.vh + 0.5)
  })
