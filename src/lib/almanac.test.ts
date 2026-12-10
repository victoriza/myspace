import { describe, expect, it } from 'vitest'
import { almanacFor, daylight, inSeason, seasonPick, IN_SEASON } from './almanac'
import { CITIES } from './sun'

const bcn = CITIES.find((c) => c.id === 'barcelona')!
const madrid = CITIES.find((c) => c.id === 'madrid')!

describe('almanac (v0.29)', () => {
  it('in season follows Canal Salut’s months, including ranges across the new year', () => {
    expect(inSeason(12).sort()).toEqual(['broccoli', 'cabbage', 'calcots', 'mandarins', 'oranges'].sort())
    expect(inSeason(5).sort()).toEqual(['cherries', 'oranges', 'strawberries'].sort())
    expect(inSeason(8).sort()).toEqual(['cucumbers', 'figs', 'onions', 'peaches'].sort())
    // Every month has at least two things in season.
    for (let m = 1; m <= 12; m++) expect(inSeason(m).length, `month ${m}`).toBeGreaterThanOrEqual(2)
    expect(new Set(IN_SEASON.map((p) => p.id)).size).toBe(IN_SEASON.length)
  })

  it('picks at most three, turning day by day', () => {
    const a = seasonPick(new Date(2026, 11, 10))
    const b = seasonPick(new Date(2026, 11, 11))
    expect(a).toHaveLength(3)
    expect(new Set(a).size).toBe(3)
    expect(a).not.toEqual(b)
  })

  it('daylight: about 9 h 20 min in Barcelona in mid-December, a little less than the day before; longer in spring', () => {
    const dec = daylight(new Date(2026, 11, 10, 12), bcn)!
    expect(dec.minutes).toBeGreaterThan(9 * 60)
    expect(dec.minutes).toBeLessThan(9 * 60 + 40)
    expect(dec.change).toBeLessThanOrEqual(0)
    const mar = daylight(new Date(2027, 2, 15, 12), bcn)!
    expect(mar.change).toBeGreaterThanOrEqual(2)
  })

  it('season and daylight take turns in Barcelona; other cities get daylight; no city, no line', () => {
    const kinds = [10, 11, 12, 13].map((d) => almanacFor(new Date(2026, 11, d, 12), bcn)!.kind)
    expect(new Set(kinds)).toEqual(new Set(['season', 'light']))
    expect(almanacFor(new Date(2026, 11, 11, 12), madrid)!.kind).toBe('light')
    expect(almanacFor(new Date(2026, 11, 11, 12), undefined)).toBeNull()
  })
})
