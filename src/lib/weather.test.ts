import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { contrast, dimLook, mix, sceneAt, skyColorAt, skyText, weatherLook, lookAt } from './sky'
import { cityById, duskOf } from './sun'
import { CLEAR, getWeather, kindOf, layersOf, moonPath, moonPhase, parseWeather, STALE_MS, usable, type Weather } from './weather'

/** Open-Meteo's answer for Barcelona on 6 Dec 2026 at 13:15 (trimmed). */
const ANSWER = JSON.stringify({
  current: { time: '2026-12-06T13:15', temperature_2m: 15.1, weather_code: 3, cloud_cover: 93, wind_speed_10m: 11.4 },
  daily: { time: ['2026-12-06', '2026-12-07'], weather_code: [3, 0], temperature_2m_max: [15.2, 15.1] },
})
const bcn = cityById('barcelona')!

describe('reading the weather', () => {
  it('reads Open-Meteo: now and tomorrow', () => {
    const w = parseWeather(ANSWER, 'barcelona', 1000)
    expect(w).toMatchObject({ city: 'barcelona', at: 1000, code: 3, cloud: 93, temp: 15, wind: 11.4, tomorrow: { code: 0, max: 15 } })
    expect(w.days).toEqual([{ day: '2026-12-06', code: 3, max: 15, rain: -1 }, { day: '2026-12-07', code: 0, max: 15, rain: -1 }])
    expect(() => parseWeather('{"error":true}', 'barcelona')).toThrow()
  })

  it('names the weather and turns it into sky layers', () => {
    expect(kindOf(0)).toBe('clear')
    expect(kindOf(3, 93)).toBe('overcast')
    expect(kindOf(1, 60)).toBe('partly') // the cloud cover wins over a hopeful code
    expect(kindOf(45)).toBe('fog')
    expect(kindOf(61)).toBe('rain')
    expect(kindOf(81)).toBe('rain')
    expect(kindOf(53)).toBe('drizzle')
    expect(kindOf(95)).toBe('storm')
    const over = layersOf(parseWeather(ANSWER, 'barcelona'))
    expect(over.cover).toBeGreaterThan(0.85)
    expect(over.rain).toBe(0)
    expect(layersOf(null)).toEqual(CLEAR)
    expect(layersOf({ city: 'b', at: 0, code: 61, cloud: 100, temp: 9, wind: 50 }).rain).toBe(0.8)
    expect(layersOf({ city: 'b', at: 0, code: 61, cloud: 100, temp: 9, wind: 50 }).wind).toBe(1)
  })

  it('uses an answer for up to 3 hours, only for its own city', () => {
    const w: Weather = { city: 'barcelona', at: 0, code: 3, cloud: 90, temp: 15, wind: 5 }
    expect(usable(w, 'barcelona', STALE_MS - 1)).toBe(w)
    expect(usable(w, 'barcelona', STALE_MS + 1)).toBeNull()
    expect(usable(w, 'madrid', 10)).toBeNull()
    expect(usable(w, undefined, 10)).toBeNull()
  })
})

describe('asking Open-Meteo', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.useRealTimers())

  it('asks once, keeps the answer 30 minutes', async () => {
    const fetcher = vi.fn(async () => new Response(ANSWER))
    const w = await getWeather(bcn, fetcher as unknown as typeof fetch)
    expect(w?.temp).toBe(15)
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(String((fetcher.mock.calls[0] as unknown[])[0])).toMatch(/^https:\/\/api\.open-meteo\.com\/v1\/forecast\?latitude=41\.3/)
    await getWeather(bcn, fetcher as unknown as typeof fetch)
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('no answer → the last one if under 3 hours old, else nothing (a clear sky); never throws', async () => {
    const fail = vi.fn(async () => {
      throw new Error('offline')
    })
    expect(await getWeather(bcn, fail as unknown as typeof fetch)).toBeNull()
    localStorage.setItem('sf.weather.v1', JSON.stringify({ city: 'barcelona', at: Date.now() - 60 * 60 * 1000, code: 61, cloud: 100, temp: 11, wind: 10 }))
    expect((await getWeather(bcn, fail as unknown as typeof fetch))?.code).toBe(61)
    localStorage.setItem('sf.weather.v1', JSON.stringify({ city: 'barcelona', at: Date.now() - 4 * 60 * 60 * 1000, code: 61, cloud: 100, temp: 11, wind: 10 }))
    expect(await getWeather(bcn, fail as unknown as typeof fetch)).toBeNull()
    const bad = vi.fn(async () => new Response('nope', { status: 500 }))
    expect(await getWeather(bcn, bad as unknown as typeof fetch)).toBeNull()
  })

  it('gives up after 3 seconds', async () => {
    vi.useFakeTimers()
    const hang = vi.fn((_url: string, init?: RequestInit) => new Promise<Response>((_, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('aborted')))))
    const p = getWeather(bcn, hang as unknown as typeof fetch)
    await vi.advanceTimersByTimeAsync(3100)
    expect(await p).toBeNull()
  })

  it('without a city there is no request at all', async () => {
    const fetcher = vi.fn()
    expect(await getWeather(undefined, fetcher as unknown as typeof fetch)).toBeNull()
    expect(fetcher).not.toHaveBeenCalled()
  })
})

describe('the sky with weather', () => {
  it('greys the sky for clouds, keeps the hour, and the text stays readable', () => {
    const clear = lookAt(13)
    const grey = weatherLook(clear, layersOf(parseWeather(ANSWER, 'barcelona')))
    expect(grey.sky[0]).not.toBe(clear.sky[0])
    expect(weatherLook(clear, CLEAR)).toBe(clear)
    // Every 15 minutes of the day, in every kind of weather: text on the sky meets 4.5:1.
    const kinds = [CLEAR, layersOf({ city: 'b', at: 0, code: 3, cloud: 95, temp: 9, wind: 5 }), layersOf({ city: 'b', at: 0, code: 63, cloud: 100, temp: 9, wind: 30 }), layersOf({ city: 'b', at: 0, code: 45, cloud: 60, temp: 9, wind: 0 })]
    // v0.24: the sky's colours shift with the season, so check deep winter and high summer.
    for (const [mo, dd] of [[11, 6], [0, 15], [6, 15]])
    for (const w of kinds)
      for (let m = 0; m < 24 * 60; m += 15) {
        const d = new Date(2026, mo, dd, Math.floor(m / 60), m % 60)
        const scene = sceneAt(d, 240, w)
        const ink = skyText(scene, 240)
        // Same spots the app checks: the title at 60 px, the greeting at 100 px.
        expect(contrast(ink.heroInk, skyColorAt(scene.look, 60, 260))).toBeGreaterThanOrEqual(4.5)
        expect(contrast(ink.heroSub, skyColorAt(scene.look, 100, 260))).toBeGreaterThanOrEqual(4.5)
        // (The city line below it has its own soft backing; it's checked on real pixels in e2e/sky.spec.ts.)
      }
  })

  it('v0.55: the opening and Buenos días stay readable on their tall sky, and Hecho por hoy at dusk', () => {
    const kinds = [CLEAR, layersOf({ city: 'b', at: 0, code: 3, cloud: 95, temp: 9, wind: 5 }), layersOf({ city: 'b', at: 0, code: 63, cloud: 100, temp: 9, wind: 30 }), layersOf({ city: 'b', at: 0, code: 45, cloud: 60, temp: 9, wind: 0 })]
    const low: string[] = []
    const read = (d: Date, w: (typeof kinds)[number], horizon: number, spots: number[], what: string, veil = 0) => {
      const scene = sceneAt(d, horizon, w)
      const ink = skyText(scene, horizon).heroInk
      for (const y of spots) {
        const c = contrast(ink, mix(skyColorAt(scene.look, y, horizon + 20), '#0a0e22', y >= 80 ? veil : 0))
        if (c < 4.5) low.push(`${what} ${d.getMonth() + 1}/${d.getHours()}:${d.getMinutes()} y${y} ${c.toFixed(2)}`)
      }
    }
    for (const mo of [0, 6, 11]) for (const w of kinds) {
      for (let m = 0; m < 24 * 60; m += 15) {
        const d = new Date(2026, mo, 15, Math.floor(m / 60), m % 60)
        for (const h of [470, 581, 650]) read(d, w, h, [30, 60], 'opening')
        if (m >= 5 * 60 && m < 13 * 60) read(d, w, 597, [30, 60, 90, 115], 'morning')
        const now = duskOf(d) ?? d // (the sky's own clock here: no city set)
        read(now, w, 284, [40, 80, 110, 150], 'done', 0.28) // its veil, 22-scenes.css
      }
    }
    expect(low).toEqual([])
  })

  it('hides the sun behind thick clouds and the stars behind any', () => {
    const noon = new Date(2026, 11, 6, 13)
    expect(sceneAt(noon, 240, layersOf({ city: 'b', at: 0, code: 3, cloud: 93, temp: 15, wind: 5 })).sun?.diffuse).toBe(true)
    expect(sceneAt(noon, 240).sun?.diffuse).toBe(false)
    const night = new Date(2026, 11, 6, 23)
    expect(sceneAt(night, 240, layersOf({ city: 'b', at: 0, code: 3, cloud: 93, temp: 9, wind: 5 })).stars).toBeLessThan(0.1)
    expect(sceneAt(night, 240).stars).toBeGreaterThan(0.9)
  })

  it('knows the moon: new on 9 Dec 2026, full on 24 Dec 2026, and draws its lit side', () => {
    const near = (a: number, b: number) => Math.min(Math.abs(a - b), 1 - Math.abs(a - b))
    expect(near(moonPhase(new Date(Date.UTC(2026, 11, 9, 0))), 0)).toBeLessThan(0.04)
    expect(near(moonPhase(new Date(Date.UTC(2026, 11, 24, 0))), 0.5)).toBeLessThan(0.04)
    expect(moonPath(0.25, 15)).toMatch(/^M 15 0 A 15 15 0 0 1 15 30 A 0\.00 15/) // first quarter: the right half lit
    expect(moonPath(0.75, 15)).toMatch(/^M 15 0 A 15 15 0 0 0 15 30/) // last quarter: left half
  })
})

describe('v0.17 — the week’s forecast for Ciudad', () => {
  const week = JSON.stringify({
    current: { temperature_2m: 15, weather_code: 0, cloud_cover: 5, wind_speed_10m: 4 },
    daily: { time: ['2026-12-06', '2026-12-07', '2026-12-12', '2026-12-13'], weather_code: [0, 3, 61, 2], temperature_2m_max: [15.4, 14.2, 12.6, 13], precipitation_probability_max: [0, 20, 85, 65] },
  })
  it('reads each day, and says when a day looks wet', async () => {
    const { forecastFor, isWet } = await import('./weather')
    const w = parseWeather(week, 'barcelona')
    expect(forecastFor(w, '2026-12-12')).toEqual({ day: '2026-12-12', code: 61, max: 13, rain: 85 })
    expect(isWet(forecastFor(w, '2026-12-12'))).toBe(true) // rain
    expect(isWet(forecastFor(w, '2026-12-13'))).toBe(true) // partly cloudy but 65 % chance
    expect(isWet(forecastFor(w, '2026-12-07'))).toBe(false)
    expect(forecastFor(null, '2026-12-12')).toBeUndefined()
    expect(isWet(undefined)).toBe(false)
  })
  it('asks Open-Meteo for 8 days with the chance of rain', async () => {
    const { weatherUrl } = await import('./weather')
    expect(weatherUrl(bcn)).toContain('forecast_days=8')
    expect(weatherUrl(bcn)).toContain('precipitation_probability_max')
  })
})

describe('v0.34 — Aspecto "Oscura": the dimmed day sky', () => {
  it('reads as evening all day and text on it meets 4.5:1, in every weather and season', () => {
    const kinds = [CLEAR, layersOf({ city: 'b', at: 0, code: 3, cloud: 95, temp: 9, wind: 5 }), layersOf({ city: 'b', at: 0, code: 63, cloud: 100, temp: 9, wind: 30 }), layersOf({ city: 'b', at: 0, code: 45, cloud: 60, temp: 9, wind: 0 })]
    for (const [mo, dd] of [[11, 6], [0, 15], [6, 15]])
      for (const w of kinds)
        for (let m = 0; m < 24 * 60; m += 15) {
          const scene = sceneAt(new Date(2026, mo, dd, Math.floor(m / 60), m % 60), 240, w, true)
          const ink = skyText(scene, 240)
          expect(contrast(ink.heroInk, skyColorAt(scene.look, 60, 260))).toBeGreaterThanOrEqual(4.5)
          expect(contrast(ink.heroSub, skyColorAt(scene.look, 100, 260))).toBeGreaterThanOrEqual(4.5)
        }
  })
  it('leaves the night sky as it is, with its stars', () => {
    expect(dimLook(lookAt(23.5)).sky).toEqual(lookAt(23.5).sky)
    expect(sceneAt(new Date(2026, 11, 6, 13), 240, CLEAR, true).stars).toBe(0)
  })
})
