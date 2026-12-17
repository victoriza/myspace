/**
 * Ciudad (v0.15): what's on in the person's city for the next eight days — films at their cinemas,
 * concerts, exhibitions and fairs — read on the phone through our relay, like any feed.
 *
 * Barcelona's sources (all public pages, no keys):
 * - Phenomena: its "programación por días" page. Each session is a block with its date and time, and the
 *   cinema's own synopsis travels inside the page (base64, Latin-1).
 * - Glòries Multicines: SensaCine's per-day showtimes (JSON), the same data its listings page shows.
 * - Concerts: betevé's weekly "concerts a Barcelona" list (one line per day, "Artist. Venue | …").
 * - Exhibitions and fairs: the city's open agenda (Open Data BCN), as the plans card already does.
 */
import { inWindow, readSecreta, remember, SECRETA_FEED, type SecretaPlan, withoutDuplicates } from './secreta'
import { GIGAMESH_ICS, LACENTRAL_AGENDA, parseGigameshIcs, parseLaCentralAgenda } from './books'
import { isShouting as shouting } from './titles'
import { politicalMatch, scoreText, threshold } from './filters'
import { fetchAgendaRows, fetchStageRows, slug } from './plans'
import { pickShows, stageWhere, type Show } from './stage'
import type { Lang } from './types'
import { matchVenue } from './venues'

export type CityKind = 'cine' | 'musica' | 'expo' | 'feria' | 'plan'

/** A film at one cinema, with its sessions in the coming days. */
export interface Film {
  id: string
  cinema: string
  title: string
  /** Original title, when it differs. */
  original?: string
  director?: string
  minutes?: number
  /** Format and version: "VOSE", "35 mm", "Dolby Atmos", "Doblada"… */
  tags: string[]
  /** Label before the title on the cinema's site: "Preestreno", "Phantasma 2026"… */
  label?: string
  /** Series it belongs to ("Ciclo: Cyberpunk is here"). */
  cycle?: string
  synopsis?: string
  url: string
  sessions: Session[]
}

export interface Session {
  /** Local date, YYYY-MM-DD. */
  day: string
  /** HH:MM. */
  time: string
  /** Version of this session when it differs between sessions (Glòries: original / dubbed). */
  version?: string
}

export interface Gig {
  id: string
  day: string
  /** HH:MM, when the list gives it. */
  time?: string
  title: string
  venue?: string
  /** What's in brackets after the name ("60 anys del Festival de Jazz"). */
  note?: string
  free?: boolean
  /** "Taquilla inversa": in for free, pay what you like on the way out. */
  payWhatYouLike?: boolean
  /** v0.19: one of our rooms (venues.ts), when the venue name matches. */
  venueId?: string
  /** Where it came from (betevé, the city's open agenda…); all of them when two sources list the same gig. */
  sources?: GigSource[]
  /** The source's own page for it. */
  url?: string
}

export type GigSource = 'beteve' | 'bcn' | 'gafas'

export interface AgendaItem {
  id: string
  kind: 'expo' | 'feria' | 'plan'
  title: string
  place?: string
  /** First day (YYYY-MM-DD) and time (HH:MM, if not all day). */
  day: string
  time?: string
  /** Last day, for things that run for a while. */
  until?: string
  url: string
  /** v0.36.1: a fair or market with an edition number or on a street/square for a few days — the city's own events. */
  notable?: boolean
  /** v0.36.1: a fair about wine, cava, beer or food (also shown in Comer y beber). */
  food?: boolean
  /** v0.49.2: where it is, from the agenda's own coordinates (for «Después» in Tu plan). */
  at?: { lat: number; lon: number }
}

/**
 * v0.36.1 — what an agenda entry is, from its title alone (the agenda's category field is empty for every entry:
 * checked on the real data, 12 Dec 2026). "Mostra" is ambiguous in Catalan: a wine or crafts fair, a film festival,
 * a workshop's end-of-term show; only the fair ones count as fairs.
 */
/** v0.36.1: at most this many short city fairs among the week's agenda picks. */
export const NOTABLE_FAIRS = 3
const FOOD_FAIR = /\b(vins?|caves?|cava|vermut|cerves[ae]s?|formatges?|gastronòmi\w*|gastronomi\w*|oli|xocolat\w*)\b/i
const FAIR = /\bfira\b|\bferia\b|\bmercat\b|\bmercado\b|\bmarket\b/i
const MOSTRA_FAIR = /\bmostra (de |d'|del )?(vins?|caves?|comer[çc]|artesan\w*|gastronom\w*|cerves\w*|formatge\w*)/i
const NOT_A_FAIR = /^(taller|visita|sortida|explora|celebrem|demostraci)|\btaller\b|\bvisita\b/i
const EDITION = /^\s*(\d{1,3}\s?[aªè]\.?|[IVXL]{1,6})\s|\bedici[óo]\b/i
export function agendaKind(title: string, category = ''): AgendaItem['kind'] {
  const t = `${category} ${title}`
  if (/exposici|exposició|exhibition/i.test(t)) return 'expo'
  if (NOT_A_FAIR.test(title)) return 'plan'
  if (FAIR.test(t) || MOSTRA_FAIR.test(t)) return 'feria'
  return 'plan'
}

export interface CityWeek {
  city: string
  /** First day of the window (today when fetched), YYYY-MM-DD. */
  from: string
  /** When it was fetched (ms). */
  at: number
  films: Film[]
  gigs: Gig[]
  agenda: AgendaItem[]
  /** v0.30: readings and book presentations from the bookshops' agendas (La Central, Gigamesh); silent when missing. */
  readings?: Gig[]
  /** v0.31: free, dated plans from Barcelona Secreta's feed (≤3); silent when missing. */
  secreta?: SecretaPlan[]
  /** v0.37: stand-up, impro and theatre at our small rooms (stage.ts), with their sessions; silent when missing. */
  shows?: Show[]
  /** Sources that couldn't be read this time (their part is simply missing). */
  failed: string[]
}

export interface Cinema {
  id: string
  name: string
  area: string
  /** The cinema's own page (tickets). */
  url: string
}

/** The cinemas Ciudad follows, per city. */
export const CINEMAS: Record<string, Cinema[]> = {
  barcelona: [
    { id: 'phenomena', name: 'Phenomena', area: 'Sant Antoni M. Claret 168', url: 'https://phenomena-experience.com/index?pag=programacion-dias' },
    { id: 'glories', name: 'Glòries', area: 'Diagonal 208', url: 'https://www.sensacine.com/cines/cine/E0442/' },
  ],
}

/** v0.49.2: a row's own coordinates, when the agenda gives sensible ones (Barcelona and around). */
export function geoOf(r: Record<string, unknown>): { lat: number; lon: number } | undefined {
  const lat = Number(r.geo_epgs_4326_lat)
  const lon = Number(r.geo_epgs_4326_lon)
  return lat > 41.2 && lat < 41.6 && lon > 1.9 && lon < 2.4 ? { lat: +lat.toFixed(5), lon: +lon.toFixed(5) } : undefined
}

/** Cities with a Ciudad tab (cinemas and an agenda wired in). */
export const hasCityTab = (city?: string) => !!city && !!CINEMAS[city]

/** Days the week view covers: today and the next seven. */
export const WINDOW_DAYS = 8

const pad = (n: number) => String(n).padStart(2, '0')
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
/** YYYY-MM-DD → a local Date at midnight. */
export const dateOf = (day: string) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const addDays = (day: string, n: number) => {
  const d = dateOf(day)
  d.setDate(d.getDate() + n)
  return ymd(d)
}
/** The window's days, from `from`. */
export const windowDays = (from: string) => Array.from({ length: WINDOW_DAYS }, (_, i) => addDays(from, i))

/** The weekend to plan: this Saturday and Sunday — or, on a Sunday, next weekend's. */
export function weekendOf(today: string): [string, string] {
  const dow = dateOf(today).getDay() // 0 = Sunday
  const sat = dow === 0 ? addDays(today, 6) : addDays(today, 6 - dow)
  return [sat, addDays(sat, 1)]
}

/* ------------------------------------------------------------------ text helpers */

const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim()

/** Proper names that keep their capital in Spanish and Catalan titles ("La Odisea", "Qué bello es vivir… en Navidad"). */
const PROPER = ['odisea', 'navidad', 'nadal', 'mesías', 'dios', 'déu', 'parís', 'roma', 'londres', 'tokio', 'nueva', 'york', 'barcelona', 'madrid', 'españa', 'cataluña', 'catalunya', 'marte', 'drácula', 'frankenstein', 'hitler', 'oz', 'atlántida']

/** "EL QUIMÉRICO INQUILINO" → "El quimérico inquilino", keeping words the original title capitalises ("Brian") and proper names ("La Odisea"). */
export function sentenceCase(upper: string, original = ''): string {
  if (/\p{Ll}/u.test(upper) && !shouting(upper)) return upper // already mixed case ("35/70mm: LA MAGIA…" still counts as shouting)
  // Compared without accents, so "Munchausen" in the original keeps "Münchausen" capitalised (v0.27.3).
  const bare = (w: string) => w.normalize('NFD').replace(/\p{M}/gu, '')
  const keep = new Set([...PROPER, ...original.split(/[^\p{L}\p{N}']+/u).filter((w) => /^\p{Lu}/u.test(w) && w.length > 1).map((w) => w.toLowerCase())].map(bare))
  const lower = upper.toLowerCase()
  let out = lower.replace(/[\p{L}\p{N}']+/gu, (w) => (keep.has(bare(w)) ? w[0].toUpperCase() + w.slice(1) : w))
  out = out.replace(/^([^\p{L}\p{N}]*)(\p{L})/u, (_, a, b) => a + b.toUpperCase()) // not after a number ("35/70mm")
  out = out.replace(/([:.!?] +)(\p{L})/gu, (_, a, b) => a + b.toUpperCase())
  // Roman numerals and well-known all-caps bits.
  return out.replace(/\b(ii|iii|iv|vi|vii|viii|ix|xi|xii)\b/g, (m) => m.toUpperCase())
}

/** Base64 of Latin-1 bytes (how Phenomena ships its synopses) → text. */
export function decodeLatin1Base64(b64: string): string {
  try {
    const bin = atob(b64.replace(/\s+/g, ''))
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
    return new TextDecoder('windows-1252').decode(bytes)
  } catch {
    return ''
  }
}

const isShouting = (s: string) => {
  const letters = s.replace(/[^\p{L}]/gu, '')
  return letters.length >= 6 && letters.replace(/[^\p{Lu}]/gu, '').length / letters.length > 0.7
}

/**
 * A short synopsis: drops the cinema's shouted openers ("¡POR PRIMERA VEZ EN PHENOMENA!") and the
 * "Proyección en VOSE" ending, and keeps up to ~2 sentences.
 */
export function shortSynopsis(text: string, max = 320): string {
  const sentences = clean(text).match(/[^.!?¿¡]*[¡¿]?[^.!?]*[.!?]+["»”]?|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? []
  const kept = sentences.filter((s) => !isShouting(s) && !/^proyecci[oó]n en\b/i.test(s) && !/^(pel[ií]cula|film) (no recomendada|para todos)/i.test(s))
  let out = ''
  for (const s of kept) {
    if (out && (out + ' ' + s).length > max) break
    out = out ? `${out} ${s}` : s
    if (out.length > max * 0.6) break
  }
  if (out.length > max) out = out.slice(0, max - 1).replace(/\s+\S*$/, '') + '…'
  return out
}

/* ------------------------------------------------------------------ Phenomena */

const FORMAT_WORDS: [RegExp, string][] = [
  [/dolby atmos/i, 'Dolby Atmos'],
  [/\b4k\b/i, '4K'],
  [/\b70 ?mm\b/i, '70 mm'],
  [/\b35 ?mm\b/i, '35 mm'],
  [/\bdts\b/i, 'DTS'],
  [/\bvose\b/i, 'VOSE'],
  [/castellano/i, 'Castellano'],
]

/** "DUNE: PARTE DOS (Proyección en Dolby Atmos, 4K y VOSE)" → title, tags; "PHANTASMA 2026: …" → label. */
export function splitPhenomenaTitle(raw: string): { title: string; tags: string[]; label?: string } {
  let title = clean(raw)
  const tags: string[] = []
  title = title.replace(/\(([^)]*)\)/g, (m, inner: string) => {
    if (!/proyecci[oó]n|vose|mm\b|4k|atmos/i.test(inner)) return m
    for (const [re, tag] of FORMAT_WORDS) if (re.test(inner) && !tags.includes(tag)) tags.push(tag)
    return ''
  })
  let label: string | undefined
  const m = title.match(/^(PREESTRENO|PROGRAMA DOBLE|PHANTASMA \d{4}|HOMENAJE A [^:]+|ESTRENO|SESIÓN ESPECIAL|CICLO [^:]+):\s*/i)
  if (m) {
    label = sentenceCase(m[1])
    title = title.slice(m[0].length)
  }
  return { title: clean(title), tags, label }
}

/** Reads Phenomena's day-by-day page into films with their sessions between `from` and `to` (YYYY-MM-DD, inclusive). */
export function parsePhenomena(html: string, from: string, to: string): Film[] {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const films = new Map<string, Film>()
  const seenSessions = new Set<string>()
  for (const block of doc.querySelectorAll<HTMLElement>('.cartelera-dias[data-dia][data-hora]')) {
    const [d, mo, y] = (block.dataset.dia ?? '').split('/')
    if (!y) continue
    const day = `${y}-${pad(Number(mo))}-${pad(Number(d))}`
    const time = clean(block.dataset.hora).slice(0, 5)
    if (day < from || day > to || !/^\d{1,2}:\d{2}$/.test(time)) continue
    const sesId = block.getAttribute('id-ses') ?? `${day}-${time}`
    if (seenSessions.has(sesId)) continue
    seenSessions.add(sesId)

    const titles = [...block.querySelectorAll('.cartelera-titulo .ver-ficha')]
    const fichaId = titles[0]?.getAttribute('id-ficha') ?? slug(titles[0]?.textContent ?? '')
    const id = `phenomena-${fichaId}`
    let film = films.get(id)
    if (!film) {
      const { title, tags, label } = splitPhenomenaTitle(titles[0]?.textContent ?? '')
      const original = clean(titles[1]?.textContent)
      const info = block.querySelector('.cartelera-informacion')
      const minutes = Number((info?.querySelector('b')?.textContent ?? '').replace(/\D/g, '')) || undefined
      // The director is the first loose line of text after the runtime.
      let director: string | undefined
      for (const node of info?.childNodes ?? []) {
        if (node.nodeType === 3 && clean(node.textContent)) {
          director = clean(node.textContent).replace(/^Int:.*/, '') || undefined
          break
        }
      }
      let synopsis: string | undefined
      for (const script of block.querySelectorAll('script')) {
        const m = (script.textContent ?? '').match(/addToJSON\('f',\s*(\{[\s\S]*\})\s*\)/)
        if (!m) continue
        try {
          const data = JSON.parse(m[1]) as Record<string, { sinopsis?: string }>
          const raw = data[fichaId]?.sinopsis ?? Object.values(data)[0]?.sinopsis
          if (raw) synopsis = shortSynopsis(decodeLatin1Base64(raw)) || undefined
        } catch {
          /* not JSON: no synopsis */
        }
        if (synopsis) break
      }
      const cycleRaw = clean(block.querySelector('.cartelera-titulo-ciclo')?.textContent)
      const href = block.querySelector('.cartelera-imagen a')?.getAttribute('href')
      const nice = sentenceCase(title, original)
      film = {
        id,
        cinema: 'phenomena',
        title: nice,
        original: original && original.toLowerCase() !== nice.toLowerCase() ? original : undefined,
        director,
        minutes,
        tags,
        label,
        cycle: cycleRaw ? sentenceCase(cycleRaw.replace(/^ciclo:\s*/i, '')) : undefined,
        synopsis,
        url: href && /^https:\/\/phenomena-experience\.com\//.test(href) ? href : CINEMAS.barcelona[0].url,
        sessions: [],
      }
      films.set(id, film)
    }
    film.sessions.push({ day, time: time.padStart(5, '0') })
  }
  for (const f of films.values()) f.sessions.sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time))
  return [...films.values()]
}

/* ------------------------------------------------------------------ Glòries (SensaCine showtimes JSON) */

interface ScShowtime { startsAt?: string; diffusionVersion?: string; tags?: string[] }
interface ScResult {
  movie?: {
    internalId?: number
    title?: string
    originalTitle?: string
    synopsis?: string
    runtime?: string
    credits?: { person?: { firstName?: string; lastName?: string }; position?: { name?: string } }[]
  }
  showtimes?: Record<string, ScShowtime[] | undefined>
}

const VERSION_LABEL: Record<string, string> = { ORIGINAL: 'VOSE', DUBBED: 'Doblada', LOCAL: 'V. española' }

/** "2h 02min" → 122. */
const runtimeMinutes = (s?: string) => {
  const m = (s ?? '').match(/(?:(\d+)\s*h)?\s*(?:(\d+)\s*min)?/)
  const total = Number(m?.[1] ?? 0) * 60 + Number(m?.[2] ?? 0)
  return total || undefined
}

/** One day of SensaCine's showtimes for a cinema → films (sessions merge across days in `mergeFilms`). */
export function parseSensacineDay(json: string, cinema: string, url: string): { films: Film[]; pages: number } {
  const data = JSON.parse(json) as { results?: ScResult[]; pagination?: { totalPages?: number } }
  const films: Film[] = []
  for (const r of data.results ?? []) {
    const mv = r.movie
    if (!mv?.title) continue
    const sessions: Session[] = []
    const versions = new Set<string>()
    for (const [kind, list] of Object.entries(r.showtimes ?? {})) {
      for (const s of list ?? []) {
        const m = (s.startsAt ?? '').match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/)
        if (!m) continue
        const version = VERSION_LABEL[s.diffusionVersion ?? kind.toUpperCase()] ?? undefined
        if (version) versions.add(version)
        sessions.push({ day: m[1], time: m[2], version })
      }
    }
    if (!sessions.length) continue
    const dir = mv.credits?.find((c) => c.position?.name === 'DIRECTOR')?.person
    films.push({
      id: `${cinema}-${mv.internalId ?? slug(mv.title)}`,
      cinema,
      title: clean(mv.title),
      original: mv.originalTitle && mv.originalTitle !== mv.title ? clean(mv.originalTitle) : undefined,
      director: dir ? clean(`${dir.firstName ?? ''} ${dir.lastName ?? ''}`) || undefined : undefined,
      minutes: runtimeMinutes(mv.runtime),
      tags: [...versions],
      synopsis: mv.synopsis ? shortSynopsis(mv.synopsis) : undefined,
      url,
      sessions,
    })
  }
  return { films, pages: data.pagination?.totalPages ?? 1 }
}

/** Joins the same film's sessions from several days. */
export function mergeFilms(lists: Film[][]): Film[] {
  const out = new Map<string, Film>()
  for (const list of lists)
    for (const f of list) {
      const have = out.get(f.id)
      if (!have) out.set(f.id, { ...f, sessions: [...f.sessions], tags: [...f.tags] })
      else {
        const keys = new Set(have.sessions.map((s) => s.day + s.time + (s.version ?? '')))
        for (const s of f.sessions) if (!keys.has(s.day + s.time + (s.version ?? ''))) have.sessions.push(s)
        for (const t of f.tags) if (!have.tags.includes(t)) have.tags.push(t)
      }
    }
  for (const f of out.values()) f.sessions.sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time))
  return [...out.values()]
}

/* ------------------------------------------------------------------ betevé concerts */

const CA_MONTHS = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre']

/**
 * betevé's weekly concerts list: `<li><strong>12 de desembre</strong>: Love of Lesbian. Sala Salamandra | …</li>`.
 * Ranges ("14-20 de desembre") are left out: they're festivals, not one evening.
 */
export function parseBeteveConcerts(html: string, from: string, to: string): Gig[] {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const year0 = Number(from.slice(0, 4))
  const month0 = Number(from.slice(5, 7))
  const gigs: Gig[] = []
  for (const li of doc.querySelectorAll('li')) {
    const head = li.querySelector('strong')
    const hm = clean(head?.textContent).match(/^(\d{1,2})\s+de\s+([a-zç]+)/i)
    if (!head || !hm || li.firstElementChild !== head) continue
    const month = CA_MONTHS.indexOf(hm[2].toLowerCase()) + 1
    if (!month) continue
    const year = month < month0 - 6 ? year0 + 1 : month > month0 + 6 ? year0 - 1 : year0
    const day = `${year}-${pad(month)}-${pad(Number(hm[1]))}`
    if (day < from || day > to) continue
    const rest = clean(li.textContent).slice(clean(head.textContent).length).replace(/^\s*:\s*/, '')
    rest.split(/\s+\|\s+/).forEach((part, i) => {
      let s = clean(part)
      if (!s) return
      const free = /gratu[ïi]t/i.test(s)
      const payWhatYouLike = /taquilla inversa/i.test(s)
      let time: string | undefined
      s = s.replace(/\b(\d{1,2})[.:](\d{2})\s*h\.?/i, (_, h, m) => {
        time = `${pad(Number(h))}:${m}`
        return ''
      })
      s = s.replace(/\((?=[^)]*(gratu|taquilla|entrada|reserva))[^)]*\)/gi, '')
      let note: string | undefined
      s = clean(s).replace(/\.\s*\./g, '.').replace(/[.,\s]+$/, '')
      const cut = s.lastIndexOf('. ')
      let title = cut > 0 ? s.slice(0, cut) : s
      let venue = cut > 0 ? s.slice(cut + 2) : undefined
      if (venue) venue = clean(venue.split(/,\s*amb\b|,/)[0]).replace(/[.\s]+$/, '') || undefined
      title = title.replace(/\s*\(([^)]*)\)\s*$/, (_, n: string) => {
        note = clean(n)
        return ''
      })
      title = clean(title.replace(/^["“”']+|["“”']+$/g, ''))
      if (!title || title.length > 90) return
      gigs.push({ id: `${day}-${i}-${slug(title)}`, day, time, title, venue, note, free, payWhatYouLike, venueId: matchVenue(venue)?.id, sources: ['beteve'], url: 'https://beteve.cat/agenda/concerts-barcelona-setmana/' })
    })
  }
  return gigs
}

/* ------------------------------------------------------------------ the city's open agenda */

const iso = (d: Date) => ymd(d)
const DAY = 86400000

/** Exhibitions and fairs (and a few other calm plans) from the open agenda, for the window. */
export function pickAgenda(rows: Record<string, unknown>[], from: string, lang: Lang, max = 8): AgendaItem[] {
  const start = dateOf(from).getTime()
  const end = start + WINDOW_DAYS * DAY
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v))
  const seen = new Set<string>()
  const items: (AgendaItem & { score: number })[] = []
  for (const r of rows) {
    const title = str(r.name ?? r.nom)
    const id = str(r.register_id ?? r._id)
    const s = Date.parse(str(r.start_date))
    const e = r.end_date ? Date.parse(str(r.end_date)) : s
    if (!title || !id || Number.isNaN(s) || seen.has(title)) continue
    if (s >= end || (Number.isFinite(e) ? e : s) < start) continue
    if (title.length > 90 || politicalMatch(title, '') || scoreText(title, '', []).score >= threshold('balanced')) continue
    const kind = agendaKind(title, str(r.secondary_filters_name))
    seen.add(title)
    const sd = new Date(s)
    const runs = Number.isFinite(e) && e - s > DAY
    const short = Number.isFinite(e) && e - s <= 10 * DAY
    const notable = kind === 'feria' && short && (EDITION.test(title) || runs) ? true : undefined
    const food = kind === 'feria' && FOOD_FAIR.test(title) ? true : undefined
    const time = !runs && (sd.getHours() || sd.getMinutes()) ? `${pad(sd.getHours())}:${pad(sd.getMinutes())}` : undefined
    items.push({
      id,
      kind,
      title,
      place: str(r.institution_name) || str(r.addresses_neighborhood_name) || undefined,
      day: s < start ? from : iso(sd),
      time,
      until: runs ? iso(new Date(e)) : undefined,
      url: `https://guia.barcelona.cat/${lang}/detall/${slug(title)}_${id}.html`,
      notable,
      food,
      at: geoOf(r),
      // Exhibitions and fairs first; the city's own short fairs (an edition number, a few days on a street) above
      // everything else; things ending soon before months-long ones.
      score: (kind === 'plan' ? 0 : 2) + (notable ? 2 : 0) + (food ? 1 : 0) + (runs && e - start < 10 * DAY ? 1.5 : 0) + (runs && e - s > 120 * DAY ? -1 : 0),
    })
  }
  items.sort((a, b) => b.score - a.score || a.day.localeCompare(b.day))
  // v0.36.1: a December week has dozens of neighbourhood fairs; a few of the city's own, then everything else.
  const out: typeof items = []
  let fairs = 0
  for (const i of items) {
    if (out.length >= max) break
    if (i.notable && fairs >= NOTABLE_FAIRS) continue
    if (i.notable) fairs++
    out.push(i)
  }
  return out.map(({ score: _score, ...rest }) => rest)
}

/**
 * v0.19 — concerts at our small rooms from the city's open agenda (single evenings only: a month-long
 * "Concerts de desembre al Harlem" entry is the room's programme, not a gig).
 */
export function pickConcerts(rows: Record<string, unknown>[], from: string, lang: Lang, city = 'barcelona'): Gig[] {
  const start = dateOf(from).getTime()
  const end = start + WINDOW_DAYS * DAY
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v))
  const out: Gig[] = []
  const seen = new Set<string>()
  for (const r of rows) {
    const title = str(r.name ?? r.nom)
    const id = str(r.register_id ?? r._id)
    const place = str(r.institution_name)
    const venue = matchVenue(place, city)
    const s = Date.parse(str(r.start_date))
    const e = r.end_date ? Date.parse(str(r.end_date)) : s
    if (!venue || !title || !id || Number.isNaN(s) || s < start || s >= end || seen.has(id)) continue
    if (Number.isFinite(e) && e - s > DAY) continue
    if (title.length > 120 || politicalMatch(title, '')) continue
    seen.add(id)
    const sd = new Date(s)
    // "Concert "Name"" → Name; the agenda writes most gigs that way.
    const clean = title.replace(/^(concert|concierto)\s+/i, '').replace(/^["“'«]+|["”'»]+$/g, '').trim() || title
    out.push({
      id: `bcn-${id}`,
      day: iso(sd),
      time: sd.getHours() || sd.getMinutes() ? `${pad(sd.getHours())}:${pad(sd.getMinutes())}` : undefined,
      title: clean,
      venue: venue.name,
      venueId: venue.id,
      free: /gratu[ïi]t|gratis|free/i.test(str(r.secondary_filters_name)) || undefined,
      sources: ['bcn'],
      url: `https://guia.barcelona.cat/${lang}/detall/${slug(title)}_${id}.html`,
    })
  }
  return out
}

/* ------------------------------------------------------------------ Las Gafas de Mike (v0.21) */

export const GAFAS_ICS = 'https://www.lasgafasdemike.com/conciertos/barcelona/calendario.ics'

/** Local "YYYY-MM-DD" and "HH:MM" in Madrid for an iCal date ("20261208T213000", "…Z", or "20261208"). */
function icsWhen(value: string, params: string): { day: string; time?: string } | null {
  const m = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/)
  if (!m) return null
  const [, y, mo, d, h, mi, , z] = m
  if (!h || /VALUE=DATE(?!-)/i.test(params)) return { day: `${y}-${mo}-${d}` }
  if (!z) return { day: `${y}-${mo}-${d}`, time: `${h}:${mi}` } // floating or TZID=Europe/Madrid
  const t = new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi))
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t).map((p) => [p.type, p.value]))
  return { day: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` }
}

const icsText = (v: string) => v.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').replace(/\s+/g, ' ').trim()

/**
 * Las Gafas de Mike's public calendar of Barcelona concerts (the one they offer to subscribe to). We keep only
 * single evenings at our rooms, in the week's window, and link to their page. Their listing has no genre:
 * the room's genres are used.
 */
export function parseGafasIcs(ics: string, from: string, to: string, city = 'barcelona'): Gig[] {
  const lines = ics.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/)
  const out: Gig[] = []
  let ev: Record<string, { v: string; p: string }> | null = null
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') ev = {}
    else if (line === 'END:VEVENT' && ev) {
      const start = ev.DTSTART ? icsWhen(ev.DTSTART.v, ev.DTSTART.p) : null
      const end = ev.DTEND ? icsWhen(ev.DTEND.v, ev.DTEND.p) : null
      const title = icsText(ev.SUMMARY?.v ?? '')
      const place = icsText(ev.LOCATION?.v ?? '')
      const venue = matchVenue(place.split(',')[0], city) ?? matchVenue(place, city)
      const cancelled = /CANCELLED/i.test(ev.STATUS?.v ?? '')
      // An all-day entry that runs past the next day is a festival or a run: not one evening.
      const long = !!end && !end.time && end.day > addDays(start?.day ?? end.day, 1)
      if (start && venue && title && !cancelled && !long && start.day >= from && start.day <= to && title.length <= 140 && !politicalMatch(title, '')) {
        const uid = icsText(ev.UID?.v ?? `${start.day}-${title}`)
        out.push({
          id: `gafas-${slug(uid).slice(0, 60)}`,
          day: start.day,
          time: start.time && start.time !== '00:00' ? start.time : undefined,
          title,
          venue: venue.name,
          venueId: venue.id,
          sources: ['gafas'],
          url: /^https?:\/\//.test(ev.URL?.v ?? '') ? ev.URL!.v.trim() : 'https://www.lasgafasdemike.com/agenda',
        })
      }
      ev = null
    } else if (ev) {
      const i = line.indexOf(':')
      if (i < 1) continue
      const [name, ...params] = line.slice(0, i).split(';')
      ev[name.toUpperCase()] = { v: line.slice(i + 1), p: params.join(';') }
    }
  }
  return out
}

const words = (s: string) => new Set(s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2))

/**
 * One gig per evening: the same day, the same room and a similar title (half the words in common) are one,
 * keeping every source; the first source's details win, missing ones are filled from the others.
 */
export function mergeGigs(lists: Gig[][]): Gig[] {
  const out: Gig[] = []
  for (const g of lists.flat()) {
    const place = g.venueId ?? (g.venue ? [...words(g.venue)].join(' ') : '')
    const w = words(g.title)
    const twin = out.find((o) => {
      if (o.day !== g.day || (o.venueId ?? (o.venue ? [...words(o.venue)].join(' ') : '')) !== place || !place) return false
      const ow = words(o.title)
      const common = [...w].filter((x) => ow.has(x)).length
      return common > 0 && common >= Math.min(w.size, ow.size) / 2
    })
    if (!twin) {
      out.push({ ...g })
      continue
    }
    twin.sources = [...new Set([...(twin.sources ?? []), ...(g.sources ?? [])])]
    twin.time ??= g.time
    twin.free ??= g.free
    twin.url ??= g.url
  }
  return out.sort((a, b) => a.day.localeCompare(b.day) || (a.time ?? '99').localeCompare(b.time ?? '99'))
}

/* ------------------------------------------------------------------ fetching */

type Get = (url: string) => Promise<string>

const SENSACINE: Record<string, string> = { glories: 'E0442' }

async function inBatches<T>(tasks: (() => Promise<T>)[], size = 4): Promise<PromiseSettledResult<T>[]> {
  const out: PromiseSettledResult<T>[] = []
  for (let i = 0; i < tasks.length; i += size) out.push(...(await Promise.allSettled(tasks.slice(i, i + size).map((t) => t()))))
  return out
}

async function fetchSensacine(cinema: Cinema, days: string[], get: Get): Promise<Film[]> {
  const code = SENSACINE[cinema.id]
  const url = (day: string, p: number) => `https://www.sensacine.com/_/showtimes/theater-${code}/d-${day}/p-${p}/`
  const first = await inBatches(days.map((day) => () => get(url(day, 1)).then((t) => ({ day, ...parseSensacineDay(t, cinema.id, cinema.url) }))))
  const ok = first.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
  if (!ok.length) throw new Error('sensacine')
  const more = await inBatches(
    ok.filter((r) => r.pages > 1).flatMap((r) => Array.from({ length: Math.min(r.pages, 3) - 1 }, (_, i) => () => get(url(r.day, i + 2)).then((t) => parseSensacineDay(t, cinema.id, cinema.url).films))),
  )
  return mergeFilms([...ok.map((r) => r.films), ...more.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))])
}

/** Fetches the window for a city; each source on its own, so one failing just leaves its part out. */
export async function fetchCityWeek(city: string, lang: Lang, get: Get, now = new Date()): Promise<CityWeek | null> {
  if (city !== 'barcelona') return null
  const from = ymd(now)
  const days = windowDays(from)
  const to = days[days.length - 1]
  // The open agenda is read once: exhibitions/fairs and (v0.19) concerts at our rooms.
  const rows = fetchAgendaRows(now, new Date(now.getTime() + WINDOW_DAYS * DAY), get)
  const [phen, glor, gigs, agenda, bcnGigs, gafasGigs, central, giga, secreta, stage] = await Promise.allSettled([
    get(CINEMAS.barcelona[0].url).then((h) => parsePhenomena(h, from, to)),
    fetchSensacine(CINEMAS.barcelona[1], days, get),
    get('https://beteve.cat/agenda/concerts-barcelona-setmana/').then((h) => parseBeteveConcerts(h, from, to)),
    rows.then((r) => pickAgenda(r, from, lang)),
    rows.then((r) => pickConcerts(r, from, lang, city)),
    get(GAFAS_ICS).then((t) => parseGafasIcs(t, from, to, city)),
    get(LACENTRAL_AGENDA).then((h) => parseLaCentralAgenda(h, from, to)),
    get(GIGAMESH_ICS).then((t) => parseGigameshIcs(t, from, to)),
    get(SECRETA_FEED).then((x) => inWindow(remember(readSecreta(x, from), from), from, to)),
    fetchStageRows(now, new Date(now.getTime() + WINDOW_DAYS * DAY), stageWhere(), get).then((r) => pickShows(r, days, lang)),
  ])
  const shows = stage.status === 'fulfilled' ? stage.value : []
  const showIds = new Set(shows.map((x) => x.id))
  const failed: string[] = []
  const val = <T,>(r: PromiseSettledResult<T>, name: string, empty: T): T => {
    if (r.status === 'fulfilled') return r.value
    failed.push(name)
    return empty
  }
  const week: CityWeek = {
    city,
    from,
    at: now.getTime(),
    films: [...val(phen, 'phenomena', [] as Film[]), ...val(glor, 'glories', [] as Film[])],
    // v0.21: the concert sources fail silently (no note): what's there is shown, the rest is simply not there.
    gigs: mergeGigs([gigs.status === 'fulfilled' ? gigs.value : [], bcnGigs.status === 'fulfilled' ? bcnGigs.value : [], gafasGigs.status === 'fulfilled' ? gafasGigs.value : []]),
    // v0.37: a show Escena lists isn't repeated as a plain agenda row.
    agenda: val(agenda, 'agenda', [] as AgendaItem[]).filter((a) => !showIds.has(a.id.replace(/^\ufeff/, ''))),
    shows,
    readings: [...(central.status === 'fulfilled' ? central.value : []), ...(giga.status === 'fulfilled' ? giga.value : [])].sort((a, b) => a.day.localeCompare(b.day) || (a.time ?? '99').localeCompare(b.time ?? '99')),
    secreta: secreta.status === 'fulfilled' ? withoutDuplicates(secreta.value, agenda.status === 'fulfilled' ? agenda.value : []) : [],
    failed,
  }
  return week.films.length || week.gigs.length || week.agenda.length || shows.length ? week : null
}

/** A saved week is still good when it's from today, for the same city, and under 6 hours old. */
export const isFresh = (w: CityWeek | null, city: string | undefined, now = new Date()) =>
  !!w && w.city === city && w.from === ymd(now) && now.getTime() - w.at < 6 * 3600_000

/* ------------------------------------------------------------------ highlights */

export type Highlight =
  | { kind: 'once'; film: Film; session: Session }
  | { kind: 'lastDays'; item: AgendaItem }
  | { kind: 'preview'; film: Film; session: Session }

/**
 * At most two "don't miss" picks: a special screening (a preview, or a film on 35/70 mm shown only once
 * this week) and something that closes within the window.
 */
export function highlights(w: CityWeek): Highlight[] {
  const out: Highlight[] = []
  const preview = w.films.find((f) => /preestreno/i.test(f.label ?? '') && f.sessions.length)
  // A film print shown once: 70 mm before 35 mm.
  const prints = w.films.filter((f) => f.sessions.length === 1 && f.tags.some((t) => /mm$/.test(t)))
  const once = prints.find((f) => f.tags.includes('70 mm')) ?? prints[0]
  if (preview) out.push({ kind: 'preview', film: preview, session: preview.sessions[0] })
  else if (once) out.push({ kind: 'once', film: once, session: once.sessions[0] })
  // v0.36.1: the city's own short fair (the Mostra de Vins, a Christmas fair) before an exhibition closing.
  const last = w.agenda
    .filter((a) => a.until && a.until <= addDays(w.from, WINDOW_DAYS - 1) && a.until >= w.from)
    .sort((a, b) => Number(!!b.notable) - Number(!!a.notable) || (a.until ?? '').localeCompare(b.until ?? ''))[0]
  if (last) out.push({ kind: 'lastDays', item: last })
  if (out.length < 2 && preview && once && once !== preview) out.push({ kind: 'once', film: once, session: once.sessions[0] })
  return out.slice(0, 2)
}
