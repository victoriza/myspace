import { useEffect, useState } from 'react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { useOnline } from '../../components/bits'
import { Icon } from '../../components/ui'
import { isSaved, type SavedItem } from '../../lib/cityplan'
import { bookOfWeek, fewReadings, keptBookWeeks, libraryUrl, loadBookWeeks, pickBook, prizeBooks, SHOPS, spineColor, type Book, type BookWeek } from '../../lib/books'
import type { Gig } from '../../lib/cityweek'
import { viaRelay } from '../../lib/fetchers'
import { weekStart } from '../../lib/rotation'
import { type Data, type Fmt, Row, SaveButton, useFormats } from './shared'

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
const readingItem = (g: Gig): SavedItem => ({ id: `read-${g.id}`, kind: 'libro', title: g.title, place: g.venue, day: g.day, time: g.time, url: g.url })

/** The book in the list kept on this phone (or the prize list), for the book's page. */
export const findBook = (id: string): Book | undefined => loadBookWeeks().find((w) => w.book.id === id)?.book ?? prizeBooks().find((b) => b.id === id)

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
    <section className="card city-book" aria-labelledby={`book-${b.id}`}>
      <Spine b={b} />
      <div className="city-book-text">
        <span className="city-food-kind">
          {t('cityTab.kinds.libro')}
          {b.prize ? <span className="city-food-price"> · {b.prize}</span> : null}
          <SaveButton saved={isSaved(data.plan, item.id)} title={b.title} onClick={() => data.toggle(item)} />
        </span>
        <h2 id={`book-${b.id}`} className="city-book-title"><a href={`#/city/libros/${encodeURIComponent(b.id)}`}>{b.title}</a></h2>
        {b.author ? <span className="city-book-author">{b.author}</span> : null}
        <span className="city-book-by">{t('cityTab.books.by', { shop: SHOPS[b.shop].name })}</span>
      </div>
    </section>
  )
}

function Readings({ data, f, list }: { data: Data; f: Fmt; list: Gig[] }) {
  if (!list.length) return null
  return (
    <ul className="card city-rows-list city-readings">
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
  const { current, past, waiting } = useBooks(data.today)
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
      {current ? <BookCard b={current.book} data={data} /> : waiting ? <div className="card city-book wait" aria-hidden="true"><span className="book-spine ghost" /></div> : <p className="city-empty">{t('cityTab.books.none')}</p>}
      {readings.length ? (
        <>
          <h2 className="city-h2">{t('cityTab.books.readings')}</h2>
          <Readings data={data} f={f} list={readings} />
        </>
      ) : null}
      {past.length ? (
        open ? (
          <section className="card city-day" aria-labelledby="books-past">
            <button className="calm-line city-food-past" aria-expanded onClick={() => setOpen(false)} id="books-past">
              <span className="calm-line-day">{t('cityTab.books.past')}</span>
              <span className="calm-line-count"> · {t('cityTab.books.books', { count: past.length })}</span>
              <span className="calm-line-chev open">{Icon.chevron}</span>
            </button>
            <ul className="city-rows-list calm-unfold">
              {past.map((w) => {
                const item = bookItem(w.book)
                return <Row key={w.week} kind="libro" when="" title={w.book.title} place={[w.book.author, `${ago(w.week, monday, t)} · ${SHOPS[w.book.shop].name}`].filter(Boolean).join(' · ')} href={`#/city/libros/${encodeURIComponent(w.book.id)}`} saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} />
              })}
            </ul>
          </section>
        ) : (
          <button className="card calm-line" aria-expanded={false} onClick={() => setOpen(true)}>
            <span className="calm-line-day">{t('cityTab.books.past')}</span>
            <span className="calm-line-count"> · {t('cityTab.books.books', { count: past.length })}</span>
            <span className="calm-line-chev">{Icon.chevron}</span>
          </button>
        )
      ) : null}
      <p className="city-source">{t('cityTab.books.foot')}</p>
    </div>
  )
}

/** One book: who recommends it, where to borrow or buy it, save it for the weekend. */
export function BookPageView({ data, id }: { data: Data; id: string }) {
  const { t } = useTranslation()
  useBooks(data.today) // keeps the list fresh if this page is opened first
  const b = findBook(id)
  if (!b) return <p className="city-empty">{t('cityTab.books.gone')}</p>
  const item = bookItem(b)
  const saved = isSaved(data.plan, item.id)
  const shop = SHOPS[b.shop].name
  return (
    <div className="city-stack city-book-page">
      <div className="city-book-hero">
        <Spine b={b} big />
        <div>
          {b.author ? <p className="city-book-author">{b.author}</p> : null}
          <p className="city-book-by">{b.prize ?? t('cityTab.books.by', { shop })}</p>
        </div>
      </div>
      <h2 className="city-h2">{t('cityTab.books.where')}</h2>
      <ul className="card city-food-refs">
        <li>
          <a href={b.url} target="_blank" rel="noopener noreferrer">
            <span><strong>{b.prize ? b.prize : shop}</strong></span>
            {Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span>
          </a>
        </li>
      </ul>
      <h2 className="city-h2">{t('cityTab.books.read')}</h2>
      <ul className="card city-food-refs">
        <li>
          <a href={libraryUrl(b)} target="_blank" rel="noopener noreferrer">
            <span><strong>{t('cityTab.books.library')}</strong><span className="muted small">{t('cityTab.books.libraryNote')}</span></span>
            {Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span>
          </a>
        </li>
        {b.shop !== 'llibreter' ? (
          <li>
            <a href={b.url} target="_blank" rel="noopener noreferrer">
              <span><strong>{t('cityTab.books.buy', { shop })}</strong></span>
              {Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span>
            </a>
          </li>
        ) : null}
      </ul>
      <div className="city-food-acts one">
        <button className={`btn-primary city-btn${saved ? ' on' : ''}`} aria-pressed={saved} onClick={() => data.toggle(item)}>{saved ? t('cityTab.books.savedForWeekend') : t('cityTab.books.forWeekend')}</button>
      </div>
    </div>
  )
}

/** The week view: one line, this week's book. */
export function BooksWeekMini({ data }: { data: Data }) {
  const { t } = useTranslation()
  const { current } = useBooks(data.today)
  if (!current) return null
  const b = current.book
  const item = bookItem(b)
  return (
    <section className="card city-day city-book-mini" aria-labelledby="city-book-mini">
      <h3 className="city-day-label" id="city-book-mini">{t('cityTab.books.mini', { shop: SHOPS[b.shop].name })}</h3>
      <ul className="city-rows-list">
        <Row kind="libro" when="" title={b.title} place={b.author} href={`#/city/libros/${encodeURIComponent(b.id)}`} saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} />
      </ul>
    </section>
  )
}

/** Finde: only when a bookshop has something on that weekend. */
export function BooksWeekendIdea({ data }: { data: Data }) {
  const { t } = useTranslation()
  const sat = (() => {
    const d = new Date(`${data.today}T12:00:00`)
    d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7))
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })()
  const sun = (() => {
    const d = new Date(`${sat}T12:00:00`)
    d.setDate(d.getDate() + 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })()
  const list = fewReadings((data.week?.readings ?? []).filter((g) => (g.day === sat || g.day === sun) && g.day >= data.today), 2)
  const f = useFormats()
  if (!list.length) return null
  return (
    <section className="card city-day city-book-mini" aria-labelledby="city-book-idea">
      <h3 className="city-day-label" id="city-book-idea">{t('cityTab.books.weekendIdea')}</h3>
      <ul className="city-rows-list">
        {list.map((g) => {
          const item = readingItem(g)
          return <Row key={g.id} kind="libro" when={`${f.weekday(g.day)}${g.time ? ` ${g.time}` : ''}`} title={g.title} place={g.venue} href={g.url} saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} />
        })}
      </ul>
    </section>
  )
}
