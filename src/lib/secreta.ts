import { isPolitical, normalize, scoreText } from './filters'

/**
 * v0.31 — Barcelona Secreta in Ciudad. Its RSS feed (WordPress, full text) is read through the relay, and an article
 * becomes a plan only when all four hold:
 *   1. it's in "Qué hacer" or "Navidad" (no food, news, videos, trips or weekend lists),
 *   2. it says it's free ("gratis", "gratuito", "entrada libre", "acceso libre") and nothing about tickets or prices,
 *   3. it gives its dates in words ("el 20 de diciembre", "del 19 al 30 de diciembre") — no clear date, no plan,
 *   4. it passes the calm and politics filters.
 * Dates near "reserva", "inscripción", "venta" or "entradas" are when you book, not when it happens, so they're skipped.
 * Never more than 3 a week; no place is shown (it would be guessed from prose).
 */

export const SECRETA_FEED = 'https://barcelonasecreta.com/feed/'
export const SECRETA_NAME = 'Barcelona Secreta'
export const SECRETA_PER_WEEK = 3

export interface SecretaPlan {
  id: string
  title: string
  url: string
  /** Every day it's on inside the window (YYYY-MM-DD), in order. */
  days: string[]
  /** The article says you need to book. */
  booking: boolean
}

const SECTIONS = ['que hacer', 'navidad']
const FREE = /\b(gratis|gratuit[ao]s?|entrada libre|acceso libre|de acceso gratuito|entrada gratuita)\b/i
const PAID = /\b(preventa|venta de entradas|entradas desde|precio de las entradas|abono)\b|\d+(?:[.,]\d+)?\s?(?:€|euros)/i
const BOOKING = /\breserva(?:r|s)?\b|\binscripci[oó]n previa\b/i
const NOT_EVENT_DAY = /(reserv|inscrip|venta|entradas|a la venta|preventa)[^.]{0,40}$/i

const MONTHS: Record<string, number> = { enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12 }
const MONTH = '(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)'

const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`
const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** The year a "20 de diciembre" means, seen from when the article was published. */
function yearFor(month: number, published: Date): number {
  const y = published.getUTCFullYear()
  return month < published.getUTCMonth() + 1 - 2 ? y + 1 : y
}

/**
 * Every day the text gives in words: "del 19 al 30 de diciembre", "del 27 de diciembre al 4 de enero",
 * "27, 28 y 30 de diciembre", "el 20 de diciembre". Booking dates are skipped. Ranges over 45 days are ignored.
 */
export function datesIn(text: string, published: Date): string[] {
  const days = new Set<string>()
  const t = text.replace(/\s+/g, ' ').toLowerCase()
  const used: [number, number][] = []
  const skip = (at: number) => NOT_EVENT_DAY.test(t.slice(Math.max(0, at - 60), at))
  const range = (d1: number, m1: number, d2: number, m2: number) => {
    const y1 = yearFor(m1, published)
    const y2 = m2 < m1 ? y1 + 1 : yearFor(m2, published) < y1 ? y1 : yearFor(m2, published)
    let a = ymd(y1, m1, d1)
    const b = ymd(y2, m2, d2)
    if (b < a) return
    for (let n = 0; a <= b; n++, a = addDays(a, 1)) {
      if (n > 45) return
      days.add(a)
    }
  }
  // Ranges first: "del 27 de diciembre al 4 de enero", "del 19 al 30 de diciembre", "19 al 30 de diciembre".
  const rx = new RegExp(`(?:del? )?(\\d{1,2})(?: de ${MONTH})? (?:al|hasta el) (\\d{1,2}) de ${MONTH}`, 'g')
  for (const m of t.matchAll(rx)) {
    used.push([m.index!, m.index! + m[0].length])
    if (skip(m.index!)) continue
    const m2 = MONTHS[m[4]]
    const m1 = m[2] ? MONTHS[m[2]] : m2
    const d1 = +m[1]
    const d2 = +m[3]
    if (d1 > 31 || d2 > 31) continue
    range(d1, m1, d2, m2)
  }
  // Lists and single days: "27, 28 y 30 de diciembre", "el 20 de diciembre".
  const one = new RegExp(`((?:\\d{1,2}, )*\\d{1,2}(?: y \\d{1,2})?) de ${MONTH}`, 'g')
  for (const m of t.matchAll(one)) {
    const at = m.index!
    if (used.some(([s, e]) => at >= s && at < e)) continue
    if (skip(at)) continue
    const month = MONTHS[m[2]]
    const y = yearFor(month, published)
    for (const d of m[1].split(/, | y /).map(Number)) if (d >= 1 && d <= 31) days.add(ymd(y, month, d))
  }
  return [...days].sort()
}

const textOf = (html: string) => {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html')
  doc.querySelectorAll('script, style, figure, figcaption').forEach((n) => n.remove())
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim()
}

/**
 * The plans in the feed that pass the four rules and fall in [from, to]; at most `SECRETA_PER_WEEK`, soonest first.
 * Each plan keeps all its days from `from` on (the window cut happens in `inWindow`), so it can be remembered.
 */
export function parseSecreta(xml: string, from: string, to: string): SecretaPlan[] {
  return inWindow(readSecreta(xml, from), from, to)
}

/** Every plan in the feed that passes the four rules, with its days from `from` on. */
export function readSecreta(xml: string, from: string): SecretaPlan[] {
  const doc = new DOMParser().parseFromString(xml, 'text/xml')
  const out: SecretaPlan[] = []
  for (const item of [...doc.getElementsByTagName('item')]) {
    const get = (tag: string) => item.getElementsByTagName(tag)[0]?.textContent ?? ''
    const title = get('title').replace(/\s+/g, ' ').trim()
    const url = get('link').trim()
    if (!title || !/^https:\/\/barcelonasecreta\.com\//.test(url)) continue
    const cats = [...item.getElementsByTagName('category')].map((c) => normalize(c.textContent ?? ''))
    if (!cats.some((c) => SECTIONS.includes(c))) continue // 1
    const body = textOf(get('content:encoded') || item.getElementsByTagNameNS('*', 'encoded')[0]?.textContent || get('description')).replace(/The post .* appeared first on .*$/i, '')
    const lead = body.slice(0, 1500)
    if (!FREE.test(`${title} ${lead}`) || PAID.test(`${title} ${lead}`)) continue // 2
    const published = new Date(get('pubDate') || Date.now())
    const days = datesIn(`${title}. ${lead}`, isNaN(published.getTime()) ? new Date() : published).filter((d) => d >= from)
    if (!days.length) continue // 3
    const calm = scoreText(title, lead)
    if (calm.blocked || calm.score >= 3 || isPolitical(title, lead)) continue // 4
    const slug = url.replace(/\/+$/, '').split('/').pop() ?? title
    out.push({ id: `secreta-${slug}`.slice(0, 80), title, url, days, booking: BOOKING.test(lead) })
  }
  return out
}

/** Only the days in [from, to]; plans with none left go; soonest first; at most `SECRETA_PER_WEEK`. */
export function inWindow(plans: SecretaPlan[], from: string, to: string): SecretaPlan[] {
  return plans
    .map((p) => ({ ...p, days: p.days.filter((d) => d >= from && d <= to) }))
    .filter((p) => p.days.length)
    .sort((a, b) => a.days[0].localeCompare(b.days[0]))
    .slice(0, SECRETA_PER_WEEK)
}

/**
 * The feed only carries the last ~10 posts, so a plan announced on Monday for next Saturday may be gone from it by
 * then. Plans are kept on the phone (`sf.secreta.v1`) until their last day has passed.
 */
const KEY = 'sf.secreta.v1'
export function remember(fresh: SecretaPlan[], from: string): SecretaPlan[] {
  let kept: SecretaPlan[] = []
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    if (Array.isArray(x)) kept = x.filter((p) => p && typeof p.id === 'string' && typeof p.title === 'string' && Array.isArray(p.days) && /^https:\/\/barcelonasecreta\.com\//.test(p.url))
  } catch {
    /* nothing kept */
  }
  const byId = new Map(kept.map((p) => [p.id, p]))
  for (const p of fresh) byId.set(p.id, p)
  const all = [...byId.values()].map((p) => ({ ...p, days: p.days.filter((d) => d >= from) })).filter((p) => p.days.length).slice(-30)
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    /* storage full or off */
  }
  return all
}

/** Drop a plan the city agenda already lists (most of the title's words shared). */
export function withoutDuplicates(plans: SecretaPlan[], others: { title: string }[]): SecretaPlan[] {
  const words = (s: string) => new Set(normalize(s).split(/[^a-z0-9]+/).filter((w) => w.length > 3))
  return plans.filter((p) => {
    const mine = words(p.title)
    return !others.some((o) => {
      const theirs = words(o.title)
      if (!theirs.size) return false
      let shared = 0
      for (const w of theirs) if (mine.has(w)) shared++
      return shared / theirs.size >= 0.6
    })
  })
}
