import { useCallback, useState } from 'react'

/**
 * v0.20 — "same experience when you come back": each tab keeps its chips, its last page and where you were
 * scrolled, until the end of the day. Saved only on the phone (`sf.ui.v1`); a new day starts clean.
 */
const KEY = 'sf.ui.v1'
type Saved = { day: string; v: Record<string, unknown>; y: Record<string, number> }

/** Local calendar day, YYYY-MM-DD. */
export const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

let cache: Saved | null = null
function load(): Saved {
  const day = localDay()
  if (cache && cache.day === day) return cache
  let s: Saved | null = null
  try {
    s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null
  } catch {
    s = null
  }
  cache = s && s.day === day && s.v && s.y ? s : { day, v: {}, y: {} }
  return cache
}
function save() {
  try {
    if (cache) localStorage.setItem(KEY, JSON.stringify(cache))
  } catch {
    /* private mode: kept in memory for this visit */
  }
}

export function recall<T>(key: string, fallback: T, valid?: (v: unknown) => boolean): T {
  const v = load().v[key]
  return v === undefined || (valid && !valid(v)) ? fallback : (v as T)
}
export function remember(key: string, value: unknown) {
  load().v[key] = value
  save()
}
export function forget(key: string) {
  delete load().v[key]
  save()
}

/** useState that lasts until the end of the day. `valid` drops a saved value that no longer makes sense. */
export function useDayState<T>(key: string, initial: T, valid?: (v: unknown) => boolean): [T, (v: T | ((p: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => recall(key, initial, valid))
  const set = useCallback(
    (v: T | ((p: T) => T)) =>
      setValue((prev) => {
        const next = typeof v === 'function' ? (v as (p: T) => T)(prev) : v
        remember(key, next)
        return next
      }),
    [key],
  )
  return [value, set]
}

/* ---------------------------------------------------------------- tabs */

export type Tab = 'feed' | 'city' | 'you'
const YOU_PAGES = ['you', 'customize', 'more', 'filters', 'sources', 'add', 'about', 'rules', 'changelog']
/** The tab a route belongs to (Tú's settings and "about" pages live in Tú); null for full pages (Why, Done, Join…). */
export function tabOf(route: string[]): Tab | null {
  const first = route[0] ?? ''
  if (!first || first === 'feed' || first === 'sky') return 'feed'
  if (first === 'city') return 'city'
  if (YOU_PAGES.includes(first)) return 'you'
  return null
}
export const tabOfHash = (hash: string): Tab | null => tabOf(hash.replace(/^#\/?/, '').split('/').filter(Boolean))

/** The page a tab was last on today ('#/city/cine'), or null. */
export const lastPage = (tab: Tab) => recall<string | null>(`page.${tab}`, null, (v) => typeof v === 'string' && tabOfHash(v) === tab)

/* -------------------------------------------------------------- scroll */

/**
 * v0.33 — where each page was scrolled, for the day. Tabs stay alive and each scrolls on its own (Pane), so this is
 * only read when a page comes back within its tab, or when the app opens again later the same day.
 */
export const savedScroll = (key: string) => load().y[key] ?? 0
export function saveScroll(key: string, y: number) {
  const v = Math.round(y)
  if (v > 0) load().y[key] = v
  else delete load().y[key]
  save()
}
