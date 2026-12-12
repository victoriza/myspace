import { describe, expect, it } from 'vitest'
import { agendaKind, highlights, NOTABLE_FAIRS, pickAgenda, type CityWeek } from './cityweek'

/**
 * v0.36.1 — the real agenda for the week of 12 Dec 2026 (Open Data BCN, read through Victor's PC): every category
 * empty, ~40 fairs and markets; the 40th Mostra de Vins i Caves at Arc de Triomf (11–13 Dec) must not be missed.
 */
const rows = [
  ['Mostra del taller \'Fotobrodat\'', '2026-11-23', '2026-12-12'],
  ['13a Fira "B\'Ars. Barcelona International Arts & VFX Fair" - Edició híbrida', '2026-12-01', '2026-12-11'],
  ['Tió gegant a la Fira de Santa Llúcia', '2026-12-04', '2026-12-19'],
  ['Mostra de manualitats', '2026-12-05', '2026-12-13'],
  ['Taller infantil "Màgia per recordar" al Mercat de Sants', '2026-12-11', '2026-12-12'],
  ['Fira artesanal al Passeig de Sant Joan', '2026-12-11', '2026-12-20'],
  ['3a Fira del Regal de Nadal de CorEixample', '2026-12-11', '2026-12-12'],
  ['40a Mostra de Vins i Caves de Catalunya', '2026-12-11', '2026-12-13'],
  ['Visita al Mercat de Santa Llúcia de la Sagrada Família', '2026-12-11', '2026-12-11'],
  ['15a Mostra de Cinema Italià de Barcelona MCIB', '2026-12-11', '2026-12-15'],
  ['Disseny Market Barcelona 2026', '2026-12-11', '2026-12-20'],
  ['IV Fira de Nadal a Creu Coberta', '2026-12-12', '2026-12-13'],
  ['51a Fira de Nadal a la plaça Sarrià', '2026-12-12', '2026-12-13'],
  ['19a edició de la Fira d\'Artesania i Disseny Independent \'Festivalet\'', '2026-12-12', '2026-12-13'],
  ['Mercat de Nadal de la Fàbrica Lehmann', '2026-12-12', '2026-12-20'],
  ['Exposició "Picasso i el paper"', '2026-09-01', '2026-12-14'],
  ['Exposició "Barcelona, ciutat de fires"', '2026-10-01', '2027-02-28'],
  ['Exposició "Gaudí i la llum"', '2026-11-01', '2026-12-18'],
  ['Concert de Nadal de la Banda Municipal', '2026-12-13', '2026-12-13'],
].map(([name, s, e], i) => ({ register_id: `\ufeff${9940000 + i}`, name, start_date: `${s}T12:00:00`, end_date: `${e}T12:00:00`, secondary_filters_name: '', institution_name: '', addresses_neighborhood_name: 'Barcelona' }))

describe('v0.36.1 — the agenda: fairs from the title, the city\'s own fairs first', () => {
  it('labels: a wine mostra is a fair, a film mostra or a workshop show is not, an exhibition stays one', () => {
    expect(agendaKind('40a Mostra de Vins i Caves de Catalunya')).toBe('feria')
    expect(agendaKind('15a Mostra de Cinema Italià de Barcelona MCIB')).toBe('plan')
    expect(agendaKind("Mostra del taller 'Fotobrodat'")).toBe('plan')
    expect(agendaKind('Visita al Mercat de Santa Llúcia de la Sagrada Família')).toBe('plan')
    expect(agendaKind('51a Fira de Nadal a la plaça Sarrià')).toBe('feria')
    expect(agendaKind('Exposició "Gaudí i la llum"')).toBe('expo')
  })

  it('the Mostra de Vins i Caves is picked, as a notable food fair, with its last day', () => {
    const picked = pickAgenda(rows, '2026-12-12', 'ca')
    const mostra = picked.find((a) => /Mostra de Vins/.test(a.title))
    expect(mostra).toMatchObject({ kind: 'feria', notable: true, food: true, until: '2026-12-13', id: '9940007' })
    expect(picked.filter((a) => a.notable).length).toBeLessThanOrEqual(NOTABLE_FAIRS)
    // Exhibitions still have their place.
    expect(picked.some((a) => a.kind === 'expo')).toBe(true)
  })

  it('it is the week\'s "last days" highlight', () => {
    const agenda = pickAgenda(rows, '2026-12-12', 'ca')
    const w = { city: 'barcelona', from: '2026-12-12', films: [], agenda } as unknown as CityWeek
    const h = highlights(w).find((x) => x.kind === 'lastDays')
    expect(h && 'item' in h ? h.item.title : '').toMatch(/Mostra de Vins/)
  })
})
