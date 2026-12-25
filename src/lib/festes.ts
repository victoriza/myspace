/**
 * v0.24 — Barcelona's festes on the sky. Fixed dates only (no events are claimed: the sky simply dresses up
 * on the day). Only with Barcelona picked as the city.
 *
 * - nadal: from Santa Llúcia (13 Dec) to Reis (6 Jan), a string of warm lights over the evening sky.
 * - reis: the evening of 5 Jan, three bright stars in the east.
 * - santjordi: 23 Apr, a rose (Feed greeting and Hecho por hoy).
 * - santjoan: the night of 23 Jun, a bonfire glow on the horizon and a few fireworks.
 * - merce: the night of 24 Sep, fireworks over the sea.
 * - capdany: New Year's Eve from 23:30 to 1:00, fireworks.
 */
export type Festa = 'nadal' | 'reis' | 'santjordi' | 'santjoan' | 'merce' | 'capdany'

/** v0.66: each city's festes (fixed dates); a city without any has none. */
const FESTES: Record<string, { at: (date: Date) => Festa | null; day: (date: Date) => Festa | null }> = {
  barcelona: { at: barcelonaAt, day: barcelonaDay },
}

export const festaAt = (date: Date, city: string | undefined): Festa | null => (city ? (FESTES[city]?.at(date) ?? null) : null)

/** The day's greeting for Hecho por hoy and the Feed, when there is one (Sant Jordi, Sant Joan, La Mercè, Reis, Nadal, Cap d'Any). */
export const festaDay = (date: Date, city: string | undefined): Festa | null => (city ? (FESTES[city]?.day(date) ?? null) : null)

function barcelonaAt(date: Date): Festa | null {
  const m = date.getMonth() + 1
  const d = date.getDate()
  const h = date.getHours() + date.getMinutes() / 60
  if ((m === 12 && d === 31 && h >= 23.5) || (m === 1 && d === 1 && h < 1)) return 'capdany'
  if (m === 1 && d === 5 && h >= 17) return 'reis'
  if ((m === 6 && d === 23 && h >= 21) || (m === 6 && d === 24 && h < 3)) return 'santjoan'
  if ((m === 9 && d === 24 && h >= 21) || (m === 9 && d === 25 && h < 1)) return 'merce'
  if (m === 4 && d === 23) return 'santjordi'
  if ((m === 12 && d >= 13) || (m === 1 && d <= 6)) return 'nadal'
  return null
}

function barcelonaDay(date: Date): Festa | null {
  const m = date.getMonth() + 1
  const d = date.getDate()
  if (m === 4 && d === 23) return 'santjordi'
  if (m === 6 && d === 23) return 'santjoan'
  if (m === 9 && d === 24) return 'merce'
  if (m === 1 && d === 5) return 'reis'
  if (m === 12 && (d === 24 || d === 25)) return 'nadal'
  if (m === 12 && d === 31) return 'capdany'
  return null
}

/** Fireworks play once a day (saved with the sky's other moments). */
export const hasFireworks = (f: Festa | null) => f === 'santjoan' || f === 'merce' || f === 'capdany'
