import { useSyncExternalStore } from 'react'
import type { FeedItem } from './types'

/**
 * v0.59 — «Para más tarde»: a story from Hoy saved on the phone, whole (text and picture), so it outlives the day it
 * came in, works offline and the voice can read it. It stays until it's unsaved; once opened it leaves by itself after
 * `READ_KEEP_DAYS`. Never more than `LATER_MAX`. Not part of the day's minutes.
 */
export interface Later {
  item: FeedItem
  savedAt: number
  readAt?: number
}

const KEY = 'sf.later.v1'
export const LATER_MAX = 30
export const READ_KEEP_DAYS = 7
const DAY = 24 * 3600e3

const listeners = new Set<() => void>()
let cache: Later[] | null = null

/** Read ones leave a week after they were opened; the oldest go first past the limit. */
export function prune(list: Later[], now = Date.now()): Later[] {
  const kept = list.filter((l) => !l.readAt || now - l.readAt < READ_KEEP_DAYS * DAY)
  return kept.length > LATER_MAX ? [...kept].sort((a, b) => b.savedAt - a.savedAt).slice(0, LATER_MAX) : kept
}

function read(): Later[] {
  if (cache) return cache
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]') as Later[]
    cache = prune(Array.isArray(raw) ? raw.filter((l) => l?.item?.id) : [])
  } catch {
    cache = []
  }
  return cache
}

function write(next: Later[], now = Date.now()) {
  cache = prune(next, now)
  try {
    localStorage.setItem(KEY, JSON.stringify(cache))
  } catch {
    /* storage can be full or unavailable: it stays for this visit */
  }
  listeners.forEach((f) => f())
}

export const laterList = (): Later[] => read()
export const laterItem = (id: string): FeedItem | undefined => read().find((l) => l.item.id === id)?.item
export const isLater = (id: string) => read().some((l) => l.item.id === id)

/** Saves it (newest first), or takes it off if it was saved. Returns whether it's saved now. */
export function toggleLater(item: FeedItem, now = Date.now()): boolean {
  const list = read()
  if (list.some((l) => l.item.id === item.id)) {
    write(list.filter((l) => l.item.id !== item.id), now)
    return false
  }
  write([{ item, savedAt: now }, ...list], now)
  return true
}

/** Opened: it will leave by itself a week from now. */
export function markLaterRead(id: string, now = Date.now()) {
  const list = read()
  const l = list.find((x) => x.item.id === id)
  if (!l || l.readAt) return
  write(list.map((x) => (x === l ? { ...x, readAt: now } : x)), now)
}

const subscribe = (f: () => void) => {
  listeners.add(f)
  return () => listeners.delete(f)
}
export const useLater = (): Later[] => useSyncExternalStore(subscribe, read, read)

/** For tests. */
export function resetLaterCache() {
  cache = null
}
