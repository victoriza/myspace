import type { SkyLook } from './sky'
import { luminance } from './sky'

/** v0.50 — the balcony between the sky and the page. How tall it is, and how far its handrail sits above the sea's edge. */
export const BALCONY_H = 102
/** The sea's horizon, above the balcony's foot. */
export const SEA_H = 68
/** Ciudad: the city stands right behind the handrail, with only a thread of sea in front (v0.50.1). */
export const CITY_SEA_H = 52

/** The pot on the balcony follows the year: what's usually in flower on a Barcelona balcony that month. */
export type Plant = 'poinsettia' | 'narcissus' | 'geranium' | 'lavender' | 'chrysanthemum'
const BY_MONTH: Plant[] = ['poinsettia', 'narcissus', 'narcissus', 'geranium', 'geranium', 'lavender', 'lavender', 'geranium', 'geranium', 'chrysanthemum', 'chrysanthemum', 'poinsettia']
export const plantFor = (date: Date): Plant => BY_MONTH[date.getMonth()]

/** A cat sits on the handrail some nights: about one in four, the same all evening and past midnight. */
export function catTonight(date: Date): boolean {
  const evening = new Date(date.getTime() - 12 * 3_600_000) // after midnight is still last night
  const n = evening.getFullYear() * 372 + evening.getMonth() * 31 + evening.getDate()
  return (Math.imul(n, 2654435761) >>> 0) % 4 === 0
}

/** 0 by day, 1 at night, in between at dusk: how much the balcony and the city have darkened under this sky. */
export const nightOf = (look: SkyLook): number => Math.min(1, Math.max(0, (0.42 - luminance(look.sky[1])) / 0.32))
