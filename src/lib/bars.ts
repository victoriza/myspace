import type { Curated } from './curated'
import { startOf, walkMinutes, type Start } from './food'

/**
 * v0.36 — Una caña cerca: classic bodegas, tabernas and vermuterías, hand-picked from the guides (Time Out Barcelona's
 * bodega and vermouth pages, Guía Repsol's Soletes), each with its source (`refs`). Only places the guide doesn't
 * mark as closed. No opening hours claimed: a bar's page links to its map listing, which has them. Coordinates are
 * worked out from the address (on the Eixample grid where it applies), so walks are estimates rounded to 5 minutes,
 * counted from Comer's starting point. Re-checked in the 120-day source check (`sources-check.md`).
 */
export type BarKind = 'bodega' | 'taberna' | 'vermuteria' | 'pub'
export type BarGuide = 'timeout' | 'repsol' | 'timeoutEdinburgh'

export const BAR_GUIDES: Record<BarGuide, string> = { timeout: 'Time Out Barcelona', repsol: 'Guía Repsol', timeoutEdinburgh: 'Time Out Edinburgh' }

export interface BarRef {
  guide: BarGuide
  url: string
}

export interface Bar extends Curated {
  id: string
  /** v0.67: any city with a kit (citykit.ts). */
  city: string
  name: string
  kind: BarKind
  address: string
  barrio: string
  lat: number
  lon: number
  refs: BarRef[]
}

// Same grid as food.ts: Passeig de Gràcia × Gran Via = (0, 0); `e` streets towards the Besòs, `u` streets up.
const grid = (e: number, u: number) => ({ lat: +(41.3893 + (e + u) * 0.000847).toFixed(5), lon: +(2.1674 + (e - u) * 0.001128).toFixed(5) })
const TO = (path: string): BarRef => ({ guide: 'timeout', url: `https://www.timeout.com/barcelona/${path}` })
const TOES = (path: string): BarRef => ({ guide: 'timeout', url: `https://www.timeout.es/barcelona/es/${path}` })
const REPSOL = (path: string): BarRef => ({ guide: 'repsol', url: `https://www.guiarepsol.com/es/fichas/solete/${path}/` })

export const BARS: Bar[] = [
  // Ciutat Vella — El Born
  { id: 'bodega-jane', city: 'barcelona', name: 'Bodega Jané', kind: 'bodega', address: 'Fonollar 24', barrio: 'El Born', lat: 41.3874, lon: 2.1788, refs: [TO('bars-and-pubs/bodega-jane')] },
  { id: 'el-xampanyet', city: 'barcelona', name: 'El Xampanyet', kind: 'taberna', address: 'Montcada 22', barrio: 'El Born', lat: 41.3849, lon: 2.181, refs: [TO('bars-and-pubs/el-xampanyet')] },
  { id: 'bar-del-pla', city: 'barcelona', name: 'Bar del Pla', kind: 'taberna', address: 'Montcada 2', barrio: 'El Born', lat: 41.3857, lon: 2.1808, refs: [TO('restaurants/bar-del-pla')] },
  // Poble-sec and Sant Antoni
  { id: 'quimet-i-quimet', city: 'barcelona', name: 'Quimet & Quimet', kind: 'bodega', address: 'Poeta Cabanyes 25', barrio: 'Poble-sec', lat: 41.3737, lon: 2.1657, refs: [TOES('bares-y-pubs/vermut-aperitivo')] },
  { id: 'cal-marino', city: 'barcelona', name: 'Cal Marino', kind: 'bodega', address: 'Margarit 54', barrio: 'Poble-sec', lat: 41.3726, lon: 2.1626, refs: [TO('restaurants/cal-marino')] },
  { id: 'bar-calders', city: 'barcelona', name: 'Bar Calders', kind: 'vermuteria', address: 'Parlament 25', barrio: 'Sant Antoni', lat: 41.3758, lon: 2.1619, refs: [TO('restaurants/bar-calders'), REPSOL('bar-calders-334471')] },
  { id: 'varmuteo', city: 'barcelona', name: 'Varmuteo', kind: 'vermuteria', address: 'Vilamarí 2', barrio: 'Sant Antoni', lat: 41.3762, lon: 2.1528, refs: [TO('bars-and-pubs/varmuteo')] },
  // Eixample
  { id: 'morro-fi', city: 'barcelona', name: 'Morro Fi', kind: 'vermuteria', address: 'Consell de Cent 171', barrio: 'Esquerra de l’Eixample', ...grid(-7.5, 2), refs: [TO('bars-and-pubs/morro-fi')] },
  { id: 'casa-mariol', city: 'barcelona', name: 'Casa Mariol', kind: 'bodega', address: 'Rosselló 442', barrio: 'Sagrada Família', ...grid(10.5, 7), refs: [TO('restaurants/casa-mariol-wine-bar')] },
  // Gràcia
  { id: 'bodega-quimet', city: 'barcelona', name: 'Bar Bodega Quimet', kind: 'bodega', address: 'Vic 23', barrio: 'Gràcia', lat: 41.3996, lon: 2.1546, refs: [TO('bars-and-pubs/bar-bodega-quimet'), REPSOL('bodega-quimet-333342')] },
  { id: 'vermuteria-tano', city: 'barcelona', name: 'La Vermuteria del Tano', kind: 'vermuteria', address: 'Joan Blanques 17', barrio: 'Gràcia', lat: 41.405, lon: 2.161, refs: [TO('restaurants/la-vermuteria-del-tano')] },
  { id: 'bodega-marin', city: 'barcelona', name: 'Bodega Marín', kind: 'bodega', address: 'Milà i Fontanals 72', barrio: 'Gràcia', lat: 41.4048, lon: 2.1597, refs: [TO('restaurants/bodega-marin')] },
  // Sants
  { id: 'bodega-montferry', city: 'barcelona', name: 'Bodega Montferry', kind: 'bodega', address: 'Passatge de Serra i Arola 13', barrio: 'Sants', lat: 41.3803, lon: 2.1336, refs: [TO('restaurants/bodega-montferry')] },
  { id: 'bodega-salvat', city: 'barcelona', name: 'Bodega Salvat', kind: 'bodega', address: 'Andalusia 2', barrio: 'Sants', lat: 41.3721, lon: 2.1371, refs: [TO('bars-and-pubs/bodega-salvat')] },
  { id: 'vermut-gabia', city: 'barcelona', name: 'Vermut i a la Gàbia', kind: 'bodega', address: 'Plaça d’Osca 7', barrio: 'Sants', lat: 41.3763, lon: 2.1373, refs: [TOES('bares-y-pubs/vermut-i-a-la-gabia')] },
  { id: 'bodegueta-cal-pep', city: 'barcelona', name: 'Bodegueta Cal Pep', kind: 'bodega', address: 'Canalejas 12', barrio: 'Sants', lat: 41.3758, lon: 2.1335, refs: [TOES('restaurantes/bodegueta-cal-pep')] },
  // Sant Martí and Horta
  { id: 'bodega-sopena', city: 'barcelona', name: 'Bodega Sopena', kind: 'bodega', address: 'Clot 5', barrio: 'El Clot', lat: 41.4096, lon: 2.188, refs: [TO('restaurants/bodega-sopena')] },
  { id: 'bodega-j-cala', city: 'barcelona', name: 'Bodega J. Cala', kind: 'bodega', address: 'Pere IV 460', barrio: 'Poblenou', lat: 41.4105, lon: 2.205, refs: [TO('bars-and-pubs/bodega-j-cala')] },
  // v0.49.1 — Poblenou, near Razzmatazz, VOL and Bóveda. Coordinates between two numbers of the same street in the
  // city's terraces list (Badajoz 67 and 83) and culture list (Bilbao 12 and 30): estimates.
  { id: 'bodega-marieta', city: 'barcelona', name: 'Bodega Marieta', kind: 'bodega', address: 'Badajoz 36', barrio: 'Poblenou', lat: 41.39608, lon: 2.1986, refs: [TOES('bares-y-pubs/bodega-marieta')] },
  { id: 'vermut-sifo', city: 'barcelona', name: 'Vermut & Sifó', kind: 'vermuteria', address: 'Bilbao 19', barrio: 'Poblenou', lat: 41.4015, lon: 2.2059, refs: [TOES('bares-y-pubs/vermut-sifo')] },
  { id: 'bodega-lluis', city: 'barcelona', name: 'Bodega Lluís', kind: 'bodega', address: 'Pinar del Río 74', barrio: 'Horta-Guinardó', lat: 41.4226, lon: 2.181, refs: [TO('restaurants/bodega-lluis')] },
  // v0.67 — Edinburgh: from Time Out Edinburgh's best pubs (https://www.timeout.com/edinburgh/bars-and-pubs/the-best-pubs-in-edinburgh, checked 26 Dec 2026); addresses and coordinates
  // from OpenStreetMap (26 Dec 2026). No hours claimed.
  { id: 'edi-jolly-judge', city: 'edinburgh', name: 'The Jolly Judge', kind: 'pub', address: '7 James Court', barrio: 'Old Town', lat: 55.94952, lon: -3.19395, refs: [{ guide: 'timeoutEdinburgh', url: 'https://www.timeout.com/edinburgh/bars-and-pubs/the-best-pubs-in-edinburgh' }] },
  { id: 'edi-bow-bar', city: 'edinburgh', name: 'The Bow Bar', kind: 'pub', address: '80 West Bow', barrio: 'Old Town', lat: 55.94842, lon: -3.19414, refs: [{ guide: 'timeoutEdinburgh', url: 'https://www.timeout.com/edinburgh/bars-and-pubs/the-best-pubs-in-edinburgh' }] },
  { id: 'edi-sandy-bells', city: 'edinburgh', name: 'Sandy Bell’s', kind: 'pub', address: '25 Forrest Road', barrio: 'Old Town', lat: 55.94608, lon: -3.19129, refs: [{ guide: 'timeoutEdinburgh', url: 'https://www.timeout.com/edinburgh/bars-and-pubs/the-best-pubs-in-edinburgh' }] },
  { id: 'edi-blue-blazer', city: 'edinburgh', name: 'The Blue Blazer', kind: 'pub', address: '2 Spittal Street', barrio: 'Tollcross', lat: 55.94595, lon: -3.20318, refs: [{ guide: 'timeoutEdinburgh', url: 'https://www.timeout.com/edinburgh/bars-and-pubs/the-best-pubs-in-edinburgh' }] },
  { id: 'edi-cloisters', city: 'edinburgh', name: 'Cloisters Bar', kind: 'pub', address: '26 Brougham Street', barrio: 'Tollcross', lat: 55.94327, lon: -3.20188, refs: [{ guide: 'timeoutEdinburgh', url: 'https://www.timeout.com/edinburgh/bars-and-pubs/the-best-pubs-in-edinburgh' }] },
  { id: 'edi-bennets', city: 'edinburgh', name: 'Bennets Bar', kind: 'pub', address: '8 Leven Street', barrio: 'Tollcross', lat: 55.94174, lon: -3.20321, refs: [{ guide: 'timeoutEdinburgh', url: 'https://www.timeout.com/edinburgh/bars-and-pubs/the-best-pubs-in-edinburgh' }] },
  { id: 'edi-cafe-royal', city: 'edinburgh', name: 'The Café Royal', kind: 'pub', address: '19 West Register Street', barrio: 'New Town', lat: 55.9538, lon: -3.19048, refs: [{ guide: 'timeoutEdinburgh', url: 'https://www.timeout.com/edinburgh/bars-and-pubs/the-best-pubs-in-edinburgh' }] },
  { id: 'edi-cumberland', city: 'edinburgh', name: 'The Cumberland Bar', kind: 'pub', address: '1–3 Cumberland Street', barrio: 'New Town', lat: 55.95897, lon: -3.19717, refs: [{ guide: 'timeoutEdinburgh', url: 'https://www.timeout.com/edinburgh/bars-and-pubs/the-best-pubs-in-edinburgh' }] },
  { id: 'edi-sheep-heid', city: 'edinburgh', name: 'The Sheep Heid Inn', kind: 'pub', address: '43–45 The Causeway', barrio: 'Duddingston', lat: 55.94198, lon: -3.14854, refs: [{ guide: 'timeoutEdinburgh', url: 'https://www.timeout.com/edinburgh/bars-and-pubs/the-best-pubs-in-edinburgh' }] },
]

/** How many bars Comer shows: the closest few, never a long list. */
export const BARS_SHOWN = 3

/**
 * The closest bars to Comer's starting point (`settings.foodFrom`), nearest first; ties keep the list's order.
 * With the whole city as the starting point ('all') there's no "near": no bars.
 */
export function nearBars(from: string | Start | undefined, city = 'barcelona', n = BARS_SHOWN, list = BARS): { bar: Bar; min: number }[] {
  const p = startOf(from)
  if (!p) return []
  return list
    .filter((b) => b.city === city)
    .map((bar, i) => ({ bar, min: walkMinutes(p, bar), i }))
    .sort((a, b) => a.min - b.min || a.i - b.i)
    .slice(0, n)
    .map(({ bar, min }) => ({ bar, min }))
}

export const findBar = (id: string) => BARS.find((b) => b.id === id)

/** The map listing (the place, with its hours) and directions. */
export const barMap = (b: Bar) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.name}, ${b.address}, Barcelona`)}`
export const barDirections = (b: Bar) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${b.name}, ${b.address}, Barcelona`)}&travelmode=walking`
