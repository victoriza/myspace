/**
 * v0.66 — one kit per city: everything Ciudad needs to know about a city lives here, so a new city is a new kit
 * (its own readers and hand-picked lists), not changes across the app.
 *
 * - `readWeek`: the week's films, concerts, agenda, stage, readings and free plans, each source on its own.
 *   Readers keep their own memory (Barcelona Secreta's plans, the book of the week) — those belong to the city's readers.
 * - `cinemas`: the cinemas Cine follows.
 * - `foodFrom` / `defaultFoodFrom`: where Comer counts walks from (public places only).
 * - `skyline`: the drawing behind the balcony in Ciudad; none = the open sea.
 *
 * A city without a kit still gets the sky, the weather and its real sunrise and sunset; it just has no Ciudad tab.
 * Hand-picked places (rooms, restaurants, bars, outdoor spots, books) carry their own `city` and are filtered by it.
 */
import { readBarcelonaWeek, BARCELONA_CINEMAS, type Cinema, type CityWeek } from './cityweek'
import { DEFAULT_FROM, FOOD_FROM } from './food'
import { moreLinks } from './plans'
import { EDINBURGH_FROM, EDINBURGH_LINKS, readEdinburghWeek } from './edinburgh'
import type { Lang, Settings } from './types'

type Get = (url: string) => Promise<string>

export interface FoodFrom {
  id: string
  name: string
  lat: number
  lon: number
}

export interface CityKit {
  id: string
  cinemas: Cinema[]
  readWeek: (lang: Lang, get: Get, now: Date) => Promise<CityWeek | null>
  foodFrom: FoodFrom[]
  defaultFoodFrom: string
  skyline?: 'barcelona' | 'edinburgh'
  /** v0.67: Ciudad's section words under the balcony (missing = all of them). */
  sections?: string[]
  /** v0.67: the book of the week (Barcelona's bookshops). */
  books?: boolean
  /** v0.67: «Más planes fuera de Balcó»: sites to look further, links only. */
  links: (lang: Lang) => { id: 'concerts' | 'weekend' | 'fairs' | 'more'; name: string; url: string }[]
  /** v0.67: the line naming where the week comes from (names only). Missing = Barcelona's own line. */
  credit?: string
}

/** Where someone new starts (v0.37: Barcelona first). */
export const DEFAULT_CITY = 'barcelona'

export const KITS: Record<string, CityKit> = {
  barcelona: {
    id: 'barcelona',
    cinemas: BARCELONA_CINEMAS,
    readWeek: readBarcelonaWeek,
    foodFrom: FOOD_FROM,
    defaultFoodFrom: DEFAULT_FROM,
    skyline: 'barcelona',
    books: true,
    links: moreLinks,
  },
  // v0.67 — Victor's trip, 28–31 Dec 2026: Hogmanay, folk nights, restaurants, pubs and outdoor spots, from the Castle.
  edinburgh: {
    id: 'edinburgh',
    cinemas: [],
    readWeek: readEdinburghWeek,
    foodFrom: EDINBURGH_FROM,
    defaultFoodFrom: 'castle',
    skyline: 'edinburgh',
    sections: ['comer'],
    links: EDINBURGH_LINKS,
    credit: 'Edinburgh’s Hogmanay, CAMRA, Time Out Edinburgh, OpenStreetMap',
  },
}

export const kitFor = (city?: string): CityKit | undefined => (city ? KITS[city] : undefined)

/** Cities with a Ciudad tab: those with a kit. */
export const hasCityTab = (city?: string) => !!kitFor(city)

export const cinemasIn = (city?: string): Cinema[] => kitFor(city)?.cinemas ?? []

/** Reads the week for a city; null for a city without a kit. */
export async function fetchCityWeek(city: string, lang: Lang, get: Get, now = new Date()): Promise<CityWeek | null> {
  const kit = kitFor(city)
  return kit ? kit.readWeek(lang, get, now) : null
}

/* ------------------------------------------------------------------ home and here */

/** Home: whose local news Hoy reads, wherever the person is. */
export const homeCity = (s: Pick<Settings, 'city' | 'homeCity'>): string | undefined => s.homeCity ?? s.city

/** True while the person is in a city other than home. */
export const travelling = (s: Pick<Settings, 'city' | 'homeCity'>) => !!s.city && !!homeCity(s) && s.city !== homeCity(s)

/**
 * Be somewhere else for a while (null = back home). Only `city` changes — Hoy's sources, the language and
 * everything saved stay as they are; Ciudad, the sky and the weather follow the city you're in.
 */
export function travelPatch(s: Pick<Settings, 'city' | 'homeCity'>, city: string | null): Partial<Settings> {
  const home = homeCity(s)
  return { homeCity: home, city: city ?? home }
}

/** Comer's starting point in the city you're in (each city keeps its own). */
export function foodFromIn(s: Pick<Settings, 'city' | 'foodFrom'>): string | undefined {
  const v = s.city && s.foodFrom && typeof s.foodFrom === 'object' ? s.foodFrom[s.city] : undefined
  return typeof v === 'string' ? v : undefined
}

/** Comer's starting point resolved from the city's kit: a place, or null for the whole city (or no kit). */
export function startIn(s: Pick<Settings, 'city' | 'foodFrom'>): FoodFrom | null {
  const kit = kitFor(s.city)
  if (!kit) return null
  const id = foodFromIn(s) ?? kit.defaultFoodFrom
  return id === 'all' ? null : (kit.foodFrom.find((p) => p.id === id) ?? kit.foodFrom.find((p) => p.id === kit.defaultFoodFrom) ?? null)
}

export function foodFromPatch(s: Pick<Settings, 'city' | 'foodFrom'>, id: string): Partial<Settings> {
  if (!s.city) return {}
  const all = s.foodFrom && typeof s.foodFrom === 'object' ? s.foodFrom : {}
  return { foodFrom: { ...all, [s.city]: id } }
}
