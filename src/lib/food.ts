import type { Lang } from './types'
import type { Curated } from './curated'
import { halves, shuffled, turn, weekIndex, weeksFrom } from './rotation'

/**
 * v0.25 — Comer: two places a week (and, when one is exceptional, a third "worth the walk"), hand-picked from
 * the guides Victor trusts: Time Out Barcelona, The Infatuation, Roam in Barcelona, Gastralia, the Michelin Guide,
 * Guía Repsol, Barcelona Urbana and Guidavera. None of them has a feed or an open API, so the list lives here and is
 * re-checked in the source check (`sources-check.md`). Each place says which guide recommends it (`refs`); no ratings,
 * no reviews, nothing copied.
 *
 * Distances: places carry coordinates worked out from their address on the Eixample grid (Cerdà's blocks, 133 m),
 * so a walk is an estimate ("≈ 15 min a pie", rounded to 5 minutes). The starting point is a public place (by default
 * the Arc de Triomf metro station); the person can change it in Tú → Tu ciudad, and that stays on the phone.
 */
export type Guide = 'timeout' | 'infatuation' | 'michelin' | 'repsol' | 'roam' | 'gastralia' | 'bcnurbana' | 'guidavera' | 'timeoutEdinburgh'
export type Cuisine = 'catalan' | 'spanish' | 'tapas' | 'wine' | 'italian' | 'mexican' | 'indian' | 'grill' | 'mediterranean' | 'creative' | 'japanese' | 'modern' | 'scottish' | 'pizza' | 'asian' | 'french'

export const GUIDE_NAMES: Record<Guide, string> = {
  timeout: 'Time Out Barcelona',
  infatuation: 'The Infatuation',
  michelin: 'Guía Michelin',
  repsol: 'Guía Repsol',
  roam: 'Roam in Barcelona',
  gastralia: 'Gastralia',
  bcnurbana: 'Barcelona Urbana',
  guidavera: 'Guidavera',
  timeoutEdinburgh: 'Time Out Edinburgh',
}

export interface FoodRef {
  guide: Guide
  url: string
  /** What the guide says, in one tag: a list rank, a star, a Sol. */
  tag?: 'top50' | 'eixample' | 'star' | 'sol' | 'bib' | 'best'
  rank?: number
}

export interface FoodPlace extends Curated {
  id: string
  /** v0.67: any city with a kit (citykit.ts). */
  city: string
  name: string
  address: string
  barrio: string
  lat: number
  lon: number
  cuisine: Cuisine
  /** € to €€€€ as the guide gives it (left out when no guide says). */
  price?: 1 | 2 | 3 | 4
  refs: FoodRef[]
  /** A Michelin star or Time Out's top 10: may come as the week's third, further away. */
  exceptional?: boolean
  /** Pairs with a cinema (CINEMAS ids) for the Cine view. */
  near?: string[]
  /** One extra line of fact, in our own words. */
  note?: Record<Lang, string>
}


// The Eixample grid: Passeig de Gràcia × Gran Via as (0, 0); `e` counts streets towards the Besòs (Pau Claris 1,
// Llúria 2, Bruc 3, Girona 4, Bailèn 5, Pg Sant Joan 6 …; Rambla Catalunya -1, Balmes -2 … Muntaner -5, Casanova -6,
// Villarroel -7, Urgell -8, Borrell -9), `u` counts streets up from Gran Via (Diputació 1, Consell de Cent 2, Aragó 3,
// València 4, Mallorca 5, Provença 6, Rosselló 7, Còrsega 8). Calibrated on Casa Batlló and the Sagrada Família.
const grid = (e: number, u: number) => ({ lat: +(41.3893 + (e + u) * 0.000847).toFixed(5), lon: +(2.1674 + (e - u) * 0.001128).toFixed(5) })

const IFT = 'https://www.theinfatuation.com/barcelona/guides/best-restaurants-eixample'
const TO50 = 'https://www.timeout.cat/barcelona/ca/menjar-i-beure/els-50-millors-restaurants-de-barcelona'

export const FOOD: FoodPlace[] = [
  { id: 'betlem', city: 'barcelona', name: 'Betlem', address: 'Girona 70', barrio: 'Dreta de l’Eixample', ...grid(4, 2.5), cuisine: 'spanish', refs: [{ guide: 'infatuation', url: IFT, tag: 'eixample' }] },
  {
    id: 'casa-amalia', city: 'barcelona', name: 'Casa Amàlia', address: 'Passatge del Mercat 4–6', barrio: 'Dreta de l’Eixample', ...grid(3.5, 3.5), cuisine: 'catalan',
    refs: [{ guide: 'infatuation', url: IFT, tag: 'eixample' }],
    note: { es: 'Junto al Mercat de la Concepció.', en: 'Next to the Mercat de la Concepció.', ca: 'Al costat del Mercat de la Concepció.' },
  },
  { id: 'bardeni', city: 'barcelona', name: 'Bardeni El Meatbar', address: 'València 454', barrio: 'Sagrada Família', ...grid(9, 4), cuisine: 'grill', refs: [{ guide: 'infatuation', url: IFT, tag: 'eixample' }] },
  { id: 'bar-mut', city: 'barcelona', name: 'Bar Mut', address: 'Pau Claris 192', barrio: 'Dreta de l’Eixample', ...grid(1, 8.5), cuisine: 'wine', refs: [{ guide: 'infatuation', url: IFT, tag: 'eixample' }] },
  { id: 'molino-de-pez', city: 'barcelona', name: 'Molino de Pez', address: 'Còrsega 346', barrio: 'Dreta de l’Eixample', ...grid(-0.5, 8), cuisine: 'spanish', refs: [{ guide: 'infatuation', url: IFT, tag: 'eixample' }] },
  { id: 'mont-bar', city: 'barcelona', name: 'Mont Bar', address: 'Diputació 220', barrio: 'Esquerra de l’Eixample', ...grid(-4.5, 1), cuisine: 'tapas', price: 4, refs: [{ guide: 'infatuation', url: IFT, tag: 'eixample' }, { guide: 'timeout', url: TO50, tag: 'top50', rank: 32 }] },
  { id: 'gelida', city: 'barcelona', name: 'Gelida', address: 'Diputació 133', barrio: 'Esquerra de l’Eixample', ...grid(-8, 1), cuisine: 'tapas', refs: [{ guide: 'infatuation', url: IFT, tag: 'eixample' }] },
  { id: 'bodega-borras', city: 'barcelona', name: 'Bodega Borràs', address: 'Casanova 85', barrio: 'Esquerra de l’Eixample', ...grid(-6, 2.5), cuisine: 'tapas', refs: [{ guide: 'infatuation', url: IFT, tag: 'eixample' }] },
  { id: 'albe', city: 'barcelona', name: 'Albé', address: 'Mallorca 196', barrio: 'Esquerra de l’Eixample', ...grid(-4.5, 5), cuisine: 'catalan', refs: [{ guide: 'infatuation', url: IFT, tag: 'eixample' }] },
  { id: 'xuba', city: 'barcelona', name: 'Xuba Tacos', address: 'Mallorca 194', barrio: 'Esquerra de l’Eixample', ...grid(-4.6, 5), cuisine: 'mexican', refs: [{ guide: 'infatuation', url: IFT, tag: 'eixample' }] },
  { id: 'mog', city: 'barcelona', name: 'Mog', address: 'Muntaner 190', barrio: 'Esquerra de l’Eixample', ...grid(-5, 5.5), cuisine: 'indian', refs: [{ guide: 'infatuation', url: IFT, tag: 'eixample' }] },
  { id: 'suru', city: 'barcelona', name: 'Suru', address: 'Casanova 134', barrio: 'Esquerra de l’Eixample', ...grid(-6, 4.5), cuisine: 'catalan', refs: [{ guide: 'infatuation', url: IFT, tag: 'eixample' }] },
  { id: 'mantis', city: 'barcelona', name: 'Mantis', address: 'París 145', barrio: 'Esquerra de l’Eixample', ...grid(-5.5, 9), cuisine: 'catalan', refs: [{ guide: 'infatuation', url: IFT, tag: 'eixample' }] },
  { id: 'bar-alegria', city: 'barcelona', name: 'Bar Alegria', address: 'Comte Borrell 133', barrio: 'Esquerra de l’Eixample', ...grid(-9, 2), cuisine: 'tapas', refs: [{ guide: 'infatuation', url: IFT, tag: 'eixample' }] },
  { id: 'bar-canyi', city: 'barcelona', name: 'Bar Canyí', address: 'Sepúlveda 107', barrio: 'Sant Antoni', ...grid(-8.5, -1), cuisine: 'catalan', refs: [{ guide: 'infatuation', url: IFT, tag: 'eixample' }] },
  { id: 'maleducat', city: 'barcelona', name: 'Maleducat', address: 'Manso 54', barrio: 'Sant Antoni', ...grid(-9.5, -3), cuisine: 'catalan', price: 3, refs: [{ guide: 'infatuation', url: IFT, tag: 'eixample' }, { guide: 'timeout', url: TO50, tag: 'top50', rank: 19 }] },
  { id: 'bandinis', city: 'barcelona', name: 'Bandini’s', address: 'Manso 42', barrio: 'Sant Antoni', ...grid(-9.8, -3), cuisine: 'wine', refs: [{ guide: 'infatuation', url: IFT, tag: 'eixample' }] },
  { id: 'benzina', city: 'barcelona', name: 'Benzina', address: 'Passatge de Pere Calders 6', barrio: 'Sant Antoni', ...grid(-10, -2.5), cuisine: 'italian', refs: [{ guide: 'infatuation', url: IFT, tag: 'eixample' }] },
  { id: 'la-dama', city: 'barcelona', name: 'La Dama', address: 'Diagonal 423', barrio: 'Esquerra de l’Eixample', ...grid(-6.5, 9.5), cuisine: 'mediterranean', refs: [{ guide: 'infatuation', url: IFT, tag: 'eixample' }] },
  {
    id: 'disfrutar', city: 'barcelona', name: 'Disfrutar', address: 'Villarroel 163', barrio: 'Esquerra de l’Eixample', ...grid(-7, 5.5), cuisine: 'creative', price: 4, exceptional: true,
    refs: [{ guide: 'timeout', url: TO50, tag: 'top50', rank: 2 }, { guide: 'infatuation', url: IFT, tag: 'eixample' }],
  },
  {
    id: 'gresca', city: 'barcelona', name: 'Gresca', address: 'Provença 230', barrio: 'Esquerra de l’Eixample', ...grid(-2.5, 6), cuisine: 'modern', price: 2, exceptional: true,
    refs: [{ guide: 'timeout', url: TO50, tag: 'top50', rank: 1 }, { guide: 'michelin', url: 'https://guide.michelin.com/es/es/catalunya/barcelona/restaurante/gresca' }],
  },
  {
    id: 'alkimia', city: 'barcelona', name: 'Alkimia', address: 'Ronda de Sant Antoni 41', barrio: 'Sant Antoni', ...grid(-7.5, -1), cuisine: 'modern', price: 4, exceptional: true,
    refs: [{ guide: 'timeout', url: TO50, tag: 'top50', rank: 4 }, { guide: 'michelin', url: 'https://guide.michelin.com/en/catalunya/barcelona/restaurant/alkimia', tag: 'star' }],
    note: { es: 'En la antigua fábrica Moritz, en el primer piso.', en: 'On the first floor of the old Moritz brewery.', ca: 'A l’antiga fàbrica Moritz, al primer pis.' },
  },
  // v0.49.1 — Poblenou, so the rooms there (Razzmatazz, VOL, Bóveda, Sala Beckett) have somewhere close for
  // «Antes o después». Coordinates from the city's restaurant list (Recasens, Tres Porquets) and agenda (Pere IV 228).
  { id: 'can-recasens', city: 'barcelona', name: 'Celler Can Recasens', address: 'Rambla del Poblenou 102', barrio: 'Poblenou', lat: 41.40235, lon: 2.1998, cuisine: 'catalan', price: 2, refs: [{ guide: 'timeout', url: 'https://www.timeout.com/barcelona/restaurants/celler-can-recasens' }] },
  { id: 'menjador-beckett', city: 'barcelona', name: 'El Menjador de la Beckett', address: 'Pere IV 228', barrio: 'Poblenou', lat: 41.40473, lon: 2.19945, cuisine: 'tapas', price: 2, refs: [{ guide: 'timeout', url: 'https://www.timeout.es/barcelona/es/restaurantes/el-menjador-de-la-beckett' }] },
  { id: 'tres-porquets', city: 'barcelona', name: 'Els Tres Porquets', address: 'Rambla del Poblenou 165', barrio: 'Poblenou', lat: 41.40712, lon: 2.19311, cuisine: 'catalan', refs: [{ guide: 'timeout', url: 'https://www.timeout.com/barcelona/things-to-do/poblenou-barcelona-guide' }] },
  // Further away: only as the week's third, when it's worth the walk.
  {
    id: 'xemei', city: 'barcelona', name: 'Xemei', address: 'Passeig de l’Exposició 85', barrio: 'Poble-sec', lat: 41.3725, lon: 2.162, cuisine: 'italian', price: 3, exceptional: true,
    refs: [{ guide: 'timeout', url: TO50, tag: 'top50', rank: 3 }, { guide: 'repsol', url: 'https://www.guiarepsol.com/es/fichas/xemei-61180/', tag: 'sol' }],
    note: { es: 'Cocina veneciana al pie de Montjuïc.', en: 'Venetian cooking at the foot of Montjuïc.', ca: 'Cuina veneciana al peu de Montjuïc.' },
  },
  {
    id: 'suto', city: 'barcelona', name: 'Suto', address: 'Violant d’Hongria Reina d’Aragó 134', barrio: 'Sants', lat: 41.379, lon: 2.137, cuisine: 'japanese', price: 4, exceptional: true,
    refs: [{ guide: 'michelin', url: 'https://guide.michelin.com/es/es/catalunya/barcelona/restaurante/suto', tag: 'star' }, { guide: 'timeout', url: TO50, tag: 'top50', rank: 9 }],
    note: { es: 'Un menú omakase para pocos comensales, cerca de la estación de Sants.', en: 'An omakase menu for a few guests, near Sants station.', ca: 'Un menú omakase per a pocs comensals, a prop de l’estació de Sants.' },
  },
  {
    id: 'mae', city: 'barcelona', name: 'MAE Barcelona', address: 'Sant Elíes 22', barrio: 'Sant Gervasi', lat: 41.4005, lon: 2.147, cuisine: 'creative', price: 3, exceptional: true,
    refs: [{ guide: 'michelin', url: 'https://guide.michelin.com/es/es/catalunya/barcelona/restaurante/mae-barcelona', tag: 'star' }, { guide: 'timeout', url: TO50, tag: 'top50', rank: 12 }],
  },
  {
    id: 'hisop', city: 'barcelona', name: 'Hisop', address: 'Passatge de Marimon 9', barrio: 'Sant Gervasi – Galvany', lat: 41.3945, lon: 2.146, cuisine: 'catalan', price: 3, exceptional: true,
    refs: [{ guide: 'michelin', url: 'https://guide.michelin.com/gb/en/catalunya/barcelona/restaurant/hisop', tag: 'star' }, { guide: 'timeout', url: TO50, tag: 'top50', rank: 16 }],
  },
  // v0.67 — Edinburgh (Victor's trip, 28–31 Dec 2026): from Time Out Edinburgh's best restaurants (ranks as on https://www.timeout.com/edinburgh/restaurants/the-best-restaurants-in-edinburgh,
  // checked 26 Dec 2026); addresses and coordinates from OpenStreetMap (Nominatim, 26 Dec 2026).
  { id: 'edi-timberyard', city: 'edinburgh', name: 'Timberyard', address: '10 Lady Lawson Street', barrio: 'Tollcross', lat: 55.94635, lon: -3.20173, cuisine: 'scottish', exceptional: true, refs: [{ guide: 'timeoutEdinburgh', url: 'https://www.timeout.com/edinburgh/restaurants/the-best-restaurants-in-edinburgh', tag: 'best', rank: 8 }] },
  { id: 'edi-noto', city: 'edinburgh', name: 'Noto', address: '47a Thistle Street', barrio: 'New Town', lat: 55.95402, lon: -3.19925, cuisine: 'asian', exceptional: true, refs: [{ guide: 'timeoutEdinburgh', url: 'https://www.timeout.com/edinburgh/restaurants/the-best-restaurants-in-edinburgh', tag: 'best', rank: 6 }] },
  { id: 'edi-vinette', city: 'edinburgh', name: 'Vinette', address: '36 Broughton Street', barrio: 'Broughton', lat: 55.95812, lon: -3.18976, cuisine: 'french', refs: [{ guide: 'timeoutEdinburgh', url: 'https://www.timeout.com/edinburgh/restaurants/the-best-restaurants-in-edinburgh', tag: 'best', rank: 12 }] },
  { id: 'edi-nadair', city: 'edinburgh', name: 'Nadair', address: '15 Roseneath Street', barrio: 'Marchmont', lat: 55.93822, lon: -3.19275, cuisine: 'scottish', refs: [{ guide: 'timeoutEdinburgh', url: 'https://www.timeout.com/edinburgh/restaurants/the-best-restaurants-in-edinburgh', tag: 'best', rank: 13 }] },
  { id: 'edi-lucky-yu', city: 'edinburgh', name: 'Lucky Yu', address: '53–55 Broughton Street', barrio: 'Broughton', lat: 55.95783, lon: -3.18883, cuisine: 'japanese', refs: [{ guide: 'timeoutEdinburgh', url: 'https://www.timeout.com/edinburgh/restaurants/the-best-restaurants-in-edinburgh', tag: 'best', rank: 14 }] },
  { id: 'edi-outsider', city: 'edinburgh', name: 'The Outsider', address: '15–16 George IV Bridge', barrio: 'Old Town', lat: 55.94793, lon: -3.19195, cuisine: 'modern', refs: [{ guide: 'timeoutEdinburgh', url: 'https://www.timeout.com/edinburgh/restaurants/the-best-restaurants-in-edinburgh', tag: 'best', rank: 15 }] },
  { id: 'edi-civerinos', city: 'edinburgh', name: 'Civerinos', address: '5 Hunter Square', barrio: 'Old Town', lat: 55.94972, lon: -3.188, cuisine: 'pizza', refs: [{ guide: 'timeoutEdinburgh', url: 'https://www.timeout.com/edinburgh/restaurants/the-best-restaurants-in-edinburgh', tag: 'best', rank: 18 }] },
  { id: 'edi-margot', city: 'edinburgh', name: 'Margot', address: '7–8 Barclay Terrace', barrio: 'Bruntsfield', lat: 55.93957, lon: -3.20408, cuisine: 'wine', refs: [{ guide: 'timeoutEdinburgh', url: 'https://www.timeout.com/edinburgh/restaurants/the-best-restaurants-in-edinburgh', tag: 'best', rank: 23 }] },
  { id: 'edi-st-honore', city: 'edinburgh', name: 'Café St Honoré', address: '34 North West Thistle Street Lane', barrio: 'New Town', lat: 55.95409, lon: -3.20024, cuisine: 'french', refs: [{ guide: 'timeoutEdinburgh', url: 'https://www.timeout.com/edinburgh/restaurants/the-best-restaurants-in-edinburgh', tag: 'best', rank: 24 }] },
  { id: 'edi-mother-india', city: 'edinburgh', name: 'Mother India’s Café', address: '3–5 Infirmary Street', barrio: 'Old Town', lat: 55.94805, lon: -3.186, cuisine: 'indian', refs: [{ guide: 'timeoutEdinburgh', url: 'https://www.timeout.com/edinburgh/restaurants/the-best-restaurants-in-edinburgh', tag: 'best', rank: 30 }] },
]

/** Where walks are counted from: public places only (the person's choice stays on the phone). */
export const FOOD_FROM: { id: string; name: string; lat: number; lon: number }[] = [
  { id: 'arc', name: 'Arc de Triomf', ...grid(6.5, -3) },
  { id: 'sagrada', name: 'Sagrada Família', lat: 41.4036, lon: 2.1744 },
  { id: 'catalunya', name: 'Plaça de Catalunya', lat: 41.387, lon: 2.17 },
  { id: 'gracia', name: 'Plaça de la Vila de Gràcia', lat: 41.4025, lon: 2.1567 },
  { id: 'santantoni', name: 'Mercat de Sant Antoni', lat: 41.3786, lon: 2.1617 },
  { id: 'glories', name: 'Glòries', lat: 41.4036, lon: 2.1875 },
]
export const DEFAULT_FROM = 'arc'
/** Up to this walk a place is "near"; further, only an exceptional one, as the week's third. */
export const NEAR_MINUTES = 40

const R = 6371000
/** Walking minutes, rounded to 5: the straight line × 1.3 (streets aren't straight) at 80 m a minute. */
export function walkMinutes(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const toRad = (x: number) => (x * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2
  const m = 2 * R * Math.asin(Math.sqrt(h)) * 1.3
  return Math.max(5, Math.round(m / 80 / 5) * 5)
}

export const fromPoint = (id: string | undefined) => (id === 'all' ? null : FOOD_FROM.find((p) => p.id === (id ?? DEFAULT_FROM)) ?? FOOD_FROM[0])

/** v0.66: a starting point given as an id of Barcelona's list, or already resolved from a city's kit (null = the whole city). */
export type Start = { lat: number; lon: number } | null
export const startOf = (from: string | Start | undefined): Start => (from === null || typeof from === 'object' ? from : fromPoint(from))

// Weeks, the fixed shuffle and the turning live in rotation.ts (v0.27), shared with any future list.
export { weekIndex, weekStart } from './rotation'

export interface WeekFood {
  near: FoodPlace[]
  far: FoodPlace | null
}

/**
 * The week's picks: 2 near places — one from the closer half of the list, one from the further half, each half
 * turning one a week, so nothing comes back for ~11 weeks with today's list — and, every other week and when
 * allowed, 1 exceptional place further away. Never more than 3.
 */
export function weekFood(day: string, opts: { from?: string | Start; far?: boolean; city?: string } = {}, list = FOOD): WeekFood {
  const pool = list.filter((p) => p.city === (opts.city ?? 'barcelona'))
  const from = startOf(opts.from)
  const isNear = (p: FoodPlace) => !from || walkMinutes(from, p) <= NEAR_MINUTES
  // One close by and one a bit further each week: the near places split in two halves by distance.
  const near = pool.filter(isNear)
  const [closer, further] = from ? halves(near, (p) => walkMinutes(from, p)) : halves(shuffled(near), () => 0)
  const far = pool.filter((p) => p.exceptional && !isNear(p))
  const w = weekIndex(day)
  const picks = [turn(closer, w), turn(further, w)].filter((x): x is FoodPlace => !!x)
  const farPick = opts.far !== false && w % 2 === 0 ? turn(far, w / 2) : null
  return { near: picks, far: farPick }
}

/** The places of the last `weeks` weeks (newest first, no repeats, none from this week). */
export function pastFood(day: string, opts: { from?: string | Start; far?: boolean; city?: string } = {}, weeks = 3): FoodPlace[] {
  const now = weekFood(day, opts)
  const seen = new Set([...now.near, ...(now.far ? [now.far] : [])].map((p) => p.id))
  const out: FoodPlace[] = []
  for (let i = 1; i <= weeks; i++) {
    const wk = weekFood(weeksFrom(day, -i), opts)
    for (const p of [...wk.near, ...(wk.far ? [wk.far] : [])]) if (!seen.has(p.id)) (seen.add(p.id), out.push(p))
  }
  return out
}

export const foodMap = (p: FoodPlace) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.name}, ${p.address}, Barcelona`)}`
