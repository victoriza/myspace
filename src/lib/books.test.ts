import { beforeEach, describe, expect, it } from 'vitest'
import { authorName, bookOfWeek, fewReadings, goodreadsBooks, goodreadsUrl, langOf, libraryUrl, loadBookWeeks, parseGigamesh, parseGigameshIcs, parseLaCentral, parseLaCentralAgenda, pickBook, prizeBooks, readSynopsis, sourcesFor, spineColor } from './books'

// Shaped like the real pages (December 2026): headings around the lists, product boxes with title, author, price.
const GIGAMESH = `<html><body>
<h2>Los más vendidos</h2><ul><li class="product"><a href="https://gigamesh.com/dune/"><h2 class="woocommerce-loop-product__title">Dune</h2></a><span>Frank Herbert</span><span>24,00 €</span></li></ul>
<h2>Recomendaciones</h2>
<ul class="products">
  <li class="product"><a href="https://gigamesh.com/el-zoo-de-papel/"><img alt="El zoo de papel"><h2 class="woocommerce-loop-product__title">El zoo de papel – Firmado</h2></a><span class="autor">Ken Liu</span><span>22,90 €</span><a href="?add-to-cart=123">Añadir al carrito</a></li>
  <li class="product"><a href="https://gigamesh.com/gideon-la-novena/"><h2 class="woocommerce-loop-product__title">Gideon la Novena</h2></a><span>Tamsyn Muir</span><span>21,00 €</span></li>
  <li><a href="https://gigamesh.com/libro/fantasia/">Fantasía</a></li>
</ul>
<h2>Visto recientemente</h2><ul><li class="product"><a href="https://gigamesh.com/otro/"><h2>Otro</h2></a></li></ul>
</body></html>`

const LACENTRAL = `<html><body>
<h1>La Central, llibreria online</h1>
<h2>Novetats destacades</h2>
<div class="item"><a href="/radden-keefe-patrick/el-imperi-del-dolor/9788412345678"><img alt="x"></a><a href="/radden-keefe-patrick/el-imperi-del-dolor/9788412345678">El imperi del dolor</a><span>Radden Keefe, Patrick</span><span>24,90 €</span></div>
<div class="item"><a href="https://www.lacentral.com/pujadas-irene/la-intrusa/9788412793918">La intrusa</a><span>Pujadas, Irene</span></div>
<h2>Temàtiques i Ressenyes</h2>
<div class="item"><a href="/x/y/9781111111111">Ressenya</a></div>
</body></html>`

describe('Libros: reading the bookshops', () => {
  it('Gigamesh: only the "Recomendaciones" list, titles without "Firmado", authors from the box', () => {
    const books = parseGigamesh(GIGAMESH)
    expect(books.map((b) => b.title)).toEqual(['El zoo de papel', 'Gideon la Novena'])
    expect(books[0]).toMatchObject({ author: 'Ken Liu', url: 'https://gigamesh.com/el-zoo-de-papel/', shop: 'gigamesh' })
    expect(books[1].author).toBe('Tamsyn Muir')
  })

  it('La Central: the books between "Novetats destacades" and "Temàtiques i Ressenyes", authors turned round', () => {
    const books = parseLaCentral(LACENTRAL)
    expect(books.map((b) => [b.title, b.author])).toEqual([
      ['El imperi del dolor', 'Patrick Radden Keefe'],
      ['La intrusa', 'Irene Pujadas'],
    ])
    expect(books[0].url).toBe('https://www.lacentral.com/radden-keefe-patrick/el-imperi-del-dolor/9788412345678')
    expect(authorName('Garcés, Marina')).toBe('Marina Garcés')
    expect(authorName('Ken Liu')).toBe('Ken Liu')
  })

  it('a page that changed shape gives nothing (and the week moves on)', () => {
    expect(parseGigamesh('<html><body><h1>Nuevo diseño</h1></body></html>')).toEqual([])
    expect(parseLaCentral('<html><body></body></html>')).toEqual([])
  })

  it("La Central's agenda: dated readings in the window, title lines joined, no shop notices", () => {
    const ev = (id: string, date: string, shop: string, title: string) =>
      `<div class="evento"><a class="evento__enlace" href="/agenda/barcelona/evento/${id}"><div class="evento__caption"><div class="evento__fecha">${date}</div><div class="evento__ubicacion">${shop}</div></div></a><div class="evento__descripcion"><div class="evento__titulo">${title}</div><div class="evento__autor">Presentació a càrrec de l'autora</div> Editorial</div></div>`
    const html = [
      ev('les-tortugues-192824', '11.12.2026', 'La Central (c/ Mallorca)', '<strong><em>Les tortugues</em><br> Veza Canetti</strong>'),
      ev('el-mico-monkey-192819', '12.12.2026', 'La Central de Consell de Cent', '<strong>ACTIVITAT INFANTIL</strong><br><em><strong>El mico Monkey</strong></em>'),
      ev('horaris-especials-de-nadal-99', '12.12.2026', 'La Central del Raval', 'Horaris especials de Nadal'),
      ev('lluny-456', '30.01.2027', 'La Central del Raval', 'Lluny'),
    ].join('')
    expect(parseLaCentralAgenda(html, '2026-12-10', '2026-12-17')).toEqual([
      { id: 'lacentral-192824', day: '2026-12-11', title: 'Les tortugues · Veza Canetti', venue: 'La Central (c/ Mallorca)', url: 'https://www.lacentral.com/agenda/barcelona/evento/les-tortugues-192824' },
      { id: 'lacentral-192819', day: '2026-12-12', title: 'Activitat infantil · El mico Monkey', venue: 'La Central de Consell de Cent', url: 'https://www.lacentral.com/agenda/barcelona/evento/el-mico-monkey-192819' },
    ])
  })

  it("Gigamesh's calendar: events in Madrid time", () => {
    const e = (start: string, summary: string) => ['BEGIN:VEVENT', `UID:${summary}`, `DTSTART${start.length === 8 ? ';VALUE=DATE' : ''}:${start}`, 'STATUS:CONFIRMED', `SUMMARY:${summary}`, 'END:VEVENT']
    const ics = ['BEGIN:VCALENDAR', ...e('20261212T170000Z', 'Firma de Catriona Ward +42'), ...e('20260101T170000Z', 'Antes'), ...e('20261212T100000Z', 'Partidas de presentación One Piece'), ...e('20261214', 'Tancat'), 'END:VCALENDAR'].join('\r\n')
    const ev = parseGigameshIcs(ics, '2026-12-10', '2026-12-17')
    expect(ev).toHaveLength(1)
    expect(ev[0]).toMatchObject({ day: '2026-12-12', time: '18:00', title: 'Firma de Catriona Ward', venue: 'Gigamesh' })
  })

  it('a few readings: soonest first, one per day before a second on the same day', () => {
    const g = (id: string, day: string, time?: string) => ({ id, day, time, title: id, venue: 'x' })
    expect(fewReadings([g('a', '2026-12-11', '18:00'), g('b', '2026-12-11', '19:00'), g('c', '2026-12-12'), g('d', '2026-12-13')], 3).map((x) => x.id)).toEqual(['a', 'c', 'd'])
  })
})

describe('Libros: the book of the week', () => {
  beforeEach(() => localStorage.clear())

  it('turns between the shops each week', () => {
    expect(sourcesFor('2026-12-10')[0]).not.toBe(sourcesFor('2026-12-17')[0])
    expect(new Set([0, 1, 2].map((n) => sourcesFor(`2026-12-${String(7 + n * 7).padStart(2, '0')}`)[0])).size).toBe(3)
  })

  it('is kept for the whole week, and a failing shop passes quietly to the next', async () => {
    const asked: string[] = []
    const get = async (url: string) => {
      asked.push(url)
      throw new Error('down')
    }
    const first = await bookOfWeek('2026-12-10', get)
    expect(first[0].book.shop).toBe('llibreter') // both shops failed → the prize list
    const again = await bookOfWeek('2026-12-13', async () => GIGAMESH)
    expect(again[0].book.id).toBe(first[0].book.id)
    expect(loadBookWeeks()).toHaveLength(1)
  })

  it("never repeats a recent week's book", () => {
    const list = prizeBooks()
    const past = list.slice(0, list.length - 1)
    expect(pickBook(list, '2026-12-07', past)?.id).toBe(list[list.length - 1].id)
    expect(pickBook(list, '2026-12-07', list)).toBeNull()
  })

  it('links to the library catalogue by title, and draws each book in its own steady colour', () => {
    const b = prizeBooks()[1]
    expect(libraryUrl(b)).toContain('aladi.diba.cat')
    expect(libraryUrl(b)).toContain('searcharg=La+passi%C3%B3+dels+estranys')
    expect(spineColor(b)).toBe(spineColor({ ...b }))
  })
})

describe('v0.45 — Goodreads turn, synopses, the Goodreads link', () => {
  it('four sources take turns: each one comes back every 4 weeks', () => {
    const firsts = [0, 1, 2, 3].map((n) => sourcesFor(`2026-12-${String(7 + n * 7).padStart(2, '0')}`)[0])
    expect(new Set(firsts).size).toBe(4)
    expect(firsts).toContain('goodreads')
  })
  it('the Goodreads books carry the award, a category and our own synopsis in three languages', () => {
    const list = goodreadsBooks()
    expect(list.length).toBeGreaterThanOrEqual(5)
    for (const b of list) {
      expect(b.prize).toBe('Goodreads Choice Awards 2026')
      for (const l of ['es', 'ca', 'en'] as const) {
        expect(b.blurb?.[l].length).toBeGreaterThan(60)
        expect(b.blurb?.[l].length).toBeLessThan(320)
        expect(b.category?.[l]).toBeTruthy()
      }
    }
    for (const b of prizeBooks()) expect(b.blurb?.ca).toBeTruthy()
  })
  it('a Goodreads link searches by title and author', () => {
    expect(goodreadsUrl({ id: 'x', title: 'Cop de llum', author: 'Rita Bullwinkel', url: '', shop: 'lacentral' })).toBe('https://www.goodreads.com/search?q=Cop%20de%20llum%20Rita%20Bullwinkel')
  })
  it('reads the publisher’s description from a shop page: a description block first, else the meta description', () => {
    const lc = `<html><head><meta name="description" content="Cop de llum, de Rita Bullwinkel. Vuit noies..."></head><body><header><p class="description">Menú</p></header>
      <div class="libro__sinopsis"><h3>Sinopsi</h3><p>Vuit noies de menys de divuit anys es disputen el títol de millor boxejadora jove del país en un gimnàs de Reno. Cada combat obre la vida d’una d’elles. És una novel·la breu i intensa. Una quarta frase que ja fa massa llarg el text i que hauria de quedar fora del tot perquè el límit és de cinc-centes vint lletres, aproximadament, i aquesta frase continua i continua sense parar gens ni mica per assegurar-nos que el tall funciona com cal fins al final de tot plegat, fins i tot més enllà del que caldria en un text normal de contraportada.</p></div></body></html>`
    const s = readSynopsis(lc, 'Cop de llum')!
    expect(s.startsWith('Vuit noies')).toBe(true)
    expect(s).toContain('novel·la breu')
    expect(s.length).toBeLessThanOrEqual(600)
    expect(langOf(s)).toBe('ca')
    // Gigamesh-like page: only the meta description, which just repeats the title → nothing.
    expect(readSynopsis('<html><head><meta name="description" content="El zoo de papel"></head><body></body></html>', 'El zoo de papel')).toBeNull()
    const es = readSynopsis('<html><head><meta property="og:description" content="Una antología con quince relatos de Ken Liu, el primer libro que ganó los tres grandes premios del género el mismo año."></head></html>', 'El zoo de papel')
    expect(es).toContain('quince relatos')
    expect(langOf(es!)).toBe('es')
  })
})
