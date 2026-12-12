import { describe, expect, it } from 'vitest'
import { cityById, stretchHour, sunTimes, unstretchHour, SKY_SUNRISE, SKY_SUNSET } from './sun'
import { fetchAgendaRows, moreLinks, slug } from './plans'
import { pickAgenda } from './cityweek'
import { cityPatch, citySourceIds } from './sources'
import { defaultSettings } from './storage'

/** Local clock hour (on the machine running the tests) of a UTC time. */
const localHour = (utc: number) => {
  const d = new Date(utc)
  return d.getHours() + d.getMinutes() / 60
}
const near = (a: number, b: number, minutes = 6) => expect(Math.abs(((a - b + 36) % 24) - 12)).toBeLessThan(minutes / 60)

describe('Tu ciudad: the real sun', () => {
  const bcn = cityById('barcelona')!
  it('knows Barcelona’s sunrise and sunset (5 Dec: 7:06/16:23 UTC; 21 Jun: 4:18/19:29 UTC)', () => {
    const dec = sunTimes(new Date(2026, 11, 5, 12), bcn.lat, bcn.lon)!
    near(dec.rise, localHour(Date.UTC(2026, 11, 5, 7, 6)))
    near(dec.set, localHour(Date.UTC(2026, 11, 5, 16, 23)))
    const jun = sunTimes(new Date(2026, 5, 21, 12), bcn.lat, bcn.lon)!
    near(jun.rise, localHour(Date.UTC(2026, 5, 21, 4, 18)))
    near(jun.set, localHour(Date.UTC(2026, 5, 21, 19, 29)))
  })

  it('stretches the clock so the sky’s sunrise/sunset land on the real ones, and back', () => {
    const rise = 8.1
    const set = 17.4
    expect(stretchHour(rise, rise, set)).toBeCloseTo(SKY_SUNRISE)
    expect(stretchHour(set, rise, set)).toBeCloseTo(SKY_SUNSET)
    expect(stretchHour(18, rise, set)).toBeGreaterThan(SKY_SUNSET) // 18:00 in December is already night
    for (const h of [0.5, 7, 12, 17.9, 23]) expect(unstretchHour(stretchHour(h, rise, set), rise, set)).toBeCloseTo(h)
  })
})

describe('Tu ciudad: sources and plans', () => {
  it('picking Barcelona switches its local sources on; another city or none takes them off', () => {
    const s = defaultSettings()
    const bcn = { ...s, ...cityPatch(s, { city: 'barcelona' }) }
    for (const id of citySourceIds('barcelona')) expect(bcn.enabledSources).toContain(id)
    const madrid = { ...bcn, ...cityPatch(bcn, { city: 'madrid' }) }
    for (const id of citySourceIds('barcelona')) expect(madrid.enabledSources).not.toContain(id)
    const off = { ...bcn, ...cityPatch(bcn, { cityNews: false }) }
    expect(off.city).toBe('barcelona')
    for (const id of citySourceIds('barcelona')) expect(off.enabledSources).not.toContain(id)
  })

  it('v0.30.3: Barcelona Secreta starts off, stays on once chosen, and leaves with the city', () => {
    const s = defaultSettings()
    const bcn = { ...s, ...cityPatch(s, { city: 'barcelona' }) }
    expect(bcn.enabledSources).not.toContain('barcelona-secreta')
    const chosen = { ...bcn, enabledSources: [...bcn.enabledSources, 'barcelona-secreta'] }
    expect(cityPatch(chosen, { city: 'barcelona' }).enabledSources).toContain('barcelona-secreta')
    expect(cityPatch(chosen, { city: 'madrid' }).enabledSources).not.toContain('barcelona-secreta')
  })

  const rows = [
    { register_id: '1', name: 'Fira de Santa Llúcia', institution_name: 'Pla de la Seu', secondary_filters_name: 'Fires', start_date: '2026-11-27T00:00:00', end_date: '2026-12-23T00:00:00' },
    { register_id: '2', name: 'Concert de Nadal', institution_name: 'Palau de la Música', secondary_filters_name: 'Música', start_date: '2026-12-10T19:00:00', end_date: '2026-12-10T21:00:00' },
    { register_id: '3', name: 'Taller de ciència per a famílies', institution_name: 'CosmoCaixa', secondary_filters_name: 'Ciència', start_date: '2026-12-08T11:00:00', end_date: '2026-12-08T13:00:00' },
    { register_id: '4', name: 'Debat sobre les eleccions municipals', institution_name: 'Ateneu', secondary_filters_name: 'Debats', start_date: '2026-12-09T19:00:00' },
    { register_id: '5', name: 'Concert de gener', institution_name: 'Razzmatazz', secondary_filters_name: 'Música', start_date: '2027-01-20T19:00:00' },
    { register_id: '2', name: 'Concert de Nadal', institution_name: 'Palau de la Música', secondary_filters_name: 'Música', start_date: '2026-12-10T19:00:00' },
  ]

  it('picks exhibitions and fairs for Ciudad: no politics, nothing outside the window, no repeats', () => {
    const items = pickAgenda(rows, '2026-12-07', 'ca')
    expect(items.map((p) => p.id).sort()).toEqual(['1', '2', '3'])
    expect(items[0]).toMatchObject({ id: '1', kind: 'feria', until: '2026-12-23', day: '2026-12-07' }) // fairs first
    expect(items[0].url).toMatch(/^https:\/\/guia\.barcelona\.cat\/ca\/detall\/[a-z0-9-]+_\d+\.html$/)
    expect(items.find((p) => p.id === '2')?.time).toBe('19:00')
    expect(slug('Fira de Santa Llúcia')).toBe('fira-de-santa-llucia')
  })

  it('reads the city’s open agenda (SQL first, plain API as a fallback)', async () => {
    const calls: string[] = []
    const get = async (url: string) => {
      calls.push(url)
      if (url.includes('datastore_search_sql')) throw new Error('sql off')
      return JSON.stringify({ success: true, result: { records: rows } })
    }
    expect((await fetchAgendaRows(new Date(2026, 11, 7), new Date(2026, 11, 14), get)).length).toBe(rows.length)
    // v0.36.1: two SQL queries (short entries by date, long ones closing soonest), then the plain API.
    expect(calls.length).toBe(3)
    expect(decodeURIComponent(calls[0])).toMatch(/<= interval '6 days' ORDER BY "start_date"/)
    expect(decodeURIComponent(calls[1])).toMatch(/ORDER BY "end_date" ASC NULLS LAST/)
    expect(moreLinks('en').map((l) => l.name)).toEqual(['Songkick', 'Time Out', 'Fira de Barcelona', 'Eventbrite'])
  })
})
