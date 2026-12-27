import { tripFor } from './citykit'
import { EDINBURGH_TRIP } from './edinburgh'
import { describe, expect, it } from 'vitest'
import { readEdinburghWeek, EDINBURGH_LINKS } from './edinburgh'
import { hasCityTab, KITS, kitFor, startIn } from './citykit'
import { pickBook } from './books'
import { stageVenue } from './stage'
import { BARS, nearBars } from './bars'
import { FOOD, weekFood, walkMinutes } from './food'
import { cityById } from './sun'

const inEdinburgh = (lat: number, lon: number) => lat > 55.9 && lat < 55.99 && lon > -3.28 && lon < -3.1

describe('v0.67 — Edinburgh, for a trip', () => {
  it('has a kit: a Ciudad tab with only Comer y beber, the Castle as the start, its own links', () => {
    expect(cityById('edinburgh')).toBeTruthy()
    expect(hasCityTab('edinburgh')).toBe(true)
    const kit = kitFor('edinburgh')!
    expect(kit.skyline).toBe('edinburgh')
    expect(kit.cinemas.map((c) => c.id)).toEqual(['cameo'])
    expect(kit.bookPicks?.length).toBeGreaterThanOrEqual(3)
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
    expect(hog.map((a) => `${a.day} ${a.time}`)).toEqual(['2026-12-29 18:30', '2026-12-31 20:00'])
    expect(hog.every((a) => a.place?.includes('ticketed'))).toBe(true)
    expect(w.gigs.find((g) => g.id === 'edi-hogmanay-night-afore')).toMatchObject({ day: '2026-12-30', time: '18:00', note: 'ticketed' })
    const folk = w.gigs.filter((g) => g.id.startsWith('edi-sandy-bells'))
    expect(folk).toHaveLength(8)
    expect(folk.every((g) => g.time === '21:00' && g.free && g.venue === 'Sandy Bell’s' && !g.venueId)).toBe(true)
    // After New Year, only the folk nights are left.
    const later = await readEdinburghWeek('es', null, new Date('2027-01-02T10:00:00'))
    expect(later.agenda.some((a) => a.id.startsWith('edi-hogmanay'))).toBe(false)
  })
})

describe('v0.68 — a city kit has the same six sections as Barcelona', () => {
  it('Edinburgh fills Cine, Escena, Música, Comer y beber, Libros and Expos y ferias for the trip', async () => {
    const w = await readEdinburghWeek('es', null, new Date('2026-12-28T10:00:00'))
    // Cine: the Cameo's sessions, all inside the window, in time order.
    expect(w.films.length).toBeGreaterThanOrEqual(15)
    expect(w.films.every((f) => f.cinema === 'cameo' && f.sessions.every((s) => s.day >= '2026-12-28' && s.day <= '2027-01-04'))).toBe(true)
    expect(w.films.find((f) => f.title === 'Dune: Part Three')?.sessions[0]).toEqual({ day: '2026-12-28', time: '11:00' })
    // Escena: The Stand's specials (27 Dec is before the window) and the Lyceum's Christmas Carol, which has more sessions on its site.
    expect(w.shows?.find((s) => s.id === 'edi-stand-hogmanay')?.sessions.map((s) => `${s.day} ${s.time}`)).toEqual(['2026-12-28 20:00', '2026-12-29 20:00', '2026-12-30 20:00', '2026-12-31 16:00', '2026-12-31 20:00'])
    expect(w.shows?.find((s) => s.id === 'edi-lyceum-christmas-carol')).toMatchObject({ more: true, until: '2027-01-03' })
    expect(w.shows?.every((s) => stageVenue(s.venueId)?.city === 'edinburgh')).toBe(true)
    // Música: concerts beyond the folk nights.
    expect(w.gigs.some((g) => g.venue === 'McEwan Hall')).toBe(true)
    expect(w.gigs.find((g) => g.id.startsWith('edi-wee-folk'))?.day).toBe('2027-01-03')
    // Expos y ferias: what's on during the trip, including what opened before it.
    expect(w.agenda.filter((a) => a.kind === 'expo').map((a) => a.title)).toContain('Turner in January')
    expect(w.agenda.find((a) => a.kind === 'feria')?.until).toBe('2027-01-03')
    // v0.68.1: about a dozen exhibitions, each placed on the map; the Botanics' light trail until 30 Dec.
    expect(w.agenda.filter((a) => a.kind === 'expo').length).toBeGreaterThanOrEqual(10)
    expect(w.agenda.filter((a) => a.kind === 'expo').every((a) => a.at)).toBe(true)
    expect(w.agenda.find((a) => a.id === 'edi-botanics')).toMatchObject({ kind: 'plan', until: '2026-12-30' })
    // Libros: the book of the week comes from the kit's own picks.
    expect(pickBook(kitFor('edinburgh')!.bookPicks!, '2026-12-28', [])?.shop).toBe('picked')
  })

  it('every kit has cinemas, a walking start and books; no city lists its own sections', () => {
    for (const kit of Object.values(KITS)) {
      expect(kit.cinemas.length, kit.id).toBeGreaterThan(0)
      expect(kit.foodFrom.some((f) => f.id === kit.defaultFoodFrom), kit.id).toBe(true)
      expect(kit.id === 'barcelona' || (kit.bookPicks?.length ?? 0) > 0, kit.id).toBe(true)
      expect('sections' in kit, kit.id).toBe(false)
    }
  })
})

describe('Tu viaje (v0.69)', () => {
  it('shows only for Edinburgh, and only until the trip is over', () => {
    expect(tripFor('edinburgh', '2026-12-27')).toBe(EDINBURGH_TRIP)
    expect(tripFor('edinburgh', '2026-12-31')).toBe(EDINBURGH_TRIP)
    expect(tripFor('edinburgh', '2027-01-01')).toBeUndefined()
    expect(tripFor('barcelona', '2026-12-28')).toBeUndefined()
  })
  it('has every word in the three languages, dated days inside the trip, unique ids', () => {
    const say = (x: unknown) => (typeof x === 'string' ? [x] : ['es', 'ca', 'en'].map((l) => (x as Record<string, string>)[l]))
    const stops = [...EDINBURGH_TRIP.days.flatMap((d) => d.stops), ...(EDINBURGH_TRIP.night?.options ?? []), ...EDINBURGH_TRIP.keep]
    for (const s of stops) for (const w of [...say(s.name), ...say(s.line)]) expect(w, s.id).toBeTruthy()
    for (const d of EDINBURGH_TRIP.days) expect(d.day <= EDINBURGH_TRIP.until && d.day >= '2026-12-28').toBe(true)
    expect(new Set(stops.map((s) => s.id)).size).toBe(stops.length)
    for (const s of stops) if (s.url) expect(s.url).toMatch(/^https:\/\//)
  })
})
