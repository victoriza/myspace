/**
 * v0.24 — the reader as paper: on long articles (600+ words) one sentence from the middle is set again, large, as a
 * pull quote between paragraphs. It repeats the article's own words (no new text), so it's hidden from screen
 * readers and from listening (it's an <aside>, not a paragraph).
 */
const strip = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
const escape = (s: string) => s.replace(/&(?![a-z#0-9]+;)/gi, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export function pickPullQuote(html: string): { quote: string; after: number } | null {
  const paras = [...html.matchAll(/<p>([\s\S]*?)<\/p>/g)]
  if (paras.length < 6) return null
  const from = Math.floor(paras.length * 0.3)
  const to = Math.ceil(paras.length * 0.65)
  for (let i = from; i < to; i++) {
    const text = strip(paras[i][1])
    const sentences = text.match(/[^.!?…]+[.!?…]+["”»’)]?/g) ?? []
    for (const s of sentences) {
      const t = s.trim()
      const n = t.split(/\s+/).length
      // A whole, plain sentence: 12–28 words, no quotes inside, no links or numbers-heavy lines.
      if (n >= 12 && n <= 28 && !/["“”«»]/.test(t) && !/https?:|www\./.test(t) && (t.match(/\d/g)?.length ?? 0) < 6) return { quote: t, after: i }
    }
  }
  return null
}

export function withPullQuote(html: string, words: number): string {
  if (words < 600) return html
  const pick = pickPullQuote(html)
  if (!pick) return html
  let k = -1
  return html.replace(/<\/p>/g, (m) => {
    k++
    return k === pick.after ? `${m}<aside class="pull-quote" aria-hidden="true"><span>${escape(pick.quote)}</span></aside>` : m
  })
}
