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
    expect(matchVenue('Sala Apolo')).toBeUndefined() // (Razzmatazz is one of ours since v0.21.1)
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

describe('v0.21: Las Gafas de Mike calendar', () => {
  const ics = [
    'BEGIN:VCALENDAR',
    'BEGIN:VEVENT',
    'UID:a1',
    'DTSTART;TZID=Europe/Madrid:20261210T213000',
    'SUMMARY:Las Olas del',
    '  Barrio',
    'LOCATION:Sinestesia\\, Carrer de Santa Caterina 52\\, Barcelona',
    'URL:https://www.lasgafasdemike.com/concierto/a1',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:a2',
    'DTSTART:20261211T200000Z',
    'SUMMARY:Jam en Freedonia',
    'LOCATION:Freedonia',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:a3',
    'DTSTART;TZID=Europe/Madrid:20261212T220000',
    'SUMMARY:Cancelado',
    'LOCATION:Bar Ceferino',
    'STATUS:CANCELLED',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:a4',
    'DTSTART;VALUE=DATE:20261210',
    'DTEND;VALUE=DATE:20261214',
    'SUMMARY:Festival de cuatro días',
    'LOCATION:Sala Upload',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:a5',
    'DTSTART;TZID=Europe/Madrid:20261210T200000',
    'SUMMARY:Gran estadio',
    'LOCATION:Palau Sant Jordi',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:a6',
    'DTSTART;TZID=Europe/Madrid:20261230T200000',
    'SUMMARY:Fuera de la semana',
    'LOCATION:Meteoro',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')

  it('keeps single evenings at our rooms in the week, in Madrid time, with its link', async () => {
    const { parseGafasIcs } = await import('./cityweek')
    const out = parseGafasIcs(ics, '2026-12-08', '2026-12-14')
    expect(out.map((g) => [g.day, g.time, g.title, g.venueId])).toEqual([
      ['2026-12-10', '21:30', 'Las Olas del Barrio', 'sinestesia'],
      ['2026-12-11', '21:00', 'Jam en Freedonia', 'freedonia'], // 20:00 UTC = 21:00 in Madrid
    ])
    expect(out[0].sources).toEqual(['gafas'])
    expect(out[0].url).toBe('https://www.lasgafasdemike.com/concierto/a1')
    expect(out[1].url).toBe('https://www.lasgafasdemike.com/agenda')
  })

  it('merges with the same gig from another source', async () => {
    const { mergeGigs } = await import('./cityweek')
    const merged = mergeGigs([
      [{ id: 'bcn-1', day: '2026-12-10', time: '21:30', title: 'Las Olas del Barrio', venue: 'Sinestesia', venueId: 'sinestesia', sources: ['bcn'] }],
      [{ id: 'gafas-1', day: '2026-12-10', time: '21:30', title: 'Las Olas del Barrio', venue: 'Sinestesia', venueId: 'sinestesia', sources: ['gafas'] }],
    ])
    expect(merged).toHaveLength(1)
    expect(merged[0].sources).toEqual(['bcn', 'gafas'])
  })

  it('has the two new rooms and 23 Robadors’ jam at 21:00, from its own site', () => {
    expect(VENUES.find((v) => v.id === 'freedonia')?.address).toBe('Lleialtat 6')
    expect(VENUES.find((v) => v.id === 'meteoro')?.address).toBe('Passeig de Montjuïc 72')
    expect(VENUES.find((v) => v.id === '23-robadors')?.regular?.[0].time).toBe('21:00')
  })
})

describe('v0.21.1: Bóveda and Razzmatazz', () => {
  it('match their names without taking Ceferino’s gigs (same building as Razzmatazz 2 and 3)', () => {
    expect(matchVenue('Razzmatazz 2')?.id).toBe('razzmatazz')
    expect(matchVenue('Sala Razzmatazz')?.id).toBe('razzmatazz')
    expect(matchVenue('Sala Bóveda')?.id).toBe('boveda')
    expect(matchVenue('Bar Ceferino')?.id).toBe('ceferino')
    expect(matchVenue('Ceferino')?.id).toBe('ceferino')
  })
})
