import { beforeAll, describe, expect, it } from 'vitest'
import { eventsBetween, meteorsTonight, moonName, tonightSky, compass } from './skyevents'
import { festaAt, festaDay, hasFireworks } from './festes'
import { sayingFor } from './sayings'
import { goodDay, sunsetSpot, weekendWalk, SUNSET_SPOTS, WALKS } from './outdoors'
import { pickPullQuote, withPullQuote } from './pullquote'
import { seasonOf, seasonLook, lookAt } from './sky'
import type { Weather } from './weather'

// The sky's times are Barcelona's: run these in Madrid time whatever the machine's zone (Node re-reads TZ).
beforeAll(() => {
  ;(globalThis as unknown as { process: { env: Record<string, string> } }).process.env.TZ = 'Europe/Madrid'
})
const BCN = [41.3874, 2.1686] as const

describe('v0.24 — the real sky', () => {
  it('finds the next events from 8 Dec 2026: Geminids, winter solstice, full moon, and the 2 Aug 2027 eclipse', () => {
    const ev = eventsBetween(new Date(2026, 11, 8), 270, ...BCN)
    const kinds = ev.map((e) => (e.kind === 'meteors' || e.kind === 'season' ? `${e.kind}:${e.id}` : e.kind))
    expect(kinds.slice(0, 3)).toEqual(['meteors:geminids', 'season:winter', 'fullMoon'])
    const eclipse = ev.find((e) => e.kind === 'solarEclipse')
    expect(eclipse && eclipse.kind === 'solarEclipse' && eclipse.eclipse).toBe('partial')
    expect(eclipse?.date.toISOString().slice(0, 10)).toBe('2027-08-02')
    expect(eclipse && eclipse.kind === 'solarEclipse' ? eclipse.percent : 0).toBeGreaterThan(70)
  })

  it('tonight over Barcelona (8 Dec 2026, 19:30): Saturn all night, Jupiter rising later, a new moon', () => {
    const s = tonightSky(new Date(2026, 11, 8, 19, 30), ...BCN)
    const saturn = s.planets.find((p) => p.id === 'saturn')
    expect(saturn?.when).toBe('dusk')
    expect(saturn?.allNight).toBe(true)
    expect(s.planets.find((p) => p.id === 'jupiter')?.when).toBe('rises')
    expect(s.moon.name).toBe('new')
    expect(s.tonight).toEqual([])
    expect(s.next[0].kind).toBe('meteors')
    expect(s.sunrise!.getHours()).toBe(8)
  })

  it('tells the Geminids on their night, also after midnight, and the solstice on its day', () => {
    expect(meteorsTonight(new Date(2026, 11, 13, 22))?.id).toBe('geminids')
    expect(meteorsTonight(new Date(2026, 11, 14, 2))?.id).toBe('geminids')
    expect(meteorsTonight(new Date(2026, 11, 14, 22))).toBeNull()
    expect(tonightSky(new Date(2026, 11, 13, 20), ...BCN).tonight[0].kind).toBe('meteors')
    const sol = tonightSky(new Date(2026, 11, 21, 12), ...BCN).tonight
    expect(sol.some((e) => e.kind === 'season' && e.id === 'winter')).toBe(true)
  })

  it('names the moon and the compass', () => {
    expect([0, 45, 90, 135, 180, 225, 270, 315].map(moonName)).toEqual(['new', 'waxingCrescent', 'firstQuarter', 'waxingGibbous', 'full', 'waningGibbous', 'lastQuarter', 'waningCrescent'])
    expect(moonName(355)).toBe('new')
    expect([0, 44, 90, 200, 300, 359].map(compass)).toEqual(['n', 'ne', 'e', 's', 'nw', 'n'])
  })
})

describe('v0.24 — festes (only Barcelona)', () => {
  const d = (m: number, day: number, h = 12) => new Date(2026, m - 1, day, h)
  it('dresses the sky on the right days', () => {
    expect(festaAt(d(12, 13, 19), 'barcelona')).toBe('nadal')
    expect(festaAt(d(12, 12, 19), 'barcelona')).toBeNull()
    expect(festaAt(d(1, 5, 19), 'barcelona')).toBe('reis')
    expect(festaAt(d(1, 7, 19), 'barcelona')).toBeNull()
    expect(festaAt(d(6, 23, 23), 'barcelona')).toBe('santjoan')
    expect(festaAt(d(6, 23, 12), 'barcelona')).toBeNull()
    expect(festaAt(d(9, 24, 22), 'barcelona')).toBe('merce')
    expect(festaAt(d(12, 31, 23, ), 'barcelona')).toBe('nadal')
    expect(festaAt(new Date(2026, 11, 31, 23, 40), 'barcelona')).toBe('capdany')
    expect(festaAt(d(4, 23), 'barcelona')).toBe('santjordi')
    expect(festaAt(d(4, 23), 'madrid')).toBeNull()
    expect(hasFireworks('santjoan') && hasFireworks('merce') && !hasFireworks('nadal')).toBe(true)
    expect(festaDay(d(4, 23), 'barcelona')).toBe('santjordi')
    expect(festaDay(d(12, 13), 'barcelona')).toBeNull()
  })
})

describe('v0.24 — a saying for the season', () => {
  it('picks the app language, else Spanish, and translates for English', () => {
    expect(sayingFor(new Date(2026, 11, 13), 'ca')).toEqual({ text: 'Per Santa Llúcia, un pas de puça.', lang: 'ca', translated: false })
    expect(sayingFor(new Date(2026, 11, 13), 'es')?.lang).toBe('es')
    expect(sayingFor(new Date(2027, 0, 10), 'ca')?.lang).toBe('es')
    expect(sayingFor(new Date(2027, 0, 10), 'en')?.translated).toBe(true)
    expect(sayingFor(new Date(2027, 6, 10), 'es')).toBeNull()
    expect(sayingFor(new Date(2026, 10, 15), 'es')?.text).toMatch(/Sant Martí/)
  })
})

describe('v0.24 — outdoors in Ciudad', () => {
  const w = (codes: number[], from = '2026-12-10', rain = 0, max = 18): Weather => ({
    city: 'barcelona', at: 0, code: codes[0], cloud: 5, temp: 15, wind: 5,
    days: codes.map((code, i) => ({ day: new Date(Date.parse(from) + i * 86400000).toISOString().slice(0, 10), code, max, rain })),
  })
  it('a sunset spot only on a clear day, before sunset, with places that cite their sources', () => {
    expect(sunsetSpot('barcelona', w([0]), '2026-12-10', 14, 17.3)).not.toBeNull()
    expect(sunsetSpot('barcelona', w([0]), '2026-12-10', 17, 17.3)).toBeNull()
    expect(sunsetSpot('barcelona', w([3]), '2026-12-10', 14, 17.3)).toBeNull()
    expect(sunsetSpot('barcelona', w([0], '2026-12-10', 80), '2026-12-10', 14, 17.3)).toBeNull()
    expect(sunsetSpot('barcelona', null, '2026-12-10', 14, 17.3)).toBeNull()
    expect(sunsetSpot('madrid', w([0]), '2026-12-10', 14, 17.3)).toBeNull()
    for (const o of [...SUNSET_SPOTS, ...WALKS]) expect(o.refs.length).toBeGreaterThan(0)
  })
  it('a walk on the first good day of the weekend; none when it rains or it’s too cold', () => {
    const weather = w([3, 3, 61, 0], '2026-12-10')
    expect(weekendWalk('barcelona', weather, ['2026-12-12', '2026-12-13'])?.day).toBe('2026-12-13')
    expect(weekendWalk('barcelona', w([61, 61, 61, 61]), ['2026-12-12', '2026-12-13'])).toBeNull()
    expect(goodDay(w([0], '2026-12-10', 0, 6), '2026-12-10')).toBe(false)
  })
})

describe('v0.24 — the reader as paper', () => {
  const para = (i: number) => `<p>Paragraph ${i} starts here and goes on for a while. This is a calm and plain sentence of the article that is long enough to stand on its own.</p>`
  it('sets one whole sentence from the middle as a pull quote, hidden from screen readers', () => {
    const html = Array.from({ length: 10 }, (_, i) => para(i)).join('')
    const pick = pickPullQuote(html)
    expect(pick?.after).toBeGreaterThanOrEqual(3)
    expect(pick?.quote).toBe('This is a calm and plain sentence of the article that is long enough to stand on its own.')
    const out = withPullQuote(html, 700)
    expect(out.match(/<aside class="pull-quote" aria-hidden="true">/g)).toHaveLength(1)
    expect(withPullQuote(html, 400)).toBe(html)
  })
})

describe('v0.24 — seasonal light', () => {
  it('cool in January, warm in July, nothing changes at night', () => {
    expect(seasonOf(new Date(2027, 0, 15)).cool).toBeGreaterThan(0.95)
    expect(seasonOf(new Date(2027, 6, 15)).warm).toBeGreaterThan(0.95)
    const night = lookAt(23)
    expect(seasonLook(night, new Date(2027, 0, 15))).toBe(night)
    expect(seasonLook(lookAt(13), new Date(2027, 6, 15)).sky[3]).not.toBe(lookAt(13).sky[3])
  })
})
