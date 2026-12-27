/**
 * v0.67 — Edinburgh's kit (Victor's trip, 28–31 Dec 2026): no weekly readers, only what public sources give for
 * certain, each with its source (checked 26 Dec 2026):
 * - Edinburgh's Hogmanay, from the official programme (edwinterfest.com/hogmanay): every event is ticketed.
 * - Sandy Bell's free folk sessions, every evening at 21:00 (CAMRA's pub guide), shown as a habit to confirm.
 * Restaurants, pubs and outdoor spots live in the shared lists (food.ts, bars.ts, outdoors.ts) with `city: 'edinburgh'`.
 * Cinemas and the city's agendas are links only (`EDINBURGH_LINKS`).
 */
import { addDays, ymd, type AgendaItem, type CityWeek, type Gig } from './cityweek'
import type { Lang } from './types'

const HOGMANAY = 'https://edwinterfest.com/hogmanay'
const SANDY_BELLS = 'https://camra.org.uk/pubs/151219'

/** Where Comer counts walks from (Victor: the Castle). Coordinates from OpenStreetMap. */
export const EDINBURGH_FROM = [{ id: 'castle', name: 'Edinburgh Castle', lat: 55.94869, lon: -3.20043 }]

const TICKETS: Record<Lang, string> = { es: 'con entrada', ca: 'amb entrada', en: 'ticketed' }

/** The official programme's events with their day and start time (each ticketed). */
const HOGMANAY_EVENTS: { id: string; day: string; time: string; title: string; place: Record<Lang, string> }[] = [
  { id: 'torchlight', day: '2026-12-29', time: '18:30', title: 'Torchlight Procession', place: { es: 'Casco antiguo', ca: 'Ciutat vella', en: 'Old Town' } },
  { id: 'night-afore', day: '2026-12-30', time: '18:00', title: 'Night Afore Party, The Fratellis', place: { es: 'Princes Street Gardens', ca: 'Princes Street Gardens', en: 'Princes Street Gardens' } },
  { id: 'street-party', day: '2026-12-31', time: '20:00', title: 'Street Party', place: { es: 'Centro histórico', ca: 'Centre històric', en: 'Historic city centre' } },
  { id: 'gardens', day: '2026-12-31', time: '20:00', title: 'Hogmanay in the Gardens, Underworld', place: { es: 'Princes Street Gardens', ca: 'Princes Street Gardens', en: 'Princes Street Gardens' } },
]
// The procession's place is the Old Town in our own words (the programme doesn't give its route).

// A regular night, so said as one (like Música's «Habitual · confírmalo en su web»); a concert row, so it gets music's drawing.
const FOLK: Record<Lang, { title: string; note: string }> = {
  es: { title: 'Sesión de folk', note: 'habitual: confírmalo' },
  ca: { title: 'Sessió de folk', note: 'habitual: confirma-ho' },
  en: { title: 'Folk session', note: 'a regular night: check first' },
}

/** The week in Edinburgh: what the sources above give, inside today + 7 days. */
export async function readEdinburghWeek(lang: Lang, _get: unknown, now = new Date()): Promise<CityWeek> {
  const from = ymd(now)
  const days = Array.from({ length: 8 }, (_, i) => addDays(from, i))
  const inWindow = (d: string) => d >= days[0] && d <= days[days.length - 1]
  const agenda: AgendaItem[] = [
    ...HOGMANAY_EVENTS.filter((e) => inWindow(e.day)).map((e) => ({
      id: `edi-hogmanay-${e.id}`,
      kind: 'plan' as const,
      title: `Edinburgh’s Hogmanay: ${e.title}`,
      place: `${e.place[lang]}, ${TICKETS[lang]}`,
      day: e.day,
      time: e.time,
      url: HOGMANAY,
      notable: true,
      lang: 'en' as const,
    })),
  ]
  const gigs: Gig[] = days.map((day) => ({ id: `edi-sandy-bells@${day}`, day, time: '21:00', title: FOLK[lang].title, venue: 'Sandy Bell’s', free: true, note: FOLK[lang].note, url: SANDY_BELLS }))
  return { city: 'edinburgh', from, at: now.getTime(), films: [], gigs, agenda, failed: [] }
}

/** Outside Balcó: the official Hogmanay programme, the cinemas and the city's agendas (links only). */
export const EDINBURGH_LINKS = (_lang: Lang) => [
  { id: 'weekend' as const, name: 'Edinburgh’s Hogmanay', url: HOGMANAY },
  { id: 'more' as const, name: 'Filmhouse', url: 'https://www.filmhousecinema.com/' },
  { id: 'more' as const, name: 'Cameo Picturehouse', url: 'https://www.picturehouses.com/cinema/the-cameo' },
  { id: 'concerts' as const, name: 'The List', url: 'https://list.co.uk/' },
]
