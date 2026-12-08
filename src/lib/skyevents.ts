import * as A from 'astronomy-engine'

/**
 * v0.24 — the real sky over your city, worked out on the phone (astronomy-engine, MIT, no keys, no network).
 * Loaded on demand (`import('./skyevents')`) so the Feed doesn't carry it.
 *
 * Never invent: everything here is computed (sun, moon, planets, eclipses, solstices, full moons), except the
 * meteor showers' peak nights, which are the International Meteor Organization's yearly dates (`METEORS`).
 */

import { METEORS, compass, type Compass } from './skyevents-light'
export { METEORS, compass, meteorsTonight, type Compass } from './skyevents-light'

export type MoonName = 'new' | 'waxingCrescent' | 'firstQuarter' | 'waxingGibbous' | 'full' | 'waningGibbous' | 'lastQuarter' | 'waningCrescent'
/** Moon phase name from its ecliptic angle (0 new, 90 first quarter, 180 full, 270 last quarter); the exact phases get ±6° (≈12 h). */
export function moonName(angle: number): MoonName {
  const a = ((angle % 360) + 360) % 360
  const near = (x: number) => Math.abs(((a - x + 540) % 360) - 180) <= 6
  if (near(0)) return 'new'
  if (near(90)) return 'firstQuarter'
  if (near(180)) return 'full'
  if (near(270)) return 'lastQuarter'
  return a < 90 ? 'waxingCrescent' : a < 180 ? 'waxingGibbous' : a < 270 ? 'waningGibbous' : 'waningCrescent'
}

export type SkyEvent =
  | { kind: 'meteors'; id: string; date: Date; dir: Compass; from: number }
  | { kind: 'fullMoon'; date: Date }
  | { kind: 'season'; id: 'spring' | 'summer' | 'autumn' | 'winter'; date: Date }
  | { kind: 'solarEclipse'; date: Date; eclipse: 'partial' | 'annular' | 'total'; percent: number }
  | { kind: 'lunarEclipse'; date: Date; eclipse: 'partial' | 'total' }

const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

/** Real sky events over the city between `from` and `from + days`, in time order. */
export function eventsBetween(from: Date, days: number, lat: number, lon: number): SkyEvent[] {
  const to = new Date(from.getTime() + days * 86400000)
  const obs = new A.Observer(lat, lon, 0)
  const out: SkyEvent[] = []
  const inRange = (d: Date) => d >= from && d < to
  // Meteor showers: the peak night, from its usual hour.
  for (let y = from.getFullYear(); y <= to.getFullYear(); y++)
    for (const m of METEORS) {
      const d = new Date(y, m.month - 1, m.day, 21, 0)
      if (inRange(d) || sameDay(d, from)) out.push({ kind: 'meteors', id: m.id, date: d, dir: m.dir, from: m.from })
    }
  // Full moons.
  let t: Date = new Date(from.getTime() - 86400000)
  for (let i = 0; i < 6; i++) {
    const f = A.SearchMoonPhase(180, t, 40)
    if (!f || f.date >= to) break
    if (f.date >= from || sameDay(f.date, from)) out.push({ kind: 'fullMoon', date: f.date })
    t = new Date(f.date.getTime() + 86400000)
  }
  // Solstices and equinoxes.
  for (let y = from.getFullYear(); y <= to.getFullYear(); y++) {
    const s = A.Seasons(y)
    const list: [Date, 'spring' | 'summer' | 'autumn' | 'winter'][] = [[s.mar_equinox.date, 'spring'], [s.jun_solstice.date, 'summer'], [s.sep_equinox.date, 'autumn'], [s.dec_solstice.date, 'winter']]
    for (const [d, id] of list) if (inRange(d) || sameDay(d, from)) out.push({ kind: 'season', id, date: d })
  }
  // Solar eclipses seen from the city (with the sun above the horizon at the peak).
  let se = A.SearchLocalSolarEclipse(new Date(from.getTime() - 86400000), obs)
  for (let i = 0; i < 4 && se.peak.time.date < to; i++) {
    const d = se.peak.time.date
    if ((d >= from || sameDay(d, from)) && se.peak.altitude > 0)
      out.push({ kind: 'solarEclipse', date: d, eclipse: se.kind as 'partial' | 'annular' | 'total', percent: Math.round(se.obscuration * 100) })
    se = A.NextLocalSolarEclipse(se.peak.time, obs)
  }
  // Lunar eclipses (partial or total) with the moon up over the city at the peak.
  let le = A.SearchLunarEclipse(new Date(from.getTime() - 86400000))
  for (let i = 0; i < 4 && le.peak.date < to; i++) {
    const d = le.peak.date
    if ((d >= from || sameDay(d, from)) && (le.kind === 'partial' || le.kind === 'total')) {
      const eq = A.Equator(A.Body.Moon, d, obs, true, true)
      if (A.Horizon(d, obs, eq.ra, eq.dec, 'normal').altitude > 0) out.push({ kind: 'lunarEclipse', date: d, eclipse: le.kind })
    }
    le = A.NextLunarEclipse(le.peak)
  }
  return out.sort((a, b) => a.date.getTime() - b.date.getTime())
}

export type PlanetId = 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn'
const PLANETS: [PlanetId, A.Body][] = [['venus', A.Body.Venus], ['jupiter', A.Body.Jupiter], ['mars', A.Body.Mars], ['saturn', A.Body.Saturn], ['mercury', A.Body.Mercury]]

export interface PlanetTonight {
  id: PlanetId
  /** 'dusk' = already up when it gets dark; 'rises' = comes up later. */
  when: 'dusk' | 'rises'
  /** Where to look when it first shows (dusk) or when it rises. */
  dir: Compass
  /** First and last time it's well up (≥ 10°) in a dark sky, within tonight's window. */
  from: Date
  until: Date
  /** Up the whole window. */
  allNight: boolean
  bright: boolean
}

export interface TonightSky {
  sunrise: Date | null
  sunset: Date | null
  moon: { name: MoonName; lit: number; rise: Date | null; set: Date | null }
  planets: PlanetTonight[]
  /** Tonight's events (meteors, full moon, an eclipse, a solstice) — the first is the one to tell. */
  tonight: SkyEvent[]
  /** The next few events after tonight. */
  next: SkyEvent[]
}

const altOf = (body: A.Body, d: Date, obs: A.Observer) => {
  const eq = A.Equator(body, d, obs, true, true)
  return A.Horizon(d, obs, eq.ra, eq.dec, 'normal')
}

/** Tonight's sky over a city: sun, moon, planets you can see, tonight's event and the next ones. */
export function tonightSky(now: Date, lat: number, lon: number): TonightSky {
  const obs = new A.Observer(lat, lon, 0)
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const early = now.getHours() < 6 // after midnight: "tonight" is the night we're in
  const dayStart = early ? new Date(midnight.getTime() - 86400000) : midnight
  const sunrise = A.SearchRiseSet(A.Body.Sun, obs, +1, now, 1)?.date ?? null
  const sunset = A.SearchRiseSet(A.Body.Sun, obs, -1, dayStart, 1)?.date ?? null

  // Tonight's window: from 45 min after sunset to 01:00 (or from now, when it's already dark).
  const winStart = new Date(Math.max((sunset?.getTime() ?? dayStart.getTime() + 19 * 3600000) + 45 * 60000, now.getTime() - 5 * 60000))
  const winEnd = early ? new Date(midnight.getTime() + 5.5 * 3600000) : new Date(midnight.getTime() + 25 * 3600000)
  const planets: PlanetTonight[] = []
  if (winStart < winEnd)
    for (const [id, body] of PLANETS) {
      let first: { d: Date; az: number } | null = null
      let last: Date | null = null
      let all = true
      for (let t = winStart.getTime(); t <= winEnd.getTime(); t += 10 * 60000) {
        const d = new Date(t)
        const p = altOf(body, d, obs)
        const dark = altOf(A.Body.Sun, d, obs).altitude < -6
        if (p.altitude >= 10 && dark) {
          if (!first) first = { d, az: p.azimuth }
          last = d
        } else all = false
      }
      if (!first || !last) continue
      const mag = A.Illumination(body, first.d).mag
      planets.push({ id, when: first.d.getTime() - winStart.getTime() < 15 * 60000 ? 'dusk' : 'rises', dir: compass(first.az), from: first.d, until: last, allNight: all, bright: mag < -1.5 })
    }

  const angle = A.MoonPhase(now)
  const lit = Math.round(A.Illumination(A.Body.Moon, now).phase_fraction * 100)
  const moonRise = A.SearchRiseSet(A.Body.Moon, obs, +1, early ? dayStart : now, 1)?.date ?? null
  const moonSet = A.SearchRiseSet(A.Body.Moon, obs, -1, early ? dayStart : now, 1.2)?.date ?? null

  const events = eventsBetween(dayStart, 120, lat, lon)
  const nightEnd = new Date(dayStart.getTime() + 30 * 3600000) // until 6:00 the next morning
  const isTonight = (e: SkyEvent) => (e.kind === 'solarEclipse' || e.kind === 'season' ? sameDay(e.date, early ? now : dayStart) : e.date >= new Date(dayStart.getTime() + 12 * 3600000) && e.date < nightEnd)
  const tonight = events.filter(isTonight).sort((a, b) => rankOf(a) - rankOf(b))
  const next = events.filter((e) => !tonight.includes(e) && e.date > now).slice(0, 3)
  return { sunrise, sunset, moon: { name: moonName(angle), lit, rise: moonRise, set: moonSet }, planets, tonight, next }
}

const rankOf = (e: SkyEvent) => ({ solarEclipse: 0, lunarEclipse: 1, meteors: 2, season: 3, fullMoon: 4 })[e.kind]
