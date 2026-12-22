import { MIN_WORDS, readableWords } from './feed'
import { viaRelay } from './fetchers'
import { politicalMatch, scoreText, threshold } from './filters'
import { kvDelete, kvGet, kvKeys, kvSet } from './kv'
import type { PageArticle } from './readPage'
import type { FeedItem } from './types'

/**
 * v0.63 (Victor: "it's ok to take time to build the feed, but only a tweet long should not be shared here"): when a
 * source only sends a title or a teaser (Hacker News, many newsletters), the phone opens the article's own page
 * through the relay and keeps its main text (readPage.ts). What gives a full text comes in as a full article; the
 * rest stays too short and is hidden («Massa curt»). Each page is read once and the answer kept a few days.
 */
export const PAGES_PER_SOURCE = 4
export const PAGES_PER_DAY = 24
/** Pages opened at the same time (gentle with the relay and the phone). */
const AT_ONCE = 4
const KEEP_MS = 3 * 24 * 3600e3
/** Only teasers from the last few days are worth opening: older ones wouldn't make the day. */
const RECENT_MS = 4 * 24 * 3600e3
const KEY = 'page:'
const TEXT = new Set<FeedItem['type']>(['news', 'newsletter', 'tech'])

interface Saved {
  at: number
  article?: PageArticle
}

/** The teasers worth opening today: recent, calm, not seen, newest first, a few per source. */
export function teaserCandidates(items: FeedItem[], seen: Record<string, number>, now: number): FeedItem[] {
  const perSource = new Map<string, number>()
  const out: FeedItem[] = []
  const list = items
    .filter((i) => TEXT.has(i.type) && !i.library && !seen[i.id] && /^https?:\/\//.test(i.link) && now - i.date < RECENT_MS && readableWords(i) < MIN_WORDS)
    .sort((a, b) => b.date - a.date)
  for (const i of list) {
    if (out.length >= PAGES_PER_DAY) break
    const n = perSource.get(i.sourceId) ?? 0
    if (n >= PAGES_PER_SOURCE) continue
    if (politicalMatch(i.title, i.summary)) continue
    const s = scoreText(i.title, i.summary)
    if (s.blocked || s.score >= threshold('balanced')) continue
    perSource.set(i.sourceId, n + 1)
    out.push(i)
  }
  return out
}

async function readOne(item: FeedItem, now: number): Promise<PageArticle | undefined> {
  const saved = await kvGet<Saved>(KEY + item.id)
  if (saved && now - saved.at < KEEP_MS) return saved.article
  const html = await viaRelay(item.link)
  const { articleFromHtml } = await import('./readPage')
  const article = articleFromHtml(html, item.link) ?? undefined
  await kvSet(KEY + item.id, { at: now, article } satisfies Saved)
  return article
}

/** The day's items, with every teaser that has a readable page turned into its full article. */
export async function readTeasers(items: FeedItem[], opts: { seen: Record<string, number>; now: number; offline?: boolean }): Promise<FeedItem[]> {
  const { seen, now, offline } = opts
  const wanted = teaserCandidates(items, seen, now)
  const found = new Map<string, PageArticle>()
  let next = 0
  const worker = async () => {
    while (next < wanted.length) {
      const item = wanted[next++]
      try {
        const article = offline ? (await kvGet<Saved>(KEY + item.id))?.article : await readOne(item, now)
        if (article) found.set(item.id, article)
      } catch {
        /* the page didn't answer: try again on the next refresh */
      }
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, worker))
  void forgetOld(now)
  if (!found.size) return items
  return items.map((i) => {
    const a = found.get(i.id)
    return a ? { ...i, content: a.content, words: a.words, summary: a.summary, image: i.image ?? a.image } : i
  })
}

/** Pages read more than a few days ago leave (their stories have left the day by then). */
async function forgetOld(now: number) {
  try {
    for (const k of (await kvKeys()).filter((k) => k.startsWith(KEY))) {
      const s = await kvGet<Saved>(k)
      if (!s || now - s.at >= KEEP_MS) await kvDelete(k)
    }
  } catch {
    /* next time */
  }
}
