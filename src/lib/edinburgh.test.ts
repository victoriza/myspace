import { describe, expect, it } from 'vitest'
import { readEdinburghWeek, EDINBURGH_LINKS } from './edinburgh'
import { hasCityTab, kitFor, startIn } from './citykit'
import { BARS, nearBars } from './bars'
import { FOOD, weekFood, walkMinutes } from './food'
import { cityById } from './sun'

const inEdinburgh = (lat: number, lon: number) => lat > 55.9 && lat < 55.99 && lon > -3.28 && lon < -3.1

describe('v0.67 — Edinburgh, for a trip', () => {
  it('has a kit: a Ciudad tab with only Comer y beber, the Castle as the start, its own links', () => {
    expect(cityById('edinburgh')).toBeTruthy()
    expect(hasCityTab('edinburgh')).toBe(true)
    const kit = kitFor('edinburgh')!
    expect(kit.sections).toEqual(['comer'])
    expect(kit.skyline).toBe('edinburgh')
    expect(kit.books).toBeFalsy()
    expect(startIn({ city: 'edinburgh', foodFrom: {} })?.id).toBe('castle')
    expect(EDINBURGH_LINKS('en').every((l) => l.url.startsWith('https://'))).toBe(true)
  })

  it('every pub and restaurant is in Edinburgh, from a guide, near enough to walk from the Castle', () => {
    const castle = startIn({ city: 'edinburgh', foodFrom: {} })!
    const places = [...BARS, ...FOOD].filter((p) => p.city === 'edinburgh')
    expect(places.length).toBeGreaterThanOrEqual(15)
    for (const p of places) {
      expect(inEdinburgh(p.lat, p.lon), p.id).toBe(true)
      expect(p.refs.length, p.id).toBeGreaterThan(0)
    }
    // From the Castle, the closest pubs are Old Town ones, and nothing Barcelona's shows up.
    const near = nearBars(castle, 'edinburgh')
    expect(near.every((x) => x.bar.city === 'edinburgh')).toBe(true)
    expect(near[0].min).toBeLessThanOrEqual(15)
    const food = weekFood('2026-12-28', { from: castle, city: 'edinburgh' })
    const picks = [...food.near, ...(food.far ? [food.far] : [])]
    expect(picks.length).toBeGreaterThan(0)
    for (const p of picks) expect(FOOD.find((f) => f.id === p.id)?.city).toBe('edinburgh')
    expect(walkMinutes(castle, FOOD.find((f) => f.id === 'edi-timberyard')!)).toBeLessThanOrEqual(10)
  })

  it('the week: Hogmanay on its days (ticketed), the folk session every night, nothing invented', async () => {
    const w = await readEdinburghWeek('en', null, new Date('2026-12-28T10:00:00'))
    expect(w.city).toBe('edinburgh')
    const hog = w.agenda.filter((a) => a.id.startsWith('edi-hogmanay'))
    expect(hog.map((a) => `${a.day} ${a.time}`)).toEqual(['2026-12-29 18:30', '2026-12-30 18:00', '2026-12-31 20:00', '2026-12-31 20:00'])
    expect(hog.every((a) => a.place?.includes('ticketed'))).toBe(true)
    expect(w.gigs.map((g) => g.day)).toHaveLength(8)
    expect(w.gigs.every((g) => g.time === '21:00' && g.free && g.venue === 'Sandy Bell’s' && !g.venueId)).toBe(true)
    // After New Year, only the folk nights are left.
    const later = await readEdinburghWeek('es', null, new Date('2027-01-02T10:00:00'))
    expect(later.agenda.some((a) => a.id.startsWith('edi-hogmanay'))).toBe(false)
  })
})
