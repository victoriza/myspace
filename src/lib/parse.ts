import type { FeedItem, Lang, Source } from './types'

/** Parses RSS 2.0 / RSS 1.0 / Atom (incl. YouTube channel feeds) into feed items. */
export function parseFeed(xml: string, source: Source): FeedItem[] {
  // v0.64.4: Divulcat sends a blank line before `<?xml`, which strict XML refuses; a BOM does the same.
  const doc = new DOMParser().parseFromString(xml.replace(/^[\s\uFEFF]+/, ''), 'application/xml')
  if (doc.getElementsByTagName('parsererror').length) return []
  const entries = [...byLocal(doc.documentElement, 'item', true), ...byLocal(doc.documentElement, 'entry', true)]
  const items: FeedItem[] = []
  for (const el of entries) {
    const item = parseEntry(el, source)
    if (item) items.push(item)
  }
  return items
}

/**
 * v0.26.1 — feed dates. Browsers read RFC 822 dates only with UT/GMT or the US zones; many European feeds
 * (ISGlobal: "Fri, 16 Oct 2026 11:19:00 CEST") use CET/CEST and others, which read as nothing — and the item then
 * looked published "now" on every fetch. Zone names are turned into offsets first. Null when there's no date.
 */
const ZONES: Record<string, string> = {
  CET: '+0100', CEST: '+0200', MET: '+0100', MEST: '+0200', WET: '+0000', WEST: '+0100', EET: '+0200', EEST: '+0300',
  BST: '+0100', UTC: '+0000', Z: '+0000', AEST: '+1000', AEDT: '+1100', JST: '+0900', IST: '+0530', HKT: '+0800', SGT: '+0800',
}
export function parseFeedDate(s: string | null | undefined): number | null {
  const t = (s ?? '').trim()
  if (!t) return null
  const direct = Date.parse(t)
  if (Number.isFinite(direct)) return direct
  const zoned = t.replace(/\s([A-Za-z]{1,4})$/, (m, z: string) => (ZONES[z.toUpperCase()] ? ` ${ZONES[z.toUpperCase()]}` : m))
  const again = Date.parse(zoned)
  return Number.isFinite(again) ? again : null
}

/** v0.26.1: an undated item keeps the time we first saw it (from the last fetch's copy), so it's new only once. */
export function keepFirstSeen(items: FeedItem[], before: FeedItem[] | undefined): FeedItem[] {
  if (!before?.length) return items
  const seen = new Map(before.map((i) => [i.id, i.date]))
  return items.map((i) => (i.undated && seen.has(i.id) ? { ...i, date: Math.min(i.date, seen.get(i.id)!) } : i))
}

function parseEntry(el: Element, source: Source): FeedItem | null {
  const title = clean(childText(el, 'title'))
  const link = entryLink(el)
  if (!title || !link) return null

  const dateStr = childText(el, 'pubDate') || childText(el, 'published') || childText(el, 'updated') || childText(el, 'date')
  const parsed = parseFeedDate(dateStr)
  // v0.26.1: no readable date → "first seen" (the caller keeps the first time across fetches), never "always now".
  const undated = parsed === null
  const date = parsed ?? Date.now()

  const contentHtml = childText(el, 'encoded') || (child(el, 'content')?.getAttribute('type')?.includes('html') ? childText(el, 'content') : '') || ''
  const descHtml = childText(el, 'description') || childText(el, 'summary') || mediaDescription(el) || ''
  const fullText = summaryText(descHtml || contentHtml)
  const summary = truncate(fullText, 280)
  const contentWords = contentHtml ? htmlToText(contentHtml).split(' ').filter(Boolean).length : 0
  const words = Math.max(contentWords, fullText.split(' ').filter(Boolean).length)
  const content = contentHtml && htmlToText(contentHtml).length > 600 ? contentHtml : undefined

  const videoId = childText(el, 'videoId') || undefined
  const isShort = /\/shorts\//.test(link)
  const author = clean(child(el, 'author') ? childText(child(el, 'author')!, 'name') || childText(el, 'author') : childText(el, 'creator')) || undefined

  return {
    id: source.id + '::' + (childText(el, 'guid') || childText(el, 'id') || link),
    sourceId: source.id,
    sourceName: source.name,
    type: source.type,
    title,
    link,
    date,
    summary,
    content,
    words,
    image: entryImage(el, descHtml + contentHtml),
    author,
    videoId,
    isShort,
    ...(undated ? { undated: true } : {}),
  }
}

// ---------- helpers ----------

/** Direct children (or all descendants if deep) with a given local name, ignoring namespaces. */
function byLocal(root: Element, name: string, deep = false): Element[] {
  if (deep) return [...root.getElementsByTagNameNS('*', name)]
  return [...root.children].filter((c) => c.localName === name)
}

function child(el: Element, name: string): Element | undefined {
  return byLocal(el, name)[0]
}

function childText(el: Element, name: string): string {
  return (child(el, name)?.textContent || '').trim()
}

function mediaDescription(el: Element): string {
  const group = child(el, 'group')
  return group ? childText(group, 'description') : ''
}

function entryLink(el: Element): string {
  const links = byLocal(el, 'link')
  for (const l of links) {
    const href = l.getAttribute('href')
    const rel = l.getAttribute('rel')
    if (href && (!rel || rel === 'alternate')) return href
  }
  const text = links.find((l) => (l.textContent || '').trim())?.textContent?.trim()
  if (text) return text
  const guid = child(el, 'guid')
  if (guid && /^https?:/.test(guid.textContent || '')) return guid.textContent!.trim()
  return ''
}

function entryImage(el: Element, html: string): string | undefined {
  const group = child(el, 'group') || el
  const thumb = byLocal(group, 'thumbnail')[0]?.getAttribute('url') || byLocal(el, 'thumbnail')[0]?.getAttribute('url')
  if (thumb) return thumb
  const media = byLocal(el, 'content').find((c) => (c.getAttribute('medium') === 'image' || (c.getAttribute('type') || '').startsWith('image')) && c.getAttribute('url'))
  if (media) return media.getAttribute('url')!
  const enc = byLocal(el, 'enclosure').find((e) => (e.getAttribute('type') || '').startsWith('image'))
  if (enc) return enc.getAttribute('url') || undefined
  const m = html.match(/<img[^>]+src=["']([^"']+)["']/i)
  return m && /^https:/.test(m[1]) ? m[1] : undefined
}

const BYLINE = /^(?:written\s+)?(?:by|por|per|escrito\s+por|escrit\s+per|text\s+by|words\s+by)\s+\S/i
/** "The post X appeared first on Y." (WordPress) and its Spanish/Catalan versions. */
const WP_FOOTER = /\s*(?:The post|La entrada|L[’']entrada)\s.+?\s(?:appeared first on|se publicó primero en|apareció primero en|va aparèixer primer a|es va publicar primer a)\s.+$/i

/**
 * Text for a card's summary: without a leading author line ("BY THE OPTIMIST DAILY EDITORIAL TEAM", "Por Ana López")
 * or the WordPress footer, so the card starts with the news itself.
 */
export function summaryText(html: string): string {
  if (!html) return ''
  const doc = new DOMParser().parseFromString(html, 'text/html')
  // A short first block that is just a byline (<p><strong>By …</strong></p>).
  const first = doc.body.firstElementChild
  const firstText = clean(first?.textContent || '')
  if (first && BYLINE.test(firstText) && firstText.split(' ').length <= 10 && clean(doc.body.textContent || '').length > firstText.length + 20) first.remove()
  return stripByline(clean(doc.body.textContent || '')).replace(WP_FOOTER, '').trim()
}

/** The same, for plain text: an ALL-CAPS byline run, or "By Name — " / "Por Nombre | ". */
export function stripByline(text: string): string {
  const caps = text.match(/^(?:BY|POR|PER)\s+(?:[A-ZÀ-ÖØ-Þ0-9'’.&-]+\s+){0,10}?(?=[A-ZÀ-ÖØ-Þ][a-zà-öø-ÿ])/)
  if (caps) return text.slice(caps[0].length)
  const named = text.match(/^(?:By|Por|Per)\s+[^.|·—–\n]{2,60}?\s+[|·—–-]\s+/)
  if (named) return text.slice(named[0].length)
  return text
}

export function htmlToText(html: string): string {
  if (!html) return ''
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return clean(doc.body.textContent || '')
}

function clean(s: string): string {
  return s.replace(/\s+/g, ' ').trim()
}

export function truncate(s: string, n: number): string {
  if (s.length <= n) return s
  const cut = s.slice(0, n)
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), n - 20)).trimEnd() + '…'
}

/** First sentence of a text, for the "In short" box. */
export function firstSentence(s: string, max = 220): string {
  const m = s.match(/^.+?[.!?](\s|$)/)
  return truncate((m ? m[0] : s).trim(), max)
}

/** Finds an RSS/Atom feed link announced in an HTML page. */
export function findFeedLink(html: string, baseUrl: string): string | null {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const link = doc.querySelector('link[rel="alternate"][type="application/rss+xml"], link[rel="alternate"][type="application/atom+xml"]')
  const href = link?.getAttribute('href')
  if (!href) return null
  try {
    return new URL(href, baseUrl).toString()
  } catch {
    return null
  }
}

/** Finds a YouTube channel id (UC…) in a channel page. */
export function findChannelId(html: string): string | null {
  const m =
    html.match(/feeds\/videos\.xml\?channel_id=(UC[\w-]{22})/) ||
    html.match(/"externalId":"(UC[\w-]{22})"/) ||
    html.match(/"channelId":"(UC[\w-]{22})"/) ||
    html.match(/itemprop="identifier" content="(UC[\w-]{22})"/)
  return m ? m[1] : null
}

/** Title of an HTML page or feed, for naming a new source. */
export function findTitle(text: string): string | null {
  const m = text.match(/<title[^>]*>([^<]{1,120})<\/title>/i)
  if (!m) return null
  const t = m[1].replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').trim()
  return t.replace(/\s*-\s*YouTube$/, '') || null
}

/** Length of a YouTube video, in seconds, from its watch page (null if not found). */
export function findDurationSeconds(html: string): number | null {
  const m = html.match(/"lengthSeconds"\s*:\s*"(\d+)"/)
  if (m) return Number(m[1])
  const iso = html.match(/itemprop="duration"\s+content="PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?"/)
  if (iso && (iso[1] || iso[2] || iso[3])) return Number(iso[1] || 0) * 3600 + Number(iso[2] || 0) * 60 + Number(iso[3] || 0)
  return null
}

/** Language a feed (or page) says it's written in, if it's one of ours. */
export function findLanguage(text: string): Lang | null {
  const m =
    text.match(/<language>\s*(?:<!\[CDATA\[)?\s*([a-zA-Z]{2})/) ||
    text.match(/<feed[^>]*\sxml:lang=["']([a-zA-Z]{2})/) ||
    text.match(/<html[^>]*\slang=["']([a-zA-Z]{2})/)
  const code = m?.[1].toLowerCase()
  return code === 'es' || code === 'en' || code === 'ca' ? code : null
}
