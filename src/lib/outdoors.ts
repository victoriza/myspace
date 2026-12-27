import type { Curated } from './curated'
import { forecastFor, kindOf, isWet, type Weather } from './weather'

/**
 * v0.24 — outdoors in Ciudad, hand-picked like the restaurants, and only when the weather is good:
 * one sunset spot on a clear evening, and one walk on a good weekend. Each place says where its facts come from
 * (`refs`); no opening hours are claimed (those change: the Bunkers del Carmel close before sunset most of
 * the year, so they are not here). Part of the 120-day source check.
 */
type L = { es: string; en: string; ca: string }
export interface Outdoor extends Curated {
  id: string
  city: string
  name: string
  area: string
  text: L
  map: string
  refs: string[]
}

const maps = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`

/** Where to watch the sun go down (it sets to the west, behind Collserola and Montjuïc). */
export const SUNSET_SPOTS: Outdoor[] = [
  {
    id: 'mnac',
    city: 'barcelona',
    name: 'Escalinatas del MNAC',
    area: 'Montjuïc',
    text: {
      es: 'Las escaleras y terrazas frente al Palau Nacional, de acceso libre: la ciudad entera se enciende delante.',
      en: 'The steps and terraces in front of the Palau Nacional, free to walk up: the whole city lights up in front of you.',
      ca: 'Les escales i terrasses davant del Palau Nacional, d’accés lliure: tota la ciutat s’encén al davant.',
    },
    map: maps('Museu Nacional d’Art de Catalunya, Barcelona'),
    refs: ['https://www.melia.com/es/blog/viajar/que-ver-mejores-miradores-barcelona'],
  },
  {
    id: 'tibidabo',
    city: 'barcelona',
    name: 'Tibidabo',
    area: 'Collserola',
    text: {
      es: 'La cima de Collserola, a 512 metros: la explanada del templo está abierta y mira a las dos vertientes.',
      en: 'The top of Collserola, 512 metres up: the square by the church is open and looks both ways.',
      ca: 'El cim de Collserola, a 512 metres: l’esplanada del temple és oberta i mira a les dues vessants.',
    },
    map: maps('Tibidabo, Barcelona'),
    refs: ['https://barcelonaurbana.com/blog/amanecer-barcelona-miradores', 'https://barcelonaurbana.com/blog/mejores-terrazas-atardecer-barcelona'],
  },
  {
    id: 'edi-calton-hill',
    city: 'edinburgh',
    name: 'Calton Hill',
    area: 'New Town',
    text: {
      es: 'Una colina en pleno centro, de subida corta: el castillo, Arthur’s Seat y el mar del Forth alrededor.',
      en: 'A hill in the middle of town, a short climb: the castle, Arthur’s Seat and the Firth of Forth all around.',
      ca: 'Un turó al bell mig, de pujada curta: el castell, Arthur’s Seat i el mar del Forth al voltant.',
    },
    map: maps('Calton Hill, Edinburgh'),
    refs: ['https://edinburgh.org/things-to-do/attractions/calton-hill', 'https://www.openstreetmap.org/search?query=Calton%20Hill%20Edinburgh'],
  },
]

/** Walks for a good weekend day: open paths, no tickets. */
export const WALKS: Outdoor[] = [
  {
    id: 'aigues',
    city: 'barcelona',
    name: 'Carretera de les Aigües',
    area: 'Collserola',
    text: {
      es: 'Un camino de tierra casi llano por Collserola, con toda la ciudad y el mar abajo.',
      en: 'An almost flat dirt track along Collserola, with the whole city and the sea below.',
      ca: 'Un camí de terra gairebé pla per Collserola, amb tota la ciutat i el mar a sota.',
    },
    map: maps('Carretera de les Aigües, Barcelona'),
    refs: ['https://www.barcelona.cat/barcelonacultura/en/node/79629', 'https://barcelonaturisme.com/wv3/en/page/1237/carretera-de-les-aigues.html'],
  },
  {
    id: 'litoral',
    city: 'barcelona',
    name: 'El paseo marítimo',
    area: 'Barceloneta → Fòrum',
    text: {
      es: 'De la Barceloneta al Fòrum junto al mar, playa tras playa.',
      en: 'From Barceloneta to the Fòrum by the sea, beach after beach.',
      ca: 'De la Barceloneta al Fòrum vora el mar, platja rere platja.',
    },
    map: maps('Passeig Marítim de la Barceloneta, Barcelona'),
    refs: ['https://ca.wikipedia.org/wiki/Passeig_Mar%C3%ADtim_de_la_Barceloneta'],
  },
  {
    id: 'montjuic',
    city: 'barcelona',
    name: 'Los jardines de Montjuïc',
    area: 'Montjuïc',
    text: {
      es: 'Jardín tras jardín por la montaña, de Laribal al castillo, con el puerto abajo.',
      en: 'Garden after garden up the hill, from Laribal to the castle, with the port below.',
      ca: 'Jardí rere jardí per la muntanya, de Laribal al castell, amb el port a sota.',
    },
    map: maps('Jardins de Laribal, Barcelona'),
    refs: ['https://es.wikipedia.org/wiki/Monta%C3%B1a_de_Montju%C3%AFc'],
  },
  {
    id: 'edi-arthurs-seat',
    city: 'edinburgh',
    name: 'Arthur’s Seat',
    area: 'Holyrood Park',
    text: {
      es: 'El volcán apagado de Holyrood Park, con caminos que suben a la cima y la ciudad entera abajo.',
      en: 'The extinct volcano in Holyrood Park, with paths up to the top and the whole city below.',
      ca: 'El volcà apagat de Holyrood Park, amb camins que pugen al cim i tota la ciutat a sota.',
    },
    map: maps('Arthur’s Seat, Edinburgh'),
    refs: ['https://www.historicenvironment.scot/visit-a-place/places/holyrood-park/', 'https://www.openstreetmap.org/search?query=Arthur%27s%20Seat%20Edinburgh'],
  },
]

const GOOD = new Set(['clear', 'mostlyClear', 'partly'])
const dayIndex = (day: string) => Math.floor(Date.parse(`${day}T12:00:00Z`) / 86400000)

/** Good enough to be outside: a clear or partly cloudy day, dry, not too cold or hot. */
export function goodDay(w: Weather | null, day: string): boolean {
  const f = forecastFor(w, day)
  return !!f && GOOD.has(kindOf(f.code)) && !isWet(f) && f.max >= 10 && f.max <= 31
}

/** Today's sunset spot (one, turning by day), only on a clear day and before the sun goes down. */
export function sunsetSpot(city: string | undefined, w: Weather | null, day: string, hour: number, sunset: number | undefined): Outdoor | null {
  const list = SUNSET_SPOTS.filter((s) => s.city === city)
  if (!list.length || sunset === undefined || hour > sunset - 0.5) return null
  const f = forecastFor(w, day)
  if (!f || !GOOD.has(kindOf(f.code)) || isWet(f)) return null
  return list[dayIndex(day) % list.length]
}

/** The weekend's walk (one), on the first good day of the two. */
export function weekendWalk(city: string | undefined, w: Weather | null, days: string[]): { walk: Outdoor; day: string } | null {
  const list = WALKS.filter((x) => x.city === city)
  const day = days.find((d) => goodDay(w, d))
  if (!list.length || !day) return null
  return { walk: list[dayIndex(day) % list.length], day }
}
