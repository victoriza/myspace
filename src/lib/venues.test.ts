import { describe, expect, it } from 'vitest'
import { mergeGigs, pickConcerts, type Gig } from './cityweek'
import { CHECK_EVERY_DAYS, CHECKED, daysSinceCheck, GENRES, matchVenue, regularOn, VENUES } from './venues'

describe('v0.19 — the rooms', () => {
  it('every room has its texts, genres from the six, and where its facts came from', () => {
    for (const v of VENUES) {
      expect(v.text.es && v.text.en && v.text.ca, v.id).toBeTruthy()
      expect(v.genres.length, v.id).toBeGreaterThan(0)
      for (const g of v.genres) expect(GENRES).toContain(g)
      expect(v.refs.length, `${v.id} needs refs`).toBeGreaterThan(0)
      if (!v.pending) expect(v.address, v.id).toBeTruthy()
      if (v.pending) expect(v.regular ?? []).toEqual([]) // nothing dated or weekly for a room we couldn't confirm
      for (const u of [v.website, v.agenda].filter(Boolean)) expect(u).toMatch(/^https?:\/\//)
    }
  })

  it('matches the names sources use, and not lookalikes', () => {
    expect(matchVenue('Harlem Jazz Club')?.id).toBe('harlem')
    expect(matchVenue('Sala Upload *Poble Espanyol')?.id).toBe('upload')
    expect(matchVenue('Sala Vol')?.id).toBe('vol')
    expect(matchVenue('Soda Acústic')?.id).toBe('soda-acustic')
    expect(matchVenue('Robadors 23')?.id).toBe('23-robadors')
    expect(matchVenue('Volta Club')).toBeUndefined()
    expect(matchVenue('Sala Razzmatazz')).toBeUndefined()
    expect(matchVenue('')).toBeUndefined()
  })

  it('weekly nights fall on their weekday (6 Dec 2026 is a Sunday)', () => {
    expect(regularOn('2026-12-10').map((r) => r.night.title)).toEqual(['Soda Jam Session']) // Thursday
    expect(regularOn('2026-12-08').map((r) => r.night.title).sort()).toEqual(['Blues Jam Session', 'Martes Manouche']) // Tuesday
    expect(regularOn('2026-12-12').map((r) => r.venue.id)).toEqual(['big-bang']) // Saturday
    expect(regularOn('2026-12-06')).toEqual([]) // Sunday
  })

  it(`the list was checked by hand in the last ${CHECK_EVERY_DAYS} days — if this fails, re-check venues.ts (claude/sources-check.md)`, () => {
    expect(daysSinceCheck(new Date(), CHECKED), `venues.ts last checked on ${CHECKED}`).toBeLessThanOrEqual(CHECK_EVERY_DAYS)
  })
})

describe('v0.19 — concerts at our rooms from the open agenda', () => {
  const rows = [
    { register_id: '1', name: 'Concert "Trío Nocturno"', institution_name: 'Harlem Jazz Club', secondary_filters_name: 'Música', start_date: '2026-12-09T22:30:00', end_date: '2026-12-09T23:59:00' },
    { register_id: '2', name: 'Concerts desembre al Harlem Jazz Club', institution_name: 'Harlem Jazz Club', start_date: '2026-12-01T00:00:00', end_date: '2026-12-31T23:59:00' },
    { register_id: '3', name: 'Concert "Big Band"', institution_name: 'Palau de la Música', start_date: '2026-12-09T20:00:00' },
    { register_id: '4', name: 'Concert "Kid Kapichi"', institution_name: 'Sala Upload *Poble Espanyol', start_date: '2026-12-11T20:30:00' },
  ]
  it('keeps single evenings at our rooms only, with their own page', () => {
    const gigs = pickConcerts(rows, '2026-12-06', 'es')
    expect(gigs.map((g) => [g.title, g.venueId, g.day, g.time])).toEqual([
      ['Trío Nocturno', 'harlem', '2026-12-09', '22:30'],
      ['Kid Kapichi', 'upload', '2026-12-11', '20:30'],
    ])
    expect(gigs[0].sources).toEqual(['bcn'])
    expect(gigs[0].url).toMatch(/^https:\/\/guia\.barcelona\.cat\/es\/detall\/.+_1\.html$/)
  })

  it('the same gig from two sources is one, with both sources', () => {
    const a: Gig = { id: 'b1', day: '2026-12-11', title: 'Kid Kapichi', venue: 'Sala Upload', venueId: 'upload', sources: ['beteve'] }
    const b: Gig = { id: 'c1', day: '2026-12-11', time: '20:30', title: 'Kid Kapichi + support', venue: 'Sala Upload', venueId: 'upload', sources: ['bcn'], url: 'https://x' }
    const other: Gig = { id: 'c2', day: '2026-12-11', title: 'Another band', venue: 'Sala Upload', venueId: 'upload', sources: ['bcn'] }
    const out = mergeGigs([[a], [b, other]])
    expect(out).toHaveLength(2)
    const kk = out.find((g) => g.title === 'Kid Kapichi')!
    expect(kk.sources).toEqual(['beteve', 'bcn'])
    expect(kk.time).toBe('20:30')
    expect(kk.url).toBe('https://x')
  })
})
