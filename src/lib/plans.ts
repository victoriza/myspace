/**
 * "Esta semana en Barcelona": three quiet plans for the coming days, twice a week (Mondays and Thursdays).
 * The plans come from the city's own open agenda (Open Data BCN, CC BY 4.0 — the data behind Agenda 500 / guia.barcelona.cat),
 * read through our relay like any feed. Links out to Songkick, Time Out, Fira and Eventbrite for more
 * (they have no public feeds and their APIs need keys, so they're links only).
 */
import { politicalMatch, scoreText, threshold } from './filters'
import { viaRelay } from './fetchers'
import type { Lang } from './types'

export interface Plan {
  id: string
  title: string
  place?: string
  /** ISO date-time the plan starts / ends. */
  start: string
  end?: string
  url: string
}

export interface PlansCard {
  /** Half-week the card belongs to (see halfWeekKey). */
  key: string
  city: string
  plans: Plan[]
  /** When it was fetched (ms). */
  at: number
  /** Opened (a plan or a link was tapped). */
  seen?: boolean
}

/** Minutes the card counts for in the day's time. */
export const PLANS_MINUTES = 2

/** Monday–Wednesday is one half-week, Thursday–Sunday the other: the card renews on Mondays and Thursdays. */
export function halfWeekKey(date = new Date()): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const dow = (d.getDay() + 6) % 7 // 0 = Monday … 6 = Sunday
  const monday = new Date(d)
  monday.setDate(d.getDate() - dow)
  const ymd = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`
  return `${ymd}${dow >= 3 ? 'b' : 'a'}`
}

const AGENDA_RESOURCE = '877ccf66-9106-4ae2-be51-95a9f6469e4c'
const API = 'https://opendata-ajuntament.barcelona.cat/data/api/action'
const FIELDS = ['register_id', 'name', 'institution_name', 'addresses_neighborhood_name', 'secondary_filters_name', 'start_date', 'end_date']

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** The agenda's rows for a date window: a small SQL query first, then the plain API as a fallback. */
export async function fetchAgendaRows(from: Date, to: Date, get: (url: string) => Promise<string>): Promise<Record<string, unknown>[]> {
  const sql =
    `SELECT ${FIELDS.map((f) => `"${f}"`).join(',')} FROM "${AGENDA_RESOURCE}" ` +
    `WHERE "start_date" <= '${iso(to)}T23:59:59' AND ("end_date" >= '${iso(from)}' OR "end_date" IS NULL) LIMIT 600`
  try {
    const rows = recordsOf(await get(`${API}/datastore_search_sql?sql=${encodeURIComponent(sql)}`))
    if (rows.length) return rows
  } catch {
    /* SQL can be switched off on the portal: fall back */
  }
  return recordsOf(await get(`${API}/datastore_search?resource_id=${AGENDA_RESOURCE}&limit=1500`))
}

function recordsOf(text: string): Record<string, unknown>[] {
  const data = JSON.parse(text) as { success?: boolean; result?: { records?: Record<string, unknown>[] } }
  return data?.success && Array.isArray(data.result?.records) ? data.result!.records! : []
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v))

/** "Fira de Santa Llúcia" → "fira-de-santa-llucia" (guia.barcelona.cat accepts any slug before the id). */
export const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'activitat'

/** A tiny seeded random, so the same half-week always shows the same plans. */
function seeded(seed: string) {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}

const DAY = 86400000

/**
 * Three calm plans from the agenda rows: happening between `from` and `from + 7 days`, past the calm and
 * politics filters, from different places and kinds; things that start this week before months-long ones.
 */
export function pickPlans(rows: Record<string, unknown>[], from: Date, key: string, lang: Lang): Plan[] {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime()
  const end = start + 7 * DAY
  const seen = new Set<string>()
  type Cand = Plan & { kind: string; score: number }
  const cands: Cand[] = []
  const rnd = seeded(key)
  for (const r of rows) {
    const title = str(r.name ?? r.nom)
    const id = str(r.register_id ?? r._id)
    const s = Date.parse(str(r.start_date))
    const e = r.end_date ? Date.parse(str(r.end_date)) : s
    if (!title || !id || Number.isNaN(s) || seen.has(id)) continue
    if (s >= end || (Number.isFinite(e) ? e : s) < start) continue
    if (title.length > 90 || politicalMatch(title, '') || scoreText(title, '', []).score >= threshold('balanced')) continue
    seen.add(id)
    const long = Number.isFinite(e) && e - s > 31 * DAY
    const place = str(r.institution_name) || str(r.addresses_neighborhood_name) || undefined
    cands.push({
      id,
      title,
      place,
      start: new Date(s).toISOString(),
      end: Number.isFinite(e) ? new Date(e).toISOString() : undefined,
      url: `https://guia.barcelona.cat/${lang}/detall/${slug(title)}_${id}.html`,
      kind: str(r.secondary_filters_name),
      score: (s >= start ? 2 : 0) + (long ? 0 : 1) + rnd(),
    })
  }
  cands.sort((a, b) => b.score - a.score)
  const out: Cand[] = []
  for (const c of cands) {
    if (out.length >= 3) break
    if (out.some((o) => (c.place && o.place === c.place) || (c.kind && o.kind === c.kind) || o.title === c.title)) continue
    out.push(c)
  }
  // Not enough variety? Fill up with what's left.
  for (const c of cands) {
    if (out.length >= 3) break
    if (!out.includes(c) && !out.some((o) => o.title === c.title)) out.push(c)
  }
  return out
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
    .map(({ id, title, place, start, end, url }) => ({ id, title, place, start, end, url }))
}

/** Fetches this half-week's plans for a city (only Barcelona has an agenda for now). */
export async function fetchPlans(city: string, lang: Lang, now = new Date(), get: (url: string) => Promise<string> = viaRelay): Promise<PlansCard | null> {
  if (city !== 'barcelona') return null
  const key = halfWeekKey(now)
  const rows = await fetchAgendaRows(now, new Date(now.getTime() + 7 * DAY), get)
  const plans = pickPlans(rows, now, key, lang)
  return plans.length ? { key, city, plans, at: now.getTime() } : null
}

/** Links out for more plans (no public feeds; just a quiet way to look further). */
export function moreLinks(lang: Lang): { id: 'concerts' | 'weekend' | 'fairs' | 'more'; url: string }[] {
  return [
    { id: 'concerts', url: 'https://www.songkick.com/metro-areas/28714-spain-barcelona' },
    {
      id: 'weekend',
      url: lang === 'ca' ? 'https://www.timeout.cat/barcelona/ca' : lang === 'en' ? 'https://www.timeout.com/barcelona/things-to-do' : 'https://www.timeout.es/barcelona/es/que-hacer/el-fin-de-semana-ideal',
    },
    { id: 'fairs', url: 'https://www.firabarcelona.com/' },
    { id: 'more', url: 'https://www.eventbrite.es/d/spain--barcelona/events/' },
  ]
}

/** Day label for a plan: "sáb 7", or "hasta el 14" for things already on, in the app's language. */
export function planWhen(p: Plan, lang: Lang, now = new Date()): { kind: 'day' | 'until' | 'week'; date: Date } {
  const s = new Date(p.start)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  if (s.getTime() >= today) return { kind: 'day', date: s }
  const e = p.end ? new Date(p.end) : null
  if (e && e.getTime() - today < 31 * DAY) return { kind: 'until', date: e }
  void lang
  return { kind: 'week', date: s }
}
