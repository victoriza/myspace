/**
 * v0.17 — share with the family, with no server and no accounts: a weekend plan or your whole setup travels
 * inside a link (`/unirse/plan/…`, `/unirse/setup/…`). Nothing is stored anywhere: the link goes from one phone to the
 * other inside the message, and analytics counts it only as /app.
 *
 * What arrives is checked field by field before it's used: only known settings, only http(s) links,
 * short texts, a capped number of items.
 */
import type { SavedItem, SavedPlan } from './cityplan'
import { SITE } from './share'
import { familyKey, isFamilyKey } from './familyKey'
import { SUGGESTED_SOURCES } from './sources'
import { cityById } from './sun'
import { CONTENT_TYPES, INTERESTS, type ContentType, type Lang, type Settings, type Source, type Topic } from './types'

/** The parts of the settings a setup link carries (never seen items, history or language). */
export const SETUP_KEYS = [
  'types', 'minutesPerDay', 'strictness', 'hidePolitics', 'skipShorts', 'blockWords', 'blockedChannels',
  'enabledSources', 'customSources', 'topicsOff', 'openHour', 'city', 'cityNews', 'cityTab', 'cityCompany',
  'cityWeather', 'citySky', 'sunCompanion',
] as const satisfies readonly (keyof Settings)[]

/** `homeKey` (v0.60.1): the family key, only when the phone that made the link has it. */
export type SharedSetup = Partial<Pick<Settings, (typeof SETUP_KEYS)[number]>> & { homeKey?: string }

export type Shared = { kind: 'plan'; plan: SavedPlan } | { kind: 'setup'; setup: SharedSetup }

/* ------------------------------------------------------------------ encoding */

const toB64url = (bytes: Uint8Array) => {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const fromB64url = (s: string) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream))
  return new Uint8Array(await out.arrayBuffer())
}

const canZip = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined'

/** "z…" = deflated (short links in WhatsApp), "j…" = plain, for phones without compression streams. */
export async function encodePayload(value: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(value))
  if (canZip()) {
    try {
      return 'z' + toB64url(await pipe(bytes, new CompressionStream('deflate-raw')))
    } catch {
      /* fall through to plain */
    }
  }
  return 'j' + toB64url(bytes)
}

/** Links longer than this are refused before decoding (a plan or a setup is a few hundred bytes). */
const MAX_CODE = 16_000

export async function decodePayload(code: string): Promise<unknown> {
  if (!code || code.length > MAX_CODE) return null
  try {
    const bytes = fromB64url(code.slice(1))
    const raw = code[0] === 'z' ? (canZip() ? await pipe(bytes, new DecompressionStream('deflate-raw')) : null) : code[0] === 'j' ? bytes : null
    if (!raw || raw.length > 200_000) return null
    return JSON.parse(new TextDecoder().decode(raw))
  } catch {
    return null
  }
}

/* ------------------------------------------------------------------ checks */

const str = (v: unknown, max = 200): string | undefined => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined)
const bool = (v: unknown): boolean | undefined => (typeof v === 'boolean' ? v : undefined)
export function safeUrl(v: unknown): string | undefined {
  const s = str(v, 600)
  if (!s) return undefined
  try {
    const u = new URL(s)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : undefined
  } catch {
    return undefined
  }
}
const KINDS: SavedItem['kind'][] = ['cine', 'musica', 'expo', 'feria', 'plan', 'comer', 'libro', 'escena']

/** A plan from a link, cleaned; null if there's nothing usable. */
export function cleanPlan(x: unknown): SavedPlan | null {
  if (!x || typeof x !== 'object') return null
  const o = x as { city?: unknown; items?: unknown }
  const city = str(o.city, 40)
  if (!city || !cityById(city) || !Array.isArray(o.items)) return null
  const items: SavedItem[] = []
  for (const raw of o.items.slice(0, 30)) {
    if (!raw || typeof raw !== 'object') continue
    const i = raw as Record<string, unknown>
    const id = str(i.id, 160)
    const title = str(i.title)
    const kind = KINDS.includes(i.kind as SavedItem['kind']) ? (i.kind as SavedItem['kind']) : undefined
    if (!id || !title || !kind) continue
    const day = typeof i.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(i.day) ? i.day : undefined
    const time = typeof i.time === 'string' && /^\d\d:\d\d$/.test(i.time) ? i.time : undefined
    items.push({ id, kind, title, place: str(i.place), placeId: str(i.placeId, 40), day, time, url: safeUrl(i.url) })
  }
  return items.length ? { city, items } : null
}

const KNOWN_IDS = new Set(SUGGESTED_SOURCES.map((s) => s.id))
const SOURCE_KINDS: Source['kind'][] = ['rss', 'youtube', 'wikipedia', 'hn']

function cleanSource(x: unknown): Source | null {
  if (!x || typeof x !== 'object') return null
  const s = x as Record<string, unknown>
  const id = str(s.id, 120)
  const name = str(s.name, 120)
  const type = CONTENT_TYPES.includes(s.type as ContentType) ? (s.type as ContentType) : undefined
  const kind = SOURCE_KINDS.includes(s.kind as Source['kind']) ? (s.kind as Source['kind']) : undefined
  const lang = (['es', 'en', 'ca'] as Lang[]).includes(s.lang as Lang) ? (s.lang as Lang) : 'en'
  if (!id || !name || !type || !kind || KNOWN_IDS.has(id)) return null
  const url = safeUrl(s.url)
  if (kind === 'rss' && !url) return null
  const channelId = typeof s.channelId === 'string' && /^UC[\w-]{10,40}$/.test(s.channelId) ? s.channelId : undefined
  const handle = typeof s.handle === 'string' && /^@[\w.-]{1,60}$/.test(s.handle) ? s.handle : undefined
  if (kind === 'youtube' && !channelId && !handle) return null
  const topic = INTERESTS.includes(s.topic as Topic) ? (s.topic as Topic) : undefined
  return { id, name, lang, type, kind, url, channelId, handle, site: safeUrl(s.site), topic, custom: true }
}

/** A setup from a link, cleaned: only the settings it may carry, each checked. */
export function cleanSetup(x: unknown): SharedSetup | null {
  if (!x || typeof x !== 'object') return null
  const o = x as Record<string, unknown>
  const out: SharedSetup = {}
  if (o.types && typeof o.types === 'object') {
    const t = o.types as Record<string, unknown>
    out.types = Object.fromEntries(CONTENT_TYPES.map((k) => [k, t[k] !== false])) as Record<ContentType, boolean>
  }
  if (o.minutesPerDay === 10 || o.minutesPerDay === 20 || o.minutesPerDay === 30) out.minutesPerDay = o.minutesPerDay
  if (o.strictness === 'relaxed' || o.strictness === 'balanced' || o.strictness === 'strict') out.strictness = o.strictness
  for (const k of ['hidePolitics', 'skipShorts', 'cityNews', 'cityTab', 'cityWeather', 'citySky', 'sunCompanion'] as const) {
    const b = bool(o[k])
    if (b !== undefined) out[k] = b
  }
  const words = (v: unknown) => (Array.isArray(v) ? v.map((w) => str(w, 60)).filter((w): w is string => !!w).slice(0, 100) : undefined)
  if (words(o.blockWords)) out.blockWords = words(o.blockWords)
  if (words(o.blockedChannels)) out.blockedChannels = words(o.blockedChannels)
  if (Array.isArray(o.topicsOff)) out.topicsOff = o.topicsOff.filter((t): t is Topic => INTERESTS.includes(t as Topic))
  if (Array.isArray(o.customSources)) out.customSources = o.customSources.slice(0, 60).map(cleanSource).filter((s): s is Source => !!s)
  if (Array.isArray(o.enabledSources)) {
    const custom = new Set((out.customSources ?? []).map((s) => s.id))
    out.enabledSources = o.enabledSources.filter((id): id is string => typeof id === 'string' && (KNOWN_IDS.has(id) || custom.has(id)))
  }
  if (typeof o.openHour === 'number' && Number.isInteger(o.openHour) && o.openHour >= 0 && o.openHour <= 23) out.openHour = o.openHour
  const city = str(o.city, 40)
  if (city && cityById(city)) out.city = city
  if (o.cityCompany === 'solo' || o.cityCompany === 'pair' || o.cityCompany === 'friends') out.cityCompany = o.cityCompany
  if (isFamilyKey(o.homeKey)) out.homeKey = o.homeKey
  return out.enabledSources?.length || out.city ? out : null
}

/** What your setup link carries (only the settings in SETUP_KEYS). */
export function setupOf(s: Settings): SharedSetup {
  const out: Record<string, unknown> = {}
  for (const k of SETUP_KEYS) if (s[k] !== undefined) out[k] = s[k]
  const home = familyKey()
  if (home) out.homeKey = home
  return out as SharedSetup
}

/** A plan without what other phones don't need to know. */
const planOf = (p: SavedPlan): SavedPlan => ({ city: p.city, items: p.items.map(({ id, kind, title, place, placeId, day, time, url }) => ({ id, kind, title, place, placeId, day, time, url })) })

/* ------------------------------------------------------------------ links */

export async function shareUrl(shared: Shared): Promise<string> {
  const code = await encodePayload(shared.kind === 'plan' ? planOf(shared.plan) : shared.setup)
  return `${SITE}/unirse/${shared.kind}/${code}`
}

/** Reads a `/unirse/<kind>/<code>` link. */
export async function readShared(kind: string | undefined, code: string | undefined): Promise<Shared | null> {
  if (!code) return null
  const value = await decodePayload(code)
  if (kind === 'plan') {
    const plan = cleanPlan(value)
    return plan ? { kind: 'plan', plan } : null
  }
  if (kind === 'setup') {
    const setup = cleanSetup(value)
    return setup ? { kind: 'setup', setup } : null
  }
  return null
}

/** Adds what arrived to the plan already on this phone (same city), without doubles. */
export function mergePlans(mine: SavedPlan | null, theirs: SavedPlan): SavedPlan {
  const base = mine && mine.city === theirs.city ? mine : { city: theirs.city, items: [] }
  const have = new Set(base.items.map((i) => i.id))
  return { ...base, items: [...base.items, ...theirs.items.filter((i) => !have.has(i.id))] }
}
