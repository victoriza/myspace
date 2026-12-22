import { familyKey } from './familyKey'
import { kvDelete, kvGet, kvKeys, kvSet } from './kv'
import { cleanEntries, cleanIndex, fromEntry, type LibraryEntry } from './libraryFormat'
import type { FeedItem } from './types'

/**
 * The library on the phone (v0.62: in IndexedDB, as the parts that came from balco.app's `/api/library`). The index
 * says which parts make the library now; only the ones not yet on the phone are downloaded, and the ones that left
 * are deleted. Kept whole for quiet and offline days.
 */
const STATE = 'library:state'
const PART = 'library:part:'
/** Read again at most this often (the library is made at home, by hand, now and then). */
export const LIBRARY_EVERY = 12 * 3600e3

interface State {
  /** When the index was last read, ms. */
  at: number
  parts: string[]
}

export async function loadLibraryState(): Promise<State | undefined> {
  return kvGet<State>(STATE)
}

async function savedItems(state: State): Promise<FeedItem[]> {
  const parts = await Promise.all(state.parts.map((p) => kvGet<LibraryEntry[]>(PART + p)))
  return parts.flatMap((p) => p ?? []).map(fromEntry)
}

async function getJson(url: string, key: string): Promise<unknown> {
  const res = await fetch(url, { headers: { 'x-balco-key': key }, signal: AbortSignal.timeout(20_000) })
  if (!res.ok) throw new Error(String(res.status))
  return res.json()
}

/** The library's stories: read from balco.app when the saved one is old, else the saved one. Throws if there's none. */
export async function libraryItems(now = Date.now(), offline = false): Promise<{ items: FeedItem[]; fetched: boolean }> {
  // The old single-file copy (v0.60) lived in localStorage; its room is better left to the rest.
  try {
    localStorage.removeItem('sf.library.v1')
  } catch {
    /* nothing to free */
  }
  const saved = await loadLibraryState()
  if (saved && (offline || now - saved.at < LIBRARY_EVERY)) return { items: await savedItems(saved), fetched: false }
  if (offline) throw new Error('offline')
  const key = familyKey()
  if (!key) throw new Error('not family')
  try {
    const index = cleanIndex(await getJson('/api/library', key))
    const have = new Set((await kvKeys()).filter((k) => k.startsWith(PART)).map((k) => k.slice(PART.length)))
    for (const p of index.parts) {
      if (have.has(p.name)) continue
      const entries = cleanEntries(await getJson(`/api/library?part=${encodeURIComponent(p.name)}`, key))
      await kvSet(PART + p.name, entries)
    }
    const wanted = new Set(index.parts.map((p) => p.name))
    for (const name of have) if (!wanted.has(name)) await kvDelete(PART + name)
    const state: State = { at: now, parts: index.parts.map((p) => p.name) }
    await kvSet(STATE, state)
    return { items: await savedItems(state), fetched: true }
  } catch (e) {
    if (saved) return { items: await savedItems(saved), fetched: false }
    throw e
  }
}
