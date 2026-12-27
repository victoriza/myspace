/**
 * v0.49 — where the places with plans are, so «Antes o después» can find a bar or a restaurant within a short walk.
 * Coordinates come from the city's own open data (17 Dec 2026): the culture-and-leisure list
 * (resource f3721b17…, searched by name) for the music rooms, and the agenda (877ccf66…, searched by street) for the
 * stage rooms and cinemas — `geo_epgs_4326_lat/lon`. Three rooms aren't listed there (marked "estimate"). Walks are
 * still estimates (straight line × 1.3), rounded to 5 minutes. Recheck at the 120-day source check.
 *
 * Keys: `cine:<cinema>`, `sala:<music room>`, `escena:<stage room>` — the same ids as CINEMAS, VENUES, STAGE_VENUES.
 */
import { BARS, type Bar } from './bars'
import { FOOD, walkMinutes, type FoodPlace } from './food'

export interface Spot { lat: number; lon: number }

export const SPOTS: Record<string, Spot> = {
  // Cinemas
  'cine:phenomena': { lat: 41.41242, lon: 2.17576 }, // Sant Antoni Maria Claret 168 (agenda: no. 167, across the street)
  'cine:glories': { lat: 41.40494, lon: 2.19248 }, // Diagonal 208 (agenda: Diagonal 200, the same block)
  // v0.68 — Edinburgh (OpenStreetMap, 27 Dec 2026)
  'cine:cameo': { lat: 55.94278, lon: -3.20393 }, // 38 Home Street
  'escena:the-stand': { lat: 55.95572, lon: -3.19229 }, // 5 York Place
  'escena:lyceum': { lat: 55.94701, lon: -3.20435 }, // 30b Grindlay Street
  // Music rooms
  'sala:soda-acustic': { lat: 41.40311, lon: 2.15701 }, // Guilleries 6
  'sala:23-robadors': { lat: 41.37966, lon: 2.17075 }, // Robador 23
  'sala:harlem': { lat: 41.38117, lon: 2.17843 }, // Comtessa de Sobradiel 8
  'sala:big-bang': { lat: 41.37913, lon: 2.16596 }, // Botella 7
  'sala:jazzsi': { lat: 41.37984, lon: 2.16409 }, // Requesens 2
  'sala:upload': { lat: 41.36915, lon: 2.14674 }, // Francesc Ferrer i Guàrdia 13 (Poble Espanyol)
  'sala:ceferino': { lat: 41.3982, lon: 2.1905 }, // Pamplona 88 — not listed; Razzmatazz's block, other side (estimate)
  'sala:vol': { lat: 41.39947, lon: 2.19118 }, // Sancho d'Àvila 78
  'sala:sinestesia': { lat: 41.37962, lon: 2.13605 }, // Santa Caterina 52
  'sala:freedonia': { lat: 41.3786, lon: 2.1668 }, // Lleialtat 6 — not listed; between Riereta 7 and Botella 7 (estimate)
  'sala:meteoro': { lat: 41.3715, lon: 2.174 }, // Passeig de Montjuïc 72 — not listed (estimate)
  'sala:boveda': { lat: 41.39844, lon: 2.20007 }, // Roc Boronat 33 (listed as closed for works, 17 Dec 2026)
  'sala:razzmatazz': { lat: 41.39776, lon: 2.1911 }, // Almogàvers 122
  // Stage rooms
  'escena:teatreneu': { lat: 41.40328, lon: 2.15858 }, // Terol 26
  'escena:golems': { lat: 41.40612, lon: 2.16142 }, // Sant Lluís 64
  'escena:texas': { lat: 41.40204, lon: 2.16366 }, // Bailèn 205
  'escena:pangoli': { lat: 41.40156, lon: 2.16471 }, // Bailèn 194
  'escena:random': { lat: 41.39929, lon: 2.15368 }, // Sant Gabriel 15
  'escena:ars': { lat: 41.38851, lon: 2.1739 }, // Jonqueres 15
  'escena:antic': { lat: 41.38717, lon: 2.17591 }, // Verdaguer i Callís 12
  'escena:llantiol': { lat: 41.37887, lon: 2.16747 }, // Riereta 7
  'escena:fenix': { lat: 41.37774, lon: 2.16908 }, // Riereta 31
  'escena:tantarantana': { lat: 41.37597, lon: 2.16738 }, // Flors 22
  'escena:balmes': { lat: 41.39362, lon: 2.15675 }, // Balmes 137
  'escena:eixample': { lat: 41.3854, lon: 2.15605 }, // Aragó 140
  'escena:heartbreak': { lat: 41.37304, lon: 2.12893 }, // Bacardí 35
  'escena:versus': { lat: 41.40211, lon: 2.18392 }, // Castillejos 179
  'escena:beckett': { lat: 41.40473, lon: 2.19945 }, // Pere IV 228
  'escena:muntaner': { lat: 41.38403, lon: 2.16303 }, // Muntaner 4
  'escena:gaudi': { lat: 41.40746, lon: 2.16952 }, // Sant Antoni Maria Claret 120
  'escena:goya': { lat: 41.38422, lon: 2.16469 }, // Joaquín Costa 68
  'escena:villarroel': { lat: 41.38455, lon: 2.15752 }, // Villarroel 87
}

/**
 * v0.49.2 — the big public places where the city's free plans happen (Barcelona Secreta's Christmas festival in
 * Plaça de Catalunya, fairs at the Arc de Triomf…). A plan whose title names one of them is placed there.
 */
export const LANDMARKS: { id: string; name: RegExp; spot: Spot }[] = [
  { id: 'placa-catalunya', name: /pla[çc]a (de )?catalu(ny|ñ)a/i, spot: { lat: 41.387, lon: 2.17 } },
  { id: 'arc-de-triomf', name: /arc de tri[oa]mf|arco de triunfo|passeig de llu[ií]s companys|paseo de llu[ií]s companys/i, spot: { lat: 41.3911, lon: 2.1806 } },
  { id: 'placa-sant-jaume', name: /pla[çc]a (de )?sant jaume|plaza (de )?sant jaume/i, spot: { lat: 41.3826, lon: 2.177 } },
  { id: 'catedral', name: /pla de la seu|catedral de barcelona|fira de santa ll[uú]cia/i, spot: { lat: 41.384, lon: 2.1762 } },
  { id: 'placa-reial', name: /pla[çc]a reial|plaza real/i, spot: { lat: 41.3801, lon: 2.1752 } },
  { id: 'placa-espanya', name: /pla[çc]a (d['’]|de )espa(ny|ñ)a/i, spot: { lat: 41.375, lon: 2.1491 } },
]
export const landmarkIn = (text: string) => LANDMARKS.find((l) => l.name.test(text))

/** A spot written into a saved plan's place id: `@lat,lon` (agenda rows) or `lloc:<landmark>`. */
export const spotId = (s: Spot) => `@${s.lat.toFixed(5)},${s.lon.toFixed(5)}`

/** A plan's kind and place id → where it is (a saved plan carries both). */
export function spotOf(kind: string, placeId?: string): Spot | undefined {
  if (!placeId) return undefined
  const at = /^@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(placeId)
  if (at) return { lat: +at[1], lon: +at[2] }
  if (placeId.startsWith('lloc:')) return LANDMARKS.find((l) => l.id === placeId.slice(5))?.spot
  const ns = kind === 'cine' ? 'cine' : kind === 'escena' ? 'escena' : kind === 'musica' ? 'sala' : ''
  return ns ? SPOTS[`${ns}:${placeId}`] : undefined
}

/** «Antes o después» shows only what's this close. */
export const NEAR_WALK = 15

export interface Near {
  bar?: { bar: Bar; min: number }
  food?: { place: FoodPlace; min: number }
}

/** The closest classic bar and the closest restaurant from our lists, each only within `NEAR_WALK` minutes. */
export function nearSpot(spot: Spot | undefined, city?: string): Near {
  if (!spot || !city) return {}
  const closest = <T extends Spot & { city: string }>(list: T[]) =>
    list
      .filter((x) => x.city === city && typeof x.lat === 'number')
      .map((x) => ({ x, min: walkMinutes(spot, x), d: (x.lat - spot.lat) ** 2 + ((x.lon - spot.lon) * 0.75) ** 2 }))
      .filter((r) => r.min <= NEAR_WALK)
      .sort((a, b) => a.d - b.d)[0]
  const b = closest(BARS)
  const f = closest(FOOD as (FoodPlace & Spot)[])
  return { ...(b ? { bar: { bar: b.x, min: b.min } } : {}), ...(f ? { food: { place: f.x, min: f.min } } : {}) }
}
