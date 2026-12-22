import { Readability } from '@mozilla/readability'

/**
 * v0.63 — the main text of an article's own page (Mozilla's Readability, the reader view of Firefox). Used by the
 * phone, when a source only sends a title or a teaser (Hacker News, many newsletters), and by the library's script on
 * the PC. Loaded only when needed (import('./readPage')): it's about 45 KB.
 */

/** Fewer words than this is a paywall, a cookie wall or another teaser: not kept. */
export const PAGE_MIN_WORDS = 250

const words = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0)

export interface PageArticle {
  content: string
  words: number
  /** The first lines, for the row and the reader's «En breve». */
  summary: string
  image?: string
}

/** The article in a page already parsed into a Document (whose links should resolve against the page's own address). */
export function articleFromDoc(doc: Document): PageArticle | null {
  const image = doc.querySelector('meta[property="og:image"]')?.getAttribute('content') || undefined
  const art = new Readability(doc).parse()
  if (!art?.content || !art.textContent) return null
  const n = words(art.textContent)
  if (n < PAGE_MIN_WORDS) return null
  const text = art.textContent.replace(/\s+/g, ' ').trim()
  const summary = text.length <= 280 ? text : text.slice(0, text.lastIndexOf(' ', 280)) + '…'
  return { content: art.content, words: n, summary, image: image && /^https?:\/\//.test(image) ? image : undefined }
}

/** A page's HTML → its article, in the browser (DOMParser, with the page's address as the base for its links). */
export function articleFromHtml(html: string, url: string): PageArticle | null {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const base = doc.createElement('base')
  base.href = url
  doc.head.prepend(base)
  return articleFromDoc(doc)
}
