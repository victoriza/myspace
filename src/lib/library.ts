import { readableWords, MIN_WORDS } from './feed'
import { politicalMatch, scoreText, threshold } from './filters'
import { anySource } from './sources'
import type { FeedItem, Source, Topic } from './types'

/**
 * The library (see project doc `proposal-library.md`): lasting articles prepared on Victor's PC, kept in the private
 * repository `victoriza/myspace-library`, for the app to fill quiet days and read offline. This file holds the
 * choosing; the format (v0.62: an index and parts) is in libraryFormat.ts.
 */

/** Topics that age well. Tech and games are left out (they date fast); society keeps only a month. */
export const LASTING: Partial<Record<Topic, number>> = {
  // v0.64.1 (Victor): lasting things last — a year for what doesn't date, less for what does.
  science: 365, space: 365, nature: 365, planet: 365, places: 365, history: 365, culture: 365, art: 365, mind: 365,
  solutions: 180, progress: 180, society: 60, music: 120,
}
export const LIBRARY_MAX = 600
export const PER_SOURCE = 40
/** v0.61: Wikipedia's best articles and the stories have no topic: how long they stay, and how many per language. */
export const LIBRARY_ONLY_DAYS: Partial<Record<Source['kind'], number>> = { wikibest: 730, story: 3650 }
export const PER_LIBRARY_ONLY = 30
/** Longer texts are cut at a paragraph near here (the reader links to the original). */
export const MAX_CONTENT = 40_000
const DAY = 24 * 3600e3

export const librarySources = (all: Source[]) =>
  all.filter((s) => s.kind === 'rss' && (s.type === 'news' || s.type === 'newsletter') && !s.city && s.topic && LASTING[s.topic] !== undefined)

/** Full articles only (≥ MIN_WORDS), calm and not political. */
export function worthKeeping(item: FeedItem): boolean {
  if (readableWords(item) < MIN_WORDS) return false
  if (politicalMatch(item.title, item.summary)) return false
  const s = scoreText(item.title, item.summary)
  // v0.64: the strictest level, so the phone needn't run these filters again on library articles.
  return !s.blocked && s.score < threshold('strict')
}

function trim(item: FeedItem): FeedItem {
  if (!item.content || item.content.length <= MAX_CONTENT) return item
  const cut = item.content.lastIndexOf('</p>', MAX_CONTENT)
  return { ...item, content: item.content.slice(0, cut > 0 ? cut + 4 : MAX_CONTENT) }
}

/** New articles join the old ones: no repeats, each topic kept as long as it ages well, newest first, capped. */
export function mergeLibrary(old: FeedItem[], fresh: FeedItem[], topicOf: (sourceId: string) => Topic | undefined, now: number): FeedItem[] {
  const byId = new Map<string, FeedItem>()
  for (const i of [...fresh, ...old]) if (!byId.has(i.id)) byId.set(i.id, trim(i))
  const alive = [...byId.values()].filter((i) => {
    const days = LASTING[topicOf(i.sourceId) as Topic] ?? LIBRARY_ONLY_DAYS[anySource(i.sourceId)?.kind as Source['kind']]
    return days !== undefined && now - i.date < days * DAY
  })
  alive.sort((a, b) => b.date - a.date)
  const perSource = new Map<string, number>()
  const out: FeedItem[] = []
  let articles = 0
  for (const i of alive) {
    const n = perSource.get(i.sourceId) ?? 0
    if (n >= (anySource(i.sourceId)?.libraryOnly ? PER_LIBRARY_ONLY : PER_SOURCE)) continue
    // v0.61: the stories sit outside the overall cap (they'd be pushed out by newer articles).
    if (!i.story) {
      if (articles >= LIBRARY_MAX) continue
      articles++
    }
    perSource.set(i.sourceId, n + 1)
    out.push(i)
  }
  return out
}

/**
 * v0.61: the story for a day, among those the person can read (their languages) and hasn't opened before today:
 * a steady pick for the whole day (the same story all day, another tomorrow). When all are read, they come round again.
 */
export function storyOfDay(stories: FeedItem[], day: string, seenBefore: Record<string, number>): FeedItem | undefined {
  if (!stories.length) return undefined
  const unread = stories.filter((s) => !seenBefore[s.id])
  const pool = (unread.length ? unread : stories).slice().sort((a, b) => a.id.localeCompare(b.id))
  let h = 0
  for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return pool[h % pool.length]
}

/** v0.64: the library is looked at in this many slices, one a day, so a big library costs the phone little each day. */
export const LIBRARY_SLICES = 4
/** …only once it's this big: a small library is looked at whole. */
export const SLICE_FROM = 150

/**
 * Today's slice of the library: each entry belongs to one slice (by its id), and the slices take turns by the date —
 * over LIBRARY_SLICES days every entry has its turn, and the same newest ones don't always come first.
 * Stories aren't sliced (one is picked for the day on its own).
 */
export function librarySlice(items: FeedItem[], day: string, slices = LIBRARY_SLICES): FeedItem[] {
  if (items.filter((i) => !i.story).length <= SLICE_FROM) return items
  const turn = Math.floor(Date.parse(day + 'T12:00:00Z') / 86400e3) % slices
  return items.filter((i) => i.story || hashOf(i.id) % slices === turn)
}

function hashOf(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0
  return h
}
