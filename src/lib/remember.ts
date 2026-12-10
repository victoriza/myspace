import { useCallback, useEffect, useRef, useState } from 'react'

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
const tabOf = (hash: string): Tab | null => {
  const first = hash.replace(/^#\/?/, '').split('/')[0]
  if (!first) return 'feed'
  if (first === 'city') return 'city'
  if (first === 'you') return 'you'
  return null
}

/** The page a tab was last on today ('#/city/cine'), or null. */
export const lastPage = (tab: Tab) => recall<string | null>(`page.${tab}`, null, (v) => typeof v === 'string' && tabOf(v) === tab)

/* -------------------------------------------------------------- scroll */

let locked = false
let unlockTimer: number | undefined
const currentHash = () => window.location.hash || '#/'

/** Called by the router on every screen change: remember the page, hold scroll saving until the screen restores. */
export function onScreenChange() {
  flushScroll() // the page you're leaving keeps where you were
  const hash = currentHash()
  const tab = tabOf(hash)
  if (tab) remember(`page.${tab}`, hash)
  locked = true
  window.clearTimeout(unlockTimer)
  unlockTimer = window.setTimeout(() => (locked = false), 2500)
}

let listening = false
/** Saves where each page is scrolled to (once, for the whole app). */
export function trackScroll() {
  if (listening || typeof window === 'undefined') return
  listening = true
  // v0.28.7: remember the place on every scroll (in memory, cheap) but write it to the phone's storage only once
  // you stop (⅓ s later), when you change screens or when the app goes to the background. Writing on every frame
  // made Android stutter.
  window.addEventListener(
    'scroll',
    () => {
      if (locked) return
      pending = { hash: currentHash(), y: Math.round(window.scrollY) }
      window.clearTimeout(saveTimer)
      saveTimer = window.setTimeout(flushScroll, 350)
    },
    { passive: true },
  )
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushScroll()
  })
  window.addEventListener('pagehide', flushScroll)
}

let pending: { hash: string; y: number } | null = null
let saveTimer: number | undefined
function flushScroll() {
  window.clearTimeout(saveTimer)
  if (!pending) return
  load().y[pending.hash] = pending.y
  pending = null
  save()
}

export const savedScroll = (hash = currentHash()) => load().y[hash] ?? 0
export function forgetScroll(hash: string) {
  delete load().y[hash]
  save()
}

/** Once the page's content is there, scroll back to where it was today (instantly), then save again. `page` = the route. */
export function useRestoreScroll(ready: boolean, page: string) {
  const doneFor = useRef<string | null>(null)
  useEffect(() => {
    if (!ready || doneFor.current === page) return
    doneFor.current = page
    const y = savedScroll()
    const f = window.requestAnimationFrame(() => {
      if (y > 0) window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior })
      window.setTimeout(() => (locked = false), 60)
    })
    return () => window.cancelAnimationFrame(f)
  }, [ready, page])
}

/**
 * Tapping a tab: another tab → back to the page you left it on (same day); the tab you're on → its first page,
 * at the top (a quick way to start that tab over).
 */
export function tabTarget(tab: Tab, active: boolean, root: string): string {
  if (active) {
    forgetScroll(root)
    if (tab === 'city') forget('page.city')
    return root
  }
  // v0.20.2: Tú always opens on its own page — it has settings, not a place to come back to (it used to reopen
  // "Tu feed", which felt like landing in Personalizar by mistake).
  if (tab === 'you') return root
  return lastPage(tab) ?? root
}
