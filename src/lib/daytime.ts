import { lookAt, luminance } from './sky'
import { saveNightWindow, skyHour } from './sun'

/** Part of the day, for the greeting, the living logo and the warm palette. */
export type DayPart = 'morning' | 'afternoon' | 'evening'

export function dayPart(date = new Date()): DayPart {
  const h = date.getHours()
  if (h >= 6 && h < 13) return 'morning'
  if (h >= 13 && h < 20) return 'afternoon'
  return 'evening'
}

/** Night by the clock: the same moment the home sky's ground turns dark (≈ 20:23 → 6:36, or the city's real sun). */
export function isNightAt(date = new Date()): boolean {
  return luminance(lookAt(skyHour(date)).ground) < 0.3
}

const darkMode = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches

/** The evening theme is on at night, or all day when the phone is in dark mode. */
export const themeAt = (date = new Date()): 'day' | 'night' => (isNightAt(date) || darkMode() ? 'night' : 'day')

/**
 * v0.16.2 — the browser tab's icon follows the same sky: the sun over the waves by day, a low golden sun at dawn
 * and dusk, a crescent moon at night (with a city, its real sunrise and sunset). The installed app icon stays the sun.
 */
export type TabIcon = 'day' | 'dusk' | 'night'
export function tabIconAt(date = new Date()): TabIcon {
  if (isNightAt(date)) return 'night'
  const h = skyHour(date)
  return h < 8.3 || h >= 17.6 ? 'dusk' : 'day'
}
const TAB_ICON_FILE: Record<TabIcon, string> = { day: '/favicon.svg', dusk: '/favicon-dusk.svg', night: '/favicon-night.svg' }

let lastDay = ''
/** Sets <html data-daypart/data-theme> and the status-bar colour for now (also right after the city changes). */
export function applyDayPart() {
  const today = new Date().toDateString()
  if (today !== lastDay) {
    lastDay = today
    saveNightWindow()
  }
  const root = document.documentElement
  root.dataset.daypart = dayPart()
  const theme = themeAt()
  if (root.dataset.theme !== theme) root.dataset.theme = theme
  // v0.24: "modo vela" — late at night (23:00–5:00) the evening theme turns warmer and dimmer.
  const h = new Date().getHours()
  const candle = theme === 'night' && (h >= 23 || h < 5)
  if (candle) root.dataset.candle = ''
  else delete root.dataset.candle
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'night' ? '#0C1129' : '#1E2952')
  const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  const file = TAB_ICON_FILE[tabIconAt()]
  if (icon && icon.getAttribute('href') !== file) icon.setAttribute('href', file)
}

/**
 * Keeps <html data-daypart="…" data-theme="…"> in sync so CSS can warm the colours as the day goes on
 * and switch every screen to the evening theme with the sky. Also tints the phone's status bar.
 */
export function trackDayPart(): () => void {
  const apply = applyDayPart
  apply()
  const id = setInterval(apply, 60 * 1000)
  const mq = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-color-scheme: dark)') : null
  mq?.addEventListener?.('change', apply)
  return () => {
    clearInterval(id)
    mq?.removeEventListener?.('change', apply)
  }
}

/** Height of the logo's sun (y in a 28×28 box): low at dawn/dusk, highest around 14:00. */
export function sunY(date = new Date()): number {
  const h = date.getHours() + date.getMinutes() / 60
  const t = Math.min(1, Math.abs(h - 14) / 8) // 0 at 14:00, 1 at 6:00 / 22:00
  return Math.round((8 + t * 5) * 10) / 10 // 8 (high) … 13 (low)
}
