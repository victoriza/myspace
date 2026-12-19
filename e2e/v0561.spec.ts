import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, mockWeather, morningSeen, seedReturningUser, still } from './fixtures'

/** v0.56.1 — a phone whose British voice is broken: Balcó reads with another one; if none works, it says where to look. */
const now = Date.UTC(2026, 11, 11, 12, 0)
async function listen(page: Page, works: string | null) {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.clock.setFixedTime(new Date(now))
  await page.addInitScript((ok) => {
    const voices = [['English United Kingdom', 'en_GB'], ['English United States', 'en_US']].map(([name, lang]) => ({ name, lang, voiceURI: name, localService: true, default: false }))
    class U { text: string; voice = null; lang = ''; rate = 1; onstart?: () => void; onerror?: (e: unknown) => void; constructor(t: string) { this.text = t } }
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: U })
    Object.defineProperty(window, 'speechSynthesis', { value: {
      getVoices: () => voices, cancel() {}, addEventListener() {}, removeEventListener() {},
      speak: (u: U) => setTimeout(() => (u.lang === ok ? u.onstart?.() : u.onerror?.({ error: 'synthesis-failed' })), 5),
    } })
  }, works)
  await still(page)
  await mockNetwork(page, now)
  await mockWeather(page, 'sunny', now)
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await morningSeen(page)
  await page.goto('/en/')
  await page.locator('.feed-list .story').nth(1).click()
  await page.locator('.listen-pill').click()
}

test('reads with another of the phone’s voices and names it', async ({ page }) => {
  await listen(page, 'en-US')
  await expect(page.locator('.listen-player')).toContainText('English United States')
  await expect(page.locator('.listen-error')).toHaveCount(0)
})

test('when no voice works it stops and says where to look, without technical words', async ({ page }) => {
  await listen(page, null)
  const hint = page.locator('.listen-error')
  await expect(hint).toContainText('Text-to-speech')
  await expect(hint).not.toContainText('synthesis')
  const player = (await page.locator('.listen-player').boundingBox())!
  expect(player.y + player.height).toBeLessThanOrEqual(740)
})
