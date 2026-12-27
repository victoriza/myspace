/**
 * v0.46 — a page of its own for each fixed thing in Ciudad (a music room, a restaurant, a bar, a hand-picked book), made
 * when the app is built, like the section pages: a shared link then shows its name, barrio and its section's picture
 * in WhatsApp's preview, and Google can find it. It's the app's own index.html with this head and a short honest text;
 * people get the app there. Weekly things (films, shows, gigs) change too often for this and keep the general preview.
 * Spanish only: addresses use Spanish slugs in every language, and the app itself follows the visitor's language.
 */
import { BARS, BAR_GUIDES } from '../src/lib/bars.ts'
import { BOOK_FALLBACK, GOODREADS_PICKS } from '../src/lib/books.ts'
import { FOOD, GUIDE_NAMES } from '../src/lib/food.ts'
import { VENUES } from '../src/lib/venues.ts'

export interface PlacePage {
  /** The address, as the app writes it (`toPath`). */
  path: string
  title: string
  description: string
  h1: string
  /** Short lines under the name: what it is, where, who recommends it. */
  lines: string[]
  /** The section it belongs to (its link and picture). */
  section: 'musica' | 'comer-y-beber' | 'libros'
  image: 'musica' | 'comer' | 'libros'
}

const BAR_KIND = { bodega: 'Bodega', taberna: 'Taberna', vermuteria: 'Vermutería', pub: 'Pub' } as const
const uniq = (xs: string[]) => [...new Set(xs)]

export function placePages(): PlacePage[] {
  const rooms: PlacePage[] = VENUES.filter((v) => v.city === 'barcelona').map((v) => ({
    path: `/musica/sala/${v.id}`,
    title: `${v.name} · Música en directo en ${v.barrio} · Balcó`,
    description: `${v.name}, sala de música en directo en ${v.barrio}${v.address ? ` (${v.address})` : ''}. Sus conciertos de la semana, en Balcó.`,
    h1: v.name,
    lines: [`Sala de música en directo · ${v.barrio}`, v.address ?? ''].filter(Boolean),
    section: 'musica',
    image: 'musica',
  }))
  const food: PlacePage[] = FOOD.filter((p) => p.city === 'barcelona').map((p) => ({
    path: `/comer-y-beber/${p.id}`,
    title: `${p.name} · ${p.barrio} · Balcó`,
    description: `${p.name}, en ${p.barrio} (${p.address}). Lo recomiendan ${uniq(p.refs.map((r) => GUIDE_NAMES[r.guide])).join(', ')}.`,
    h1: p.name,
    lines: [`${p.barrio} · ${p.address}`, `Lo recomiendan: ${uniq(p.refs.map((r) => GUIDE_NAMES[r.guide])).join(', ')}`],
    section: 'comer-y-beber',
    image: 'comer',
  }))
  const bars: PlacePage[] = BARS.filter((b) => b.city === 'barcelona').map((b) => ({
    path: `/comer-y-beber/bar/${b.id}`,
    title: `${b.name} · ${BAR_KIND[b.kind]} en ${b.barrio} · Balcó`,
    description: `${b.name}, ${BAR_KIND[b.kind].toLowerCase()} clásica en ${b.barrio} (${b.address}). Una caña cerca, en Balcó.`,
    h1: b.name,
    lines: [`${BAR_KIND[b.kind]} · ${b.barrio} · ${b.address}`, `La recomiendan: ${uniq(b.refs.map((r) => BAR_GUIDES[r.guide])).join(', ')}`],
    section: 'comer-y-beber',
    image: 'comer',
  }))
  const books: PlacePage[] = [
    ...BOOK_FALLBACK.map((b) => ({ id: `prize-${b.id}`, name: b.name, author: b.author, by: b.prize, blurb: b.blurb.es })),
    ...GOODREADS_PICKS.map((b) => ({ id: `gr-${b.id}`, name: b.name, author: b.author, by: `Goodreads Choice Awards 2026 · ${b.category.es}`, blurb: b.blurb.es })),
  ].map((b) => ({
    path: `/libros/${b.id}`,
    title: `${b.name}, de ${b.author} · Balcó`,
    description: b.blurb,
    h1: b.name,
    lines: [b.author, b.by, b.blurb],
    section: 'libros',
    image: 'libros',
  }))
  return [...rooms, ...food, ...bars, ...books]
}
