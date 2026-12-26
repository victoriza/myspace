import type { FeedItem, Lang } from './types'

/**
 * v0.62 — the library's format (version 2), shared by the script on the PC (library/build.ts) and the phone
 * (libraryStore.ts). In the private repository `victoriza/myspace-library`:
 *
 *   index.json              what's there: the list of parts, small
 *   parts/<kind>-<hash>.json  the entries, in pieces of about PART_BYTES
 *
 * A part's name is the hash of what's in it, so it never changes once written: the phone downloads only the parts it
 * hasn't got, and every answer stays well under Vercel's 4.5 MB.
 */
export const LIBRARY_VERSION = 2
/** Each part is cut near here (a few hundred KB: quick to download, far under the server's limit). */
export const PART_BYTES = 400_000

export type EntryKind = 'article' | 'wiki' | 'story'

export interface LibraryEntry {
  id: string
  kind: EntryKind
  /** The source it comes from (its own: an article from Aeon says Aeon). */
  sourceId: string
  /** What the row says: the source, or a story's author. */
  sourceName: string
  lang: Lang
  title: string
  link: string
  /** When the source published it, ms (articles; Wikipedia and stories have none). */
  published?: number
  /** When it entered the library, ms: decides how long Wikipedia and stories stay, and their month among the parts. */
  addedAt: number
  summary: string
  content: string
  words: number
  image?: string
  author?: string
  /** Where it comes from and its licence, shown under the text (Wikipedia's CC BY-SA). */
  credit?: string
}

export interface PartRef {
  name: string
  kind: 'items' | 'stories'
  count: number
  bytes: number
}

export interface LibraryIndex {
  version: typeof LIBRARY_VERSION
  builtAt: number
  parts: PartRef[]
}

export interface LibraryPart {
  version: typeof LIBRARY_VERSION
  entries: LibraryEntry[]
}

export const PART_NAME = /^(items|stories)-[a-f0-9]{10}\.json$/

/* ------------------------------------------------------------------ between the library and the day's list */

const kindOf = (i: FeedItem): EntryKind => (i.story ? 'story' : i.sourceId.startsWith('wiki-best-') ? 'wiki' : 'article')

/** A story in the day's form → an entry (the script; `lang` from its source, `addedAt` kept from before). */
export function toEntry(item: FeedItem, lang: Lang, addedAt: number): LibraryEntry {
  const kind = kindOf(item)
  return {
    id: item.id, kind, sourceId: item.sourceId, sourceName: item.sourceName, lang, title: item.title, link: item.link,
    published: kind === 'article' ? item.date : undefined, addedAt, summary: item.summary, content: item.content ?? '',
    words: item.words ?? 0, image: item.image, author: item.author, credit: item.credit,
  }
}

/** An entry → a story for the day's list (the phone, and the script when it reads the last library). */
export function fromEntry(e: LibraryEntry): FeedItem {
  return {
    id: e.id, sourceId: e.sourceId, sourceName: e.sourceName, type: 'news', title: e.title, link: e.link,
    date: e.published ?? e.addedAt, summary: e.summary, content: e.content, words: e.words || undefined, image: e.image,
    author: e.author, credit: e.credit, library: true, story: e.kind === 'story' || undefined,
    timeless: e.kind !== 'article' || undefined, addedAt: e.addedAt,
  }
}

const LANGS: Lang[] = ['es', 'ca', 'en']
const KINDS: EntryKind[] = ['article', 'wiki', 'story']
const isWeb = (v: unknown): v is string => typeof v === 'string' && /^https?:\/\//.test(v)
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')

/** Only well-formed entries: known kinds and languages, web links, texts of sane length. */
export function cleanEntries(raw: unknown): LibraryEntry[] {
  const list = (raw as { entries?: unknown })?.entries
  if (!Array.isArray(list)) throw new Error('not a library part')
  const out: LibraryEntry[] = []
  for (const r of list) {
    if (!r || typeof r !== 'object') continue
    const e = r as Record<string, unknown>
    if (typeof e.id !== 'string' || typeof e.title !== 'string' || typeof e.sourceId !== 'string' || !isWeb(e.link)) continue
    if (!KINDS.includes(e.kind as EntryKind) || !LANGS.includes(e.lang as Lang) || typeof e.addedAt !== 'number') continue
    out.push({
      id: e.id.slice(0, 300), kind: e.kind as EntryKind, sourceId: e.sourceId.slice(0, 120), sourceName: text(e.sourceName, 120) || e.sourceId,
      lang: e.lang as Lang, title: e.title.slice(0, 400), link: e.link, published: typeof e.published === 'number' ? e.published : undefined,
      addedAt: e.addedAt, summary: text(e.summary, 600), content: text(e.content, 200_000), words: typeof e.words === 'number' ? e.words : 0,
      image: isWeb(e.image) ? e.image : undefined, author: text(e.author, 120) || undefined, credit: text(e.credit, 200) || undefined,
    })
  }
  return out
}

/** The index, checked: only part names of the right shape. */
export function cleanIndex(raw: unknown): LibraryIndex {
  const r = raw as Partial<LibraryIndex>
  if (!r || r.version !== LIBRARY_VERSION || !Array.isArray(r.parts)) throw new Error('not a library index')
  const parts = r.parts.filter((p): p is PartRef => !!p && typeof p.name === 'string' && PART_NAME.test(p.name) && (p.kind === 'items' || p.kind === 'stories'))
  return { version: LIBRARY_VERSION, builtAt: typeof r.builtAt === 'number' ? r.builtAt : 0, parts }
}

/**
 * Entries → parts of about `maxBytes`: stories apart, the rest grouped by month (oldest first), so a run only renames
 * the parts of the months it touched. `hash` names a part by its text.
 */
export function splitParts(entries: LibraryEntry[], hash: (json: string) => string, maxBytes = PART_BYTES): { ref: PartRef; json: string }[] {
  const out: { ref: PartRef; json: string }[] = []
  const flush = (kind: PartRef['kind'], chunk: LibraryEntry[]) => {
    const json = JSON.stringify({ version: LIBRARY_VERSION, entries: chunk } satisfies LibraryPart)
    out.push({ ref: { name: `${kind}-${hash(json).slice(0, 10)}.json`, kind, count: chunk.length, bytes: json.length }, json })
  }
  for (const kind of ['items', 'stories'] as const) {
    const mine = entries.filter((e) => (e.kind === 'story') === (kind === 'stories')).sort((a, b) => keyOf(a) - keyOf(b) || a.id.localeCompare(b.id))
    // v0.65: one group per month, then cut by size inside it — a run changes the newest month and the oldest
    // (where entries expire); the months between keep their parts and their names, so phones don't download them again.
    const months = new Map<string, LibraryEntry[]>()
    for (const e of mine) {
      const m = new Date(keyOf(e)).toISOString().slice(0, 7)
      months.set(m, [...(months.get(m) ?? []), e])
    }
    for (const group of months.values()) {
      let chunk: LibraryEntry[] = []
      let size = 0
      for (const e of group) {
        const n = JSON.stringify(e).length
        if (chunk.length && size + n > maxBytes) {
          flush(kind, chunk)
          chunk = []
          size = 0
        }
        chunk.push(e)
        size += n
      }
      if (chunk.length) flush(kind, chunk)
    }
  }
  return out
}

/** Where an entry sits in time: an article by when it was published (that's also when it expires), the rest by when it came in. */
const keyOf = (e: LibraryEntry) => e.published ?? e.addedAt
