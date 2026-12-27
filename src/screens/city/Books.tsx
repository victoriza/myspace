import { useEffect, useState } from 'react'
import { toPath } from '../../lib/paths'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { useOnline } from '../../components/bits'
import { WaitCards } from '../../components/Cosy'
import { DetailHead, EndMark, Group, line } from '../../components/Rows'
import { isSaved, type SavedItem } from '../../lib/cityplan'
import { KITS, kitFor } from '../../lib/citykit'
import { bookOfWeek, fewReadings, goodreadsBooks, goodreadsUrl, keptBookWeeks, libraryUrl, loadBookWeeks, pickBook, prizeBooks, SHOPS, type Book, type BookWeek } from '../../lib/books'
import type { Gig } from '../../lib/cityweek'
import { viaRelay } from '../../lib/fetchers'
import { weekStart } from '../../lib/rotation'
import { type Data, dayName, type Fmt, Gone, LinksGroup, MoreRow, type PlanRow, Row, SaveButton } from './shared'
import { Synopsis } from './Cinema'
import type { Lang } from '../../lib/types'

/**
 * v0.30 — Libros: one book a week, each week from a different bookshop (Gigamesh, La Central, the Premi Llibreter
 * list), drawn as a spine — no covers, nothing copied. Plus a few readings from the shops' agendas ("En voz alta").
 */

// One read of the shops per week and visit, shared by the page, the week's line and Finde.
let pending: { week: string; p: Promise<BookWeek[]> } | null = null

export function useBooks(today: string, city?: string) {
  const online = useOnline()
  const week = weekStart(today)
  // v0.68: a city kit with its own hand-picked books (a trip) turns through them; nothing read, nothing kept.
  const picks = kitFor(city)?.bookPicks
  const [weeks, setWeeks] = useState<BookWeek[]>(() => keptBookWeeks(today))
  const has = weeks.some((w) => w.week === week)
  useEffect(() => {
    if (picks || has || !online) return
    let alive = true
    if (!pending || pending.week !== week) pending = { week, p: bookOfWeek(today, viaRelay) }
    void pending.p.then((ws) => alive && setWeeks(ws)).catch(() => undefined)
    return () => {
      alive = false
    }
  }, [picks, has, online, today, week])
  if (picks) {
    const book = pickBook(picks, week, [])
    return { current: book ? { week, book } : undefined, past: [] as BookWeek[], waiting: false }
  }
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
export const findBook = (id: string): Book | undefined => loadBookWeeks().find((w) => w.book.id === id)?.book ?? [...prizeBooks(), ...goodreadsBooks(), ...Object.values(KITS).flatMap((k) => k.bookPicks ?? [])].find((b) => b.id === id)

const bookRow = (b: Book, data: Data, meta?: string): PlanRow => {
  const item = bookItem(b)
  return { kind: 'libro', title: b.title, meta, href: toPath(['city', 'libros', b.id]), saved: isSaved(data.plan, item.id), onSave: () => data.toggle(item) }
}

const ago = (week: string, now: string, t: TFunction) => {
  const n = Math.round((Date.parse(`${now}T12:00:00Z`) - Date.parse(`${week}T12:00:00Z`)) / (7 * 86400000))
  return n <= 1 ? t('cityTab.books.lastWeek') : t('cityTab.books.weeksAgo', { count: n })
}

/** Who picked it: the award, the reason (a city's own picks: «Para leer en Edimburgo»), or the shop. */
const bookBy = (b: Book, t: TFunction, lang: Lang) => b.prize ?? (b.shop === 'picked' && b.category ? b.category[lang] ?? b.category.es : t('cityTab.books.by', { shop: SHOPS[b.shop].name }))

/** Mid-sentence: «recomendado por La Central». */
const inLine = (s: string) => s.replace(/^(Recom|Pick)/, (x) => x.toLowerCase())

export function BooksView({ data, f }: { data: Data; f: Fmt }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Lang
  const { current, past, waiting } = useBooks(data.weekDay, data.city)
  const [open, setOpen] = useState(false)
  const monday = weekStart(data.today)
  const readings = fewReadings((data.week?.readings ?? []).filter((g) => g.day >= data.today), 3)
  return (
    <>
      {current ? <Group id="book-week" title={t('cityTab.books.week')}><ul><Row {...bookRow(current.book, data, line(current.book.author, inLine(bookBy(current.book, t, lang))))} /></ul></Group> : waiting ? <WaitCards text={t('cityTab.waiting')} count={1} /> : <p className="page-empty">{t('cityTab.books.none')}</p>}
      {readings.length ? (
        <Group id="readings" className="readings" title={t('cityTab.books.readings')}>
          <ul>
            {readings.map((g) => {
              const item = readingItem(g)
              return <Row key={g.id} kind="libro" time={g.time} title={g.title} meta={line(dayName(g.day, data.today, f), g.venue)} href={g.url} saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} />
            })}
          </ul>
        </Group>
      ) : null}
      {past.length ? (
        <Group className={open ? 'day-open' : ''}>
          <ul>
            {open ? past.map((w) => <Row key={w.week} {...bookRow(w.book, data, line(w.book.author, ago(w.week, monday, t), SHOPS[w.book.shop].name))} />) : null}
            <MoreRow open={open} count={past.length} label={t('cityTab.books.past')} onToggle={() => setOpen((v) => !v)} />
          </ul>
        </Group>
      ) : null}
      <EndMark title={t('cityTab.endTitle')} />
    </>
  )
}

/** One book: who recommends it, what it's about, where to borrow or buy it. */
export function BookPageView({ data, id }: { data: Data; id: string }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Lang
  useBooks(data.weekDay, data.city) // keeps the list fresh if this page is opened first
  const b = findBook(id)
  if (!b) return <Gone text={t('cityTab.books.gone')} view="libros" />
  const item = bookItem(b)
  const shop = SHOPS[b.shop].name
  return (
    <>
      <DetailHead
        icon="libro"
        tone="libro"
        title={b.author || b.title}
        meta={b.shop === 'goodreads' ? t('cityTab.books.byReaders') : bookBy(b, t, lang)}
        end={<SaveButton saved={isSaved(data.plan, item.id)} title={b.title} onClick={() => data.toggle(item)} />}
      />
      {/* v0.45: a short synopsis — ours for the hand-picked lists, the publisher's from the shop's page otherwise. */}
      {b.blurb || b.synopsis ? <div className="prose">{b.blurb ? <Synopsis text={b.blurb[lang] ?? b.blurb.es} /> : <Synopsis text={b.synopsis!} lang={b.synopsisLang} />}</div> : null}
      <LinksGroup id="book-where" title={t('cityTab.books.where')} links={[{ key: 'where', name: b.prize ?? (b.shop === 'picked' ? 'Wikipedia' : shop), meta: b.category ? b.category[lang] ?? b.category.es : undefined, href: b.url, icon: 'star', tone: 'libro' }]} />
      <LinksGroup id="book-read" title={t('cityTab.books.read')} links={[
        // Aladí is Barcelona's libraries' catalogue: only there.
        ...(data.city === 'barcelona' ? [{ key: 'library', name: t('cityTab.books.library'), meta: t('cityTab.books.libraryNote'), href: libraryUrl(b), icon: 'libro' as const, tone: 'libro' as const }] : []),
        ...(b.shop === 'gigamesh' || b.shop === 'lacentral' ? [{ key: 'buy', name: t('cityTab.books.buy', { shop }), meta: shop, href: b.url, icon: 'link' as const }] : []),
        { key: 'goodreads', name: t('cityTab.books.goodreads'), meta: t('cityTab.books.goodreadsNote'), href: goodreadsUrl(b), icon: 'link' },
      ]} />
    </>
  )
}

/** This week's book, as a row of «Para comer y leer». */
export function BookWeekRow({ data }: { data: Data }) {
  const { t } = useTranslation()
  const { current } = useBooks(data.weekDay, data.city)
  return current ? <Row {...bookRow(current.book, data, line(current.book.author, t('cityTab.books.week').toLowerCase()))} /> : null
}
