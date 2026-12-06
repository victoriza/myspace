import { describe, expect, it } from 'vitest'
import {
  decodeLatin1Base64,
  fetchCityWeek,
  highlights,
  mergeFilms,
  parseBeteveConcerts,
  parsePhenomena,
  parseSensacineDay,
  sentenceCase,
  shortSynopsis,
  splitPhenomenaTitle,
  weekendOf,
  type CityWeek,
} from './cityweek'
import { MAX_RESTAURANTS, pickRestaurants, planIcs, planText, prunePlan, toggleSaved, RESTAURANTS } from './cityplan'

// btoa reads each character as one byte: exactly Latin-1 for Spanish text.
const latin1 = (s: string) => btoa(s)

/** Two sessions as Phenomena's "programación por días" page has them (Dec 2026). */
export const PHENOMENA_HTML = `<html><body>
<div class="cartelera-dias ord-1 cont-ses-NO evento bloque50" data-dia="06/12/2026" data-hora="15:20" id-rec="200" id-ses="13741"><div class="cartelera-informacion"><div class="cartelera-titulo-ciclo"></div><div class="cartelera-titulo"><div class="ver-ficha" id-ficha="3091">EL QUIMÉRICO INQUILINO (Proyección en VOSE)</div><div class="ver-ficha" id-ficha="3091" style="font-weight:200">Le Locataire</div></div><div style="padding-bottom:8px;"><b>126'</b></div>Roman Polanski<br />Int:Roman Polanski, Isabelle Adjani<div class="iconografia svg-blanco"><div></div>
<script>
addToJSON('f', {"3091":{"evento":"2992","id":"3091","nombre":"EL QUIMÉRICO INQUILINO (Proyección en VOSE)","sinopsis":"${latin1('ÚLTIMOS PASES EN PHENOMENA. Trelkovsky vive en un apartamento de París que tiene un sombrío pasado. La anterior inquilina se tiró por el balcón. ¿O tal vez le están llevando a la locura? Proyección en VOSE')}","video":""}})
</script></div></div><div class="cartelera-imagen"><a href='https://phenomena-experience.com/index?pag=ficha&evento=2992'><img src="x.jpg" /></a></div><div class="cartelera-sesiones"><div class="grupo normal cont-ses" id-ses="13741">15:20h</div></div></div>
<div class="cartelera-dias ord-1 evento bloque50" data-dia="06/12/2026" data-hora="23:30" id-rec="200" id-ses="13755"><div class="cartelera-informacion"><div class="cartelera-titulo-ciclo"><div class="cont-lst-presel-ficha"><span>CICLO: CYBERPUNK IS HERE</span></div></div><div class="cartelera-titulo"><div class="ver-ficha" id-ficha="472">AKIRA (Proyección en 4K y VOSE)</div><div class="ver-ficha" id-ficha="472">Akira</div></div><div><b>124'</b></div>Katsuhiro Otomo<br>Int:Mitsuo Iwata</div><div class="cartelera-imagen"><a href='https://phenomena-experience.com/index?pag=ficha&evento=459'><img src="y.jpg" /></a></div></div>
<div class="cartelera-dias evento" data-dia="09/12/2026" data-hora="18:00" id-ses="13800"><div class="cartelera-informacion"><div class="cartelera-titulo"><div class="ver-ficha" id-ficha="900">LA ODISEA (Proyección en 70 mm, DTS y VOSE)</div><div class="ver-ficha" id-ficha="900">The Odyssey</div></div><div><b>173'</b></div>Christopher Nolan<br></div></div>
<div class="cartelera-dias evento" data-dia="15/12/2026" data-hora="20:30" id-ses="13900"><div class="cartelera-informacion"><div class="cartelera-titulo"><div class="ver-ficha" id-ficha="950">PREESTRENO: DUNE PARTE TRES (Proyección en Dolby Atmos, 4K y VOSE)</div><div class="ver-ficha" id-ficha="950">Dune: Part Three</div></div></div></div>
<div class="cartelera-dias evento" data-dia="06/12/2026" data-hora="15:20" id-ses="13741"><div class="cartelera-informacion"><div class="cartelera-titulo"><div class="ver-ficha" id-ficha="3091">EL QUIMÉRICO INQUILINO (Proyección en VOSE)</div></div></div></div>
</body></html>`

/** One day of SensaCine's showtimes for Glòries (trimmed). */
export const SENSACINE_JSON = JSON.stringify({
  results: [
    {
      movie: {
        internalId: 1000036932,
        title: 'Club Kid',
        originalTitle: 'Club Kid',
        runtime: '2h 02min',
        synopsis: 'La vida de un veterano promotor nocturno cambia por completo cuando descubre que tiene un hijo de diez años.',
        credits: [{ person: { firstName: 'Jordan', lastName: 'Firstman' }, position: { name: 'DIRECTOR' } }],
      },
      showtimes: {
        local: [{ startsAt: '2026-12-07T18:40:00', diffusionVersion: 'LOCAL' }, { startsAt: '2026-12-07T21:20:00', diffusionVersion: 'LOCAL' }],
        dubbed: [{ startsAt: '2026-12-07T16:00:00', diffusionVersion: 'DUBBED' }],
      },
    },
  ],
  pagination: { totalPages: 2 },
})

/** betevé's weekly concerts list (as on 6 Dec 2026, trimmed). */
export const BETEVE_HTML = `<html><body><ul class="wp-block-list">
<li><strong>5 de desembre</strong>: The Sheepdogs. La 2 Apolo</li>
<li><strong>9 de desembre:</strong> Orquestra Simfònica de Gràcia. Auditori de Calàbria 66. (Entrada lliure amb taquilla inversa)</li>
<li><strong>12 de desembre</strong>: <a href="#">Love of Lesbian</a>. Sala Salamandra | Así canta Jerez en Navidad (Festival de Jazz de Barcelona). Palau de la Música | Xiula. 11.30 h. CC Matas i Ramis <strong>(gratuït)</strong> | All-Dayer. Sala Vol<strong>,</strong> amb (lo:muêso), DobleCapa</li>
<li><strong>13 de desembre</strong>: Andrea Motis (60 anys del Festival de Jazz de Barcelona). Palau de la Música | Nightingale Gospel Quintet. Caixafòrum</li>
<li><strong>14-20 de desembre: </strong>Setmana de Jazz de Barcelona. Jazzsí <strong>(gratuït amb reserva)</strong></li>
<li>Una línia sense data</li>
</ul></body></html>`

describe('Phenomena', () => {
  it('reads films with their sessions, formats, director, runtime and a short synopsis', () => {
    const films = parsePhenomena(PHENOMENA_HTML, '2026-12-06', '2026-12-13')
    expect(films.map((f) => f.title)).toEqual(['El quimérico inquilino', 'Akira', 'La Odisea'])
    const [tenant, akira, odyssey] = films
    expect(tenant.original).toBe('Le Locataire')
    expect(tenant.minutes).toBe(126)
    expect(tenant.director).toBe('Roman Polanski')
    expect(tenant.tags).toEqual(['VOSE'])
    expect(tenant.sessions).toEqual([{ day: '2026-12-06', time: '15:20' }]) // the repeated block counts once
    expect(tenant.url).toContain('evento=2992')
    // Shouted opener and "Proyección en VOSE" dropped.
    expect(tenant.synopsis).toBe('Trelkovsky vive en un apartamento de París que tiene un sombrío pasado. La anterior inquilina se tiró por el balcón. ¿O tal vez le están llevando a la locura?')
    expect(akira.cycle).toBe('Cyberpunk is here')
    expect(akira.original).toBeUndefined()
    expect(akira.tags).toEqual(['4K', 'VOSE'])
    expect(odyssey.tags).toEqual(['70 mm', 'DTS', 'VOSE'])
  })

  it('leaves out sessions outside the window and keeps labels like "Preestreno"', () => {
    expect(parsePhenomena(PHENOMENA_HTML, '2026-12-06', '2026-12-13').some((f) => /dune/i.test(f.title))).toBe(false)
    const later = parsePhenomena(PHENOMENA_HTML, '2026-12-14', '2026-12-21')
    expect(later).toHaveLength(1)
    expect(later[0].label).toBe('Preestreno')
    expect(later[0].title).toBe('Dune parte tres')
  })

  it('splits titles and decodes Latin-1 synopses', () => {
    expect(splitPhenomenaTitle('PHANTASMA 2026: SCREAM 2 (Proyección en 4K y VOSE)')).toEqual({ title: 'SCREAM 2', tags: ['4K', 'VOSE'], label: 'Phantasma 2026' })
    expect(sentenceCase('LA VIDA DE BRIAN', "Monty Python's The Life of Brian")).toBe('La vida de Brian')
    expect(sentenceCase('DUNE: PARTE DOS')).toBe('Dune: Parte dos')
    expect(sentenceCase('SCROOGE Y LOS FANTASMAS DE LA NAVIDAD', 'Ebenezer')).toBe('Scrooge y los fantasmas de la Navidad')
    expect(decodeLatin1Base64(latin1('Año, acción y ñ'))).toBe('Año, acción y ñ')
    expect(shortSynopsis('Una frase. Otra frase. Y una tercera muy larga que ya no cabe porque el límite es corto.', 30)).toBe('Una frase. Otra frase.')
  })
})

describe('Glòries (SensaCine)', () => {
  it('reads films, versions and sessions, and merges days', () => {
    const { films, pages } = parseSensacineDay(SENSACINE_JSON, 'glories', 'https://www.sensacine.com/cines/cine/E0442/')
    expect(pages).toBe(2)
    expect(films).toHaveLength(1)
    const f = films[0]
    expect(f.id).toBe('glories-1000036932')
    expect(f.original).toBeUndefined()
    expect(f.minutes).toBe(122)
    expect(f.director).toBe('Jordan Firstman')
    expect(f.tags.sort()).toEqual(['Doblada', 'V. española'])
    const next = { ...f, sessions: [{ day: '2026-12-08', time: '18:40', version: 'V. española' }] }
    const merged = mergeFilms([[f], [next], [f]])
    expect(merged[0].sessions.map((s) => `${s.day} ${s.time}`)).toEqual(['2026-12-07 16:00', '2026-12-07 18:40', '2026-12-07 21:20', '2026-12-08 18:40'])
  })
})

describe('betevé concerts', () => {
  const gigs = parseBeteveConcerts(BETEVE_HTML, '2026-12-06', '2026-12-13')
  it('reads one gig per entry, with venue, time and free / pay-what-you-like', () => {
    expect(gigs.map((g) => `${g.day} ${g.title} @ ${g.venue ?? '—'}`)).toEqual([
      '2026-12-09 Orquestra Simfònica de Gràcia @ Auditori de Calàbria 66',
      '2026-12-12 Love of Lesbian @ Sala Salamandra',
      '2026-12-12 Así canta Jerez en Navidad @ Palau de la Música',
      '2026-12-12 Xiula @ CC Matas i Ramis',
      '2026-12-12 All-Dayer @ Sala Vol',
      '2026-12-13 Andrea Motis @ Palau de la Música',
      '2026-12-13 Nightingale Gospel Quintet @ Caixafòrum',
    ])
    expect(gigs[0].payWhatYouLike).toBe(true)
    const xiula = gigs.find((g) => g.title === 'Xiula')!
    expect(xiula.time).toBe('11:30')
    expect(xiula.free).toBe(true)
    expect(gigs.find((g) => g.title === 'Andrea Motis')!.note).toBe('60 anys del Festival de Jazz de Barcelona')
  })
})

describe('fetching the week', () => {
  it('keeps what loaded when one source fails', async () => {
    const get = async (url: string) => {
      if (url.includes('phenomena')) return PHENOMENA_HTML
      if (url.includes('sensacine')) throw new Error('blocked')
      if (url.includes('beteve')) return BETEVE_HTML
      return JSON.stringify({ success: true, result: { records: [] } })
    }
    const w = await fetchCityWeek('barcelona', 'es', get, new Date(2026, 11, 6, 12))
    expect(w?.films.map((f) => f.cinema)).toEqual(['phenomena', 'phenomena', 'phenomena'])
    expect(w?.gigs.length).toBe(7)
    expect(w?.failed).toEqual(['glories'])
    expect(await fetchCityWeek('madrid', 'es', get)).toBeNull()
  })
})

describe('the weekend and highlights', () => {
  it('plans next weekend on a Sunday, this weekend otherwise', () => {
    expect(weekendOf('2026-12-06')).toEqual(['2026-12-12', '2026-12-13']) // Sunday
    expect(weekendOf('2026-12-09')).toEqual(['2026-12-12', '2026-12-13']) // Wednesday
    expect(weekendOf('2026-12-12')).toEqual(['2026-12-12', '2026-12-13']) // Saturday
  })

  it('picks at most two highlights: a one-off film print and something closing', () => {
    const films = parsePhenomena(PHENOMENA_HTML, '2026-12-06', '2026-12-13')
    const week: CityWeek = {
      city: 'barcelona', from: '2026-12-06', at: 0, films, gigs: [], failed: [],
      agenda: [{ id: 'a', kind: 'expo', title: 'Arquitectura 2026', day: '2026-12-06', until: '2026-12-13', url: 'https://x' }],
    }
    const h = highlights(week)
    expect(h.map((x) => x.kind)).toEqual(['once', 'lastDays'])
    expect(h[0].kind === 'once' && h[0].film.title).toBe('La Odisea')
  })
})

describe('restaurants and the saved plan', () => {
  it('never shows more than two restaurants, and puts the one next to a saved cinema first', () => {
    const many = [...RESTAURANTS, { ...RESTAURANTS[0], id: 'x', opened: '2026-12' }, { ...RESTAURANTS[0], id: 'y' }]
    expect(pickRestaurants('barcelona', null, many)).toHaveLength(MAX_RESTAURANTS)
    const plan = toggleSaved(null, 'barcelona', { id: 'f1', kind: 'cine', title: 'Club Kid', placeId: 'glories', day: '2026-12-12', time: '18:40' })
    expect(pickRestaurants('barcelona', plan, many)[0].id).toBe('mussol-glories')
    expect(pickRestaurants('madrid', plan, many)).toEqual([])
  })

  it('saves and unsaves, clears once its days pass, and becomes a message and a calendar file', () => {
    let plan = toggleSaved(null, 'barcelona', { id: 'g1', kind: 'musica', title: 'Love of Lesbian', place: 'Sala Salamandra', day: '2026-12-12' })
    plan = toggleSaved(plan, 'barcelona', { id: 'f1', kind: 'cine', title: 'La odisea', place: 'Phenomena', day: '2026-12-09', time: '18:00' })
    plan = toggleSaved(plan, 'barcelona', { id: 'r1', kind: 'comer', title: 'Saó d’Orígens' })
    expect(plan.items).toHaveLength(3)
    expect(toggleSaved(plan, 'barcelona', { id: 'r1', kind: 'comer', title: 'x' }).items).toHaveLength(2)

    const text = planText(plan, 'es', 'Nuestro plan en Barcelona')
    expect(text).toContain('Nuestro plan en Barcelona')
    expect(text).toMatch(/Miércoles, 9 de diciembre\n• 18:00 La odisea — Phenomena/)
    const ics = planIcs(plan)
    expect(ics).toContain('DTSTART;TZID=Europe/Madrid:20261209T180000')
    expect(ics).toContain('DTEND;TZID=Europe/Madrid:20261209T200000')
    expect(ics).toContain('DTSTART;VALUE=DATE:20261212')
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2) // the restaurant has no day

    expect(prunePlan(plan, '2026-12-10')?.items.map((i) => i.id)).toEqual(['g1', 'r1'])
    expect(prunePlan(plan, '2026-12-14')).toBeNull()
  })
})
