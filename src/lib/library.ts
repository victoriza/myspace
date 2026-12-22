import { readableWords, MIN_WORDS } from './feed'
import { politicalMatch, scoreText, threshold } from './filters'
import type { FeedItem, Source, Topic } from './types'

/**
 * The library (see project doc `proposal-library.md`): lasting articles prepared on Victor's PC, kept in the private
 * repository `victoriza/myspace-library` as `library.json`, for the app to fill quiet days and read offline.
 * This file holds what the script and (later) the app share: the format and the choosing.
 */
export interface Library {
  version: 1
  /** When this file was made, ms. */
  builtAt: number
  items: FeedItem[]
}

/** Topics that age well. Tech and games are left out (they date fast); society keeps only a month. */
export const LASTING: Partial<Record<Topic, number>> = {
  science: 120, space: 120, nature: 120, planet: 120, places: 120, history: 120, culture: 120, art: 120, mind: 120,
  solutions: 90, progress: 90, society: 30, music: 60,
}
export const LIBRARY_MAX = 200
export const PER_SOURCE = 20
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
  return !s.blocked && s.score < threshold('balanced')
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
    const days = LASTING[topicOf(i.sourceId) as Topic]
    return days !== undefined && now - i.date < days * DAY
  })
  alive.sort((a, b) => b.date - a.date)
  const perSource = new Map<string, number>()
  const out: FeedItem[] = []
  for (const i of alive) {
    const n = perSource.get(i.sourceId) ?? 0
    if (n >= PER_SOURCE) continue
    perSource.set(i.sourceId, n + 1)
    out.push(i)
    if (out.length >= LIBRARY_MAX) break
  }
  return out
}
