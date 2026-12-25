import { sunTimes, type City } from './sun'

/**
 * v0.29 — the almanac line under the Feed's city line: one quiet line that changes day to day.
 * Two kinds, alternating by day: how much daylight there is (computed for your city, on the phone) and, in
 * Catalonia, what's in season. Never anything made up: the seasons come from the Generalitat's Canal Salut
 * "És temps de…" monographs (each product's months as that page gives them, without the "sometimes" extensions).
 */
export const ALMANAC_REF = {
  name: 'Canal Salut · És temps de…',
  url: 'https://canalsalut.gencat.cat/ca/vida-saludable/alimentacio/fruites-hortalisses/temps-de',
  checked: '2026-12-10',
}

/** Months are 1–12, inclusive; a range that wraps the year (Nov–Apr) is written from > to. */
export const IN_SEASON: { id: string; from: number; to: number }[] = [
  { id: 'calcots', from: 11, to: 4 },
  { id: 'cabbage', from: 10, to: 3 },
  { id: 'oranges', from: 10, to: 6 },
  { id: 'mandarins', from: 9, to: 2 },
  { id: 'broccoli', from: 11, to: 1 },
  { id: 'pumpkins', from: 9, to: 11 },
  { id: 'figs', from: 8, to: 11 },
  { id: 'cucumbers', from: 6, to: 10 },
  { id: 'peaches', from: 6, to: 9 },
  { id: 'onions', from: 7, to: 9 },
  { id: 'cherries', from: 5, to: 7 },
  { id: 'strawberries', from: 4, to: 5 },
]

const inRange = (m: number, from: number, to: number) => (from <= to ? m >= from && m <= to : m >= from || m <= to)

/** v0.66: what's in season, per city (its region's produce calendar). Barcelona: Catalonia's (Canal Salut). */
export const SEASONS: Record<string, typeof IN_SEASON> = { barcelona: IN_SEASON }

export function inSeason(month: number, list = IN_SEASON): string[] {
  return list.filter((p) => inRange(month, p.from, p.to)).map((p) => p.id)
}

/** Up to three of this month's products, turning day by day so the line doesn't repeat. */
export function seasonPick(date: Date, n = 3, list = IN_SEASON): string[] {
  const all = inSeason(date.getMonth() + 1, list)
  if (all.length <= n) return all
  const start = dayOfYear(date) % all.length
  return Array.from({ length: n }, (_, i) => all[(start + i) % all.length])
}

export function dayOfYear(date: Date): number {
  return Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 0)) / 86400000)
}

/** Daylight today (minutes) and the change since yesterday (minutes, rounded; 0 = about the same). */
export function daylight(date: Date, city: City): { minutes: number; change: number } | null {
  const today = sunTimes(date, city.lat, city.lon)
  const y = new Date(date)
  y.setDate(y.getDate() - 1)
  const yesterday = sunTimes(y, city.lat, city.lon)
  if (!today || !yesterday) return null
  const minutes = (today.set - today.rise) * 60
  const change = Math.round(minutes - (yesterday.set - yesterday.rise) * 60)
  return { minutes: Math.round(minutes), change }
}

export type AlmanacLine = { kind: 'season'; items: string[] } | { kind: 'light'; minutes: number; change: number }

/** Today's line: season and daylight take turns (odd days season, in Catalonia only); otherwise daylight. */
export function almanacFor(date: Date, city: City | undefined): AlmanacLine | null {
  if (!city) return null
  const season = SEASONS[city.id]
  if (season && dayOfYear(date) % 2 === 1) {
    const items = seasonPick(date, 3, season)
    if (items.length) return { kind: 'season', items }
  }
  const d = daylight(date, city)
  return d ? { kind: 'light', ...d } : null
}
