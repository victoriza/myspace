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

export const CHECKED = '2026-12-06'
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
    agenda: 'https://ma.to/venue/robadors23',
    regular: [{ weekday: 3, time: '20:30', title: 'Jam de jazz', genres: ['jazz'], price: { es: '5 €, gratis si tocas', en: '€5, free if you play', ca: '5 €, gratis si toques' } }],
    refs: ['timeout.com (23 Robadors, Robador 23)', 'ma.to/venue/robadors23 (weekly Wednesday jazz jam 20:30, 5 € / musicians free)'],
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
    agenda: 'https://dice.fm/venue/sala-upload-qovx',
    refs: ['songkick.com (address, capacity 500)', 'dice.fm/venue/sala-upload-qovx (genres, programme)'],
  },
  {
    id: 'ceferino',
    city: 'barcelona',
    name: 'Bar Ceferino',
    aliases: ['bar ceferino', 'ceferino', 'cefe'],
    barrio: 'Poblenou',
    address: 'Pamplona 88',
    genres: ['rock', 'punk'],
    small: true,
    group: 'rock',
    text: {
      es: 'Desde 1983, el bar heavy más pequeño de la ciudad: conciertos underground para unas cincuenta personas.',
      en: 'Since 1983, the city’s smallest heavy metal bar: underground gigs for about fifty people.',
      ca: 'Des del 1983, el bar heavy més petit de la ciutat: concerts underground per a unes cinquanta persones.',
    },
    refs: ['timeout.es (Bar Ceferino: Pamplona 88, since 1983, ~50 people)'],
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
export const MORE_MUSIC_LINKS: { id: string; name: string; url: string }[] = [
  { id: 'jackson', name: 'Jackson Live', url: 'https://www.jacksonlive.es/barcelona' },
  { id: 'gafas', name: 'Las Gafas de Mike', url: 'https://www.lasgafasdemike.com/agenda' },
  { id: 'rockandblog', name: 'Rockandblog', url: 'https://rockandblog.net/conciertos-rock-barcelona/' },
  { id: 'metalastra', name: 'Metal Astra', url: 'https://www.metalastra.app/es' },
  { id: 'gre2', name: 'Club Gre2 Jazz', url: 'https://clubgre2jazz.com/es/agenda/barcelona/' },
  { id: 'dice', name: 'DICE', url: 'https://dice.fm/' },
  { id: 'songkick', name: 'Songkick', url: 'https://www.songkick.com/metro-areas/28714-spain-barcelona' },
]
