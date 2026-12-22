import { familyKey } from './familyKey'
import type { FeedItem } from './types'

/**
 * v0.60 — the library on the phone: the last copy that came from balco.app (`/api/library`), whole, so a quiet or
 * offline day can still be filled. Kept apart from the sources' cache (which keeps only 15 items each).
 */
const KEY = 'sf.library.v1'
/** Read again at most this often (the library is made once a day at home). */
export const LIBRARY_EVERY = 12 * 3600e3

interface Stored {
  at: number
  items: FeedItem[]
}

export function loadLibrary(): Stored | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null') as Stored | null
    return s && Array.isArray(s.items) ? s : null
  } catch {
    return null
  }
}

function saveLibrary(s: Stored) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* full storage: this visit still has it */
  }
}

/** Only well-formed stories, marked as coming from the library. */
export function cleanLibrary(raw: unknown): FeedItem[] {
  const items = (raw as { items?: unknown })?.items
  if (!Array.isArray(items)) throw new Error('not a library')
  return items
    .filter((i): i is FeedItem => !!i && typeof i.id === 'string' && typeof i.title === 'string' && typeof i.link === 'string' && /^https?:\/\//.test(i.link) && typeof i.date === 'number' && typeof i.sourceId === 'string')
    .map((i) => ({ ...i, type: 'news' as const, library: true }))
}

/** The library's stories: read from balco.app when the saved one is old, else the saved one. Throws if there's none. */
export async function libraryItems(now = Date.now(), offline = false): Promise<{ items: FeedItem[]; fetched: boolean }> {
  const saved = loadLibrary()
  if (saved && (offline || now - saved.at < LIBRARY_EVERY)) return { items: saved.items, fetched: false }
  if (offline) throw new Error('offline')
  const key = familyKey()
  if (!key) throw new Error('not family')
  try {
    const res = await fetch('/api/library', { headers: { 'x-balco-key': key }, signal: AbortSignal.timeout(20_000) })
    if (!res.ok) throw new Error(String(res.status))
    const items = cleanLibrary(await res.json())
    saveLibrary({ at: now, items })
    return { items, fetched: true }
  } catch (e) {
    if (saved) return { items: saved.items, fetched: false }
    throw e
  }
}
