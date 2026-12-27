/**
 * v0.67–v0.68 — Edinburgh's kit (Victor's trip, 28–31 Dec 2026). No weekly readers: the six sections are filled by
 * hand from public pages for 28 Dec 2026 – 4 Jan 2027, each with its source (checked 27 Dec 2026):
 * - Cine: the Cameo's sessions from The List's listings (film.datathistle.com, cinema 524). Filmhouse isn't listed
 *   there and refuses servers, so it stays a link.
 * - Escena: The Stand's Hogmanay Specials (edinburghtourism.org, from The Stand's own listings); A Christmas Carol at
 *   the Royal Lyceum (run until 3 Jan from lyceum.org.uk; only the sessions a public page gives, theqr.co.uk's access
 *   dates, so the show says there are more on its site). The King's panto gives no times anywhere public: left out.
 * - Música: Edinburgh's Hogmanay concerts (edwinterfest.com guides, The List), the Jazz Bar's dated gigs (its
 *   Eventbrite page), Sandy Bell's nightly folk (CAMRA) and the Royal Oak's Wee Folk Club on Sundays (Living
 *   Tradition, Culture Trip) as regular nights to confirm.
 * - Libros: three books to read in Edinburgh, hand-picked, with our own short synopsis (no bookshop reader here).
 * - Expos y ferias: the National Galleries' Turner in January, the National Museum's exhibitions, the Christmas market.
 * - Plans: the Torchlight Procession and the Street Party (official programme).
 * Restaurants, pubs and outdoor spots live in the shared lists (food.ts, bars.ts, outdoors.ts) with `city: 'edinburgh'`.
 * After the trip only the fixed places remain; refresh this file for another visit (docs/adding-a-city.md).
 */
import type { Book } from './books'
import { addDays, ymd, type AgendaItem, type Cinema, type CityWeek, type Film, type Gig } from './cityweek'
import type { Show } from './stage'
import type { L as TL, Trip } from './trip'
import type { Lang } from './types'

const HOGMANAY = 'https://edwinterfest.com/hogmanay'
const CAMEO = 'https://www.picturehouses.com/cinema/the-cameo'
const SANDY_BELLS = 'https://camra.org.uk/pubs/151219'
const ROYAL_OAK = 'https://www.royal-oak-folk.com'
const JAZZ_BAR = 'https://www.eventbrite.co.uk/o/the-jazz-bar-edinburgh-cic-120396983441'

/** Where Comer counts walks from (Victor: the Castle). Coordinates from OpenStreetMap. */
export const EDINBURGH_FROM = [{ id: 'castle', name: 'Edinburgh Castle', lat: 55.94869, lon: -3.20043 }]

export const EDINBURGH_CINEMAS: Cinema[] = [{ id: 'cameo', name: 'Cameo', area: '38 Home Street', url: CAMEO }]

type L = Record<Lang, string>
const TICKETS: L = { es: 'con entrada', ca: 'amb entrada', en: 'ticketed' }
const FREE_ENTRY: L = { es: 'entrada libre', ca: 'entrada lliure', en: 'free entry' }
const HABIT: L = { es: 'habitual: confírmalo', ca: 'habitual: confirma-ho', en: 'a regular night: check first' }

/* ------------------------------------------------------------------ Cine: the Cameo, 28 Dec – 3 Jan */

const D = (n: number) => (n >= 28 ? `2026-12-${n}` : `2027-01-0${n}`)
/** [title, year, minutes, { day of month: times }] — The List's listings for the Cameo, read on 27 Dec 2026. */
const CAMEO_FILMS: [string, number, number | undefined, Record<number, string[]>][] = [
  ['2001: A Space Odyssey', 1968, 139, { 1: ['11:00'], 2: ['14:15'] }],
  ['La Bola Negra', 2026, 157, { 28: ['14:50'], 29: ['20:00'], 31: ['11:15'], 1: ['11:15'] }],
  ['Club Kid', 2026, 121, { 31: ['17:00'] }],
  ['Coward', 2026, 120, { 28: ['14:30', '17:20'], 29: ['14:30'], 30: ['12:00', '17:35'], 31: ['14:40'], 1: ['18:00'], 2: ['18:00'], 3: ['17:05'] }],
  ['Dune: Part Three', 2026, 150, { 28: ['11:00', '20:10'], 29: ['14:00', '17:15'], 30: ['20:30'], 31: ['14:00'], 1: ['14:40'], 2: ['16:40'], 3: ['11:50', '19:10'] }],
  ['La Gradiva', 2026, 145, { 28: ['11:45'], 29: ['15:45'], 30: ['20:40'], 31: ['11:30'], 1: ['11:00'], 2: ['12:10'], 3: ['10:30'] }],
  ['I Play Rocky', 2026, undefined, { 31: ['17:30'], 1: ['17:50'], 3: ['19:55'] }],
  ['I See Buildings Fall Like Lightning', 2026, 109, { 28: ['20:35'], 29: ['11:45'], 2: ['14:10'] }],
  ['Minotaur', 2026, 135, { 30: ['14:30'] }],
  ['No Surrender', 1985, 100, { 29: ['17:30'] }],
  ['The Odyssey', 2026, 172, { 29: ['19:00'], 30: ['12:30'] }],
  ['Paper Tiger', 2026, 115, { 28: ['14:15', '17:00'], 29: ['11:15', '20:30'], 30: ['16:40'], 31: ['17:15'], 1: ['14:10', '20:50'], 2: ['15:20', '20:50'], 3: ['14:30', '16:45'] }],
  ['Power Trip', 2003, undefined, { 1: ['16:50'] }],
  ['The Seventh Seal', 1957, 90, { 28: ['18:15'] }],
  ['Werwulf', 2026, 120, { 1: ['14:30', '17:25', '20:15'], 2: ['11:30', '17:50'], 3: ['13:45', '19:30'] }],
  ['When Harry Met Sally', 1989, 95, { 30: ['18:15'], 31: ['14:45'] }],
  ['Wildwood', 2026, undefined, { 28: ['11:30'], 31: ['11:00'], 1: ['20:40'], 2: ['20:35'] }],
  ['You Can See Everything', 2026, undefined, { 28: ['19:45'], 29: ['12:00'], 30: ['19:45'], 2: ['19:50'], 3: ['10:50'] }],
]
const slugOf = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const cameoFilms = (): Film[] =>
  CAMEO_FILMS.map(([title, year, minutes, by]) => ({
    id: `cameo-${slugOf(title)}`,
    cinema: 'cameo',
    title,
    minutes,
    // A classic gets its year as the label (like Phenomena's series), so it stands out from the new releases.
    label: year < 2020 ? String(year) : undefined,
    tags: [],
    url: CAMEO,
    sessions: Object.entries(by)
      .flatMap(([d, times]) => times.map((time) => ({ day: D(Number(d)), time })))
      .sort((a, b) => `${a.day}${a.time}`.localeCompare(`${b.day}${b.time}`)),
  }))

/* ------------------------------------------------------------------ Escena */

export const edinburghShows = (): Show[] => [
  {
    id: 'edi-stand-hogmanay',
    title: 'Hogmanay Specials',
    kind: 'comedia',
    venueId: 'the-stand',
    sessions: [
      { day: '2026-12-27', time: '20:00' }, { day: '2026-12-28', time: '20:00' }, { day: '2026-12-29', time: '20:00' }, { day: '2026-12-30', time: '20:00' },
      { day: '2026-12-31', time: '16:00' }, { day: '2026-12-31', time: '20:00' },
    ],
    from: 12,
    until: '2026-12-31',
    url: 'https://www.edinburghtourism.org/comedy-clubs/',
  },
  {
    id: 'edi-lyceum-christmas-carol',
    title: 'A Christmas Carol',
    by: 'Charles Dickens',
    kind: 'teatro',
    venueId: 'lyceum',
    // The sessions a public page names (access performances); the Lyceum's page has the rest.
    sessions: [{ day: '2026-12-29', time: '14:00' }, { day: '2026-12-30', time: '14:00' }, { day: '2027-01-02', time: '14:00' }],
    minutes: 115,
    until: '2027-01-03',
    url: 'https://lyceum.org.uk/events/a-christmas-carol',
    more: true,
  },
]

/* ------------------------------------------------------------------ Música */

const HOGMANAY_GIGS: { id: string; day: string; time?: string; title: string; venue: string; note?: L; free?: boolean }[] = [
  { id: 'blazin-fiddles', day: '2026-12-29', title: 'Blazin’ Fiddles & Karen Matheson', venue: 'McEwan Hall', note: { es: 'tras la Torchlight Procession, con entrada', ca: 'després de la Torchlight Procession, amb entrada', en: 'after the Torchlight Procession, ticketed' } },
  { id: 'julie-fowlis', day: '2026-12-30', time: '18:00', title: 'Julie Fowlis & Pippa Blundell', venue: 'McEwan Hall' },
  { id: 'night-afore', day: '2026-12-30', time: '18:00', title: 'The Fratellis: Night Afore Party', venue: 'Princes Street Gardens' },
  { id: 'candlelit', day: '2026-12-31', title: 'Candlelit Concert', venue: 'St Giles’ Cathedral' },
  { id: 'ceilidh-club', day: '2026-12-31', title: 'Hogmanay Ceilidh Club', venue: 'McEwan Hall' },
  { id: 'gardens', day: '2026-12-31', time: '20:00', title: 'Underworld: Hogmanay in the Gardens', venue: 'Princes Street Gardens' },
  { id: 'first-footin', day: '2027-01-01', title: 'First Footin’', venue: 'Old Town', free: true, note: { es: 'varios locales, gratis', ca: 'diversos locals, gratuït', en: 'venues across the city, free' } },
]

function edinburghGigs(lang: Lang, days: string[]): Gig[] {
  const hogmanay: Gig[] = HOGMANAY_GIGS.map((g) => ({ id: `edi-hogmanay-${g.id}`, day: g.day, time: g.time, title: g.title, venue: g.venue, free: g.free, note: g.note?.[lang] ?? TICKETS[lang], url: HOGMANAY }))
  const jazz: Gig[] = [
    { id: 'edi-jazz-bar-family', day: '2026-12-31', time: '14:00', title: 'Family Hogmanay Party: Glamour & The Baybes', venue: 'The Jazz Bar', url: JAZZ_BAR },
    { id: 'edi-jazz-bar-kids', day: '2027-01-03', time: '12:30', title: 'Tenement Jazz Band for Kids & Disco', venue: 'The Jazz Bar', url: JAZZ_BAR },
  ]
  // Regular nights, said as such (like Música's «Habitual · confírmalo en su web»).
  const folk: Gig[] = days.map((day) => ({ id: `edi-sandy-bells@${day}`, day, time: '21:00', title: { es: 'Sesión de folk', ca: 'Sessió de folk', en: 'Folk session' }[lang], venue: 'Sandy Bell’s', free: true, note: HABIT[lang], url: SANDY_BELLS }))
  const weeFolk: Gig[] = days.filter((d) => new Date(`${d}T12:00:00Z`).getUTCDay() === 0).map((day) => ({ id: `edi-wee-folk@${day}`, day, time: '20:30', title: 'The Wee Folk Club', venue: 'The Royal Oak', note: HABIT[lang], url: ROYAL_OAK }))
  return [...hogmanay, ...jazz, ...folk, ...weeFolk]
}

/* ------------------------------------------------------------------ Expos, ferias and plans */

const NGS = 'https://www.nationalgalleries.org/whats-on'
const same = (place: string): L => ({ es: place, ca: place, en: place })
const free = (place: string): L => ({ es: `${place}, gratis`, ca: `${place}, gratuït`, en: `${place}, free` })

const AGENDA: { id: string; kind: AgendaItem['kind']; title: string; place: L; day: string; time?: string; until?: string; url: string; notable?: boolean }[] = [
  { id: 'hogmanay-torchlight', kind: 'plan', title: 'Edinburgh’s Hogmanay: Torchlight Procession', place: { es: `Casco antiguo, ${TICKETS.es}`, ca: `Ciutat vella, ${TICKETS.ca}`, en: `Old Town, ${TICKETS.en}` }, day: '2026-12-29', time: '18:30', url: HOGMANAY, notable: true },
  { id: 'hogmanay-street-party', kind: 'plan', title: 'Edinburgh’s Hogmanay: Street Party', place: { es: `Centro histórico, ${TICKETS.es}`, ca: `Centre històric, ${TICKETS.ca}`, en: `Historic city centre, ${TICKETS.en}` }, day: '2026-12-31', time: '20:00', url: HOGMANAY, notable: true },
  { id: 'christmas-market', kind: 'feria', title: 'Edinburgh’s Christmas Market', place: { es: `East Princes Street Gardens, ${FREE_ENTRY.es}`, ca: `East Princes Street Gardens, ${FREE_ENTRY.ca}`, en: `East Princes Street Gardens, ${FREE_ENTRY.en}` }, day: '2026-11-14', until: '2027-01-03', url: 'https://edinburgh.org/festivals/edinburghs-christmas-hogmanay', notable: true },
  { id: 'turner-in-january', kind: 'expo', title: 'Turner in January', place: { es: 'Scottish National Gallery, gratis', ca: 'Scottish National Gallery, gratuït', en: 'Scottish National Gallery, free' }, day: '2027-01-01', until: '2027-01-31', url: 'https://www.nationalgalleries.org/exhibition/turner-january' },
  { id: 'roman-scotland', kind: 'expo', title: 'Roman Scotland: Life on the Edge of Empire', place: { es: 'National Museum of Scotland', ca: 'National Museum of Scotland', en: 'National Museum of Scotland' }, day: '2026-11-14', until: '2027-04-18', url: 'https://www.nms.ac.uk/national-museum-of-scotland/exhibitions-events' },
  { id: 'first-warriors', kind: 'expo', title: 'Scotland’s First Warriors', place: { es: 'National Museum of Scotland, gratis', ca: 'National Museum of Scotland, gratuït', en: 'National Museum of Scotland, free' }, day: '2026-06-27', until: '2027-05-17', url: 'https://www.nms.ac.uk/national-museum-of-scotland/exhibitions-events' },
  // v0.68.1 (Victor: "more expos and markets", checked 27 Dec 2026). Where a page gives no first day, `day` is the
  // trip's first day: rows with `until` show only «hasta …», so the first day is never claimed.
  { id: 'gwen-john', kind: 'expo', title: 'Gwen John: Strange Beauties', place: same('Modern Two'), day: '2026-08-01', until: '2027-01-04', url: NGS },
  { id: 'portrait-awards', kind: 'expo', title: 'Scottish Portrait Awards 2026', place: same('Scottish National Portrait Gallery'), day: '2026-11-28', until: '2027-04-11', url: NGS },
  { id: 'doig', kind: 'expo', title: 'Peter Doig: Morning, Paramin', place: free('Modern One'), day: '2026-12-28', until: '2027-01-03', url: NGS },
  { id: 'adesina', kind: 'expo', title: 'Ade Adesina', place: same('City Art Centre'), day: '2026-11-07', until: '2027-04-11', url: 'https://www.edinburgh.gov.uk/news/article/14334/city-art-centre-reveals-exhibitions-programme-for-2026' },
  { id: 'dingwall', kind: 'expo', title: 'Kenneth Dingwall: Being', place: same('City Art Centre'), day: '2026-11-21', until: '2027-03-07', url: 'https://www.artrabbit.com/organisations/city-art-centre' },
  { id: 'applebroog', kind: 'expo', title: 'Ida Applebroog: Portraits', place: same('Fruitmarket'), day: '2026-12-28', until: '2027-02-07', url: 'https://www.theskinny.co.uk/art/news/scottish-art-highlights-december-2026' },
  { id: 'the-rupture', kind: 'expo', title: 'The Rupture', place: same('Talbot Rice Gallery'), day: '2026-12-28', until: '2027-02-13', url: 'https://www.e-flux.com/announcements/6788642/exhibition-programme-2027' },
  { id: 'cosprop', kind: 'expo', title: 'Costume Couture: Sixty Years of Cosprop', place: same('Dovecot Studios'), day: '2026-07-18', until: '2027-01-09', url: 'https://airmail.news/arts-intel/venues/city-art-centre' },
  { id: 'botanics', kind: 'plan', title: 'Christmas at the Botanics', place: { es: `Royal Botanic Garden, ${TICKETS.es}`, ca: `Royal Botanic Garden, ${TICKETS.ca}`, en: `Royal Botanic Garden, ${TICKETS.en}` }, day: '2026-11-19', until: '2026-12-30', url: 'https://www.rbge.org.uk/christmas/', notable: true },
]

/** Where each agenda entry is, for «Después» (OpenStreetMap). */
export const EDINBURGH_AT: Record<string, { lat: number; lon: number }> = {
  'christmas-market': { lat: 55.9514, lon: -3.19464 }, // East Princes Street Gardens
  'turner-in-january': { lat: 55.95088, lon: -3.19561 }, // Scottish National Gallery, The Mound
  'roman-scotland': { lat: 55.94707, lon: -3.18934 }, // National Museum of Scotland, Chambers Street
  'first-warriors': { lat: 55.94707, lon: -3.18934 },
  'gwen-john': { lat: 55.95185, lon: -3.2241 }, // Modern Two, 73 Belford Road
  'doig': { lat: 55.95082, lon: -3.2276 }, // Modern One, 75 Belford Road
  'portrait-awards': { lat: 55.95548, lon: -3.1936 }, // 1 Queen Street
  'adesina': { lat: 55.95101, lon: -3.18921 }, // City Art Centre, 2 Market Street
  'dingwall': { lat: 55.95101, lon: -3.18921 },
  'applebroog': { lat: 55.95126, lon: -3.18996 }, // Fruitmarket, 45 Market Street
  'the-rupture': { lat: 55.94707, lon: -3.18777 }, // Talbot Rice, South Bridge
  'cosprop': { lat: 55.94813, lon: -3.18506 }, // Dovecot, 10 Infirmary Street
  'botanics': { lat: 55.9644, lon: -3.21235 }, // Royal Botanic Garden, Arboretum Place
}

/* ------------------------------------------------------------------ Libros */

const TO_READ: L = { es: 'Para leer en Edimburgo', ca: 'Per llegir a Edimburg', en: 'To read in Edinburgh' }

/** Three books to read on the trip; our own short synopses. The book of the week turns through them. */
export const EDINBURGH_BOOKS: Book[] = [
  {
    id: 'edi-jean-brodie', title: 'The Prime of Miss Jean Brodie', author: 'Muriel Spark', shop: 'picked', category: TO_READ,
    url: 'https://en.wikipedia.org/wiki/The_Prime_of_Miss_Jean_Brodie',
    blurb: {
      es: 'Edimburgo, años treinta: una profesora carismática de un colegio de chicas elige a seis alumnas como su «crème de la crème». Breve, afilada y llena de calles de la ciudad.',
      ca: 'Edimburg, anys trenta: una professora carismàtica d’una escola de noies tria sis alumnes com la seva «crème de la crème». Breu, esmolada i plena de carrers de la ciutat.',
      en: 'Edinburgh in the 1930s: a charismatic teacher at a girls’ school picks six pupils as her “crème de la crème”. Short, sharp and full of the city’s streets.',
    },
  },
  {
    id: 'edi-44-scotland-street', title: '44 Scotland Street', author: 'Alexander McCall Smith', shop: 'picked', category: TO_READ,
    url: 'https://en.wikipedia.org/wiki/44_Scotland_Street',
    blurb: {
      es: 'Los vecinos de un edificio de la New Town, en capítulos cortos que empezaron como folletín en un diario de Edimburgo. Amable, divertida y para leer a ratos.',
      ca: 'Els veïns d’un edifici de la New Town, en capítols curts que van començar com a fulletó en un diari d’Edimburg. Amable, divertida i per llegir a estones.',
      en: 'The neighbours of a New Town building, in short chapters that began as a serial in an Edinburgh newspaper. Kind, funny and easy to dip into.',
    },
  },
  {
    id: 'edi-picturesque-notes', title: 'Edinburgh: Picturesque Notes', author: 'Robert Louis Stevenson', shop: 'picked', category: TO_READ,
    url: 'https://en.wikipedia.org/wiki/Edinburgh:_Picturesque_Notes',
    blurb: {
      es: 'Stevenson pasea por su ciudad natal: el castillo, la Old Town, Calton Hill, el viento y la niebla. Un librito de ensayos para llevar en el bolsillo.',
      ca: 'Stevenson passeja per la seva ciutat natal: el castell, la Old Town, Calton Hill, el vent i la boira. Un llibret d’assajos per dur a la butxaca.',
      en: 'Stevenson walks his home city: the castle, the Old Town, Calton Hill, the wind and the haar. A little book of essays for the pocket.',
    },
  },
]

/* ------------------------------------------------------------------ The week */

/** The week in Edinburgh: what the sources above give, inside today + 7 days. */
export async function readEdinburghWeek(lang: Lang, _get: unknown, now = new Date()): Promise<CityWeek> {
  const from = ymd(now)
  const days = Array.from({ length: 8 }, (_, i) => addDays(from, i))
  const last = days[days.length - 1]
  const inWindow = (d: string, until = d) => d <= last && until >= from
  const agenda: AgendaItem[] = AGENDA.filter((e) => inWindow(e.day, e.until)).map((e) => ({
    id: `edi-${e.id}`, kind: e.kind, title: e.title, place: e.place[lang], day: e.day, time: e.time, until: e.until, url: e.url, notable: e.notable, lang: 'en' as const, at: EDINBURGH_AT[e.id],
  }))
  const films = cameoFilms()
    .map((f) => ({ ...f, sessions: f.sessions.filter((s) => s.day >= from && s.day <= last) }))
    .filter((f) => f.sessions.length)
  const shows = edinburghShows()
    .map((s) => ({ ...s, sessions: s.sessions.filter((x) => x.day >= from && x.day <= last) }))
    .filter((s) => s.sessions.length)
  const gigs = edinburghGigs(lang, days).filter((g) => g.day >= from && g.day <= last)
  return { city: 'edinburgh', from, at: now.getTime(), films, gigs, agenda, shows, failed: [] }
}

/** Outside Balcó: the official Hogmanay programme, the other cinema and the city's listings (links only). */
export const EDINBURGH_LINKS = (_lang: Lang) => [
  { id: 'weekend' as const, name: 'Edinburgh’s Hogmanay', url: HOGMANAY },
  { id: 'more' as const, name: 'Filmhouse', url: 'https://www.filmhousecinema.com/' },
  { id: 'more' as const, name: 'King’s Theatre: The Adventures of Pinocchio', url: 'https://www.capitaltheatres.com/shows/pinocchio/' },
  { id: 'concerts' as const, name: 'The List', url: 'https://list.co.uk/' },
]

/* ------------------------------------------------------------------ Tu viaje (v0.69) */

const t3 = (es: string, ca: string, en: string): TL => ({ es, ca, en })

/**
 * Victor's trip, 28–31 Dec 2026, from a plan ChatGPT suggested for two couples staying about 30 min on foot from the
 * centre (Victor, 27 Dec 2026), rewritten and checked: the Torchlight Procession's times are the official ones; the
 * Polar Ice Bar (no 2026 dates found) and Ho-Ho-Hogmanay (2026 line-up not confirmed) are left out; no prices, no ratings.
 */
export const EDINBURGH_TRIP: Trip = {
  until: '2026-12-31',
  days: [
    {
      day: '2026-12-28',
      title: t3('Llegada, casco antiguo y Navidad', 'Arribada, ciutat vella i Nadal', 'Arrival, Old Town and Christmas'),
      stops: [
        { id: 'victoria-street', name: 'Victoria Street', icon: 'walk', line: t3('La calle curva y de colores; mejor aún con las luces de Navidad.', 'El carrer corbat i de colors; encara millor amb els llums de Nadal.', 'The curved, colourful street; even better with the Christmas lights.') },
        { id: 'grassmarket', name: 'Grassmarket', icon: 'walk', line: t3('Plaza con pubs bajo el castillo, para la primera pinta.', 'Plaça amb pubs sota el castell, per a la primera pinta.', 'A square of pubs below the castle, for the first pint.') },
        { id: 'royal-mile', name: 'Royal Mile', icon: 'walk', line: t3('La calle medieval de la ciudad: entrad en sus callejones (closes).', 'El carrer medieval de la ciutat: entreu als seus carrerons (closes).', 'The city’s medieval street: step into its closes.') },
        { id: 'market', name: 'Edinburgh’s Christmas Market', icon: 'feria', url: 'https://edinburgh.org/festivals/edinburghs-christmas-hogmanay', line: t3('Puestos, vino caliente y la noria con el castillo delante.', 'Parades, vi calent i la sínia amb el castell al davant.', 'Stalls, mulled wine and the big wheel facing the castle.') },
        { id: 'magicfest', name: 'MagicFest', icon: 'ticket', saves: 'plan', url: 'https://edinburgh.org/blog/top-family-events-in-edinburgh-this-christmas/', line: t3('Si os apetece una noche bajo techo: ilusionismo y magia de cerca, hasta el 30. Con entrada.', 'Si us ve de gust una nit a cobert: il·lusionisme i màgia de prop, fins al 30. Amb entrada.', 'For an evening indoors: illusions and close-up magic, until the 30th. Ticketed.') },
        { id: 'whiski-bar', name: 'Whiski Bar & Restaurant', icon: 'comer', saves: 'comer', line: t3('Cena escocesa en la Royal Mile; para cuatro, mejor reservar.', 'Sopar escocès a la Royal Mile; per a quatre, millor reservar.', 'A Scottish dinner on the Royal Mile; for four, book ahead.') },
      ],
    },
    {
      day: '2026-12-29',
      title: t3('Castillo, Old Town y antorchas', 'Castell, Old Town i torxes', 'Castle, Old Town and torches'),
      stops: [
        { id: 'castle', name: 'Edinburgh Castle', time: '10:00', icon: 'ticket', saves: 'plan', url: 'https://www.edinburghcastle.scot/', line: t3('Más fortaleza que museo: murallas, patio y vistas. Hora y media o dos; entrada con reserva.', 'Més fortalesa que museu: muralles, pati i vistes. Hora i mitja o dues; entrada amb reserva.', 'More fortress than museum: walls, courtyard and views. An hour and a half to two; book ahead.') },
        { id: 'camera-obscura', name: 'Camera Obscura & World of Illusions', icon: 'ticket', saves: 'plan', url: 'https://www.camera-obscura.co.uk/', line: t3('Al lado del castillo: ilusiones y una terraza con vistas. Bajo techo, buena opción si llueve.', 'Al costat del castell: il·lusions i una terrassa amb vistes. A cobert, bona opció si plou.', 'Next to the castle: illusions and a rooftop with views. Indoors, good if it rains.') },
        { id: 'vennel', name: 'The Vennel', time: '12:00', icon: 'walk', line: t3('Unas escaleras con una de las mejores vistas del castillo.', 'Unes escales amb una de les millors vistes del castell.', 'A flight of steps with one of the best views of the castle.') },
        { id: 'greyfriars', name: 'Greyfriars Kirkyard', time: '12:30', icon: 'walk', line: t3('El cementerio con más ambiente de la ciudad.', 'El cementiri amb més ambient de la ciutat.', 'The city’s most atmospheric graveyard.') },
        { id: 'torchlight', name: 'Torchlight Procession', time: '18:30', icon: 'plan', saves: 'plan', url: 'https://edwinterfest.com/whats-on/torchlight-procession', line: t3('Fiesta previa en The Meadows a las 18:30; la procesión sale a las 19:30 y acaba bajo el castillo hacia las 21:00. Llevar antorcha requiere entrada.', 'Festa prèvia a The Meadows a les 18:30; la processó surt a les 19:30 i acaba sota el castell cap a les 21:00. Portar torxa requereix entrada.', 'Warm-up at The Meadows at 18:30; the procession leaves at 19:30 and ends below the castle around 21:00. Carrying a torch needs a ticket.') },
        { id: 'folk', name: 'Sandy Bell’s · The Royal Oak', time: '21:00', icon: 'musica', line: t3('Después, folk en un pub pequeño (habitual: confírmalo).', 'Després, folk en un pub petit (habitual: confirma-ho).', 'Then folk in a small pub (a regular night: check first).') },
      ],
    },
    {
      day: '2026-12-30',
      title: t3('Dean Village, Stockbridge y rock', 'Dean Village, Stockbridge i rock', 'Dean Village, Stockbridge and rock'),
      stops: [
        { id: 'dean-village', name: 'Dean Village', time: '09:30', icon: 'walk', line: t3('Un antiguo pueblo de molinos junto al río, dentro de la ciudad.', 'Un antic poble de molins vora el riu, dins la ciutat.', 'An old mill village by the river, inside the city.') },
        { id: 'water-of-leith', name: 'Water of Leith Walkway', icon: 'walk', line: t3('El paseo del río hasta Stockbridge.', 'El passeig del riu fins a Stockbridge.', 'The riverside path to Stockbridge.') },
        { id: 'circus-lane', name: 'Stockbridge · Circus Lane', time: '11:30', icon: 'walk', line: t3('Barrio con aire de pueblo y la calle de casitas; buen sitio para comer.', 'Barri amb aire de poble i el carrer de caseta; bon lloc per dinar.', 'A village-like neighbourhood and its lane of little houses; a good place for lunch.') },
        { id: 'arthurs-seat', name: 'Arthur’s Seat', time: '14:00', icon: 'sun', line: t3('Solo con tiempo seco y luz (anochece hacia las 15:45). Con lluvia, mejor las bóvedas subterráneas con visita guiada.', 'Només amb temps sec i llum (es fa fosc cap a les 15:45). Amb pluja, millor les voltes subterrànies amb visita guiada.', 'Only if it’s dry and still light (dark by about 15:45). If it rains, try a guided tour of the underground vaults.') },
        { id: 'rooftop-1820', name: '1820 Rooftop Bar (Johnnie Walker)', time: '16:30', icon: 'bar', saves: 'comer', url: 'https://www.johnniewalker.com/en-gb/visit-us-princes-street/rooftop-bar-dining/', line: t3('Una copa con el castillo delante a través de un ventanal, en Princes Street; mejor reservar. Al lado del concierto.', 'Una copa amb el castell al davant a través d’un finestral, a Princes Street; millor reservar. Al costat del concert.', 'A drink facing the castle through a wall of glass, on Princes Street; book ahead. Next to the concert.') },
        { id: 'fratellis', name: 'The Fratellis: Night Afore Party', time: '18:00', icon: 'musica', saves: 'musica', url: HOGMANAY, line: t3('Rock escocés al aire libre bajo el castillo, en Princes Street Gardens; con entrada.', 'Rock escocès a l’aire lliure sota el castell, a Princes Street Gardens; amb entrada.', 'Scottish rock outdoors below the castle, in Princes Street Gardens; ticketed.') },
      ],
    },
    {
      day: '2026-12-31',
      title: t3('Calton Hill, Royal Mile y Hogmanay', 'Calton Hill, Royal Mile i Hogmanay', 'Calton Hill, the Royal Mile and Hogmanay'),
      stops: [
        { id: 'calton-hill', name: 'Calton Hill', time: '10:00', icon: 'walk', line: t3('Subida corta y vistas del casco antiguo y Arthur’s Seat; mejor por la mañana.', 'Pujada curta i vistes de la ciutat vella i Arthur’s Seat; millor al matí.', 'A short climb with views of the Old Town and Arthur’s Seat; best in the morning.') },
        { id: 'closes', name: 'Royal Mile · Advocate’s, Bakehouse, Dunbar’s Close', time: '11:00', icon: 'walk', line: t3('De arriba abajo, entrando en los callejones.', 'De dalt a baix, entrant als carrerons.', 'Top to bottom, stepping into the closes.') },
        { id: 'holyrood', name: 'Palace of Holyroodhouse', time: '12:00', icon: 'walk', line: t3('El final de la Royal Mile; vale la pena aunque no entréis.', 'El final de la Royal Mile; val la pena encara que no hi entreu.', 'The end of the Royal Mile; worth it even from outside.') },
        { id: 'lunch', name: t3('Comida en un pub', 'Dinar en un pub', 'Lunch in a pub'), time: '13:30', icon: 'comer', line: t3('Steak & ale pie, fish & chips o haggis con neeps & tatties; sticky toffee pudding de postre. Luego, a descansar.', 'Steak & ale pie, fish & chips o haggis amb neeps & tatties; sticky toffee pudding de postres. Després, a descansar.', 'Steak & ale pie, fish & chips or haggis, neeps & tatties; sticky toffee pudding to finish. Then rest.') },
      ],
    },
  ],
  night: {
    day: '2026-12-31',
    title: t3('Nochevieja, a elegir', 'Cap d’Any, a triar', 'New Year’s Eve: pick one'),
    options: [
      { id: 'street-party', name: 'Street Party', time: '20:00', icon: 'plan', saves: 'plan', url: HOGMANAY, line: t3('La gran fiesta en la calle: escenarios, gaiteros y fuegos sobre el castillo. Con entrada; se pasa frío.', 'La gran festa al carrer: escenaris, gaiters i focs sobre el castell. Amb entrada; s’hi passa fred.', 'The big street party: stages, pipers and fireworks over the castle. Ticketed; it gets cold.') },
      { id: 'underworld', name: 'Underworld: Hogmanay in the Gardens', time: '20:00', icon: 'musica', saves: 'musica', url: HOGMANAY, line: t3('Concierto bajo el castillo hasta los fuegos de medianoche. Con entrada.', 'Concert sota el castell fins als focs de mitjanit. Amb entrada.', 'A concert below the castle until the midnight fireworks. Ticketed.') },
      { id: 'ceilidh', name: 'Hogmanay Ceilidh Club', icon: 'musica', saves: 'musica', url: HOGMANAY, line: t3('Baile escocés guiado en McEwan Hall, bajo techo. Con entrada.', 'Ball escocès guiat a McEwan Hall, a cobert. Amb entrada.', 'Guided Scottish dancing in McEwan Hall, indoors. Ticketed.') },
      { id: 'dinner', name: t3('Cena, pub y fuegos', 'Sopar, pub i focs', 'Dinner, a pub and fireworks'), icon: 'comer', line: t3('Sin entradas: cena larga y buscar sitio para ver los fuegos. Esa noche cierran accesos; mirad las indicaciones oficiales del día.', 'Sense entrades: sopar llarg i buscar lloc per veure els focs. Aquella nit tanquen accessos; mireu les indicacions oficials del dia.', 'No tickets: a long dinner, then find a spot for the fireworks. Areas close that night; check the official notices on the day.') },
    ],
  },
  keep: [
    { id: 'keep-whiski', name: 'Whiski Bar & Restaurant', icon: 'comer', saves: 'comer', line: t3('Cena escocesa y whisky, Royal Mile.', 'Sopar escocès i whisky, Royal Mile.', 'Scottish dinner and whisky, Royal Mile.') },
    { id: 'keep-sandy', name: 'Sandy Bell’s', icon: 'musica', saves: 'comer', url: SANDY_BELLS, line: t3('Sesión de folk, Forrest Road.', 'Sessió de folk, Forrest Road.', 'A folk session, Forrest Road.') },
    { id: 'keep-oak', name: 'The Royal Oak', icon: 'musica', saves: 'comer', url: ROYAL_OAK, line: t3('Pub diminuto con folk, Infirmary Street.', 'Pub minúscul amb folk, Infirmary Street.', 'A tiny folk pub, Infirmary Street.') },
    { id: 'keep-last-drop', name: 'The Last Drop', icon: 'bar', saves: 'comer', line: t3('Una pinta en el Grassmarket.', 'Una pinta al Grassmarket.', 'A pint on the Grassmarket.') },
    { id: 'keep-bramble', name: 'Bramble', icon: 'bar', saves: 'comer', line: t3('Cócteles en un sótano, Queen Street.', 'Còctels en un soterrani, Queen Street.', 'Cocktails in a basement, Queen Street.') },
    { id: 'keep-monkey', name: 'Monkey Barrel Comedy', icon: 'escena', saves: 'comer', line: t3('Stand-up en un sótano, Blair Street.', 'Stand-up en un soterrani, Blair Street.', 'Stand-up in a basement, Blair Street.') },
  ],
  tips: [
    t3('Anochece hacia las 15:45: dejad miradores y paseos para la mañana.', 'Es fa fosc cap a les 15:45: deixeu miradors i passejos per al matí.', 'It’s dark by about 15:45: keep viewpoints and walks for the morning.'),
    t3('El lunes 28 es festivo en Escocia; algunos sitios tendrán otro horario.', 'Dilluns 28 és festiu a Escòcia; alguns llocs tindran un altre horari.', 'Monday 28 is a bank holiday in Scotland; some places keep different hours.'),
    t3('Reservad pronto las entradas de Hogmanay y las cenas para cuatro.', 'Reserveu aviat les entrades de Hogmanay i els sopars per a quatre.', 'Book Hogmanay tickets and dinners for four early.'),
    t3('Guantes, gorro y calzado impermeable; el 31, ropa para horas quietos en la calle y taxi para volver.', 'Guants, barret i calçat impermeable; el 31, roba per a hores quiets al carrer i taxi per tornar.', 'Gloves, a hat and waterproof shoes; on the 31st, clothes for hours standing outside, and a taxi home.'),
  ],
  credit: t3('Plan sugerido por ChatGPT, revisado con las webs oficiales de Hogmanay y del gobierno escocés.', 'Pla suggerit per ChatGPT, revisat amb els webs oficials de Hogmanay i del govern escocès.', 'A plan suggested by ChatGPT, checked against Hogmanay’s and the Scottish government’s official pages.'),
}
