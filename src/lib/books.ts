import type { Curated } from './curated'
import type { Gig } from './cityweek'
import { hashId, weekIndex, weekStart, weeksFrom } from './rotation'

/**
 * v0.30 — Libros in Ciudad: one book a week, and each week from a different bookshop that Victor likes.
 *   gigamesh  — Llibreria Gigamesh's "Recomendaciones" list on its home page (sci-fi, fantasy, horror)
 *   lacentral — La Central's "Novetats destacades" on its home page
 *   llibreter — the Premi Llibreter / Finestres winners (hand-picked, below): the quiet fallback
 *   goodreads — v0.45: winners of the readers' Goodreads Choice Awards (hand-picked, below; Goodreads has had no
 *               public API since 2020, and we don't read its pages)
 * The shops' pages are read on the phone through our relay, like Phenomena's programme; neither shop has a feed, so a
 * redesign makes that source fail silently and the week moves on to the next one. No covers (a drawn spine), no
 * reviews, no prices. v0.45: a short synopsis — for a shop's book, the publisher's description its own page carries
 * (read once, when the week's book is chosen; none if the page has none); for the hand-picked lists, one or two
 * sentences written by us in each language.
 * The chosen book is kept on the phone for the week (`sf.books.v1`), so it doesn't change while the week lasts.
 */

export type BookShop = 'gigamesh' | 'lacentral' | 'llibreter' | 'goodreads'
type Langs = { es: string; ca: string; en: string }

export interface Book {
  id: string
  title: string
  author?: string
  /** The book's page in the shop (or, for the prize list, where the prize was reported). */
  url: string
  shop: BookShop
  /** Prize label for the fallback list ("Premi Llibreter 2026"). */
  prize?: string
  /** v0.45: the prize's category ("Ganador · Ficción"), for the Goodreads list. */
  category?: Langs
  /** v0.45: our own short synopsis (hand-picked lists), in each language. */
  blurb?: Langs
  /** v0.45: the publisher's description from the shop's page, and its language. */
  synopsis?: string
  synopsisLang?: 'es' | 'ca' | 'en'
}

export const SHOPS: Record<BookShop, { name: string; url: string }> = {
  gigamesh: { name: 'Gigamesh', url: 'https://gigamesh.com/' },
  lacentral: { name: 'La Central', url: 'https://www.lacentral.com/' },
  llibreter: { name: 'Premi Llibreter', url: 'https://www.gremidellibreters.cat/' },
  goodreads: { name: 'Goodreads', url: 'https://www.goodreads.com/choiceawards/best-books-2026' },
}

/** The weekly order of sources. */
export const ROTATION: BookShop[] = ['gigamesh', 'lacentral', 'llibreter', 'goodreads']

/** v0.30: the prize winners the rotation falls back to (and uses every third week). Part of the 120-day check. */
export const BOOK_FALLBACK: (Curated & { author: string; prize: string; lang: 'ca' | 'es'; blurb: Langs })[] = [
  { id: 'sau', city: 'barcelona', name: 'Sau', author: 'Ferran Garcia', prize: 'Premi Llibreter 2026', lang: 'ca', refs: ['https://www.vilaweb.cat/noticies/premi-llibreter-2026/', 'https://www.lacentral.com/garcia-ferran/sau/9788412910957'],
    blurb: { es: 'Dos historias de épocas distintas que acaban encontrándose, de la Guinea colonial a Osona: un amor prohibido en tiempos de la esclavitud y un paisaje que lo guarda todo.', ca: 'Dues històries d’èpoques diferents que acaben trobant-se, de la Guinea colonial a Osona: un amor prohibit en temps de l’esclavatge i un paisatge que ho guarda tot.', en: 'Two stories from different times that end up meeting, from colonial Guinea to Osona: a forbidden love in the days of slavery, and a landscape that keeps it all.' } },
  { id: 'passio-estranys', city: 'barcelona', name: 'La passió dels estranys', author: 'Marina Garcés', prize: 'Premi Llibreter 2026', lang: 'ca', refs: ['https://beteve.cat/cultura/guanyadors-premi-llibreter-2026/'],
    blurb: { es: 'Un ensayo breve sobre la amistad: qué esconde su ideal de siempre, a quién deja fuera y por qué los amigos siguen siendo, en parte, unos extraños.', ca: 'Un assaig breu sobre l’amistat: què amaga el seu ideal de sempre, qui en queda fora i per què els amics continuen sent, en part, uns estranys.', en: 'A short essay on friendship: what its age-old ideal hides, who it leaves out, and why friends remain, in part, strangers.' } },
  { id: 'cop-de-llum', city: 'barcelona', name: 'Cop de llum', author: 'Rita Bullwinkel', prize: 'Premi Llibreter 2026', lang: 'ca', refs: ['https://www.3cat.cat/3catinfo/sau-de-ferran-garcia-guanya-el-premi-llibreter-2026/noticia/3415636/'],
    blurb: { es: 'Ocho chicas se disputan un campeonato juvenil de boxeo en un gimnasio de Reno. Cada combate abre la vida de una de ellas, y lo que vendrá después.', ca: 'Vuit noies es disputen un campionat juvenil de boxa en un gimnàs de Reno. Cada combat obre la vida d’una d’elles, i el que vindrà després.', en: 'Eight girls fight for a youth boxing title in a gym in Reno. Each bout opens up one of their lives, and what comes after.' } },
  { id: 'la-intrusa', city: 'barcelona', name: 'La intrusa', author: 'Irene Pujadas', prize: 'Premi Finestres 2026', lang: 'ca', refs: ['https://www.3cat.cat/3catinfo/la-intrusa-direne-pujadas-premi-finestres-2026-totes-les-obres-guanyadores/noticia/3396801/'],
    blurb: { es: 'Una novela de aventuras dentro del propio cuerpo: la protagonista viaja hacia su interior para ver de dónde le viene el malestar. Absurda, divertida y con mucha ironía sobre la autoayuda.', ca: 'Una novel·la d’aventures dins del propi cos: la protagonista viatja cap a dins per veure d’on li ve el malestar. Absurda, divertida i amb molta ironia sobre l’autoajuda.', en: 'An adventure novel inside one’s own body: the narrator travels inward to find where her unease comes from. Absurd, funny and wry about self-help.' } },
]

/**
 * v0.45 — the readers' Goodreads Choice Awards 2026 (announced 3 Dec 2026), hand-picked: books that stand alone (no
 * series volumes), each with the award page as its ref and our own two sentences. Part of the 120-day check; renew
 * each December when the new awards come out.
 */
const GR = 'https://www.goodreads.com/choiceawards/best-books-2026'
export const GOODREADS_PICKS: (Curated & { author: string; category: Langs; blurb: Langs })[] = [
  { id: 'yesteryear', city: 'barcelona', name: 'Yesteryear', author: 'Caro Claire Burke', refs: [GR, 'https://www.publishersweekly.com/9780593804216'],
    category: { es: 'Ganador · Ficción', ca: 'Guanyador · Ficció', en: 'Winner · Fiction' },
    blurb: { es: 'Natalie vende en Instagram una vida de granja «como las de antes», hasta que un día despierta atrapada de verdad en la vida dura de una colona del siglo XIX. Una sátira con giros sobre las apariencias y las redes.', ca: 'La Natalie ven a Instagram una vida de granja «com les d’abans», fins que un dia es desperta atrapada de debò en la vida dura d’una colona del segle XIX. Una sàtira amb girs sobre les aparences i les xarxes.', en: 'Natalie sells an old-fashioned farm life on Instagram, until she wakes up truly trapped in the hard life of a 19th-century settler. A twisty satire about appearances and social media.' } },
  { id: 'calamity-club', city: 'barcelona', name: 'The Calamity Club', author: 'Kathryn Stockett', refs: [GR, 'https://www.publishersweekly.com/9781954118812'],
    category: { es: 'Ganador · Novela histórica', ca: 'Guanyador · Novel·la històrica', en: 'Winner · Historical fiction' },
    blurb: { es: 'Misisipi, 1933: una huérfana de once años y unas mujeres a las que nadie toma en serio se las arreglan juntas para salir adelante en plena Gran Depresión. De la autora de «Criadas y señoras».', ca: 'Mississipí, 1933: una òrfena d’onze anys i unes dones que ningú no pren seriosament se les empesquen juntes per tirar endavant en plena Gran Depressió. De l’autora de «Criades i senyores».', en: 'Mississippi, 1933: an eleven-year-old orphan and a few women nobody takes seriously find ways to get by together in the Great Depression. From the author of The Help.' } },
  { id: 'mad-mabel', city: 'barcelona', name: 'Mad Mabel', author: 'Sally Hepworth', refs: [GR, 'https://www.bookbrowse.com/reader_reviews/index.cfm/start_id/1/book_number/5332/mad-mabel'],
    category: { es: 'Ganador · Misterio y thriller', ca: 'Guanyador · Misteri i thriller', en: 'Winner · Mystery & thriller' },
    blurb: { es: 'Elsie tiene ochenta y un años y una casita en Melbourne; de niña fue «Mad Mabel», la asesina más joven de Australia. Ahora decide contar lo que pasó de verdad. Misterio con humor y mucho corazón.', ca: 'L’Elsie té vuitanta-un anys i una caseta a Melbourne; de petita va ser «Mad Mabel», l’assassina més jove d’Austràlia. Ara decideix explicar què va passar de debò. Misteri amb humor i molt de cor.', en: 'Elsie is eighty-one, with a cottage in Melbourne; as a girl she was “Mad Mabel”, Australia’s youngest convicted murderer. Now she decides to tell what really happened. A mystery with humour and heart.' } },
  { id: 'night-we-met', city: 'barcelona', name: 'The Night We Met', author: 'Abby Jimenez', refs: [GR, 'https://www.kirkusreviews.com/book-reviews/abby-jimenez/the-night-we-met/print'],
    category: { es: 'Ganador · Romántica', ca: 'Guanyador · Romàntica', en: 'Winner · Romance' },
    blurb: { es: 'Una noche, Larissa vuelve a casa con Mike y no con su amigo Chris. Años después, Chris es su mejor amigo… y se pregunta qué habría pasado si hubiera elegido distinto.', ca: 'Una nit, la Larissa torna a casa amb el Mike i no amb el seu amic Chris. Anys després, el Chris és el seu millor amic… i es pregunta què hauria passat si hagués triat diferent.', en: 'One night Larissa gets a ride home with Mike, not his friend Chris. Years later Chris is her best friend, and she wonders what would have happened if she had chosen differently.' } },
  { id: 'london-falling', city: 'barcelona', name: 'London Falling', author: 'Patrick Radden Keefe', refs: [GR, 'https://bookshop.org/book/9780385548533'],
    category: { es: 'Ganador · No ficción', ca: 'Guanyador · No-ficció', en: 'Winner · Nonfiction' },
    blurb: { es: 'Un adolescente londinense aparece muerto en el Támesis y sus padres buscan qué pasó. Una investigación periodística que recorre el Londres del dinero y sus sombras.', ca: 'Un adolescent londinenc apareix mort al Tàmesi i els seus pares busquen què va passar. Una investigació periodística que recorre la Londres dels diners i les seves ombres.', en: 'A London teenager is found dead in the Thames, and his parents set out to learn what happened. Reporting that walks through London’s money and its shadows.' } },
  { id: 'aint-nobodys-fool', city: 'barcelona', name: 'Ain’t Nobody’s Fool', author: 'Martha Ackmann', refs: [GR, 'https://www.csmonitor.com/layout/set/amphtml/Arts-Culture/Books/2026/0116/dolly-parton-aint-nobody-s-fool-biography-martha-ackmann'],
    category: { es: 'Ganador · Historia y biografía', ca: 'Guanyador · Història i biografia', en: 'Winner · History & biography' },
    blurb: { es: 'La vida de Dolly Parton, de una infancia humilde en las Smoky Mountains a cantante, actriz, empresaria y filántropa. Una biografía viva y bien documentada.', ca: 'La vida de Dolly Parton, d’una infantesa humil a les Smoky Mountains a cantant, actriu, empresària i filantropa. Una biografia viva i ben documentada.', en: 'Dolly Parton’s life, from a poor childhood in the Smoky Mountains to singer, actress, businesswoman and philanthropist. A lively, well-researched biography.' } },
]

/* ------------------------------------------------------------------ reading the shops' pages */

const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim()

/** Every element between the heading that reads `start` and the next one that reads one of `stops` (document order). */
function between(doc: Document, start: RegExp, stops: RegExp): Element[] {
  const all = [...doc.body.querySelectorAll('*')]
  // The innermost element whose own text is the heading (not a big container that merely contains it).
  const startEl = all.find((el) => start.test(clean(el.textContent)) && clean(el.textContent).length < 60 && ![...el.children].some((c) => start.test(clean(c.textContent))))
  if (!startEl) return []
  const i = all.indexOf(startEl)
  const out: Element[] = []
  for (const el of all.slice(i + 1)) {
    const text = clean(el.textContent)
    if (text.length < 60 && stops.test(text) && ![...el.children].some((c) => stops.test(clean(c.textContent)))) break
    out.push(el)
  }
  return out
}

/** Title without the shop's notes ("– Firmado", "(Signat)"). */
const bookTitle = (s: string) => clean(s).replace(/\s*[–—-]\s*(firmad[oa]|signat|dedicad[oa])\s*$/i, '').replace(/\s*\((firmad[oa]|signat)\)\s*$/i, '')

/** "Radden Keefe, Patrick" → "Patrick Radden Keefe" (one comma, as shops list them). */
export const authorName = (s: string) => {
  const a = clean(s)
  const parts = a.split(',')
  return parts.length === 2 && parts[1].trim() ? `${parts[1].trim()} ${parts[0].trim()}` : a
}

/** The short lines of text in a product box, minus prices and buttons. */
function lines(el: Element): string[] {
  const out: string[] = []
  const walk = (n: Node) => {
    if (n.nodeType === 3) {
      const t = clean(n.textContent)
      if (t) out.push(t)
    } else if (n.nodeType === 1 && !['SCRIPT', 'STYLE', 'BUTTON'].includes((n as Element).tagName)) n.childNodes.forEach(walk)
  }
  walk(el)
  return out.filter((t) => !/€|^añadir|^afegir|^reservar|^leer más|^llegir més|^comprar|^ver |^veure /i.test(t))
}

/**
 * Gigamesh (WooCommerce): the product boxes under "Recomendaciones", up to "Visto recientemente". A product page is
 * `https://gigamesh.com/<slug>/` (category pages live under /libro/, carts carry ?add-to-cart).
 */
export function parseGigamesh(html: string): Book[] {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const zone = between(doc, /^recomendaciones$/i, /^(visto recientemente|los más vendidos|autores recomendados)$/i)
  const seen = new Map<string, Book>()
  for (const a of zone.filter((el): el is HTMLAnchorElement => el.tagName === 'A')) {
    let href = a.getAttribute('href') ?? ''
    try {
      href = new URL(href, 'https://gigamesh.com/').href
    } catch {
      continue
    }
    const u = new URL(href)
    if (!/(^|\.)gigamesh\.com$/.test(u.hostname) || u.search || !/^\/[a-z0-9-]+\/$/.test(u.pathname) || /^\/(libro|autor|categoria|etiqueta|actividades|carrito|mi-cuenta)\//.test(u.pathname)) continue
    const box = a.closest('.jet-listing-grid__item, li, .product, article') ?? a.parentElement ?? a
    const heading = box.querySelector('h2, h3, .woocommerce-loop-product__title')
    const title = bookTitle(clean(heading?.textContent) || clean(a.textContent) || a.querySelector('img')?.getAttribute('alt') || '')
    if (!title || title.length > 140) continue
    const rest = lines(box).filter((t) => bookTitle(t) !== title && t.length < 60)
    const prev = seen.get(u.pathname)
    if (prev) {
      prev.author ??= rest[0]
      continue
    }
    seen.set(u.pathname, { id: `gigamesh-${u.pathname.replace(/\//g, '')}`, title, author: rest[0], url: href, shop: 'gigamesh' })
  }
  return [...seen.values()]
}

/** La Central: the books under "Novetats destacades" (pages `/<author>/<title>/<ISBN-13>`), up to "Temàtiques i Ressenyes". */
export function parseLaCentral(html: string): Book[] {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const zone = between(doc, /^novetats destacades$/i, /^(temàtiques i ressenyes|els més venuts)$/i)
  const seen = new Map<string, Book>()
  for (const a of zone.filter((el): el is HTMLAnchorElement => el.tagName === 'A')) {
    let href = a.getAttribute('href') ?? ''
    try {
      href = new URL(href, 'https://www.lacentral.com/').href
    } catch {
      continue
    }
    const m = new URL(href).pathname.match(/^\/[^/]+\/[^/]+\/(97[89]\d{10})\/?$/)
    if (!m || !/lacentral\.com$/.test(new URL(href).hostname)) continue
    const isbn = m[1]
    const box = a.closest('.libro-item__text-wrapper, li, article, .product, .libro, .item') ?? a.parentElement ?? a
    // A cover link carries only an image (its alt is a poor title); the text link next to it has the real one.
    const text = bookTitle(clean(a.textContent))
    const title = text || bookTitle(a.querySelector('img')?.getAttribute('alt') ?? '').replace(/^(portada( de)?|coberta( de)?)\s+/i, '')
    const prev = seen.get(isbn)
    const rest = lines(box).filter((t) => t !== title && t.length < 80)
    const author = rest.find((t) => t.includes(','))
    if (prev) {
      if (text && (prev as Book & { weak?: boolean }).weak) Object.assign(prev, { title: text.replace(/´/g, '’'), weak: undefined })
      if (!prev.author && author) prev.author = authorName(author)
      continue
    }
    seen.set(isbn, { id: `lacentral-${isbn}`, title: title.replace(/´/g, '’'), author: author ? authorName(author) : undefined, url: href, shop: 'lacentral', ...(text ? {} : { weak: true }) } as Book)
  }
  return [...seen.values()].filter((b) => b.title).map(({ weak: _w, ...b }: Book & { weak?: boolean }) => b)
}

/* ------------------------------------------------------------------ the week's book */

const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

export interface BookWeek {
  week: string
  book: Book
}

const KEY = 'sf.books.v1'
export function loadBookWeeks(): BookWeek[] {
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(x) ? x.filter((w) => w && typeof w.week === 'string' && w.book?.title) : []
  } catch {
    return []
  }
}
function saveBookWeeks(ws: BookWeek[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ws.slice(0, 6)))
  } catch {
    /* storage full or off */
  }
}

/** This week's source first, then the others in order. */
export function sourcesFor(day: string): BookShop[] {
  const w = weekIndex(day)
  const first = ((w % ROTATION.length) + ROTATION.length) % ROTATION.length
  return [...ROTATION.slice(first), ...ROTATION.slice(0, first)]
}

/** The fallback list as books. */
export const prizeBooks = (): Book[] => BOOK_FALLBACK.map((b) => ({ id: `prize-${b.id}`, title: b.name, author: b.author, url: b.refs[0] as string, shop: 'llibreter', prize: b.prize, blurb: b.blurb }))

/** v0.45: the Goodreads list as books. */
export const goodreadsBooks = (): Book[] => GOODREADS_PICKS.map((b) => ({ id: `gr-${b.id}`, title: b.name, author: b.author, url: b.refs[0] as string, shop: 'goodreads', prize: 'Goodreads Choice Awards 2026', category: b.category, blurb: b.blurb }))

/** v0.45: Catalan, Spanish or English, from a few common words (the shops write in all three). */
export function langOf(text: string): 'ca' | 'es' | 'en' {
  const t = ` ${text.toLowerCase()} `
  const count = (words: string[]) => words.reduce((n, w) => n + (t.split(` ${w} `).length - 1), 0)
  const ca = count(['amb', 'els', 'però', 'és', 'una', 'seva', 'dels', 'aquest', 'aquesta']) + (t.match(/l·l/g)?.length ?? 0) * 2
  const es = count(['con', 'los', 'pero', 'es', 'una', 'su', 'del', 'este', 'esta', 'que'])
  const en = count(['the', 'and', 'with', 'her', 'his', 'of', 'is'])
  return en > ca && en > es ? 'en' : ca >= es ? 'ca' : 'es'
}

/** v0.45: any book on Goodreads — a search by title and author (nothing read from Goodreads). */
export const goodreadsUrl = (b: Book) => `https://www.goodreads.com/search?q=${encodeURIComponent([b.title, b.author].filter(Boolean).join(' '))}`

/**
 * v0.45 — the publisher's description a shop's book page carries: a block whose class says synopsis/description
 * (La Central, WooCommerce shops like Gigamesh), else the page's meta description when it says more than the title.
 * Cut to a few sentences; null when there's nothing worth showing.
 */
export function readSynopsis(html: string, title: string): string | null {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const ok = (t: string) => t.length >= 60 && norm(t) !== norm(title)
  const blocks = [...doc.querySelectorAll('[class*="sinopsis" i], [class*="synopsis" i], [class*="short-description" i], [id*="tab-description" i], [class*="descripcion" i], [class*="description" i]')]
    .filter((el) => !el.closest('header, footer, nav, script, style') && !el.querySelector('[class*="sinopsis" i], [class*="synopsis" i], [class*="description" i]'))
    .map((el) => clean(el.textContent).replace(/^(sinopsis?|descripci[oó]n?|description|sobre el (llibre|libro)[^:]*:?)\s*/i, ''))
    .filter(ok)
  const meta = clean(doc.querySelector('meta[name="description"]')?.getAttribute('content') ?? doc.querySelector('meta[property="og:description"]')?.getAttribute('content'))
  const text = blocks.sort((a, b) => b.length - a.length)[0] ?? (ok(meta) ? meta : '')
  if (!text) return null
  const sentences = text.match(/[^.!?…]+[.!?…]+["»”]?\s*/g) ?? [text]
  let out = ''
  for (const sn of sentences) {
    if (out && out.length + sn.length > 520) break
    out += sn
  }
  return clean(out).slice(0, 600) || null
}

/** One book from a list for this week: stable for the week, never one of the last weeks' books. */
export function pickBook(list: Book[], week: string, past: Book[]): Book | null {
  const taken = new Set(past.map((b) => norm(b.title)))
  const fresh = list.filter((b) => !taken.has(norm(b.title)))
  if (!fresh.length) return null
  return fresh[hashId(week) % fresh.length]
}

type Get = (url: string) => Promise<string>

/** The week's book: kept if already chosen this week, else read from this week's source (falling back in order). */
export async function bookOfWeek(day: string, get: Get): Promise<BookWeek[]> {
  const week = weekStart(day)
  const kept = loadBookWeeks().filter((w) => w.week <= week && w.week >= weeksFrom(week, -5))
  if (kept.some((w) => w.week === week)) return kept
  const past = kept.map((w) => w.book)
  for (const shop of sourcesFor(day)) {
    let list: Book[] = []
    try {
      if (shop === 'gigamesh') list = parseGigamesh(await get(SHOPS.gigamesh.url))
      else if (shop === 'lacentral') list = parseLaCentral(await get(SHOPS.lacentral.url))
      else if (shop === 'goodreads') list = goodreadsBooks()
      else list = prizeBooks()
    } catch {
      continue // that shop's page didn't answer: try the next one, quietly
    }
    let book = pickBook(list, week, past)
    if (book && (shop === 'gigamesh' || shop === 'lacentral')) {
      // v0.45: the publisher's description from the book's own page, read once for the week; none if it fails.
      try {
        const synopsis = readSynopsis(await get(book.url), book.title)
        if (synopsis) book = { ...book, synopsis, synopsisLang: langOf(synopsis) }
      } catch {
        /* no synopsis this week */
      }
    }
    if (book) {
      const next = [{ week, book }, ...kept].sort((a, b) => b.week.localeCompare(a.week))
      saveBookWeeks(next)
      return next
    }
  }
  return kept
}

/** Offline or not yet read: what's kept, with this week's book only if it was already chosen. */
export function keptBookWeeks(day: string): BookWeek[] {
  const week = weekStart(day)
  return loadBookWeeks().filter((w) => w.week <= week && w.week >= weeksFrom(week, -5))
}

/** The Barcelona libraries' shared catalogue (Aladí), searched by title. */
export const libraryUrl = (b: Book) => `https://aladi.diba.cat/search*cat/?searchtype=t&searcharg=${encodeURIComponent(b.title).replace(/%20/g, '+')}&submit=Cercar`

/** A calm colour for the drawn book (cream text on it stays ≥ 4.5:1), the same for a book on every phone. */
const SPINES = ['#4D6A5A', '#6B4F7A', '#80522F', '#3F5C7A', '#7A4F55', '#4E5E34', '#4F5E8A', '#6E5E33']
export const spineColor = (b: Book) => SPINES[hashId(b.id) % SPINES.length]

/* ------------------------------------------------------------------ "En voz alta": the shops' agendas */

export const GIGAMESH_ICS = 'https://calendar.google.com/calendar/ical/rful9nbapam12hqveggrfl8k90%40group.calendar.google.com/public/basic.ics'
export const LACENTRAL_AGENDA = 'https://www.lacentral.com/agenda/barcelona'

/** La Central's Barcelona agenda: `.evento` boxes with a date (DD.MM.YYYY, no time), the shop, and a title in lines
 * (book · author). Shop notices (opening hours) are skipped. Falls back to reading the box's text if the classes go. */
export function parseLaCentralAgenda(html: string, from: string, to: string): Gig[] {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const out = new Map<string, Gig>()
  const calm = (t: string) => (t.length > 3 && t === t.toUpperCase() && /\p{L}/u.test(t) ? t.charAt(0) + t.slice(1).toLowerCase() : t)
  for (const a of [...doc.querySelectorAll<HTMLAnchorElement>('a[href*="/agenda/barcelona/evento/"]')]) {
    const href = new URL(a.getAttribute('href') ?? '', 'https://www.lacentral.com/').href
    if (out.has(href)) continue
    const box = a.closest('.evento, li, article, .event, .item') ?? a.parentElement ?? a
    const text = lines(box)
    const date = (clean(box.querySelector('.evento__fecha')?.textContent) || text.join(' ')).match(/\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/)
    if (!date) continue
    const day = `${date[3]}-${date[2].padStart(2, '0')}-${date[1].padStart(2, '0')}`
    if (day < from || day > to) continue
    const titleEl = box.querySelector('.evento__titulo')
    const title = titleEl
      ? lines(titleEl).map(calm).reduce((acc, l) => (!acc ? l : l.startsWith('(') ? `${acc} ${l}` : `${acc} · ${l}`), '')
      : text.find((t) => !/\d{1,2}\.\d{1,2}\.\d{4}/.test(t) && !/^la central/i.test(t)) || ''
    if (!title || title.length > 160 || /horari|horario|tancat|cerrado/i.test(title)) continue
    const shop = clean(box.querySelector('.evento__ubicacion')?.textContent) || text.find((t) => /^la central/i.test(t))
    out.set(href, { id: `lacentral-${href.match(/(\d+)\/?$/)?.[1] ?? out.size}`, day, title, venue: shop || 'La Central', url: href })
  }
  return [...out.values()].sort((a, b) => a.day.localeCompare(b.day))
}

const NOT_BOOKS = /partidas|tancat|cerrado|juegos?\b|joc de taula|\(rol\)|riftbound|sorcery|one piece/i

/** Gigamesh's public calendar: readings, signings and book clubs in the window (times in Madrid). */
export function parseGigameshIcs(ics: string, from: string, to: string): Gig[] {
  const lines = ics.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/)
  const out: Gig[] = []
  let ev: Record<string, { v: string; p: string }> | null = null
  const unesc = (v: string) => v.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').replace(/\s+/g, ' ').trim()
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') ev = {}
    else if (line === 'END:VEVENT' && ev) {
      const s = ev.DTSTART
      const m = s?.v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})\d{2}(Z)?)?/)
      if (m) {
        let day = `${m[1]}-${m[2]}-${m[3]}`
        let time = m[4] ? `${m[4]}:${m[5]}` : undefined
        if (m[6] && m[4]) {
          const t = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]))
          const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t).map((x) => [x.type, x.value]))
          day = `${p.year}-${p.month}-${p.day}`
          time = `${p.hour}:${p.minute}`
        }
        // Books only: card-game afternoons, "Tancat" (closed) days and other all-day notes stay out; " +42" (the 42
        // festival's tag) is dropped from titles.
        const title = unesc(ev.SUMMARY?.v ?? '').replace(/\s*\+42\s*$/, '')
        if (title && time && !NOT_BOOKS.test(title) && day >= from && day <= to && !/CANCELLED/i.test(ev.STATUS?.v ?? '') && title.length <= 140)
          out.push({ id: `gigamesh-${unesc(ev.UID?.v ?? `${day}-${title}`).replace(/[^a-z0-9]+/gi, '').slice(0, 40)}`, day, time, title, venue: 'Gigamesh', url: 'https://gigamesh.com/actividades/' })
      }
      ev = null
    } else if (ev) {
      const i = line.indexOf(':')
      if (i < 1) continue
      const [name, ...params] = line.slice(0, i).split(';')
      ev[name.toUpperCase()] = { v: line.slice(i + 1), p: params.join(';') }
    }
  }
  return out.sort((a, b) => a.day.localeCompare(b.day) || (a.time ?? '99').localeCompare(b.time ?? '99'))
}

/** At most `n` readings for the page: the soonest, one per day first. */
export function fewReadings(events: Gig[], n = 3): Gig[] {
  const byDay = new Map<string, Gig>()
  for (const e of events) if (!byDay.has(e.day)) byDay.set(e.day, e)
  const first = [...byDay.values()].slice(0, n)
  const rest = events.filter((e) => !first.includes(e))
  return [...first, ...rest].slice(0, n).sort((a, b) => a.day.localeCompare(b.day) || (a.time ?? '99').localeCompare(b.time ?? '99'))
}
