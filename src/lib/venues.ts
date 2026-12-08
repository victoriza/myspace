/**
 * Música en directo (v0.19): a short, hand-picked list of small live-music rooms, and the nights they hold every week.
 *
 * Everything here was checked by hand on `CHECKED` from public pages (sources in each venue's `refs`).
 * A weekly night is what the room announces as regular — it is shown as "Habitual · confírmalo en su web",
 * never as a dated event. Space Feed never makes up a concert.
 *
 * ⚠ Re-check this file from time to time (see claude/sources-check.md in the project): rooms close, nights move.
 * A unit test fails when `CHECKED` is older than `CHECK_EVERY_DAYS`, so a release reminds us.
 */
import type { Lang } from './types'

export const CHECKED = '2026-12-08'
export const CHECK_EVERY_DAYS = 120

/** Six calm genre groups (not eleven). */
export const GENRES = ['rock', 'punk', 'indie', 'jazz', 'soul', 'other'] as const
export type Genre = (typeof GENRES)[number]

export interface RegularNight {
  /** 0 = Sunday … 6 = Saturday. */
  weekday: number
  time?: string
  title: string
  /** Free, or the price as the room says it ("5 €, gratis si tocas"). */
  free?: boolean
  price?: Record<Lang, string>
  genres?: Genre[]
}

export interface Venue {
  id: string
  city: string
  name: string
  /** Other ways sources write the name (lower case, no accents). */
  aliases: string[]
  barrio: string
  address?: string
  genres: Genre[]
  /** A small room (a few dozen to ~200 people). */
  small: boolean
  group: 'jazz' | 'rock'
  text: Record<Lang, string>
  /** The room's own site, when we could confirm it. */
  website?: string
  /** Where its programme is published (its site, or a listing page it keeps up). */
  agenda?: string
  regular?: RegularNight[]
  /** Not confirmed yet: shown with "Datos por confirmar", no address or nights. */
  pending?: boolean
  /** Where each fact came from (for the next check). */
  refs: string[]
}

const map = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
export const venueMap = (v: Venue) => map(`${v.name}, ${v.address ?? v.barrio}, Barcelona`)

export const VENUES: Venue[] = [
  {
    id: 'soda-acustic',
    city: 'barcelona',
    name: 'Soda Acústic',
    aliases: ['soda acustic', 'sala soda acustic', 'soda'],
    barrio: 'Gràcia',
    address: 'Guilleries 6',
    genres: ['jazz', 'other'],
    small: true,
    group: 'jazz',
    text: {
      es: 'Jazz en directo en la Vila de Gràcia, con sitio para la improvisación libre, el manouche y los sonidos de raíz.',
      en: 'Live jazz in Vila de Gràcia, with room for free improvisation, gypsy jazz and roots sounds.',
      ca: 'Jazz en directe a la Vila de Gràcia, amb lloc per a la improvisació lliure, el manouche i els sons d’arrel.',
    },
    website: 'http://soda.cat',
    agenda: 'http://soda.cat',
    regular: [
      { weekday: 4, time: '22:00', title: 'Soda Jam Session', genres: ['jazz'] },
      { weekday: 2, time: '21:30', title: 'Martes Manouche', genres: ['jazz'], price: { es: '5 €, gratis si tocas', en: '€5, free if you play', ca: '5 €, gratis si toques' } },
    ],
    refs: ['agenda500.barcelona.cat (sala-soda-acustic_75990281100)', 'events.musicofourdesire.com (Soda Jam Session, Martes Manouche)', 'meetup.com (Martes Manouche, 5 € / musicians free)'],
  },
  {
    id: '23-robadors',
    city: 'barcelona',
    name: '23 Robadors',
    aliases: ['23 robadors', 'robadors 23', '23robadors'],
    barrio: 'Raval',
    address: 'Robador 23',
    genres: ['jazz', 'other'],
    small: true,
    group: 'jazz',
    text: {
      es: 'Un bar diminuto del Raval con flamenco casi cada noche, jazz y una jam abierta a quien traiga instrumento.',
      en: 'A tiny Raval bar with flamenco almost every night, jazz, and a jam open to anyone who brings an instrument.',
      ca: 'Un bar diminut del Raval amb flamenc gairebé cada nit, jazz i una jam oberta a qui porti instrument.',
    },
    website: 'https://www.23robadors.com/',
    agenda: 'https://www.23robadors.com/',
    regular: [{ weekday: 3, time: '21:00', title: 'La Jam de Jazz', genres: ['jazz'], price: { es: '5 €', en: '€5', ca: '5 €' } }],
    refs: ['23robadors.com (own site: C/ d’en Robador 23; "La Jam de Jazz" Wednesdays 21:00, 5 € — checked 2026-12-08, wins over ma.to’s 20:30)', 'timeout.com (23 Robadors, Robador 23)'],
  },
  {
    id: 'harlem',
    city: 'barcelona',
    name: 'Harlem Jazz Club',
    aliases: ['harlem jazz club', 'harlem'],
    barrio: 'Gòtic',
    address: 'Comtessa de Sobradiel 8',
    genres: ['jazz', 'soul'],
    small: true,
    group: 'jazz',
    text: {
      es: 'Club veterano del Gòtic: blues, swing, soul y funk, y una jam de blues semanal con fama en toda Europa.',
      en: 'A veteran Gothic Quarter club: blues, swing, soul and funk, and a weekly blues jam known across Europe.',
      ca: 'Club veterà del Gòtic: blues, swing, soul i funk, i una jam de blues setmanal amb fama a tot Europa.',
    },
    website: 'http://www.harlemjazzclub.es/',
    agenda: 'http://www.harlemjazzclub.es/',
    regular: [{ weekday: 2, time: '22:30', title: 'Blues Jam Session', genres: ['jazz'] }],
    refs: ['barcelona.cat/grec (Harlem, website, address)', 'barcelona.cat/barcelonacultura (Blues Jam every Tuesday 22:30)'],
  },
  {
    id: 'big-bang',
    city: 'barcelona',
    name: 'Big Bang Bar',
    aliases: ['big bang bar', 'big bang'],
    barrio: 'Raval',
    address: 'Botella 7',
    genres: ['jazz', 'soul'],
    small: true,
    group: 'jazz',
    text: {
      es: 'Taberna musical del Raval con entrada libre: jams de jazz el fin de semana, micro abierto y bandas que empiezan.',
      en: 'A Raval music tavern with free entry: weekend jazz jams, open mic and bands starting out.',
      ca: 'Taverna musical del Raval amb entrada lliure: jams de jazz el cap de setmana, micro obert i bandes que comencen.',
    },
    website: 'http://www.bigbangbarcelona.com/',
    agenda: 'https://ma.to/venue/bigbangbarcelona',
    regular: [
      { weekday: 5, time: '21:00', title: 'Jazz Jam', free: true, genres: ['jazz'] },
      { weekday: 6, time: '21:00', title: 'New Orleans Jazz Jam', free: true, genres: ['jazz'] },
    ],
    refs: ['timeout.com (Botella 7)', 'ma.to/venue/bigbangbarcelona (Friday and Saturday jams 21:00, free)', 'barcelona-metropolitan.com (jazz jams Fri & Sat)'],
  },
  {
    id: 'jazzsi',
    city: 'barcelona',
    name: 'JazzSí Club',
    aliases: ['jazzsi club', 'jazzsi', 'jazz si', 'jazzsi club taller de musics'],
    barrio: 'Raval',
    address: 'Requesens 2',
    genres: ['jazz', 'rock', 'other'],
    small: true,
    group: 'jazz',
    text: {
      es: 'La sala del Taller de Músics, reabierta con una etapa nueva: jazz, flamenco, rock y escenario para quien empieza.',
      en: 'The Taller de Músics room, reopened in a new stage: jazz, flamenco, rock and a stage for those starting out.',
      ca: 'La sala del Taller de Músics, reoberta amb una etapa nova: jazz, flamenc, rock i escenari per a qui comença.',
    },
    refs: ['timeout.com (Requesens 2)', 'timeout.es / beteve.cat (reopened, not only jazz; Instagram @jazzsiiii)'],
  },
  {
    id: 'upload',
    city: 'barcelona',
    name: 'Sala Upload',
    aliases: ['sala upload', 'upload', 'sala upload poble espanyol', 'upload barcelona'],
    barrio: 'Montjuïc',
    address: 'Av. Francesc Ferrer i Guàrdia 13 (Poble Espanyol)',
    genres: ['indie', 'punk', 'rock'],
    small: false,
    group: 'rock',
    text: {
      es: 'En el Poble Espanyol: psicodelia, garage, punk y bandas de fuera que aún caben en una sala mediana.',
      en: 'In Poble Espanyol: psych, garage, punk and touring bands that still fit a mid-sized room.',
      ca: 'Al Poble Espanyol: psicodèlia, garatge, punk i bandes de fora que encara caben en una sala mitjana.',
    },
    website: 'https://sala-upload.com/',
    agenda: 'https://sala-upload.com/agenda/',
    refs: ['sala-upload.com (own site and agenda, checked 2026-12-08)', 'songkick.com (address, capacity 500)', 'dice.fm/venue/sala-upload-qovx (genres, programme)'],
  },
  {
    id: 'ceferino',
    city: 'barcelona',
    name: 'Bar Ceferino',
    aliases: ['bar ceferino', 'ceferino', 'cefe'],
    barrio: 'Poblenou',
    address: 'Pamplona 88 (por la escalera de Razzmatazz 2 y 3)',
    genres: ['rock', 'punk'],
    small: true,
    group: 'rock',
    text: {
      es: 'Desde 1983, el bar heavy más pequeño de la ciudad: conciertos underground para unas cincuenta personas.',
      en: 'Since 1983, the city’s smallest heavy metal bar: underground gigs for about fifty people.',
      ca: 'Des del 1983, el bar heavy més petit de la ciutat: concerts underground per a unes cinquanta persones.',
    },
    refs: ['timeout.es (Bar Ceferino: Pamplona 88, up the metal stairs to Razzmatazz 2 and 3; since 1983, ~50 people) — address re-checked 2026-12-08'],
  },
  {
    id: 'vol',
    city: 'barcelona',
    name: 'Sala VOL',
    aliases: ['sala vol', 'vol'],
    barrio: 'Poblenou',
    address: 'Sancho d’Àvila 78',
    genres: ['indie', 'rock', 'punk'],
    small: false,
    group: 'rock',
    text: {
      es: 'La antigua BeGood, en manos de una cooperativa: pop, rock y escena independiente lejos del circuito comercial.',
      en: 'The old BeGood, now run by a cooperative: pop, rock and independent acts away from the commercial circuit.',
      ca: 'L’antiga BeGood, en mans d’una cooperativa: pop, rock i escena independent lluny del circuit comercial.',
    },
    website: 'https://salavol.com/',
    agenda: 'https://salavol.com/',
    refs: ['timeout.es (VOL, Sancho d’Àvila 78, cooperative L’Afluent)', 'songkick.com (salavol.com)'],
  },
  {
    id: 'sinestesia',
    city: 'barcelona',
    name: 'Sinestesia',
    aliases: ['sinestesia', 'sinestesia bar musical'],
    barrio: 'Sants',
    address: 'Santa Caterina 52-54',
    genres: ['other', 'jazz', 'indie'],
    small: true,
    group: 'rock',
    text: {
      es: 'Bar, galería y escenario en Sants desde 2012: música en directo casi cada día con artistas de la ciudad.',
      en: 'A bar, gallery and stage in Sants since 2012: live music almost every day with artists from the city.',
      ca: 'Bar, galeria i escenari a Sants des del 2012: música en directe gairebé cada dia amb artistes de la ciutat.',
    },
    refs: ['timeout.com / timeout.es (Sinestesia Bar Musical, Santa Caterina 52-54, since 2012)'],
  },
  {
    id: 'freedonia',
    city: 'barcelona',
    name: 'Freedonia',
    aliases: ['freedonia', 'asociacion freedonia', 'associacio freedonia', 'sala freedonia'],
    barrio: 'Raval',
    address: 'Lleialtat 6',
    genres: ['punk', 'indie', 'other'],
    small: true,
    group: 'rock',
    text: {
      es: 'Asociación cultural del Raval desde 2009: bandas pequeñas, punk, indie y noches que no salen en los circuitos grandes.',
      en: 'A Raval cultural association since 2009: small bands, punk, indie and nights you won’t find on the big circuits.',
      ca: 'Associació cultural del Raval des del 2009: bandes petites, punk, indie i nits que no surten als circuits grans.',
    },
    agenda: 'https://dice.fm/venue/asociacin-freedonia-3dol',
    refs: ['timeout.cat (Lleialtat 6, El Raval)', 'ara.cat 2026-08-02 (association since 2005, venue since 2009, underground music)', 'agenda500.barcelona.cat (Sala Freedonia, C Lleialtat 6)', 'dice.fm venue page (programme)'],
  },
  {
    id: 'meteoro',
    city: 'barcelona',
    name: 'Meteoro',
    aliases: ['meteoro', 'sala meteoro', 'la meteoro'],
    barrio: 'Poble-sec',
    address: 'Passeig de Montjuïc 72',
    genres: ['punk', 'other'],
    small: true,
    group: 'rock',
    text: {
      es: 'Asociación y club pequeño del Poble-sec: punk, música experimental, flamenco queer y sesiones de miércoles a sábado.',
      en: 'A small Poble-sec association and club: punk, experimental music, queer flamenco and nights from Wednesday to Saturday.',
      ca: 'Associació i club petit del Poble-sec: punk, música experimental, flamenc queer i sessions de dimecres a dissabte.',
    },
    website: 'https://www.instagram.com/meteoro.barcelona/',
    agenda: 'https://www.instagram.com/meteoro.barcelona/',
    refs: ['timeout.com (cultural association, Passeig de Montjuïc 72, El Poble-sec; Wednesday–Saturday)', 'agendaconcerts.cat 2025-11-29 (crowdfunding to avoid closure — check it is still open at every review)'],
  },
  {
    id: 'boveda',
    city: 'barcelona',
    name: 'Sala Bóveda',
    aliases: ['sala boveda', 'boveda', 'la boveda', 'boveda barcelona'],
    barrio: 'Poblenou',
    address: 'Roc Boronat 33',
    genres: ['rock', 'punk'],
    // Victor's call (8 Dec 2026): shown with the small rooms, though it holds ~500.
    small: true,
    group: 'rock',
    text: {
      es: 'El templo del rock duro en el Poblenou: heavy, punk-rock y metal, con bandas de aquí y de fuera.',
      en: 'Poblenou’s temple of hard rock: heavy, punk rock and metal, with local and touring bands.',
      ca: 'El temple del rock dur al Poblenou: heavy, punk-rock i metall, amb bandes d’aquí i de fora.',
    },
    agenda: 'https://www.songkick.com/venues/2259789-sala-boveda',
    refs: ['taquilla.com (Roc Boronat 33, ~500 people, gigs listed Oct 2026)', 'feverup.com (rock, punk-rock and heavy metal)', 'agendaconcerts.cat (nearly closed Nov 2024 — check it is still open)'],
  },
  {
    id: 'razzmatazz',
    city: 'barcelona',
    name: 'Razzmatazz',
    aliases: ['razzmatazz', 'sala razzmatazz', 'razzmatazz 1', 'razzmatazz 2', 'razzmatazz 3', 'razz', 'razz 2', 'razz 3', 'sala lolita'],
    barrio: 'Poblenou',
    address: 'Almogàvers 122 (salas 2 y 3: Pamplona 88)',
    genres: ['indie', 'rock', 'other'],
    // Victor's call (8 Dec 2026): shown with the small rooms, though Razzmatazz 2 alone holds 1,000+.
    small: true,
    group: 'rock',
    text: {
      es: 'Cinco salas en una antigua nave del Poblenou: indie, rock y bandas de gira en la 2 y la 3; la grande, de todo.',
      en: 'Five rooms in an old Poblenou warehouse: indie, rock and touring bands in rooms 2 and 3; the big one, a bit of everything.',
      ca: 'Cinc sales en una antiga nau del Poblenou: indie, rock i bandes de gira a la 2 i la 3; la gran, de tot.',
    },
    agenda: 'https://guia.barcelona.cat/es/agenda/detall/razzmatazz_333173100.html',
    refs: ['barcelona.cat (Almogàvers 122; rooms 2 and 3 entered from Pamplona 88)', 'taquilla.com (Razzmatazz 2: 1,000+ people)', 'barcelona.com (electronic, techno, house, rap, pop and rock depending on the night)'],
  },
  {
    id: 'jokers-house',
    city: 'barcelona',
    name: 'Jokers House',
    aliases: ['jokers house', 'jokers'],
    barrio: '',
    genres: ['rock', 'punk'],
    small: true,
    group: 'rock',
    text: {
      es: 'En la lista inicial; aún no hemos podido confirmar su dirección ni su programación.',
      en: 'On the first list; we haven’t been able to confirm its address or programme yet.',
      ca: 'A la llista inicial; encara no n’hem pogut confirmar l’adreça ni la programació.',
    },
    pending: true,
    refs: ['not found in public listings on 2026-12-06'],
  },
]

export const venuesFor = (city?: string) => VENUES.filter((v) => v.city === city)

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/** Which of our rooms a source's venue name refers to (exact alias, or the alias at the start: "Harlem Jazz Club - Barcelona"). */
export function matchVenue(name: string | undefined, city = 'barcelona'): Venue | undefined {
  if (!name) return undefined
  const n = norm(name)
  if (!n) return undefined
  for (const v of venuesFor(city)) {
    for (const a of v.aliases) {
      if (n === a) return v
      // Short aliases ("vol", "soda") only count as the whole name.
      if (a.length >= 6 && (n.startsWith(`${a} `) || n.endsWith(` ${a}`) || n.includes(` ${a} `))) return v
    }
  }
  return undefined
}

/** The weekly nights that fall on a day (YYYY-MM-DD). */
export function regularOn(day: string, city = 'barcelona'): { venue: Venue; night: RegularNight }[] {
  const [y, m, d] = day.split('-').map(Number)
  const weekday = new Date(y, m - 1, d).getDay()
  return venuesFor(city).flatMap((venue) => (venue.pending ? [] : (venue.regular ?? []).filter((n) => n.weekday === weekday).map((night) => ({ venue, night }))))
}

/** Days since the list was last checked by hand. */
export function daysSinceCheck(now = new Date(), checked = CHECKED): number {
  const [y, m, d] = checked.split('-').map(Number)
  return Math.floor((now.getTime() - new Date(y, m - 1, d).getTime()) / 86400000)
}

/** Agendas outside Space Feed (links only: no feeds, keys or permission to copy). Checked on CHECKED. */
/** v0.21: outside listings, in three short groups (links only, they open on their own site). */
export type MoreGroup = 'all' | 'rock' | 'jazz' | 'tickets'
export const MORE_MUSIC_LINKS: { id: string; name: string; url: string; group: MoreGroup }[] = [
  { id: 'gafas', name: 'Las Gafas de Mike', url: 'https://www.lasgafasdemike.com/agenda', group: 'all' },
  { id: 'gigguide', name: 'Barcelona Gig Guide', url: 'https://www.barcelonagigguide.com/', group: 'all' },
  { id: 'lavibra', name: 'La Vibra', url: 'https://lavibra.info/es/barcelona/', group: 'all' },
  { id: 'roam', name: 'Roam in Barcelona', url: 'https://roaminbarcelona.com/es/musica-en-directo/', group: 'all' },
  { id: 'totalstage', name: 'Total Stage', url: 'https://totalstage.app/eventos/barcelona', group: 'all' },
  { id: 'jackson', name: 'Jackson Live', url: 'https://www.jacksonlive.es/barcelona', group: 'all' },
  { id: 'offstage', name: 'Offstage BCN', url: 'https://offstagebcn.es/', group: 'all' },
  { id: 'rockeando', name: 'Rockeando BCN', url: 'https://rockeandobcn.com/p/agenda.html', group: 'rock' },
  { id: 'metalastra', name: 'MetalAstra', url: 'https://metalastra.app/es', group: 'rock' },
  { id: 'rockandblog', name: 'Rockandblog', url: 'https://rockandblog.net/conciertos-rock-barcelona/', group: 'rock' },
  { id: 'gre2', name: 'Club Gre2 Jazz', url: 'https://clubgre2jazz.com/es/agenda/barcelona/', group: 'jazz' },
  { id: 'dice', name: 'DICE', url: 'https://dice.fm/', group: 'tickets' },
  { id: 'songkick', name: 'Songkick', url: 'https://www.songkick.com/metro-areas/28714-spain-barcelona', group: 'tickets' },
]
