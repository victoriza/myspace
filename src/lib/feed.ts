import { isPastEvent } from './pastevent'
import { explain, politicalMatch, scoreText, threshold, type HiddenKind } from './filters'
import { anySource, inNewsLangs, interestOf, isLocalSource, sourceMeta } from './sources'
import type { FeedItem, Settings, Topic } from './types'

const DAY = 24 * 60 * 60 * 1000

/** Max age of an item to be considered, by type (positive sites publish less often). */
const MAX_AGE: Record<FeedItem['type'], number> = {
  news: 7 * DAY,
  newsletter: 14 * DAY,
  tech: 2 * DAY,
  video: 14 * DAY,
  // Some picture sources post weekly (ESO, Hubble): keep them a week so they still reach the feed.
  picture: 7 * DAY,
}
const PER_SOURCE_CAP = 3
const MAX_VIDEOS_PER_DAY = 2
/** Pictures are short (≈1 min) and calm: up to this many a day, reserved before the news (v0.14: 6)… */
export const MAX_PICTURES_PER_DAY = 6
/** …but only this many on a short (10-minute) day, so there's still something to read. */
export const MAX_PICTURES_SHORT_DAY = 3
/** Local sources (Personalizar → Tu ciudad): a little of what's near, not a local paper. */
export const LOCAL_PER_DAY = 3
/** Like pictures, videos get a reserved place: 1 a day, a 2nd when it still leaves time to read. */
export const RESERVED_VIDEOS = 2
const MAX_VIDEO_MINUTES = 20
const READING_LEFT_FOR_2ND_VIDEO = 5
/** No subject (science, planet, progress…) may take more than this share of the day's reading time… */
const TOPIC_SHARE = 0.4
/** …but always allow at least this many minutes of it. */
const TOPIC_MIN_MINUTES = 6

/** Topic of an item, from its source. Videos and pictures have their own caps, so they don't count. */
export function topicOf(item: FeedItem): Topic | undefined {
  if (item.type === 'video' || item.type === 'picture') return undefined
  return sourceMeta(item.sourceId)?.topic
}
/** Videos without a known length are assumed to take this long (YouTube RSS has no duration). */
export const DEFAULT_VIDEO_MINUTES = 10
const WORDS_PER_MINUTE = 220

/** Estimated minutes an item takes if you open it. */
export function estimateMinutes(item: FeedItem): number {
  switch (item.type) {
    case 'video':
      return item.minutes ?? DEFAULT_VIDEO_MINUTES
    case 'picture':
      return 1
    default: {
      // What you actually get to read here: the full article, or the feed's preview (v0.14 — previews used
      // to count as a flat 2 min, so a "20 min" day was over in 10). Half a minute at least.
      const words = readableWords(item)
      return Math.max(0.5, Math.round((words / WORDS_PER_MINUTE) * 2) / 2)
    }
  }
}

export interface FilterOutcome {
  kept: FeedItem[]
  hidden: { item: FeedItem; reason: 'type' | 'old' | 'seen' | 'politics' | 'calm' | 'short' | 'channel' | 'thin' | 'past'; kind?: HiddenKind; word?: string }[]
}

/**
 * Articles need at least this many words of text from their feed (the full article if the feed has it,
 * otherwise the full description, counted before the card summary is cut). Below that there's nothing to read here ("ut2004.dev" with no text).
 * Pictures and videos don't count words.
 */
export const MIN_WORDS = 50
/**
 * v0.63 (Victor: "only a tweet long should not be shared here"): below MIN_WORDS a story is hidden as too short
 * («Massa curt»). Before that, the phone opens the article's own page for teasers and link-only stories (teasers.ts):
 * those that give their full text come in as full articles.
 */
/** v0.58: at least this share of the day goes to full articles from the world, before pictures, videos and the city. */
export const READING_SHARE = 0.5
const TEXT_TYPES = new Set<FeedItem['type']>(['news', 'newsletter', 'tech'])
export function readableWords(item: Pick<FeedItem, 'content' | 'summary' | 'words'>): number {
  // The summary is stored cut to ~280 characters: count the full text the feed sent when we know it.
  if (item.words) return item.words
  const text = (item.content ? item.content.replace(/<[^>]+>/g, ' ') : item.summary || '').trim()
  return text ? text.split(/\s+/).length : 0
}

/** Steps 2 + 3: keep only new items, then apply the person's filters. */
export function filterItems(items: FeedItem[], settings: Settings, seen: Record<string, number>, now: number): FilterOutcome {
  const kept: FeedItem[] = []
  const hidden: FilterOutcome['hidden'] = []
  const seenIds = new Set<string>()
  const topicFor = sourceTopics(settings)
  const custom = new Map(settings.customSources.map((s) => [s.id, s]))
  for (const item of items) {
    if (seenIds.has(item.id)) continue
    seenIds.add(item.id)
    const topic = topicFor(item.sourceId)
    const src = sourceMeta(item.sourceId) ?? custom.get(item.sourceId) ?? (item.library ? anySource(item.sourceId) : undefined)
    if (!settings.types[item.type]) hidden.push({ item, reason: 'type' })
    // v0.48: news in a language the person turned off (pictures show in any).
    else if (item.type !== 'picture' && src && !inNewsLangs(src, settings)) hidden.push({ item, reason: 'type' })
    else if (topic && !isLocalSource(item.sourceId) && settings.topicsOff?.includes(interestOf(topic))) hidden.push({ item, reason: 'type' })
    else if (!item.library && now - item.date > MAX_AGE[item.type]) hidden.push({ item, reason: 'old' })
    else if (seen[item.id]) hidden.push({ item, reason: 'seen' })
    else if (item.type === 'video' && settings.skipShorts && item.isShort) hidden.push({ item, reason: 'short' })
    else if (settings.blockedChannels.includes(item.sourceId)) hidden.push({ item, reason: 'channel' })
    else if (TEXT_TYPES.has(item.type) && readableWords(item) < MIN_WORDS) hidden.push({ item, reason: 'thin', kind: 'thin' })
    // v0.26.1: an invitation to an event whose dates have all gone by.
    else if (TEXT_TYPES.has(item.type) && !item.library && isPastEvent(item, now)) hidden.push({ item, reason: 'past', kind: 'past' })
    // v0.64: library articles were filtered on the PC at the strictest level (calm and politics), so the phone only
    // checks the person's own blocked words for them.
    else if (item.library) {
      const own = settings.blockWords.length ? scoreText(item.title, item.summary, settings.blockWords) : null
      if (own?.blocked) hidden.push({ item, reason: 'calm', ...explain(own.reasons) })
      else kept.push(item)
    }
    else {
      const politics = settings.hidePolitics ? politicalMatch(item.title, item.summary) : null
      if (politics) {
        hidden.push({ item, reason: 'politics', kind: 'politics', word: politics })
        continue
      }
      const score = scoreText(item.title, item.summary, settings.blockWords)
      if (score.blocked || score.score >= threshold(settings.strictness)) hidden.push({ item, reason: 'calm', ...explain(score.reasons) })
      else kept.push(item)
    }
  }
  return { kept, hidden }
}

/**
 * Step 4: fill the daily time budget — reserve MIN_PICTURES_PER_DAY pictures and 1–2 videos, then newest first,
 * at most PER_SOURCE_CAP per source, no topic over TOPIC_SHARE of the time,
 * at most MAX_VIDEOS_PER_DAY videos, no video over 20 min. Items that don't fit are skipped
 * so a shorter one can still use the remaining time.
 */
export function pickDaily(
  items: FeedItem[],
  budgetMinutes: number,
  getTopic: (i: FeedItem) => Topic | undefined = topicOf,
  isLocal: (i: FeedItem) => boolean = (i) => isLocalSource(i.sourceId),
  /** v0.34.2: items already in today's feed — they count against the budget and every cap, and stay as they are;
   *  only new items are returned. */
  already: FeedItem[] = [],
): FeedItem[] {
  const topicCap = Math.max(TOPIC_MIN_MINUTES, Math.round(budgetMinutes * TOPIC_SHARE))
  const perTopic = new Map<Topic, number>()
  const inDay = new Set(already.map((i) => i.id))
  // v0.60: what's new first; the library only fills the time that's left.
  const sorted = [...items].filter((i) => !inDay.has(i.id)).sort((a, b) => Number(!!a.library) - Number(!!b.library) || b.date - a.date)
  const perSource = new Map<string, number>()
  const picked: FeedItem[] = []
  let used = 0
  let videos = 0
  let local = 0
  const channelsUsed = new Set<string>()
  for (const item of already) {
    const mins = estimateMinutes(item)
    used += mins
    perSource.set(item.sourceId, (perSource.get(item.sourceId) || 0) + 1)
    const topic = getTopic(item)
    if (topic) perTopic.set(topic, (perTopic.get(topic) || 0) + mins)
    if (item.type === 'video') {
      videos++
      channelsUsed.add(item.sourceId)
    }
    if (isLocal(item)) local++
  }
  // v0.58: full articles from the world first, up to half the day (the last may run longer, within the day). Before,
  // pictures, a video and the newest Barcelona stories could take the whole day and leave no article.
  const isReading = (i: FeedItem) => TEXT_TYPES.has(i.type) && !isLocal(i) && readableWords(i) >= MIN_WORDS
  let read = already.filter(isReading).reduce((sum, i) => sum + estimateMinutes(i), 0)
  for (const item of sorted) {
    if (read >= budgetMinutes * READING_SHARE) break
    if (!isReading(item)) continue
    const n = perSource.get(item.sourceId) || 0
    if (n >= PER_SOURCE_CAP) continue
    const mins = estimateMinutes(item)
    if (used + mins > budgetMinutes) continue
    const topic = getTopic(item)
    if (topic && (perTopic.get(topic) || 0) + mins > topicCap) continue
    if (topic) perTopic.set(topic, (perTopic.get(topic) || 0) + mins)
    perSource.set(item.sourceId, n + 1)
    picked.push(item)
    used += mins
    read += mins
  }
  const pictureCount = () => already.filter((i) => i.type === 'picture').length + picked.filter((i) => i.type === 'picture').length
  // Reserve pictures first (newest, one per source before repeating a source) so newer news can't push them out.
  const maxPictures = budgetMinutes <= 10 ? MAX_PICTURES_SHORT_DAY : MAX_PICTURES_PER_DAY
  const pictures = sorted.filter((i) => i.type === 'picture')
  const firstPerSource = pictures.filter((p, i) => pictures.findIndex((q) => q.sourceId === p.sourceId) === i)
  const reserve = [...firstPerSource, ...pictures.filter((p) => !firstPerSource.includes(p))]
  for (const item of reserve) {
    if (pictureCount() >= maxPictures) break
    const mins = estimateMinutes(item)
    if (used + mins > budgetMinutes) break
    perSource.set(item.sourceId, (perSource.get(item.sourceId) || 0) + 1)
    picked.push(item)
    used += mins
  }
  // Then videos (they're days older than the news, so newest-first would never reach them):
  // newest first, one per channel, each must fit; the 2nd only if ≥5 min stay for reading.
  for (const item of sorted) {
    if (videos >= RESERVED_VIDEOS) break
    if (item.type !== 'video' || channelsUsed.has(item.sourceId)) continue
    const mins = estimateMinutes(item)
    if (mins > MAX_VIDEO_MINUTES) continue
    const limit = videos === 0 ? budgetMinutes : budgetMinutes - READING_LEFT_FOR_2ND_VIDEO
    if (used + mins > limit) continue
    channelsUsed.add(item.sourceId)
    perSource.set(item.sourceId, (perSource.get(item.sourceId) || 0) + 1)
    picked.push(item)
    used += mins
    videos++
  }
  for (const item of sorted) {
    if (picked.includes(item)) continue
    // Pictures only come in through the reserve above (so there are never more than maxPictures).
    if (item.type === 'picture') continue
    const n = perSource.get(item.sourceId) || 0
    if (n >= PER_SOURCE_CAP) continue
    const near = isLocal(item)
    if (near && local >= LOCAL_PER_DAY) continue
    const mins = estimateMinutes(item)
    if (item.type === 'video' && (videos >= MAX_VIDEOS_PER_DAY || mins > MAX_VIDEO_MINUTES)) continue
    if (used + mins > budgetMinutes) continue
    const topic = getTopic(item)
    if (topic && (perTopic.get(topic) || 0) + mins > topicCap) continue
    if (topic) perTopic.set(topic, (perTopic.get(topic) || 0) + mins)
    perSource.set(item.sourceId, n + 1)
    picked.push(item)
    used += mins
    if (near) local++
    if (item.type === 'video') videos++
    if (used >= budgetMinutes) break
  }
  return picked
}

/** Total estimated minutes of a list of items (whole minutes, for the status line). */
export function totalMinutes(items: FeedItem[], extra = 0): number {
  return Math.round(items.reduce((sum, i) => sum + estimateMinutes(i), extra))
}

/**
 * Step 5: newest first, but never two videos or two pictures in a row (and no two items of the same source
 * in a row when avoidable). Pictures are spread through the day rather than bunched at the top.
 */
export function orderMixed(items: FeedItem[]): FeedItem[] {
  const pool = [...items].sort((a, b) => b.date - a.date)
  const out: FeedItem[] = []
  const media = (a: FeedItem, b: FeedItem) => (a.type === 'video' && b.type === 'video') || (a.type === 'picture' && b.type === 'picture')
  // Roughly one picture every `gap` cards, so 6 pictures don't all land in the first screens.
  const pics = items.filter((i) => i.type === 'picture').length
  const gap = pics ? Math.max(2, Math.floor(items.length / pics)) : 0
  let sincePicture = gap
  while (pool.length) {
    const prev = out[out.length - 1]
    const pictureDue = gap > 0 && sincePicture >= gap
    const ok = (it: FeedItem) => !prev || (!media(it, prev) && it.sourceId !== prev.sourceId)
    let idx = pool.findIndex((it) => ok(it) && (pictureDue ? it.type === 'picture' : it.type !== 'picture'))
    if (idx < 0) idx = pool.findIndex(ok)
    if (idx < 0) idx = pool.findIndex((it) => !prev || !media(it, prev))
    if (idx < 0) idx = 0
    const next = pool.splice(idx, 1)[0]
    sincePicture = next.type === 'picture' ? 0 : sincePicture + 1
    out.push(next)
  }
  return out
}

/** An item the calm or politics filter set aside today (shown in Filters → "Hidden today"). */
export interface HiddenItem {
  item: FeedItem
  kind: HiddenKind
  word?: string
}
const MAX_HIDDEN_LISTED = 200

/** Topic of any source: suggested ones, or the topic the person picked for their own. */
export function sourceTopics(settings: Pick<Settings, 'customSources'>): (sourceId: string) => Topic | undefined {
  const custom = new Map(settings.customSources.map((s) => [s.id, s.topic]))
  return (id) => sourceMeta(id)?.topic ?? custom.get(id) ?? anySource(id)?.topic
}

/** The whole pipeline: filter → pick → order. */
/**
 * Today's feed. With `keep` (v0.34.2, pulling the Feed down later in the day) the day's list stays exactly as it is
 * and only the part of the time budget it doesn't use yet is filled, added at the end — so once you've read the day,
 * a refresh brings nothing new until tomorrow.
 */
export function buildDailyFeed(all: FeedItem[], settings: Settings, seen: Record<string, number>, now: number, keep?: FeedItem[]) {
  const { kept, hidden } = filterItems(all, settings, seen, now)
  const topicFor = sourceTopics(settings)
  const getTopic = (i: FeedItem) => (i.type === 'video' || i.type === 'picture' ? undefined : topicFor(i.sourceId))
  // Local items have their own cap (LOCAL_PER_DAY).
  const picked = keep
    ? [...keep, ...afterLast(keep, orderMixed(pickDaily(kept, settings.minutesPerDay, getTopic, undefined, keep)))]
    : orderMixed(pickDaily(kept, settings.minutesPerDay, getTopic))
  const filtered: HiddenItem[] = hidden
    .filter((h) => h.kind)
    .sort((a, b) => b.item.date - a.item.date)
    .slice(0, MAX_HIDDEN_LISTED)
    .map((h) => ({ item: h.item, kind: h.kind!, word: h.word }))
  return { items: picked, hidden, filtered }
}

/** New items joining the end of the day: never a video after a video or a picture after a picture at the seam. */
function afterLast(keep: FeedItem[], extra: FeedItem[]): FeedItem[] {
  const last = keep[keep.length - 1]
  if (!last || !extra.length || (last.type !== 'video' && last.type !== 'picture') || extra[0].type !== last.type) return extra
  const i = extra.findIndex((e) => e.type !== last.type)
  return i < 0 ? extra : [extra[i], ...extra.slice(0, i), ...extra.slice(i + 1)]
}

/** "Day" key: the feed day starts at settings.openHour local time. */
export function dayKey(now: number, openHour: number): string {
  const d = new Date(now - openHour * 60 * 60 * 1000)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * The item "Next" leads to: the next unseen item after the current one in feed order,
 * wrapping around to earlier unseen items. Null when everything else is seen (→ Done).
 */
export function nextItem(items: FeedItem[], currentId: string, seen: Record<string, number>): FeedItem | null {
  const i = items.findIndex((it) => it.id === currentId)
  const after = items.slice(i + 1).find((it) => !seen[it.id] && it.id !== currentId)
  if (after) return after
  return items.slice(0, Math.max(i, 0)).find((it) => !seen[it.id] && it.id !== currentId) ?? null
}

/**
 * v0.54 — the day's list as the page shows it: one picture to open with, then a few groups. The order is the page's own,
 * so «Siguiente» and the headlines follow what you see.
 */
export type FeedGroupId = 'good' | 'far' | 'near' | 'watch' | 'pictures'
export interface FrontPage {
  hero: FeedItem | null
  groups: { id: FeedGroupId; items: FeedItem[] }[]
}
export function frontPage(items: FeedItem[]): FrontPage {
  const hero = items.find((i) => i.type === 'picture') ?? null
  const groupOf = (i: FeedItem): FeedGroupId => {
    if (i.type === 'picture') return 'pictures'
    if (i.type === 'video') return 'watch'
    const s = sourceMeta(i.sourceId)
    return s?.city ? 'near' : s?.angle ? 'good' : 'far'
  }
  const order: FeedGroupId[] = ['good', 'far', 'near', 'watch', 'pictures']
  const rest = items.filter((i) => i !== hero)
  return { hero, groups: order.map((id) => ({ id, items: rest.filter((i) => groupOf(i) === id) })).filter((g) => g.items.length) }
}
export const pageOrder = (items: FeedItem[]): FeedItem[] => {
  const { hero, groups } = frontPage(items)
  return [...(hero ? [hero] : []), ...groups.flatMap((g) => g.items)]
}
