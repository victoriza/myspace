import { useEffect, useState } from 'react'
import { toPath } from '../../lib/paths'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { useOnline } from '../../components/bits'
import { Icon } from '../../components/ui'
import { isSaved, type SavedItem } from '../../lib/cityplan'
import { bookOfWeek, fewReadings, goodreadsBooks, goodreadsUrl, keptBookWeeks, libraryUrl, loadBookWeeks, pickBook, prizeBooks, SHOPS, spineColor, type Book, type BookWeek } from '../../lib/books'
import type { Gig } from '../../lib/cityweek'
import { viaRelay } from '../../lib/fetchers'
import { weekStart } from '../../lib/rotation'
import { type Data, type Fmt, Row, SaveButton, SaveWide, Gone } from './shared'
import { Synopsis } from './Cinema'
import type { Lang } from '../../lib/types'

/**
 * v0.30 — Libros: one book a week, each week from a different bookshop (Gigamesh, La Central, the Premi Llibreter
 * list), drawn as a spine — no covers, nothing copied. Plus a few readings from the shops' agendas ("En voz alta").
 */

// One read of the shops per week and visit, shared by the page, the week's line and Finde.
let pending: { week: string; p: Promise<BookWeek[]> } | null = null

export function useBooks(today: string) {
  const online = useOnline()
  const week = weekStart(today)
  const [weeks, setWeeks] = useState<BookWeek[]>(() => keptBookWeeks(today))
  const has = weeks.some((w) => w.week === week)
  useEffect(() => {
    if (has || !online) return
    let alive = true
    if (!pending || pending.week !== week) pending = { week, p: bookOfWeek(today, viaRelay) }
    void pending.p.then((ws) => alive && setWeeks(ws)).catch(() => undefined)
    return () => {
      alive = false
    }
  }, [has, online, today, week])
  const current = weeks.find((w) => w.week === week) ?? (!online ? fallbackWeek(week, weeks) : undefined)
  const past = weeks.filter((w) => w.week < week).sort((a, b) => b.week.localeCompare(a.week))
  return { current, past, waiting: !current }
}

/** Offline with nothing kept: a prize book for now (not kept, so the shops get their turn once online). */
function fallbackWeek(week: string, weeks: BookWeek[]): BookWeek | undefined {
  const book = pickBook(prizeBooks(), week, weeks.map((w) => w.book))
  return book ? { week, book } : undefined
}

export const bookItem = (b: Book): SavedItem => ({ id: `book-${b.id}`, kind: 'libro', title: b.title, place: b.author, url: b.url })
export const readingItem = (g: Gig): SavedItem => ({ id: `read-${g.id}`, kind: 'libro', title: g.title, place: g.venue, day: g.day, time: g.time, url: g.url })

/** The book in the list kept on this phone (or the prize list), for the book's page. */
export const findBook = (id: string): Book | undefined => loadBookWeeks().find((w) => w.book.id === id)?.book ?? [...prizeBooks(), ...goodreadsBooks()].find((b) => b.id === id)

/** A drawn book (never the real cover): its colour, a darker spine edge, the title and the author. Decorative. */
export function Spine({ b, big }: { b: Book; big?: boolean }) {
  return (
    <span className={`book-spine${big ? ' big' : ''}`} style={{ ['--spine' as string]: spineColor(b) }} aria-hidden="true">
      <span className="book-spine-title">{b.title}</span>
      {b.author ? <span className="book-spine-author">{b.author}</span> : null}
    </span>
  )
}

export function BookCard({ b, data }: { b: Book; data: Data }) {
  const { t } = useTranslation()
  const item = bookItem(b)
  return (
    <section className="city-book" aria-labelledby={`book-${b.id}`}>
      <Spine b={b} />
      <div className="city-book-text">
        <span className="city-food-kind">
          {t('cityTab.kinds.libro')}
          {b.prize ? <span className="city-food-price"> · {b.prize}</span> : null}
          <SaveButton saved={isSaved(data.plan, item.id)} title={b.title} onClick={() => data.toggle(item)} />
        </span>
        <h2 id={`book-${b.id}`} className="city-book-title"><a href={toPath(['city', 'libros', b.id])}>{b.title}</a></h2>
        {b.author ? <span className="city-book-author">{b.author}</span> : null}
        <span className="city-book-by">{t('cityTab.books.by', { shop: SHOPS[b.shop].name })}</span>
      </div>
    </section>
  )
}

function Readings({ data, f, list }: { data: Data; f: Fmt; list: Gig[] }) {
  if (!list.length) return null
  return (
    <ul className="city-rows-list city-readings">
      {list.map((g) => {
        const item = readingItem(g)
        return <Row key={g.id} kind="libro" when={f.day(g.day)} title={g.title} place={g.time ? `${g.time} · ${g.venue}` : g.venue} href={g.url} saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} />
      })}
    </ul>
  )
}

const ago = (week: string, now: string, t: TFunction) => {
  const n = Math.round((Date.parse(`${now}T12:00:00Z`) - Date.parse(`${week}T12:00:00Z`)) / (7 * 86400000))
  return n <= 1 ? t('cityTab.books.lastWeek') : t('cityTab.books.weeksAgo', { count: n })
}

export function BooksView({ data, f }: { data: Data; f: Fmt }) {
  const { t } = useTranslation()
  const { current, past, waiting } = useBooks(data.weekDay)
  const [open, setOpen] = useState(false)
  const monday = weekStart(data.today)
  const end = (() => {
    const d = new Date(`${monday}T12:00:00`)
    d.setDate(d.getDate() + 6)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })()
  const readings = fewReadings((data.week?.readings ?? []).filter((g) => g.day >= data.today), 3)
  const range = f.range(monday, end)
  return (
    <div className="city-stack">
      <h2 className="city-h2 city-food-h2">{t('cityTab.books.week')} <span>{range.month ? t('cityTab.weekRange', range) : t('cityTab.weekRangeX', range)}</span></h2>
      {current ? <BookCard b={current.book} data={data} /> : waiting ? <div className="city-book wait" aria-hidden="true"><span className="book-spine ghost" /></div> : <p className="city-empty">{t('cityTab.books.none')}</p>}
      {readings.length ? (
        <>
          <h2 className="city-h2">{t('cityTab.books.readings')}</h2>
          <Readings data={data} f={f} list={readings} />
        </>
      ) : null}
      {past.length ? (
        open ? (
          <section className="city-day" aria-labelledby="books-past">
            <button className="calm-line city-food-past" aria-expanded onClick={() => setOpen(false)} id="books-past">
              <span className="calm-line-day">{t('cityTab.books.past')}</span>
              <span className="calm-line-count">{t('cityTab.books.books', { count: past.length })}</span>
              <span className="calm-line-chev open">{Icon.chevron}</span>
            </button>
            <ul className="city-rows-list calm-unfold">
              {past.map((w) => {
                const item = bookItem(w.book)
                return <Row key={w.week} kind="libro" when="" title={w.book.title} place={[w.book.author, `${ago(w.week, monday, t)} · ${SHOPS[w.book.shop].name}`].filter(Boolean).join(' · ')} href={toPath(['city', 'libros', w.book.id])} saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} />
              })}
            </ul>
          </section>
        ) : (
          <button className="calm-line" aria-expanded={false} onClick={() => setOpen(true)}>
            <span className="calm-line-day">{t('cityTab.books.past')}</span>
            <span className="calm-line-count">{t('cityTab.books.books', { count: past.length })}</span>
            <span className="calm-line-chev">{Icon.chevron}</span>
          </button>
        )
      ) : null}
    </div>
  )
}

/** One book: who recommends it, where to borrow or buy it, save it for the weekend. */
export function BookPageView({ data, id }: { data: Data; id: string }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Lang
  useBooks(data.weekDay) // keeps the list fresh if this page is opened first
  const b = findBook(id)
  if (!b) return <Gone text={t('cityTab.books.gone')} view="libros" />
  const item = bookItem(b)
  const saved = isSaved(data.plan, item.id)
  const shop = SHOPS[b.shop].name
  return (
    <div className="city-stack city-book-page">
      <div className="city-book-hero">
        <Spine b={b} big />
        <div>
          {b.author ? <p className="city-book-author">{b.author}</p> : null}
          <p className="city-book-by">{b.shop === 'goodreads' ? t('cityTab.books.byReaders') : b.prize ?? t('cityTab.books.by', { shop })}</p>
        </div>
      </div>
      {/* v0.45: a short synopsis — ours for the hand-picked lists, the publisher's from the shop's page otherwise. */}
      {b.blurb ? <Synopsis text={b.blurb[lang] ?? b.blurb.es} /> : b.synopsis ? <Synopsis text={b.synopsis} lang={b.synopsisLang} /> : null}
      <h2 className="city-h2">{t('cityTab.books.where')}</h2>
      <ul className="city-food-refs">
        <li>
          <a href={b.url} target="_blank" rel="noopener noreferrer">
            <span><strong>{b.prize ? b.prize : shop}</strong>{b.category ? <span className="muted small">{b.category[lang] ?? b.category.es}</span> : null}</span>
            {Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span>
          </a>
        </li>
      </ul>
      <h2 className="city-h2">{t('cityTab.books.read')}</h2>
      <ul className="city-food-refs">
        <li>
          <a href={libraryUrl(b)} target="_blank" rel="noopener noreferrer">
            <span><strong>{t('cityTab.books.library')}</strong><span className="muted small">{t('cityTab.books.libraryNote')}</span></span>
            {Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span>
          </a>
        </li>
        {b.shop === 'gigamesh' || b.shop === 'lacentral' ? (
          <li>
            <a href={b.url} target="_blank" rel="noopener noreferrer">
              <span><strong>{t('cityTab.books.buy', { shop })}</strong></span>
              {Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span>
            </a>
          </li>
        ) : null}
        <li>
          <a href={goodreadsUrl(b)} target="_blank" rel="noopener noreferrer">
            <span><strong>{t('cityTab.books.goodreads')}</strong><span className="muted small">{t('cityTab.books.goodreadsNote')}</span></span>
            {Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span>
          </a>
        </li>
      </ul>
      <div className="city-food-acts one">
        <SaveWide saved={saved} onClick={() => data.toggle(item)} />
      </div>
    </div>
  )
}

/** The week view: this week's book, drawn, with a few words about it. */
export function BooksWeekMini({ data }: { data: Data }) {
  const { t, i18n } = useTranslation()
  const { current } = useBooks(data.weekDay)
  if (!current) return null
  const b = current.book
  const item = bookItem(b)
  const about = b.blurb ? b.blurb[i18n.language as Lang] ?? b.blurb.es : b.synopsis
  return (
    <section className="city-book city-book-mini" aria-labelledby="city-book-mini">
      <Spine b={b} big />
      <div className="city-book-text">
        <h2 className="city-h2" id="city-book-mini">{t('cityTab.books.week')}</h2>
        <h3 className="city-book-title"><a href={toPath(['city', 'libros', b.id])}>{b.title}</a></h3>
        {b.author ? <span className="city-book-author">{b.author}</span> : null}
        {about ? <p className="city-book-about" lang={b.blurb ? undefined : b.synopsisLang}>{about}</p> : null}
        <span className="city-book-by">{b.prize ?? t('cityTab.books.by', { shop: SHOPS[b.shop].name })}</span>
      </div>
      <SaveButton saved={isSaved(data.plan, item.id)} title={b.title} onClick={() => data.toggle(item)} />
    </section>
  )
}
