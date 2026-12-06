/**
 * The sky's weather (v0.16), only with a city picked: Open-Meteo, free and without keys, read straight from
 * the phone (it allows any site). One small request in the background, never waited for.
 *
 * Order: a fresh answer (under 30 min) → the last answer if it's under 3 hours old → a clear sky.
 * Without a real answer the app says nothing about the weather (the sky is simply sunny / a clear night).
 * The moon's phase is worked out on the phone.
 */
import type { City } from './sun'

export type WeatherKind = 'clear' | 'mostlyClear' | 'partly' | 'overcast' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm'

export interface Weather {
  city: string
  /** When it was fetched (ms). */
  at: number
  code: number
  /** % of sky covered. */
  cloud: number
  temp: number
  /** km/h */
  wind: number
  tomorrow?: { code: number; max: number }
  /** v0.17: the next days (today first), for Ciudad's week and weekend. */
  days?: DayForecast[]
}

/** One day's forecast: WMO code, highest temperature and the chance of rain (%, −1 when unknown). */
export interface DayForecast {
  day: string
  code: number
  max: number
  rain: number
}

/** What the sky draws: each 0…1. All zero = clear. */
export interface WeatherLayers {
  cover: number
  rain: number
  fog: number
  wind: number
  snow: number
}

export const CLEAR: WeatherLayers = { cover: 0, rain: 0, fog: 0, wind: 0, snow: 0 }

const KEY = 'sf.weather.v1'
export const FRESH_MS = 30 * 60 * 1000
export const STALE_MS = 3 * 60 * 60 * 1000
const TIMEOUT_MS = 3000

export function kindOf(code: number, cloud = -1): WeatherKind {
  if (code >= 95) return 'storm'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow'
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain'
  if (code >= 51 && code <= 57) return 'drizzle'
  if (code === 45 || code === 48) return 'fog'
  if (code === 3 || cloud >= 85) return 'overcast'
  if (code === 2 || cloud >= 45) return 'partly'
  if (code === 1 || cloud >= 15) return 'mostlyClear'
  return 'clear'
}

const clamp = (n: number) => Math.min(1, Math.max(0, n))

/** Weather → what the sky draws. */
export function layersOf(w: Weather | null): WeatherLayers {
  if (!w) return CLEAR
  const kind = kindOf(w.code, w.cloud)
  const byKind: Record<WeatherKind, number> = { clear: 0, mostlyClear: 0.2, partly: 0.5, overcast: 0.9, fog: 0.6, drizzle: 0.8, rain: 0.9, snow: 0.85, storm: 1 }
  const cover = clamp(Math.max(byKind[kind], w.cloud >= 0 ? (w.cloud / 100) * 0.95 : 0))
  return {
    cover: kind === 'clear' ? Math.min(cover, 0.12) : cover,
    rain: kind === 'drizzle' ? 0.4 : kind === 'rain' ? 0.8 : kind === 'storm' ? 1 : 0,
    fog: kind === 'fog' ? 1 : 0,
    wind: clamp((w.wind - 18) / 25),
    snow: kind === 'snow' ? 0.8 : 0,
  }
}

/** The weather to use now: fresh, or up to 3 hours old; otherwise none (a clear sky). */
export function usable(w: Weather | null, city: string | undefined, now = Date.now()): Weather | null {
  return w && city && w.city === city && now - w.at < STALE_MS ? w : null
}

export function loadWeather(): Weather | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) || 'null') as Weather | null
  } catch {
    return null
  }
}
function saveWeather(w: Weather) {
  try {
    localStorage.setItem(KEY, JSON.stringify(w))
  } catch {
    /* storage can be unavailable */
  }
}

export function weatherUrl(c: City): string {
  return (
    `https://api.open-meteo.com/v1/forecast?latitude=${c.lat.toFixed(3)}&longitude=${c.lon.toFixed(3)}` +
    '&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m&daily=weather_code,temperature_2m_max,precipitation_probability_max&timezone=auto&forecast_days=8'
  )
}

/** Reads Open-Meteo's answer. Throws when it isn't one. */
export function parseWeather(text: string, city: string, now = Date.now()): Weather {
  const d = JSON.parse(text) as {
    current?: { temperature_2m?: number; weather_code?: number; cloud_cover?: number; wind_speed_10m?: number }
    daily?: { time?: string[]; weather_code?: number[]; temperature_2m_max?: number[]; precipitation_probability_max?: (number | null)[] }
  }
  const c = d.current
  if (!c || typeof c.weather_code !== 'number' || typeof c.temperature_2m !== 'number') throw new Error('no weather')
  const tc = d.daily?.weather_code?.[1]
  const tm = d.daily?.temperature_2m_max?.[1]
  const days: DayForecast[] = []
  const dd = d.daily
  for (let i = 0; i < (dd?.time?.length ?? 0); i++) {
    const code = dd?.weather_code?.[i]
    const max = dd?.temperature_2m_max?.[i]
    const rain = dd?.precipitation_probability_max?.[i]
    if (typeof code !== 'number' || typeof max !== 'number' || !/^\d{4}-\d\d-\d\d$/.test(dd!.time![i])) continue
    days.push({ day: dd!.time![i], code, max: Math.round(max), rain: typeof rain === 'number' ? Math.round(rain) : -1 })
  }
  return {
    city,
    at: now,
    code: c.weather_code,
    cloud: typeof c.cloud_cover === 'number' ? c.cloud_cover : -1,
    temp: Math.round(c.temperature_2m),
    wind: c.wind_speed_10m ?? 0,
    tomorrow: typeof tc === 'number' && typeof tm === 'number' ? { code: tc, max: Math.round(tm) } : undefined,
    days: days.length ? days : undefined,
  }
}

let inflight: Promise<Weather | null> | null = null

/**
 * The weather for a city: the saved one while fresh, else a new request (3 s at most).
 * Never throws: on any failure it returns what's still usable (≤ 3 h old) or null.
 */
export function getWeather(city: City | undefined, fetcher: typeof fetch = fetch, now = Date.now()): Promise<Weather | null> {
  if (!city) return Promise.resolve(null)
  const saved = loadWeather()
  if (saved && saved.city === city.id && now - saved.at < FRESH_MS) return Promise.resolve(saved)
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve(usable(saved, city.id, now))
  if (inflight) return inflight
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = setTimeout(() => ctrl?.abort(), TIMEOUT_MS)
  inflight = fetcher(weatherUrl(city), { signal: ctrl?.signal, credentials: 'omit' })
    .then(async (res) => {
      if (!res.ok) throw new Error(`weather ${res.status}`)
      const w = parseWeather(await res.text(), city.id, Date.now())
      saveWeather(w)
      return w
    })
    .catch(() => usable(saved, city.id, Date.now()))
    .finally(() => {
      clearTimeout(timer)
      inflight = null
    })
  return inflight
}

/** v0.17 — Ciudad: a day's forecast, if we have one for it. */
export function forecastFor(w: Weather | null, day: string): DayForecast | undefined {
  return w?.days?.find((d) => d.day === day)
}

/** Wet enough to say so: rain, drizzle, snow or storms, or a good chance of rain. */
export function isWet(f: DayForecast | undefined): boolean {
  if (!f) return false
  const k = kindOf(f.code)
  return k === 'drizzle' || k === 'rain' || k === 'snow' || k === 'storm' || f.rain >= 60
}

/* ------------------------------------------------------------------ the moon */

const SYNODIC = 29.530588853
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14)

/** 0 = new moon, 0.5 = full, back to 1. */
export function moonPhase(date = new Date()): number {
  const days = (date.getTime() - NEW_MOON) / 86400000
  return (((days % SYNODIC) + SYNODIC) % SYNODIC) / SYNODIC
}

/**
 * The moon's shape as an SVG path in a box of radius r centred at (r, r): the lit part.
 * Waxing lights the right side, waning the left (as seen from the northern hemisphere).
 */
export function moonPath(phase: number, r: number): string {
  const p = ((phase % 1) + 1) % 1
  const lit = Math.cos(2 * Math.PI * p) // 1 new → -1 full → 1 new
  const rx = Math.abs(lit) * r
  const waxing = p < 0.5
  // Outer edge: a half circle on the lit side; inner edge: an ellipse (terminator).
  const sweepOuter = waxing ? 1 : 0
  const sweepInner = waxing ? (lit > 0 ? 0 : 1) : lit > 0 ? 1 : 0
  return `M ${r} 0 A ${r} ${r} 0 0 ${sweepOuter} ${r} ${2 * r} A ${rx.toFixed(2)} ${r} 0 0 ${sweepInner} ${r} 0 Z`
}
