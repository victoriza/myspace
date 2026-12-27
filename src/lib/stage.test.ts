import { describe, expect, it } from 'vitest'
import { dayRule, hoursIn, periodRange, pickShows, readTimetable, showTitle, stageKind, stageWhere, venueAt, STAGE_VENUES } from './stage'
import { STAGE_ROWS } from './stage.fixture'

// The window the app would show on Saturday 12 Dec 2026.
const DAYS = ['2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19']
const near = new Date('2026-12-12T12:00:00')

describe('Escena — reading the agenda', () => {
  it('reads titles, their author and the kind of show', () => {
    expect(showTitle('Espectacle "Lo puto mejor", de Ramón cómico')).toEqual({ title: 'Lo puto mejor', by: 'Ramón cómico' })
    expect(showTitle('Espectacle "Las vacas no vuelan", a càrrec de Comicon Teatre')).toEqual({ title: 'Las vacas no vuelan', by: 'Comicon Teatre' })
    expect(showTitle('Teatre "IMPRO. Todo sobre tu sueÑU"')?.title).toBe('IMPRO. Todo sobre tu sueÑU')
    expect(stageKind('Espectacle "Impro Show"')).toBe('impro')
    expect(stageKind('Espectacle "Monólogos & vermut"')).toBe('comedia')
    expect(stageKind('Espectacle "Lo puto mejor", de Ramón cómico')).toBe('comedia')
    expect(stageKind('Espectacle "Acorar", de Toni Gomila')).toBe('teatro')
  })

  it('reads hours, day rules and periods as the agenda writes them', () => {
    expect(hoursIn('a les 12.00 h, a les 20.30 h i a les 22.30 h')).toEqual(['12:00', '20:30', '22:30'])
    const r = dayRule('Dimarts, dimecres, dijous i divendres excepte 24, 25, 26 i 31 desembre, 5 i 6 gener', near)
    expect([...r.weekdays].sort()).toEqual([2, 3, 4, 5])
    expect([...r.except].sort()).toEqual(['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-31', '2027-01-05', '2027-01-06'])
    expect([...dayRule('De dilluns a divendres', near).weekdays].sort()).toEqual([1, 2, 3, 4, 5])
    expect(periodRange("De l'1 gener al 28 febrer", near)).toEqual(['2027-01-01', '2027-02-28'])
  })

  it('gives Impro Show its real week (two periods, exceptions, prices, duration)', () => {
    const tt = readTimetable(STAGE_ROWS[0].timetable as string, '2026-12-09', '2027-02-28', DAYS)
    expect(tt.sessions).toEqual([
      { day: '2026-12-12', time: '12:00' }, { day: '2026-12-12', time: '20:30' }, { day: '2026-12-12', time: '22:30' },
      { day: '2026-12-13', time: '19:30' },
      { day: '2026-12-16', time: '20:00' },
      { day: '2026-12-17', time: '20:30' },
      // Fri 18 is an exception; Sat 19 has its own row (20:30, 22:30), not the Saturday one.
      { day: '2026-12-19', time: '20:30' }, { day: '2026-12-19', time: '22:30' },
    ])
    expect(tt.from).toBe(14)
    expect(tt.minutes).toBe(75)
  })

  it('keeps shows at our rooms only, leaves kids’ shows out, and knows the rooms by address', () => {
    expect(venueAt('C Terol', '26')?.id).toBe('teatreneu')
    expect(venueAt('Carrer de Bailèn', '205')?.id).toBe('texas')
    expect(venueAt('la Rambla', '115')).toBeUndefined()
    const shows = pickShows(STAGE_ROWS, DAYS, 'es')
    expect(shows.map((s) => s.title)).toEqual(['Impro Show', 'Acorar', 'Lo puto mejor', 'Quería ser maricón pero nací sudaca', 'Monólogos & vermut', 'Las vacas no vuelan'])
    const lo = shows.find((s) => s.title === 'Lo puto mejor')!
    expect(lo).toMatchObject({ id: '99400733386', kind: 'comedia', venueId: 'llantiol', by: 'Ramón cómico', from: 16, minutes: 75, sessions: [{ day: '2026-12-12', time: '17:00' }] })
    expect(shows.find((s) => s.title === 'Las vacas no vuelan')!.sessions).toEqual([{ day: '2026-12-18', time: '22:30' }])
    expect(shows.find((s) => s.title === 'Acorar')!.sessions.map((s) => s.day)).toEqual(['2026-12-12', '2026-12-13', '2026-12-19'])
  })

  it('asks the agenda only for our rooms', () => {
    const w = stageWhere()
    expect(w.split(' OR ')).toHaveLength(STAGE_VENUES.filter((v) => v.city === 'barcelona').length)
    expect(w).toContain(`"addresses_road_name" ILIKE '%Terol%' AND "addresses_start_street_number"='26'`)
  })
})

describe('Escena — titles as the agenda writes them', () => {
  it('takes the first quoted part, keeps apostrophes inside it, and reads what follows', () => {
    expect(showTitle(`Teatre "Me'n vaig!", de Carles Sans`)).toEqual({ title: "Me'n vaig!", by: 'Carles Sans' })
    expect(showTitle('Espectacle de màgia "ICÒNIC", de Daniel Arbonés')).toEqual({ title: 'ICÒNIC', by: 'Daniel Arbonés' })
    expect(showTitle('Espectacle “El punk no ha mort” de Companyia Sense')?.title).toBe('El punk no ha mort')
    expect(stageKind('Espectacle "Vermunólogos"')).toBe('comedia')
  })
})
