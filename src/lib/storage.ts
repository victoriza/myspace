import { defaultEnabledSources, NEWS_LANGS, SUGGESTED_SOURCES, V01_SOURCE_IDS } from './sources'
import type { HiddenItem } from './feed'
import type { CityWeek } from './cityweek'
import type { SavedPlan } from './cityplan'
import { DEFAULT_TOPICS_OFF, INTERESTS, V09_INTERESTS, type FeedItem, type Lang, type Settings, type Topic } from './types'

/** Small wrapper around localStorage that never throws (private mode, quota, etc.). */
const memory = new Map<string, string>()

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key) ?? memory.get(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  const raw = JSON.stringify(value)
  try {
    localStorage.setItem(key, raw)
  } catch {
    memory.set(key, raw)
  }
}

const K = {
  settings: 'sf.settings.v1',
  seen: 'sf.seen.v1',
  /** v0.64.1: library articles you've read, remembered for a year (they stay in the library that long). */
  seenLong: 'sf.seenlong.v1',
  today: 'sf.today.v1',
  cache: 'sf.cache.v1',
  channels: 'sf.channels.v1',
  durations: 'sf.durations.v1',
  lastVersion: 'sf.version.v1',
  closedDay: 'sf.closed.v1',
  plans: 'sf.plans.v1',
  cityWeek: 'sf.cityweek.v4',
  cityPlan: 'sf.cityplan.v2',
  sky: 'sf.sky.v1',
}

export function detectLang(): Lang {
  // Arrived on the English or Catalan landing page (/en/, /ca/): start in that language.
  const path = typeof location !== 'undefined' ? location.pathname : '/'
  if (path.startsWith('/en')) return 'en'
  if (path.startsWith('/ca')) return 'ca'
  const langs = typeof navigator !== 'undefined' ? navigator.languages || [navigator.language] : []
  for (const l of langs) {
    const code = (l || '').slice(0, 2).toLowerCase()
    if (code === 'ca') return 'ca'
    if (code === 'es') return 'es'
    if (code === 'en') return 'en'
  }
  return 'es'
}

/**
 * v0.48: the news languages someone new starts with, from the browser: any English → all three (English readers
 * usually read the rest too, and most sources are in English); otherwise the Spanish/Catalan ones it lists; none → Spanish.
 */
export function detectNewsLangs(): Lang[] {
  const path = typeof location !== 'undefined' ? location.pathname : '/'
  if (path.startsWith('/en')) return [...NEWS_LANGS]
  const langs = typeof navigator !== 'undefined' ? navigator.languages || [navigator.language] : []
  const codes = new Set(langs.map((l) => (l || '').slice(0, 2).toLowerCase()))
  if (path.startsWith('/ca')) codes.add('ca')
  if (codes.has('en')) return [...NEWS_LANGS]
  const on = NEWS_LANGS.filter((l) => codes.has(l))
  return on.length ? on : ['es']
}

export function defaultSettings(): Settings {
  const lang = detectLang()
  return {
    lang,
    newsLangs: detectNewsLangs(),
    onboarded: false,
    types: { news: true, video: true, newsletter: true, tech: false, picture: true },
    minutesPerDay: 20,
    strictness: 'balanced',
    hidePolitics: true,
    skipShorts: true,
    blockWords: ['drama', 'salseo', 'polémica', 'reaction'],
    blockedChannels: [],
    enabledSources: defaultEnabledSources(lang),
    customSources: [],
    topicsOff: [...DEFAULT_TOPICS_OFF],
    knownSources: SUGGESTED_SOURCES.map((s) => s.id),
    knownInterests: [...INTERESTS],
    openHour: 7,
  }
}

export function loadSettings(): Settings {
  const d = defaultSettings()
  const s = read<Partial<Settings> & { perDay?: unknown }>(K.settings, {})
  delete s.perDay // v0 used an item count; now it's minutes
  delete (s as { shortcuts?: unknown }).shortcuts // v0.5.1: Instagram/TikTok shortcuts removed
  const merged: Settings = { ...d, ...s, types: { ...d.types, ...(s.types || {}) } }
  // v0.66: Comer's starting point is kept per city; an older single value is simply dropped (the default comes back).
  if (merged.foodFrom && (typeof merged.foodFrom !== 'object' || Array.isArray(merged.foodFrom))) delete merged.foodFrom
  // New suggested sources that are on by default: switch them on once for existing users.
  if (s.enabledSources) {
    const known = new Set(s.knownSources ?? V01_SOURCE_IDS)
    const defaults = new Set(defaultEnabledSources(merged.lang))
    const added = SUGGESTED_SOURCES.filter((src) => !known.has(src.id) && defaults.has(src.id)).map((src) => src.id)
    merged.enabledSources = [...new Set([...s.enabledSources, ...added])]
    merged.knownSources = SUGGESTED_SOURCES.map((src) => src.id)
  }
  // v0.10: new interests. The ones that start off are switched off once; Nature and Space follow Science.
  if (s.enabledSources && !s.knownInterests) {
    const known = new Set<Topic>(V09_INTERESTS)
    const off = new Set<Topic>(s.topicsOff ?? ['games'])
    for (const interest of INTERESTS) {
      if (known.has(interest)) continue
      if (DEFAULT_TOPICS_OFF.includes(interest) || off.has('science')) off.add(interest)
    }
    merged.topicsOff = [...off]
    merged.knownInterests = [...INTERESTS]
  }
  // v0.48: people who already use Balcó keep news in all three languages.
  if (s.enabledSources && !s.newsLangs) merged.newsLangs = [...NEWS_LANGS]
  // v0.2: "Hide channel" became "Remove source" — hidden channels are now simply switched-off sources.
  if (merged.blockedChannels.length) {
    merged.enabledSources = merged.enabledSources.filter((id) => !merged.blockedChannels.includes(id))
    merged.blockedChannels = []
  }
  return merged
}
export const saveSettings = (s: Settings) => write(K.settings, s)

const MONTH = 30 * 24 * 60 * 60 * 1000
export function loadSeen(): Record<string, number> {
  const seen = read<Record<string, number>>(K.seen, {})
  const cutoff = Date.now() - MONTH
  for (const [id, t] of Object.entries(seen)) if (t < cutoff) delete seen[id]
  // Library articles stay up to a year: what you read of them is remembered as long, so nothing comes back.
  return { ...loadSeenLong(), ...seen }
}
const YEAR = 400 * 24 * 60 * 60 * 1000
function loadSeenLong(): Record<string, number> {
  const long = read<Record<string, number>>(K.seenLong, {})
  const cutoff = Date.now() - YEAR
  for (const [id, t] of Object.entries(long)) if (t < cutoff) delete long[id]
  return long
}
/** v0.64.1: remember a read library article for a year. */
export function rememberLong(id: string, at = Date.now()) {
  const long = loadSeenLong()
  long[id] = at
  write(K.seenLong, long)
}
export const saveSeen = (s: Record<string, number>) => write(K.seen, s)

export interface TodayFeed {
  day: string
  items: FeedItem[]
  /** What the calm/politics filters set aside today. */
  filtered?: HiddenItem[]
  /** v0.61: today's story from the library (its own place at the end of Avui; not part of the day's minutes). */
  story?: FeedItem
}
export const loadToday = () => read<TodayFeed | null>(K.today, null)
export const saveToday = (t: TodayFeed) => write(K.today, t)
export const clearToday = () => write(K.today, null)

export interface SourceCache {
  [sourceId: string]: { at: number; items: FeedItem[]; error?: boolean; /** Last time it answered fine. */ okAt?: number }
}
export const loadCache = () => read<SourceCache>(K.cache, {})
export function saveCache(c: SourceCache) {
  // Keep the cache small: drop content of old items.
  for (const entry of Object.values(c)) entry.items = entry.items.slice(0, 15)
  write(K.cache, c)
}

/** v0.15.1: the Feed's "Esta semana" plans card moved to the Ciudad tab; its saved card goes. */
export function dropOldPlansCard() {
  try {
    localStorage.removeItem(K.plans)
  } catch {
    memory.delete(K.plans)
  }
}

/**
 * Ciudad: the week's films, concerts and agenda, kept per city (v0.66), so going away and coming back finds each
 * city's week as it was. Only the last few cities are kept.
 */
const WEEKS_KEPT = 3
const byCity = <T,>(key: string) => {
  const all = read<Record<string, T>>(key, {})
  return all && typeof all === 'object' && !Array.isArray(all) ? all : {}
}
export const loadCityWeek = (city: string | undefined): CityWeek | null => (city ? (byCity<CityWeek>(K.cityWeek)[city] ?? null) : null)
export function saveCityWeek(w: CityWeek) {
  const all = { ...byCity<CityWeek>(K.cityWeek), [w.city]: w }
  const keep = Object.values(all).sort((a, b) => b.at - a.at).slice(0, WEEKS_KEPT)
  write(K.cityWeek, Object.fromEntries(keep.map((x) => [x.city, x])))
}
/** Ciudad: Tu plan, kept per city (v0.66): each city's saved plans stay when you go somewhere else. */
export const loadCityPlan = (city: string | undefined): SavedPlan | null => (city ? (byCity<SavedPlan>(K.cityPlan)[city] ?? null) : null)
export function saveCityPlan(p: SavedPlan | null, city = p?.city) {
  if (!city) return
  const all = byCity<SavedPlan>(K.cityPlan)
  if (p && p.items.length) all[city] = p
  else delete all[city]
  write(K.cityPlan, all)
}

export const loadChannelIds = () => read<Record<string, string>>(K.channels, {})
export const saveChannelIds = (c: Record<string, string>) => write(K.channels, c)


export function clearAll() {
  try {
    Object.values(K).forEach((k) => localStorage.removeItem(k))
  } catch {
    memory.clear()
  }
}

/** Video lengths in seconds, by YouTube video id (so each video's page is read only once). */
export const loadDurations = () => read<Record<string, number>>(K.durations, {})
export function saveDurations(d: Record<string, number>) {
  const entries = Object.entries(d)
  write(K.durations, Object.fromEntries(entries.slice(Math.max(0, entries.length - 300))))
}

/** Version whose "What's new" the person has already seen. */
export const loadLastVersion = () => read<string | null>(K.lastVersion, null)
/** The day the person tapped "Terminar por hoy" (the app opens on the Done screen for the rest of that day). */
export const loadClosedDay = () => read<string | null>(K.closedDay, null)
export const saveClosedDay = (day: string) => write(K.closedDay, day)
/** v0.20: "Seguir leyendo hoy" on Hecho por hoy reopens today's feed. */
export const clearClosedDay = () => write(K.closedDay, null)
export const saveLastVersion = (v: string) => write(K.lastVersion, v)

/** First run ever (nothing saved yet): there's nothing "new" to show, so start at the current version. */
export function startVersionTracking(current: string) {
  if (read<string | null>(K.lastVersion, null)) return
  if (read<unknown>(K.settings, null) === null) saveLastVersion(current)
}
