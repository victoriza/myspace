import { Fragment, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { calmCase, lineup } from '../lib/titles'
import { firstInVisit, navigateToTitle } from '../lib/motion'
import { useDayState, useRestoreScroll } from '../lib/remember'
import { CAP_TONIGHT, capFor, pickCalm, rank, type Candidate } from '../lib/calm'
import { useTranslation } from 'react-i18next'
import { Glyph, MiniLoader, WaitCards, weatherIconFor } from '../components/Cosy'
import { SkyStrip } from '../components/Sky'
import { useOnline } from '../components/bits'
import { BottomNav, Header, Icon, Segmented } from '../components/ui'
import { isSaved, planIcs, planText, prunePlan, toggleSaved, type SavedItem, type SavedPlan } from '../lib/cityplan'
import { FOOD, foodMap, fromPoint, GUIDE_NAMES, pastFood, walkMinutes, weekFood, weekStart, type FoodPlace } from '../lib/food'
import { CINEMAS, dateOf, hasCityTab, fetchCityWeek, highlights, isFresh, weekendOf, windowDays, ymd, type AgendaItem, type CityWeek, type Film, type Gig, type GigSource, type Session } from '../lib/cityweek'
import { viaRelay } from '../lib/fetchers'
import { toast } from '../components/Toast'
import { shareUrl } from '../lib/familyshare'
import { moreLinks } from '../lib/plans'
import { loadCityPlan, loadCityWeek, saveCityPlan, saveCityWeek } from '../lib/storage'
import { cityById, clock, sunTimes } from '../lib/sun'
import type { Lang } from '../lib/types'
import { forecastFor, isWet, kindOf, type DayForecast } from '../lib/weather'
import { sunsetSpot, weekendWalk, type Outdoor } from '../lib/outdoors'
import { GENRES, matchVenue, MORE_MUSIC_LINKS, type MoreGroup, regularOn, VENUES, venueMap, venuesFor, type Genre, type Venue } from '../lib/venues'
import { go } from '../router'
import { useApp } from '../state'
import type { TFunction } from 'i18next'

/** The day after a YYYY-MM-DD day. */
const tomorrowOf = (d: string) => { const x = dateOf(d); x.setDate(x.getDate() + 1); return ymd(x) }

const LOCALE: Record<Lang, string> = { es: 'es-ES', en: 'en-GB', ca: 'ca-ES' }

type View = '' | 'finde' | 'cine' | 'musica' | 'expos' | 'comer' | 'film' | 'salas' | 'sala'

const G = (d: ReactNode, size = 20) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
)
const CityIcon = {
  pin: G(<><path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></>, 15),
  save: G(<path d="M7 4h10v17l-5-4-5 4z" />),
  saved: G(<path d="M7 4h10v17l-5-4-5 4z" fill="currentColor" />),
  share: G(<><path d="M12 4v11" /><path d="M8 8l4-4 4 4" /><path d="M5 13v6h14v-6" /></>, 18),
  cal: G(<><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>, 18),
}

/* ------------------------------------------------------------------ data */

function useCity() {
  const { settings } = useApp()
  const { i18n } = useTranslation()
  const online = useOnline()
  const city = settings.city
  const [week, setWeek] = useState<CityWeek | null>(() => {
    const w = loadCityWeek()
    return w && w.city === city ? w : null
  })
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const today = ymd(new Date())
  const [plan, setPlan] = useState<SavedPlan | null>(() => prunePlan(loadCityPlan(), today))

  useEffect(() => {
    if (!city || isFresh(week, city) || !online) return
    let alive = true
    setLoading(true)
    fetchCityWeek(city, i18n.language as Lang, viaRelay)
      .then((w) => {
        if (!alive) return
        if (w) {
          saveCityWeek(w)
          setWeek(w)
        } else if (!week) setFailed(true)
      })
      .catch(() => alive && !week && setFailed(true))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
    // Fetch once per mount when what we have is stale.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, online])

  const toggle = useCallback(
    (item: SavedItem) => {
      if (!city) return
      setPlan((p) => {
        const next = toggleSaved(p, city, item)
        saveCityPlan(next)
        return next
      })
    },
    [city],
  )
  const { weather } = useApp()
  return { city, week, loading, failed, plan, toggle, today, weather }
}

/* ------------------------------------------------------------------ small pieces */

function useFormats() {
  const { i18n } = useTranslation()
  const lang = i18n.language as Lang
  return useMemo(() => {
    const loc = LOCALE[lang]
    const dayShort = new Intl.DateTimeFormat(loc, { weekday: 'short', day: 'numeric' })
    const dayLong = new Intl.DateTimeFormat(loc, { weekday: 'long', day: 'numeric' })
    const dateShort = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short' })
    const wd = new Intl.DateTimeFormat(loc, { weekday: 'short' })
    const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
    return {
      lang,
      day: (d: string) => cap(dayShort.format(dateOf(d)).replace('.', '')),
      dayLong: (d: string) => cap(dayLong.format(dateOf(d))),
      date: (d: string) => dateShort.format(dateOf(d)).replace('.', ''),
      weekday: (d: string) => cap(wd.format(dateOf(d)).replace('.', '')),
      range: (a: string, b: string) => {
        const A = dateOf(a)
        const B = dateOf(b)
        const month = new Intl.DateTimeFormat(loc, { month: 'long' })
        return A.getMonth() === B.getMonth() ? { from: String(A.getDate()), to: String(B.getDate()), month: month.format(B) } : { from: dateShort.format(A), to: dateShort.format(B), month: '' }
      },
    }
  }, [lang])
}

/** v0.18: saving fills the bookmark and lets out a small sun, once. */
function SaveButton({ saved, title, onClick }: { saved: boolean; title: string; onClick: () => void }) {
  const { t } = useTranslation()
  const [justSaved, setJustSaved] = useState(false)
  return (
    <button
      className={`city-save${saved ? ' on' : ''}${justSaved && saved ? ' just-saved' : ''}`}
      aria-pressed={saved}
      aria-label={t(saved ? 'cityTab.unsave' : 'cityTab.save', { title })}
      onClick={() => {
        setJustSaved(!saved)
        onClick()
      }}
    >
      {justSaved && saved ? (
        <svg className="save-rays" width="44" height="44" viewBox="0 0 44 44" aria-hidden="true"><path d="M22 4v5M22 35v5M4 22h5M35 22h5M9 9l3.5 3.5M31.5 31.5 35 35M9 35l3.5-3.5M31.5 12.5 35 9" /></svg>
      ) : null}
      {saved ? CityIcon.saved : CityIcon.save}
    </button>
  )
}

/** v0.18: the week's day blocks come in one by one only the first time Ciudad opens in a visit. */

function Row({ kind, when, title, place, extra, saved, onSave, href, lang }: { kind: string; when?: string; title: string; place?: string; extra?: ReactNode; saved: boolean; onSave: () => void; href?: string; lang?: string }) {
  const { t } = useTranslation()
  // v0.23.1: calmer titles — normal case instead of capitals; a long line-up shows two names and "y N más".
  const up = lineup(title)
  const shown = up ? t('cityTab.andMore', { names: up.names.map(calmCase).join(', '), count: up.more }) : calmCase(title)
  const text = (
    <span className="city-row-text">
      <span className="city-row-title" lang={lang}>{shown}</span>
      {place ? <span className="city-row-place">{place}</span> : null}
      {extra}
    </span>
  )
  return (
    <li className={`city-row k-${kind}`}>
      <span className="city-row-bar" aria-hidden="true" />
      {when === '' ? <span className="city-row-when" aria-hidden="true" /> : <span className="city-row-when">{when ?? t('cityTab.anyTime')}</span>}
      {href ? (
        href.startsWith('#') ? (
          <a className="city-row-link" href={href}>{text}</a>
        ) : (
          <a className="city-row-link" href={href} target="_blank" rel="noopener noreferrer">{text}<span className="sr-only"> {t('cityTab.opensSite')}</span></a>
        )
      ) : (
        text
      )}
      <SaveButton saved={saved} title={shown} onClick={onSave} />
    </li>
  )
}

/** v0.17 — the day's weather next to its name (only when the sky's weather is on and Open-Meteo answered). */
function DayWeather({ fc }: { fc?: DayForecast }) {
  const { t } = useTranslation()
  if (!fc) return null
  const kind = kindOf(fc.code)
  const wet = isWet(fc) && fc.rain >= 0
  return (
    <span className="city-day-weather">
      <Glyph icon={weatherIconFor(kind)} size={15} />
      <span aria-hidden="true">{fc.max}°{wet ? ` · ${fc.rain} %` : ''}</span>
      <span className="sr-only">{t('cityTab.dayWeather', { kind: t(`weather.kinds.${kind}`), max: fc.max })}{wet ? `, ${t('cityTab.rainChance', { n: fc.rain })}` : ''}</span>
    </span>
  )
}

function DayBlock({ label, badge, fc, children }: { label: string; badge?: ReactNode; fc?: DayForecast; children: ReactNode }) {
  return (
    <section className="card city-day">
      <h3 className="city-day-label">{label}{badge}<DayWeather fc={fc} /></h3>
      <ul className="city-rows-list">{children}</ul>
    </section>
  )
}

function Chips({ view }: { view: View }) {
  const { t } = useTranslation()
  const chips: { id: View; label: string }[] = [
    { id: '', label: t('cityTab.chips.all') },
    { id: 'cine', label: t('cityTab.chips.cine') },
    { id: 'musica', label: t('cityTab.chips.musica') },
    { id: 'expos', label: t('cityTab.chips.expos') },
    { id: 'comer', label: t('cityTab.chips.comer') },
  ]
  return (
    <nav className="chips city-chips" aria-label={t('cityTab.chips.label')}>
      {chips.map((c) => (
        <a key={c.id} href={c.id ? `#/city/${c.id}` : '#/city'} className={`chip${view === c.id ? ' on' : ''}`} aria-current={view === c.id ? 'page' : undefined}
          onClick={(e) => {
            // v0.23: the chip grows into the page's title.
            if (!c.id || view === c.id || e.metaKey || e.ctrlKey) return
            e.preventDefault()
            navigateToTitle(`#/city/${c.id}`, e.currentTarget)
          }}>{c.label}</a>
      ))}
    </nav>
  )
}

/** Film session → saved item. */
const filmItem = (f: Film, s: Session, cinemaName: string): SavedItem => ({
  id: `${f.id}@${s.day}T${s.time}`,
  kind: 'cine',
  title: f.title,
  place: cinemaName,
  placeId: f.cinema,
  day: s.day,
  time: s.time,
  url: f.url,
})
const gigItem = (g: Gig): SavedItem => ({ id: `gig-${g.id}`, kind: 'musica', title: g.title, place: g.venue, day: g.day, time: g.time })
const agendaItem = (a: AgendaItem, day: string): SavedItem => ({ id: `agenda-${a.id}`, kind: a.kind, title: a.title, place: a.place, day: a.until ? day : a.day, time: a.time, url: a.url })
const foodItem = (p: FoodPlace): SavedItem => ({ id: `food-${p.id}`, kind: 'comer', title: p.name, place: p.address, url: foodMap(p) })

const cinemaName = (city: string, id: string) => CINEMAS[city]?.find((c) => c.id === id)?.name ?? id

/** Up to `max` films for a day in the overview: special formats at the small cinema first. */
function filmsForDay(films: Film[], day: string, max: number): { film: Film; session: Session }[] {
  const out: { film: Film; session: Session; score: number }[] = []
  for (const f of films)
    for (const s of f.sessions)
      if (s.day === day) {
        const score = (f.cinema === 'phenomena' ? 2 : 0) + (f.tags.some((x) => /mm$|Atmos|4K/.test(x)) ? 1 : 0) + (f.label ? 1 : 0)
        if (!out.some((o) => o.film.id === f.id)) out.push({ film: f, session: s, score })
      }
  return out
    .sort((a, b) => b.score - a.score || a.session.time.localeCompare(b.session.time))
    .slice(0, max)
    .sort((a, b) => a.session.time.localeCompare(b.session.time))
}

/* ------------------------------------------------------------------ screen */

export function City({ view = '', arg }: { view?: string; arg?: string }) {
  const { t } = useTranslation()
  const { settings } = useApp()
  const data = useCity()
  const f = useFormats()
  const cityName = cityById(data.city)?.name ?? ''
  const v = (['', 'finde', 'cine', 'musica', 'expos', 'comer', 'film', 'salas', 'sala'].includes(view) ? view : '') as View
  const ctx = settings.cityCompany && settings.cityCompany !== 'solo' ? 'group' : undefined
  // v0.23: each Ciudad page settles in once per visit.
  const [firstOpen] = useState(() => !!data.week && firstInVisit(`city/${v}`))

  useRestoreScroll(!!data.week, `${v}/${arg ?? ''}`) // v0.20: back where you were on this page today

  if (!hasCityTab(data.city)) {
    return (
      <div className="screen with-nav">
        <SkyStrip height={150}><header className="city-hero on-strip"><h1 className="city-h1">{t('cityTab.title')}</h1></header></SkyStrip>
        <main className="stack pad">
          <p className="muted">{t('cityTab.noCity')}</p>
          <button className="btn-primary" onClick={() => go('you', 'city')}>{t('cityTab.pickCity')}</button>
        </main>
        <BottomNav active="city" />
      </div>
    )
  }

  const week = data.week
  const days = windowDays(week?.from ?? data.today)
  const body = (() => {
    if (!week) return data.loading || !data.failed ? <WaitCards text={t('cityTab.waiting')} /> : <p className="muted city-empty">{t('cityTab.failed')}</p>
    switch (v) {
      case 'cine':
        return <CinemaView week={week} data={data} f={f} days={days} />
      case 'film':
        return <FilmView week={week} data={data} f={f} id={arg ?? ''} />
      case 'musica':
        return <MusicView week={week} data={data} f={f} days={days} />
      case 'expos':
        return <AgendaView week={week} data={data} f={f} days={days} />
      case 'comer':
        return arg ? <FoodPlaceView data={data} id={arg} /> : <FoodView data={data} f={f} />
      case 'salas':
        return <VenuesView week={week} data={data} f={f} days={days} />
      case 'sala':
        return <VenueView week={week} data={data} f={f} days={days} id={arg ?? ''} />
      case 'finde':
        return <WeekendView week={week} data={data} f={f} ctx={ctx} />
      default:
        return <WeekView week={week} data={data} f={f} days={days} ctx={ctx} />
    }
  })()

  // Sub-pages have a back header; the week and the weekend have the tab's own header.
  if (v === 'film') return <div className="screen with-nav city">{body}<BottomNav active="city" /></div>
  if (v && v !== 'finde') {
    return (
      <div className="screen with-nav city">
        <Header
          title={v === 'sala' ? venuesFor(data.city).find((x) => x.id === arg)?.name ?? t('cityTab.views.salas') : v === 'comer' && arg ? FOOD.find((x) => x.id === arg)?.name ?? t('cityTab.views.comer') : t(`cityTab.views.${v}`)}
          onBack={() => (v === 'sala' ? go('city', 'salas') : v === 'salas' ? go('city', 'musica') : v === 'comer' && arg ? go('city', 'comer') : go('city'))}
        />
        {v !== 'comer' && v !== 'musica' && v !== 'salas' && v !== 'sala' ? <Chips view={v} /> : null}
        <main className="city-main">{body}</main>
        <BottomNav active="city" />
      </div>
    )
  }
  const r = f.range(days[0], days[days.length - 1])
  return (
    <div className="screen with-nav city">
      <SkyStrip height={236} skyline windowsOn={!data.week} className="with-skyline" bar={{ title: t('cityTab.title') }}>
      <header className="city-hero on-strip">
        <button className="city-place" onClick={() => go('you', 'city')}>{CityIcon.pin}{cityName}<span className="sr-only"> · {t('cityTab.changeCity')}</span></button>
        <h1 className="city-h1">{v === 'finde' ? t('cityTab.weekendTitle', { context: ctx }) : t('cityTab.title')}</h1>
        <p className="city-sub-hero">{v === 'finde' ? weekendOf(data.today).map((d) => f.dayLong(d)).join(' · ') : r.month ? t('cityTab.weekRange', { from: r.from, to: r.to, month: r.month }) : t('cityTab.weekRangeX', { from: r.from, to: r.to })}</p>
      </header>
      </SkyStrip>
      <div className="city-switch">
        <Segmented
          label={t('cityTab.when')}
          value={v === 'finde' ? 'finde' : 'week'}
          onChange={(x) => go(...(x === 'finde' ? ['city', 'finde'] : ['city']))}
          options={[{ value: 'week', label: t('cityTab.thisWeek') }, { value: 'finde', label: data.plan?.items.length ? t('cityTab.weekendCount', { label: t('cityTab.weekend'), count: data.plan.items.length }) : t('cityTab.weekend') }]}
        />
      </div>
      {v !== 'finde' ? <Chips view={v} /> : null}
      <main className={`city-main${firstOpen ? ' first-open' : ''}`}>
        {data.loading && week ? <MiniLoader /> : null}
        {body}
      </main>
      <BottomNav active="city" />
    </div>
  )
}

type Data = ReturnType<typeof useCity>
type Fmt = ReturnType<typeof useFormats>

function TodayBadge({ day, today }: { day: string; today: string }) {
  const { t } = useTranslation()
  if (day === today) return <span className="city-badge today">{t('cityTab.today')}</span>
  return day === tomorrowOf(today) ? <span className="city-badge">{t('cityTab.tomorrow')}</span> : null // v0.20
}

function Failed({ week }: { week: CityWeek }) {
  const { t } = useTranslation()
  if (!week.failed.length) return null
  return <p className="city-note">{t('cityTab.partly', { list: week.failed.map((x) => t(`cityTab.sources.${x}`)).join(', ') })}</p>
}

function EndMark({ title, text }: { title: string; text: string }) {
  return (
    <div className="city-end">
      <svg width="54" height="22" viewBox="0 0 54 22" aria-hidden="true"><circle cx="27" cy="12" r="7" fill="var(--sun)" /><path d="M0 16 Q 7 12 13 16 T 27 16 T 41 16 T 54 16" fill="none" stroke="#9DBBC8" strokeWidth="2" /></svg>
      <strong>{title}</strong>
      <span>{text}</span>
    </div>
  )
}

/* ---------- week overview */

type CalmItem = Candidate & { key: string; node: ReactNode }

/** A day's plans with what the calm caps need (kind, rank, time). */
function dayItems(week: CityWeek, day: string, data: Data, caps = { films: 2, gigs: 3 }, onlyFirst = true): CalmItem[] {
  const { city, plan, toggle } = data
  const out: CalmItem[] = []
  // In the overview each film shows once, on its first day in the window (the Cine page has every session).
  const firstDay = (film: Film) => film.sessions.find((s) => s.day >= data.today)?.day
  const fresh = onlyFirst ? week.films.filter((film) => firstDay(film) === day) : week.films
  for (const { film, session } of filmsForDay(fresh, day, caps.films)) {
    const item = filmItem(film, session, cinemaName(city!, film.cinema))
    const once = /preestreno|preestrena|preview/i.test(film.label ?? '') || film.tags.some((tg) => /mm$/.test(tg)) || film.sessions.length === 1
    out.push({ key: item.id, kind: 'cine', at: session.time, rank: rank({ saved: isSaved(plan, item.id), once }), node: (
      <Row key={item.id} kind="cine" when={session.time} title={film.title} place={`${item.place} · ${film.tags.join(', ')}`} href={`#/city/film/${encodeURIComponent(film.id)}`} saved={isSaved(plan, item.id)} onSave={() => toggle(item)} />
    ) })
  }
  for (const g of week.gigs.filter((x) => x.day === day).slice(0, caps.gigs)) {
    const item = gigItem(g)
    const small = !!VENUES.find((v) => v.id === g.venueId)?.small
    out.push({ key: item.id, kind: 'musica', at: g.time ?? '', rank: rank({ saved: isSaved(plan, item.id), once: true, small, free: g.free }), node: <Row key={item.id} kind="musica" when={g.time ?? ''} title={g.title} place={g.venue} extra={<GigFlags g={g} />} saved={isSaved(plan, item.id)} onSave={() => toggle(item)} /> })
  }
  for (const a of week.agenda.filter((x) => !x.until && x.day === day)) {
    const item = agendaItem(a, day)
    out.push({ key: item.id, kind: a.kind, at: a.time ?? '', rank: rank({ saved: isSaved(plan, item.id) }), node: <Row key={item.id} kind={a.kind} when={a.time} title={a.title} place={a.place} href={a.url} lang="ca" saved={isSaved(plan, item.id)} onSave={() => toggle(item)} /> })
  }
  return out
}

/** Every plan of a day, in time order (things with no time after). */
function dayRows(week: CityWeek, day: string, data: Data, _f: Fmt, caps = { films: 2, gigs: 3 }, onlyFirst = true) {
  return dayItems(week, day, data, caps, onlyFirst).sort((a, b) => (a.at || '99').localeCompare(b.at || '99')).map((r) => r.node)
}

/**
 * v0.22 — a day with a cap: the picked few (in time order) and "Ver N más", which opens the whole day in place.
 * With cap 0 the day is one quiet line ("Jue 11 · 6 planes ›") that opens it.
 */
function CalmDay({ label, badge, fc, items, cap, unit, open, onToggle }: { label: string; badge?: ReactNode; fc?: DayForecast; items: CalmItem[]; cap: number; unit: 'plans' | 'gigs'; open: boolean; onToggle: () => void }) {
  const { t } = useTranslation()
  if (!items.length) return null
  const all = pickCalm(items, items.length)
  if (cap === 0 && !open) {
    return (
      <button className="card calm-line" aria-expanded={false} onClick={onToggle}>
        <span className="calm-line-day">{label}</span>
        <span className="calm-line-count"> · {t(`cityTab.calm.${unit}`, { count: items.length })}</span>
        <DayWeather fc={fc} />
        <span className="calm-line-chev" aria-hidden="true">{Icon.chevron}</span>
      </button>
    )
  }
  const showAll = open || items.length <= cap
  const shown = showAll ? all : pickCalm(items, cap)
  const hidden = items.length - shown.length
  // v0.23: a folded day unfolds in place; "Ver más" lets its rows come in one by one.
  const motion = open ? (cap === 0 ? ' calm-unfold' : ' calm-more-open') : ''
  return (
    <section className={`card city-day${motion}`}>
      <h3 className="city-day-label">{label}{badge}<DayWeather fc={fc} /></h3>
      <ul className="city-rows-list">{shown.map((i) => items[i].node)}</ul>
      {hidden > 0 ? (
        <button className="calm-more" aria-expanded={false} onClick={onToggle}>{t('cityTab.calm.more', { count: hidden })} <span aria-hidden="true" className="calm-more-chev">{Icon.chevron}</span></button>
      ) : open ? (
        <button className="calm-more" aria-expanded={true} onClick={onToggle}>{cap === 0 ? t('cityTab.calm.fold') : t('cityTab.calm.less')}</button>
      ) : null}
    </section>
  )
}

function GigFlags({ g }: { g: Gig }) {
  const { t } = useTranslation()
  const flags = [g.free ? t('cityTab.free') : null, g.payWhatYouLike ? t('cityTab.payWhatYouLike') : null, g.note].filter(Boolean)
  return flags.length ? <span className="city-row-flags" lang={g.note && !g.free && !g.payWhatYouLike ? 'ca' : undefined}>{flags.join(' · ')}</span> : null
}

function WeekView({ week, data, f, days, ctx }: { week: CityWeek; data: Data; f: Fmt; days: string[]; ctx?: string }) {
  const { t } = useTranslation()
  const picks = highlights(week)
  const running = week.agenda.filter((a) => a.until).slice(0, 3)
  const { settings } = useApp()
  const food = weekFood(data.today, { from: settings.foodFrom, far: settings.foodFar })
  const from = fromPoint(settings.foodFrom)
  // v0.22: one day open at a time (a folded day, or "Ver más" on today/tomorrow).
  const [openDay, setOpenDay] = useState<string | null>(null)
  return (
    <div className="city-stack">
      <SunsetCard data={data} />
      {picks.length ? (
        <section aria-labelledby="city-picks" className="city-stack">
          <h2 id="city-picks" className="city-h2">{t('cityTab.dontMiss', { context: ctx })}</h2>
          {picks.map((p) =>
            p.kind === 'lastDays' ? (
              <a key={p.item.id} className="card city-pick" href={p.item.url} target="_blank" rel="noopener noreferrer">
                <span className="city-pick-tags"><span className={`city-tag k-${p.item.kind}`}>{t(`cityTab.kinds.${p.item.kind}`)}</span><span className="city-badge">{t('cityTab.lastDays')}</span></span>
                <span className="city-pick-title" lang="ca">{p.item.title}</span>
                <span className="city-pick-meta">{t('cityTab.closes', { date: f.dayLong(p.item.until!) })}{p.item.place ? ` · ${p.item.place}` : ''}</span>
              </a>
            ) : (
              <a key={p.film.id} className="card city-pick" href={`#/city/film/${encodeURIComponent(p.film.id)}`}>
                <span className="city-pick-tags"><span className="city-tag k-cine">{t('cityTab.kinds.cine')}</span><span className="city-badge">{p.kind === 'preview' ? t('cityTab.preview') : t('cityTab.onlyOnce')}</span></span>
                <span className="city-pick-title">{p.film.title}</span>
                <span className="city-pick-meta">{f.day(p.session.day)} · {p.session.time} · {cinemaName(data.city!, p.film.cinema)} · {p.film.tags.join(', ')}</span>
              </a>
            ),
          )}
        </section>
      ) : null}

      <h2 className="city-h2">{t('cityTab.dayByDay')}</h2>
      {running.length ? (
        <DayBlock label={t('cityTab.allWeek')}>
          {running.map((a) => {
            const item = agendaItem(a, days[0])
            return <Row key={a.id} kind={a.kind} when={t('cityTab.untilShort', { date: f.date(a.until!) })} title={a.title} place={a.place} href={a.url} lang="ca" saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} />
          })}
        </DayBlock>
      ) : null}
      {days.map((day, i) => {
        const items = dayItems(week, day, data)
        const cap = capFor(day, data.today, tomorrowOf(data.today))
        const firstFolded = cap === 0 && items.length > 0 && !days.slice(0, i).some((d) => capFor(d, data.today, tomorrowOf(data.today)) === 0 && dayItems(week, d, data).length > 0)
        return (
          <Fragment key={day}>
            {firstFolded ? <h3 className="calm-rest">{t('cityTab.calm.restTitle')}</h3> : null}
            <CalmDay label={f.day(day)} badge={<TodayBadge day={day} today={data.today} />} fc={forecastFor(data.weather, day)} items={items} cap={cap} unit="plans" open={openDay === day} onToggle={() => setOpenDay((d) => (d === day ? null : day))} />
          </Fragment>
        )
      })}

      <section className="card city-day city-food-mini" aria-labelledby="city-food-mini">
        <h3 className="city-day-label" id="city-food-mini">{t('cityTab.food.mini')}</h3>
        <ul className="city-rows-list">
          {[...food.near, ...(food.far ? [food.far] : [])].map((p) => {
            const item = foodItem(p)
            return <Row key={p.id} kind="comer" when="" title={p.name} place={[t(`cityTab.food.cuisine.${p.cuisine}`), from ? t('cityTab.food.walk', { min: walkMinutes(from, p) }) : p.barrio].join(' · ')} href={`#/city/comer/${p.id}`} saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} />
          })}
        </ul>
      </section>
      <Failed week={week} />
      <EndMark title={t('cityTab.endTitle')} text={t('cityTab.endText')} />
      <OutsideLinks />
      <p className="city-source">{t('cityTab.sourcesLine')}</p>
    </div>
  )
}

/**
 * v0.24 — outdoors, only when the weather is good: on a clear day, one place to watch the sunset (until half an
 * hour before it); on a good weekend, one walk. Hand-picked (outdoors.ts), at most one each, no hours claimed.
 */
function OutdoorCard({ o, label, kind }: { o: Outdoor; label: string; kind: 'sunset' | 'walk' }) {
  const { t, i18n } = useTranslation()
  return (
    <section className={`card city-outdoor k-${kind}`} aria-labelledby={`out-${o.id}`}>
      <span className="city-outdoor-label">
        {kind === 'sunset' ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M3 18h18M7.5 18a4.5 4.5 0 0 1 9 0M12 8v2M5.6 11.6l1.4 1.4M18.4 11.6 17 13M8 22h8" /></svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 20l6-10 4 6 3-4 5 8z" /><circle cx="17" cy="6" r="2" /></svg>
        )}
        {label}
      </span>
      <h2 id={`out-${o.id}`} className="city-outdoor-name">{o.name} <span className="city-outdoor-area">· {o.area}</span></h2>
      <p>{o.text[i18n.language as Lang]}</p>
      <a className="city-outdoor-map" href={o.map} target="_blank" rel="noopener noreferrer">{t('cityTab.map')} {Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span></a>
    </section>
  )
}

function SunsetCard({ data }: { data: Data }) {
  const { t } = useTranslation()
  const city = cityById(data.city)
  const now = new Date()
  const sun = city ? sunTimes(now, city.lat, city.lon) : null
  const spot = sunsetSpot(data.city, data.weather, data.today, now.getHours() + now.getMinutes() / 60, sun?.set)
  if (!spot || !sun) return null
  return <OutdoorCard o={spot} kind="sunset" label={t('cityTab.sunsetAt', { time: clock(sun.set) })} />
}

function WalkCard({ data, days, f }: { data: Data; days: string[]; f: Fmt }) {
  const { t } = useTranslation()
  const pick = weekendWalk(data.city, data.weather, days.filter((d) => d >= data.today))
  if (!pick) return null
  return <OutdoorCard o={pick.walk} kind="walk" label={t('cityTab.goodDay', { day: f.dayLong(pick.day) })} />
}

/** A quiet way to look further: other sites, never feeds (they have none, or need keys). */
function OutsideLinks() {
  const { t, i18n } = useTranslation()
  return (
    <nav className="city-outside" aria-labelledby="city-outside">
      <h2 id="city-outside" className="city-h3">{t('cityTab.outside')}</h2>
      <ul>
        {moreLinks(i18n.language as Lang).map((l) => (
          <li key={l.id}>
            <a href={l.url} target="_blank" rel="noopener noreferrer">{t(`cityTab.outsideLinks.${l.id}`)} <span className="city-outside-site">· {l.name}</span> {Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span></a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/* ---------- weekend: the saved plan + ideas */

function WeekendView({ week, data, f, ctx }: { week: CityWeek; data: Data; f: Fmt; ctx?: string }) {
  const { t } = useTranslation()
  const [msg, setMsg] = useState('')
  const [sat, sun] = weekendOf(data.today)
  const items = data.plan?.items ?? []
  const byDay = (d: string) => items.filter((i) => i.day === d).sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'))
  const other = items.filter((i) => i.day && i.day !== sat && i.day !== sun)
  const food = items.filter((i) => !i.day)
  const heading = t('cityTab.shareHeading', { context: ctx, city: cityById(data.city)?.name ?? '' })
  // v0.17: the message ends with a link that adds the plan to the other phone's Finde (made ahead of the tap).
  const [link, setLink] = useState('')
  useEffect(() => {
    let alive = true
    if (data.plan) void shareUrl({ kind: 'plan', plan: data.plan }, f.lang).then((u) => alive && setLink(u))
    return () => {
      alive = false
    }
  }, [data.plan, f.lang])
  const share = async () => {
    if (!data.plan) return
    const text = planText(data.plan, f.lang, heading) + (link ? `\n\n${t('cityTab.shareAdd')}\n${link}` : '')
    if (navigator.share) {
      try {
        await navigator.share({ title: heading, text })
        return
      } catch (e) {
        if ((e as Error)?.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(text)
      setMsg(t('cityTab.copied'))
      toast(t('cityTab.copied'))
    } catch {
      setMsg(t('cityTab.shareFailed'))
    }
  }
  const calendar = () => {
    if (!data.plan) return
    const blob = new Blob([planIcs(data.plan)], { type: 'text/calendar' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'plan.ics'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  const savedRow = (i: SavedItem) => (
    <Row key={i.id} kind={i.kind} when={i.time ?? ''} title={i.title} place={i.place} saved onSave={() => data.toggle(i)} href={i.url} />
  )
  // v0.17: a quiet word when the weekend looks wet.
  const wetSat = isWet(forecastFor(data.weather, sat))
  const wetSun = isWet(forecastFor(data.weather, sun))
  const rainNote = wetSat && wetSun ? t('cityTab.rainBoth', { context: ctx }) : wetSat ? t('cityTab.rainSat', { context: ctx }) : wetSun ? t('cityTab.rainSun', { context: ctx }) : ''
  return (
    <div className="city-stack">
      {rainNote ? <p className="city-rain-note"><Glyph icon="rain" size={18} />{rainNote}</p> : null}
      {items.length ? (
        <>
          {[sat, sun].map((d) => (byDay(d).length ? <DayBlock key={d} label={f.dayLong(d)} fc={forecastFor(data.weather, d)}>{byDay(d).map(savedRow)}</DayBlock> : null))}
          {food.length ? <DayBlock label={t('cityTab.foodSaved')}>{food.map(savedRow)}</DayBlock> : null}
          {other.length ? <DayBlock label={t('cityTab.alsoSaved')}>{other.sort((a, b) => (a.day! + (a.time ?? '')).localeCompare(b.day! + (b.time ?? ''))).map((i) => savedRow({ ...i, time: `${f.weekday(i.day!)} ${i.time ?? ''}`.trim() }))}</DayBlock> : null}
          <div className="grid-2">
            <button className="btn-primary city-btn" onClick={share}>{CityIcon.share}{t('cityTab.share')}</button>
            <button className="btn-secondary city-btn" onClick={calendar}>{CityIcon.cal}{t('cityTab.calendar')}</button>
          </div>
          <p className="city-note" role="status">{msg || t('cityTab.planNote')}</p>
        </>
      ) : (
        <p className="city-empty">{t('cityTab.planEmpty', { context: ctx })}</p>
      )}
      <WalkCard data={data} days={[sat, sun]} f={f} />
      <FoodIdea data={data} />
      <h2 className="city-h2">{t('cityTab.weekendIdeas')}</h2>
      {[sat, sun].map((day) => {
        const rows = dayRows(week, day, data, f, { films: 2, gigs: 3 }, false)
        return rows.length ? <DayBlock key={day} label={f.dayLong(day)} fc={forecastFor(data.weather, day)}>{rows}</DayBlock> : null
      })}
    </div>
  )
}

/* ---------- cinema */

function Times({ film, sessions, data }: { film: Film; sessions: Session[]; data: Data }) {
  const { t } = useTranslation()
  return (
    <span className="city-times" role="group" aria-label={t('cityTab.times', { title: film.title })}>
      {sessions.map((s) => {
        const item = filmItem(film, s, cinemaName(data.city!, film.cinema))
        const on = isSaved(data.plan, item.id)
        return (
          <button key={item.id + (s.version ?? '')} className={`city-time${on ? ' on' : ''}`} aria-pressed={on} onClick={() => data.toggle(item)}>
            {s.time}
            {s.version && film.tags.length > 1 ? <span className="city-time-v">{s.version}</span> : null}
          </button>
        )
      })}
    </span>
  )
}

function FilmMeta({ film }: { film: Film }) {
  const { t } = useTranslation()
  return (
    <span className="city-film-meta">
      {[film.director, film.minutes ? t('cityTab.minutes', { count: film.minutes }) : null].filter(Boolean).join(' · ')}
    </span>
  )
}

function CinemaView({ week, data, f, days }: { week: CityWeek; data: Data; f: Fmt; days: string[] }) {
  const { t } = useTranslation()
  const [day, setDay] = useDayState('city.cine.day', days[0], (x) => days.includes(x as string)) // v0.20
  const cinemas = CINEMAS[data.city!] ?? []
  const cycles = useMemo(() => {
    const m = new Map<string, { name: string; first: string; last: string; film: Film }>()
    for (const film of week.films) {
      const name = film.cycle ?? (film.label && /preestreno/i.test(film.label) ? `${film.label}: ${film.title}` : null)
      if (!name || !film.sessions.length) continue
      const c = m.get(name)
      const first = film.sessions[0].day
      const last = film.sessions[film.sessions.length - 1].day
      if (!c) m.set(name, { name, first, last, film })
      else {
        if (first < c.first) c.first = first
        if (last > c.last) c.last = last
      }
    }
    return [...m.values()].slice(0, 4)
  }, [week.films])
  const nearFood = FOOD.filter((r) => r.near?.length)
  return (
    <div className="city-stack">
      <div className="city-days" role="group" aria-label={t('cityTab.pickDay')}>
        {days.map((d) => (
          <button key={d} className={`city-dayBtn${d === day ? ' on' : ''}`} aria-pressed={d === day} onClick={() => setDay(d)}>
            <span>{d === data.today ? t('cityTab.today') : f.weekday(d)}</span>
            <strong>{dateOf(d).getDate()}</strong>
          </button>
        ))}
      </div>
      {cycles.length ? (
        <section aria-labelledby="city-cycles">
          <h2 id="city-cycles" className="city-h3">{t('cityTab.cycles')}</h2>
          <div className="city-cycles">
            {cycles.map((c) => (
              <a key={c.name} className="card city-cycle" href={`#/city/film/${encodeURIComponent(c.film.id)}`}>
                <strong>{c.name}</strong>
                <span>{c.first === c.last ? f.day(c.first) : `${f.day(c.first)} – ${f.day(c.last)}`}</span>
              </a>
            ))}
          </div>
        </section>
      ) : null}
      {cinemas.map((cin) => {
        const films = week.films
          .filter((x) => x.cinema === cin.id)
          .map((film) => ({ film, sessions: film.sessions.filter((s) => s.day === day) }))
          .filter((x) => x.sessions.length)
          .sort((a, b) => a.sessions[0].time.localeCompare(b.sessions[0].time))
        const pair = nearFood.find((r) => r.near?.includes(cin.id))
        return (
          <section key={cin.id} className="card city-cinema" aria-labelledby={`cin-${cin.id}`}>
            <h2 id={`cin-${cin.id}`} className="city-cinema-name">
              <span>{cin.name}</span>
              <a href={cin.url} target="_blank" rel="noopener noreferrer">{t('cityTab.tickets')} {Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span></a>
            </h2>
            <span className="city-cinema-area">{cin.area}</span>
            {week.failed.includes(cin.id) ? (
              <p className="city-note">{t('cityTab.cinemaFailed')}</p>
            ) : films.length ? (
              <ul className="city-films">
                {films.map(({ film, sessions }) => (
                  <li key={film.id} className="city-film">
                    <a className="city-film-title" href={`#/city/film/${encodeURIComponent(film.id)}`}>
                      {film.label ? <span className="city-badge">{film.label}</span> : null}
                      <span>{film.title}</span>
                      {film.original ? <span className="city-film-orig" lang="en"> · {film.original}</span> : null}
                    </a>
                    <FilmMeta film={film} />
                    {film.tags.length ? <span className="city-film-tags">{film.tags.map((x) => <span key={x} className="city-fmt">{x}</span>)}</span> : null}
                    {film.synopsis ? <p className="city-synopsis">{film.synopsis}</p> : null}
                    <Times film={film} sessions={sessions} data={data} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="city-note">{t('cityTab.noFilms')}</p>
            )}
            {pair ? (
              <p className="city-pair">{t('cityTab.pairNear', { name: pair.name })} <a href={`#/city/comer/${pair.id}`}>{t('cityTab.seeFood')}</a></p>
            ) : null}
          </section>
        )
      })}
      <p className="city-source">{t('cityTab.cinemaSource')}</p>
    </div>
  )
}

function FilmView({ week, data, f, id }: { week: CityWeek; data: Data; f: Fmt; id: string }) {
  const { t } = useTranslation()
  const film = week.films.find((x) => x.id === id)
  if (!film) {
    return (
      <>
        <Header title={t('cityTab.views.cine')} onBack={() => go('city', 'cine')} />
        <main className="city-main"><p className="city-empty">{t('cityTab.filmGone')}</p></main>
      </>
    )
  }
  const days = [...new Set(film.sessions.map((s) => s.day))]
  const cin = CINEMAS[data.city!]?.find((c) => c.id === film.cinema)
  return (
    <>
      <Header title={film.title} onBack={() => go('city', 'cine')} />
      <main className="city-main city-stack">
        <section className="card city-film-page">
          <span className="city-pick-tags">
            <span className="city-tag k-cine">{cin?.name}</span>
            {film.label ? <span className="city-badge">{film.label}</span> : null}
            {film.cycle ? <span className="city-badge">{film.cycle}</span> : null}
          </span>
          {film.original ? <span className="city-film-orig" lang="en">{film.original}</span> : null}
          <FilmMeta film={film} />
          {film.tags.length ? <span className="city-film-tags">{film.tags.map((x) => <span key={x} className="city-fmt">{x}</span>)}</span> : null}
          {film.synopsis ? <p className="city-synopsis full">{film.synopsis}</p> : null}
          {film.synopsis ? <span className="city-source">{t('cityTab.synopsisFrom', { site: film.cinema === 'phenomena' ? 'Phenomena' : 'SensaCine' })}</span> : null}
        </section>
        <section className="card city-film-page" aria-labelledby="film-sessions">
          <h2 id="film-sessions" className="city-h3">{t('cityTab.sessions')}</h2>
          {days.map((d) => (
            <div key={d} className="city-session-day">
              <span className="city-session-label">{d === data.today ? t('cityTab.today') : f.dayLong(d)}</span>
              <Times film={film} sessions={film.sessions.filter((s) => s.day === d)} data={data} />
            </div>
          ))}
        </section>
        <a className="btn-secondary city-btn" href={film.url} target="_blank" rel="noopener noreferrer">{t('cityTab.tickets')} {Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span></a>
      </main>
    </>
  )
}

/* ---------- music, exhibitions & fairs, food */

/* ---------- live music (v0.19): small rooms, weekly nights, tonight */

type LiveRow = {
  key: string
  day: string
  time?: string
  title: string
  place?: string
  venue?: Venue
  genres: Genre[]
  free?: boolean
  price?: string
  regular?: boolean
  sources?: GigSource[]
  url?: string
  item: SavedItem
}

const STAR_KEY = 'sf.venues.v1'
function useStarred() {
  const [starred, setStarred] = useState<string[]>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(STAR_KEY) ?? '[]')
      return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []
    } catch {
      return []
    }
  })
  const toggle = useCallback((id: string) => {
    setStarred((list) => {
      const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
      try {
        localStorage.setItem(STAR_KEY, JSON.stringify(next))
      } catch {
        /* private mode */
      }
      return next
    })
  }, [])
  return { starred, toggle }
}

/** Every gig and weekly night of the window, as rows (weekly nights only where no listed gig already covers them). */
function liveRows(week: CityWeek, days: string[], city: string, lang: Lang): LiveRow[] {
  const rows: LiveRow[] = week.gigs.map((g) => {
    const venue = VENUES.find((v) => v.id === (g.venueId ?? matchVenue(g.venue, city)?.id))
    return {
      key: g.id,
      day: g.day,
      time: g.time,
      title: g.title,
      place: venue?.name ?? g.venue,
      venue,
      genres: venue?.genres ?? [],
      free: g.free || g.payWhatYouLike,
      sources: g.sources ?? ['beteve'],
      url: g.url,
      item: gigItem(g),
    }
  })
  for (const day of days) {
    for (const { venue, night } of regularOn(day, city)) {
      const covered = rows.some((r) => r.day === day && r.venue?.id === venue.id && (r.time === night.time || r.title.toLowerCase().includes(night.title.toLowerCase().split(' ')[0])))
      if (covered) continue
      rows.push({
        key: `reg-${venue.id}-${day}-${night.time ?? ''}`,
        day,
        time: night.time,
        title: night.title,
        place: venue.name,
        venue,
        genres: night.genres ?? venue.genres,
        free: night.free,
        price: night.price?.[lang],
        regular: true,
        item: { id: `reg-${venue.id}-${day}-${night.time ?? ''}`, kind: 'musica', title: night.title, place: venue.name, placeId: venue.id, day, time: night.time, url: venue.agenda ?? venue.website },
      })
    }
  }
  return rows
}

function LiveRowView({ r, data, starred, toSource }: { r: LiveRow; data: Data; starred?: boolean; toSource?: boolean; compact?: boolean; longHint?: boolean }) {
  const { t } = useTranslation()
  // v0.23.1: two lines a row — the title, then "Soda Acústic · Gràcia · Habitual · 5 €". Genres and sources live in
  // the filters, the venue page and the sources line, not on every row.
  const where = [
    r.place,
    r.venue && !r.venue.pending ? r.venue.barrio : '',
    r.free ? t('cityTab.free') : r.price,
    r.regular ? t('cityTab.live.regularShort') : '',
  ].filter(Boolean).join(' · ')
  const extra = starred ? <span className="live-star" aria-label={t('cityTab.live.mine')}>★</span> : undefined
  // In the lists a row opens its room; on the room's own page it opens the source's page.
  const href = !toSource && r.venue ? `#/city/sala/${r.venue.id}` : r.url
  return <Row kind="musica" when={r.time ?? ''} title={r.title} place={where} extra={extra} href={href} saved={isSaved(data.plan, r.item.id)} onSave={() => data.toggle(r.item)} />
}

function MusicView({ week, data, f, days }: { week: CityWeek; data: Data; f: Fmt; days: string[] }) {
  const { t } = useTranslation()
  // v0.20: the chips stay as you left them until the end of the day; small rooms first by default (the page's point).
  const [genre, setGenre] = useDayState<Genre | 'all'>('city.music.genre', 'all', (x) => x === 'all' || GENRES.includes(x as Genre))
  const [freeOnly, setFreeOnly] = useDayState('city.music.free', false, (x) => typeof x === 'boolean')
  const [smallOnly, setSmallOnly] = useDayState('city.music.small', true, (x) => typeof x === 'boolean')
  const { starred } = useStarred()
  const all = useMemo(() => liveRows(week, days, data.city!, f.lang), [week, days, data.city, f.lang])
  const rows = all
    .filter((r) => genre === 'all' || r.genres.includes(genre))
    .filter((r) => !freeOnly || r.free)
    .filter((r) => !smallOnly || r.venue?.small)
    .sort((a, b) => a.day.localeCompare(b.day) || Number(starred.includes(b.venue?.id ?? '')) - Number(starred.includes(a.venue?.id ?? '')) || (a.time ?? '99').localeCompare(b.time ?? '99'))
  const tonight = rows.filter((r) => r.day === data.today && (!r.time || r.time >= '18:00'))
  const rest = rows.filter((r) => !tonight.includes(r))
  const [openDay, setOpenDay] = useState<string | null>(null)
  const [tonightOpen, setTonightOpen] = useState(false)
  const liveItem = (r: LiveRow, compact = false): CalmItem => ({
    key: r.key,
    kind: r.genres[0] ?? 'other',
    at: r.time ?? '',
    rank: rank({ saved: isSaved(data.plan, r.item.id), starred: starred.includes(r.venue?.id ?? ''), once: !r.regular, small: r.venue?.small, free: r.free, regular: r.regular }),
    // v0.22: days open one at a time, so the full "Habitual · confírmalo…" goes on each day's first weekly night.
    node: <LiveRowView key={r.key} r={r} data={data} compact={compact} longHint={!compact && r === rest.find((x) => x.regular && x.day === r.day)} starred={starred.includes(r.venue?.id ?? '')} />,
  })
  const tonightItems = tonight.map((r) => liveItem(r, true))
  const genreVenues = genre === 'all' ? [] : venuesFor(data.city).filter((v) => v.genres.includes(genre) && !v.pending)
  return (
    <div className="city-stack">
      {/* v0.23.1: one swipeable row: Gratis · Sala pequeña | the genres | Salas. */}
      <div className="live-filters">
        <button className={`chip${freeOnly ? ' on' : ''}`} aria-pressed={freeOnly} onClick={() => setFreeOnly((v) => !v)}>{t('cityTab.freeFilter')}</button>
        <button className={`chip${smallOnly ? ' on' : ''}`} aria-pressed={smallOnly} onClick={() => setSmallOnly((v) => !v)}>{t('cityTab.live.small')}</button>
        <span className="live-filters-sep" aria-hidden="true" />
        <div className="live-chips" role="radiogroup" aria-label={t('cityTab.live.genre')}>
          {(['all', ...GENRES] as const).map((g) => (
            <button key={g} role="radio" aria-checked={genre === g} className={`chip${genre === g ? ' on' : ''}`} onClick={() => setGenre(g)}>
              {g === 'all' ? t('cityTab.chips.all') : t(`cityTab.live.genres.${g}`)}
            </button>
          ))}
        </div>
        <a className="chip live-venues-chip" href="#/city/salas">{t('cityTab.live.venuesLink')} {Icon.chevron}</a>
      </div>

      {/* v0.20: Tonight is always there, so today and the days after are easy to tell apart. */}
      <section className="live-tonight" aria-labelledby="live-tonight">
        {new Date().getHours() >= 18 ? (
          <svg className="tonight-stars" width="80" height="30" viewBox="0 0 80 30" aria-hidden="true"><g fill="#F4C860"><circle cx="10" cy="20" r="1.8" /><circle cx="30" cy="8" r="1.4" /><circle cx="52" cy="18" r="2" /><circle cx="72" cy="6" r="1.4" /></g></svg>
        ) : null}
        <h2 id="live-tonight"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></svg>{t('cityTab.live.tonight')}</h2>
        <p className="live-tonight-sub">{tonight.length ? t('cityTab.live.tonightSub', { day: f.dayLong(data.today), count: tonight.length }) : t('cityTab.live.tonightNone', { day: f.dayLong(data.today) })}</p>
        {tonight.length ? <ul className="city-rows-list">{(tonightOpen ? pickCalm(tonightItems, tonightItems.length) : pickCalm(tonightItems, CAP_TONIGHT)).map((i) => tonightItems[i].node)}</ul> : null}
        {tonight.length > CAP_TONIGHT ? (
          <button className="calm-more on-dark" aria-expanded={tonightOpen} onClick={() => setTonightOpen((v) => !v)}>
            {tonightOpen ? t('cityTab.calm.less') : t('cityTab.calm.tonightMore', { count: tonight.length - CAP_TONIGHT })} {tonightOpen ? null : <span aria-hidden="true" className="calm-more-chev">{Icon.chevron}</span>}
          </button>
        ) : null}
      </section>

      {rest.length ? <h2 className="city-h3 live-week-title">{t('cityTab.live.weekTitle')}</h2> : null}
      {days.map((day) => {
        const list = rest.filter((r) => r.day === day)
        const label = day === data.today ? t('cityTab.live.todayDay', { day: f.day(day) }) : day === tomorrowOf(data.today) ? t('cityTab.live.tomorrowDay', { day: f.day(day) }) : f.day(day)
        // v0.22: today's daytime and tomorrow get 2; the other days one line.
        const cap = day === data.today || day === tomorrowOf(data.today) ? 2 : 0
        return <CalmDay key={day} label={label} fc={forecastFor(data.weather, day)} items={list.map((r) => liveItem(r))} cap={cap} unit="gigs" open={openDay === day} onToggle={() => setOpenDay((d) => (d === day ? null : day))} />
      })}

      {!rest.length ? (
        genre !== 'all' ? (
          <p className="city-empty">
            {t('cityTab.live.emptyGenre', { genre: t(`cityTab.live.genres.${genre}`) })}{' '}
            {genreVenues.map((v, i) => <span key={v.id}>{i ? ', ' : ''}<a href={`#/city/sala/${v.id}`}>{v.name}</a></span>)}
          </p>
        ) : (
          <p className="city-empty">{t('cityTab.noGigs')}</p>
        )
      ) : null}

      <EndMark title={t('cityTab.endTitle')} text={t('cityTab.live.updated', { time: new Date(week.at).toLocaleTimeString(f.lang === 'en' ? 'en-GB' : f.lang === 'ca' ? 'ca-ES' : 'es-ES', { hour: '2-digit', minute: '2-digit' }) })} />
      <MoreMusic genre={genre} />
      <p className="city-source">{t('cityTab.live.regularHint')}</p>
      <p className="city-source">{t('cityTab.live.sourcesLine')} <a href="https://beteve.cat/agenda/concerts-barcelona-setmana/" target="_blank" rel="noopener noreferrer">betevé</a> · <a href="https://opendata-ajuntament.barcelona.cat/" target="_blank" rel="noopener noreferrer">Open Data BCN</a> · <a href="https://www.lasgafasdemike.com/agenda" target="_blank" rel="noopener noreferrer">Las Gafas de Mike</a></p>
    </div>
  )
}

/** Agendas outside Space Feed: links only (no feeds, keys or permission to copy their lists). */
/** v0.22: three agendas that fit the genre chip; the whole list only if you ask. */
const FEW_AGENDAS: Record<string, string[]> = {
  all: ['gafas', 'gigguide', 'lavibra'],
  rock: ['gafas', 'rockeando', 'metalastra'],
  punk: ['gafas', 'rockeando', 'lavibra'],
  jazz: ['gafas', 'gre2', 'lavibra'],
  soul: ['gafas', 'gre2', 'gigguide'],
  indie: ['gafas', 'lavibra', 'gigguide'],
  other: ['gafas', 'gigguide', 'lavibra'],
}

function MoreMusic({ genre }: { genre: Genre | 'all' }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const groups: MoreGroup[] = ['all', 'rock', 'jazz', 'tickets']
  const link = (l: (typeof MORE_MUSIC_LINKS)[number]) => (
    <li key={l.id}>
      <a href={l.url} target="_blank" rel="noopener noreferrer">{t(`cityTab.live.more.${l.id}`)} <span className="city-outside-site">· {l.name}</span> {Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span></a>
    </li>
  )
  const few = (FEW_AGENDAS[genre] ?? FEW_AGENDAS.all).map((id) => MORE_MUSIC_LINKS.find((l) => l.id === id)!).filter(Boolean)
  return (
    <nav className="city-outside" aria-labelledby="live-more">
      <h2 id="live-more" className="city-h3">{t('cityTab.live.moreTitle')}</h2>
      {open ? (
        groups.map((g) => (
          <section key={g} className="live-more-group" aria-labelledby={`live-more-${g}`}>
            <h3 id={`live-more-${g}`} className="live-more-title">{t(`cityTab.live.moreGroups.${g}`)}</h3>
            <ul>{MORE_MUSIC_LINKS.filter((l) => l.group === g).map(link)}</ul>
          </section>
        ))
      ) : (
        <ul>{few.map(link)}</ul>
      )}
      <button className="calm-more" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {open ? t('cityTab.calm.less') : t('cityTab.calm.allAgendas', { count: MORE_MUSIC_LINKS.length })} {open ? null : <span aria-hidden="true" className="calm-more-chev">{Icon.chevron}</span>}
      </button>
    </nav>
  )
}

const weekdayName = (lang: Lang, weekday: number) => {
  // 2026-12-06 is a Sunday: add the weekday to it.
  const s = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : lang === 'ca' ? 'ca-ES' : 'es-ES', { weekday: 'long' }).format(new Date(2026, 11, 6 + weekday))
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function StarButton({ venue, on, onToggle }: { venue: Venue; on: boolean; onToggle: () => void }) {
  const { t } = useTranslation()
  return (
    <button className={`live-star-btn${on ? ' on' : ''}`} aria-pressed={on} aria-label={t(on ? 'cityTab.live.unstar' : 'cityTab.live.star', { name: venue.name })} onClick={onToggle}>
      <svg width="22" height="22" viewBox="0 0 24 24" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8-4.2-4.1 5.9-.9z" /></svg>
    </button>
  )
}

/** Salas: the hand-picked rooms, your starred ones first, grouped by what they play. */
function VenuesView({ week, data, f, days }: { week: CityWeek; data: Data; f: Fmt; days: string[] }) {
  const { t } = useTranslation()
  const { starred, toggle } = useStarred()
  const [genre, setGenre] = useDayState<'all' | 'jazz' | 'rock'>('city.salas.group', 'all', (x) => x === 'all' || x === 'jazz' || x === 'rock')
  const rows = useMemo(() => liveRows(week, days, data.city!, f.lang), [week, days, data.city, f.lang])
  const venues = venuesFor(data.city).filter((v) => genre === 'all' || v.group === genre)
  const next = (v: Venue) => rows.filter((r) => r.venue?.id === v.id && !r.regular).sort((a, b) => (a.day + (a.time ?? '99')).localeCompare(b.day + (b.time ?? '99')))[0]
  const card = (v: Venue) => {
    const n = next(v)
    const nights = (v.regular ?? []).map((r) => `${weekdayName(f.lang, r.weekday).slice(0, 3).toLowerCase()} ${r.time ?? ''} ${r.title}`.replace(/\s+/g, ' ').trim())
    return (
      <li key={v.id} className="card live-venue">
        <span className="live-venue-top">
          <a className="live-venue-name" href={`#/city/sala/${v.id}`}>{v.name}</a>
          <StarButton venue={v} on={starred.includes(v.id)} onToggle={() => toggle(v.id)} />
        </span>
        <span className="live-venue-area">{v.pending ? t('cityTab.live.pending') : [v.barrio, v.address].filter(Boolean).join(' · ')}</span>
        <span className="live-meta">
          {v.genres.slice(0, 2).map((g) => <span key={g} className="live-tag">{t(`cityTab.live.genres.${g}`)}</span>)}
          {v.small ? <span className="live-tag small">{t('cityTab.live.small')}</span> : null}
        </span>
        <span className="live-venue-next">
          {n ? t('cityTab.live.next', { when: `${f.day(n.day)}${n.time ? ` · ${n.time}` : ''}`, title: n.title }) : nights.length ? t('cityTab.live.regularList', { list: nights.join(' · ') }) : v.pending ? '' : t('cityTab.live.none')}
        </span>
      </li>
    )
  }
  const mine = venues.filter((v) => starred.includes(v.id))
  const others = venues.filter((v) => !starred.includes(v.id))
  return (
    <div className="city-stack">
      <div className="live-chips" role="radiogroup" aria-label={t('cityTab.live.genre')}>
        {(['all', 'jazz', 'rock'] as const).map((g) => (
          <button key={g} role="radio" aria-checked={genre === g} className={`chip${genre === g ? ' on' : ''}`} onClick={() => setGenre(g)}>
            {g === 'all' ? t('cityTab.live.allVenues') : t(`cityTab.live.groups.${g}`)}
          </button>
        ))}
      </div>
      {mine.length ? (
        <section aria-labelledby="live-mine">
          <h2 id="live-mine" className="city-h3">{t('cityTab.live.mine')}</h2>
          <ul className="live-venues">{mine.map(card)}</ul>
        </section>
      ) : null}
      {(['jazz', 'rock'] as const).map((g) => {
        const list = others.filter((v) => v.group === g)
        return list.length ? (
          <section key={g} aria-labelledby={`live-g-${g}`}>
            <h2 id={`live-g-${g}`} className="city-h3">{t(`cityTab.live.groups.${g}`)}</h2>
            <ul className="live-venues">{list.map(card)}</ul>
          </section>
        ) : null
      })}
    </div>
  )
}

/** One room: what it is, how to get there, its weekly nights (as the room says) and the gigs our sources list. */
function VenueView({ week, data, f, days, id }: { week: CityWeek; data: Data; f: Fmt; days: string[]; id: string }) {
  const { t } = useTranslation()
  const { starred, toggle } = useStarred()
  const v = venuesFor(data.city).find((x) => x.id === id)
  const rows = useMemo(() => liveRows(week, days, data.city!, f.lang), [week, days, data.city, f.lang])
  if (!v) return <p className="city-empty">{t('cityTab.live.none')}</p>
  const gigs = rows.filter((r) => r.venue?.id === v.id && !r.regular)
  const sourceNames = [...new Set(gigs.flatMap((g) => g.sources ?? []))].map((s) => t(`cityTab.live.sources.${s}`))
  return (
    <div className="city-stack">
      <div className="live-venue-head">
        <span className="live-meta">
          {v.genres.map((g) => <span key={g} className="live-tag">{t(`cityTab.live.genres.${g}`)}</span>)}
          {v.small ? <span className="live-tag small">{t('cityTab.live.small')}</span> : null}
        </span>
        <StarButton venue={v} on={starred.includes(v.id)} onToggle={() => toggle(v.id)} />
      </div>
      <p className="live-venue-text">{v.text[f.lang]}</p>
      <p className="city-note">{v.pending ? t('cityTab.live.pending') : [v.address, v.barrio].filter(Boolean).join(' · ')}</p>
      {!v.pending ? (
        <div className="grid-2">
          <a className="btn-primary city-btn" href={venueMap(v)} target="_blank" rel="noopener noreferrer">{t('cityTab.live.howTo')}<span className="sr-only"> {t('cityTab.opensSite')}</span></a>
          {v.agenda || v.website ? <a className="btn-secondary city-btn" href={v.agenda ?? v.website} target="_blank" rel="noopener noreferrer">{t('cityTab.live.agenda')} {Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span></a> : null}
        </div>
      ) : null}
      {v.regular?.length ? (
        <section aria-labelledby="live-regular">
          <h2 id="live-regular" className="city-h3">{t('cityTab.live.regularTitle')}</h2>
          <ul className="card live-regular">
            {v.regular.map((n) => (
              <li key={`${n.weekday}-${n.time}`}>
                <strong>{weekdayName(f.lang, n.weekday)}{n.time ? ` ${n.time}` : ''}</strong>
                <span>{n.title}{n.free ? ` · ${t('cityTab.free')}` : n.price ? ` · ${n.price[f.lang]}` : ''}</span>
              </li>
            ))}
          </ul>
          <p className="city-note">{t('cityTab.live.regularNote')}</p>
        </section>
      ) : null}
      <section aria-labelledby="live-upcoming">
        <h2 id="live-upcoming" className="city-h3">{t('cityTab.live.upcoming')}</h2>
        {gigs.length ? (
          <ul className="card city-day city-rows-list">{gigs.map((r) => <LiveRowView key={r.key} r={{ ...r, place: f.day(r.day) }} data={data} toSource />)}</ul>
        ) : (
          <p className="city-note">{t('cityTab.live.none')}</p>
        )}
      </section>
      {sourceNames.length ? <p className="city-source">{t('cityTab.live.venueSources', { list: sourceNames.join(', ') })}</p> : null}
    </div>
  )
}

function AgendaView({ week, data, f, days }: { week: CityWeek; data: Data; f: Fmt; days: string[] }) {
  const { t } = useTranslation()
  const items = week.agenda.filter((a) => a.kind !== 'plan')
  const list = items.length ? items : week.agenda
  return (
    <div className="city-stack">
      {list.length ? (
        <DayBlock label={t('cityTab.allWeek')}>
          {list.map((a) => {
            const item = agendaItem(a, days[0])
            return (
              <Row
                key={a.id}
                kind={a.kind}
                when={a.until ? t('cityTab.untilShort', { date: f.date(a.until) }) : `${f.day(a.day)}${a.time ? ` ${a.time}` : ''}`}
                title={a.title}
                place={a.place}
                href={a.url}
                lang="ca"
                saved={isSaved(data.plan, item.id)}
                onSave={() => data.toggle(item)}
              />
            )
          })}
        </DayBlock>
      ) : (
        <p className="city-empty">{t('cityTab.noAgenda')}</p>
      )}
      <p className="city-source">{t('cityTab.agendaSource')}</p>
    </div>
  )
}

/**
 * v0.25 — Comer: the week's two places near you and, every other week, one exceptional place further away
 * (never more than 3), from the guides in food.ts. Each says who recommends it; no ratings, no reviews.
 */
function FoodCard({ p, data, far }: { p: FoodPlace; data: Data; far?: boolean }) {
  const { t, i18n } = useTranslation()
  const { settings } = useApp()
  const from = fromPoint(settings.foodFrom)
  const item = foodItem(p)
  const saved = isSaved(data.plan, item.id)
  return (
    <section className={`card city-food${far ? ' far' : ''}`} aria-labelledby={`food-${p.id}`}>
      <span className="city-food-kind">
        {far ? <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3l2.3 5.6 6 .5-4.6 3.9 1.4 5.9L12 15.8 6.9 18.9l1.4-5.9L3.7 9.1l6-.5z" /></svg> : null}
        {t(`cityTab.food.cuisine.${p.cuisine}`)}
        {p.price ? <span className="city-food-price"> · {'€'.repeat(p.price)}</span> : null}
        <SaveButton saved={saved} title={p.name} onClick={() => data.toggle(item)} />
      </span>
      <h2 id={`food-${p.id}`} className="city-food-name"><a href={`#/city/comer/${p.id}`}>{p.name}</a></h2>
      <span className="city-food-area">
        {FoodIcon.walk}
        {[p.barrio, from ? t('cityTab.food.walk', { min: walkMinutes(from, p) }) : null].filter(Boolean).join(' · ')}
      </span>
      {p.note ? <p>{p.note[i18n.language as Lang]}</p> : null}
      <span className="city-food-src">{p.refs.map((r) => <span key={r.guide}>{refLabel(r, t)}</span>)}</span>
    </section>
  )
}

const refLabel = (r: FoodPlace['refs'][number], t: TFunction) =>
  r.tag === 'star' ? `${GUIDE_NAMES[r.guide]} · ${t('cityTab.food.star')}` : r.tag === 'sol' ? `${GUIDE_NAMES[r.guide]} · ${t('cityTab.food.sol')}` : r.tag === 'top50' && r.rank && r.rank <= 10 ? `${GUIDE_NAMES[r.guide]} · ${t('cityTab.food.top', { n: r.rank })}` : GUIDE_NAMES[r.guide]

const FoodIcon = {
  walk: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="13" cy="4.5" r="1.8" /><path d="M10 21l2-6-3-3 1-5 4 3 3 1M9 12l-3 2" /></svg>,
}

function FoodView({ data, f }: { data: Data; f: Fmt }) {
  const { t } = useTranslation()
  const { settings } = useApp()
  const opts = { from: settings.foodFrom, far: settings.foodFar }
  const food = weekFood(data.today, opts)
  const past = pastFood(data.today, opts)
  const [open, setOpen] = useState(false)
  const from = fromPoint(settings.foodFrom)
  const monday = weekStart(data.today)
  const sunday = (() => {
    const d = new Date(`${monday}T12:00:00`)
    d.setDate(d.getDate() + 6)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })()
  return (
    <div className="city-stack">
      <h2 className="city-h2 city-food-h2">{t('cityTab.food.week')} <span>{(() => { const r = f.range(monday, sunday); return r.month ? t('cityTab.weekRange', r) : t('cityTab.weekRangeX', r) })()}</span></h2>
      {food.near.map((p) => <FoodCard key={p.id} p={p} data={data} />)}
      {food.far ? (
        <>
          <h2 className="city-h2">{t('cityTab.food.far')}</h2>
          <FoodCard p={food.far} data={data} far />
        </>
      ) : null}
      {past.length ? (
        open ? (
          <section className="card city-day" aria-labelledby="food-past">
            <button className="calm-line city-food-past" aria-expanded onClick={() => setOpen(false)} id="food-past">
              <span className="calm-line-day">{t('cityTab.food.past')}</span>
              <span className="calm-line-count"> · {t('cityTab.food.places', { count: past.length })}</span>
              <span className="calm-line-chev open">{Icon.chevron}</span>
            </button>
            <ul className="city-rows-list calm-unfold">
              {past.map((p) => {
                const item = foodItem(p)
                return <Row key={p.id} kind="comer" when="" title={p.name} place={[t(`cityTab.food.cuisine.${p.cuisine}`), from ? t('cityTab.food.walk', { min: walkMinutes(from, p) }) : p.barrio].join(' · ')} href={`#/city/comer/${p.id}`} saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} />
              })}
            </ul>
          </section>
        ) : (
          <button className="card calm-line" aria-expanded={false} onClick={() => setOpen(true)}>
            <span className="calm-line-day">{t('cityTab.food.past')}</span>
            <span className="calm-line-count"> · {t('cityTab.food.places', { count: past.length })}</span>
            <span className="calm-line-chev">{Icon.chevron}</span>
          </button>
        )
      ) : null}
      <p className="city-source">{t('cityTab.food.foot')}</p>
    </div>
  )
}

/** v0.25 — one place: what it is, how far, who recommends it (links), how to get there, save it for the weekend. */
function FoodPlaceView({ data, id }: { data: Data; id: string }) {
  const { t, i18n } = useTranslation()
  const { settings } = useApp()
  const p = FOOD.find((x) => x.id === id)
  if (!p) return <p className="city-empty">{t('cityTab.food.gone')}</p>
  const from = fromPoint(settings.foodFrom)
  const item = foodItem(p)
  const saved = isSaved(data.plan, item.id)
  return (
    <div className="city-stack city-food-page">
      <p className="city-food-kind">
        {t(`cityTab.food.cuisine.${p.cuisine}`)}
        {p.price ? <span className="city-food-price"> · {'€'.repeat(p.price)}</span> : null}
        <span className="city-food-price"> · {p.barrio}</span>
      </p>
      {p.note ? <p className="city-food-note">{p.note[i18n.language as Lang]}</p> : null}
      <ul className="card city-food-facts">
        <li>{FoodIcon.walk}<span className="city-food-where"><span>{p.address}</span>{from ? <span className="muted small">{t('cityTab.food.walkFrom', { min: walkMinutes(from, p), place: from.name })}</span> : null}</span></li>
      </ul>
      <h2 className="city-h2">{t('cityTab.food.recommended')}</h2>
      <ul className="card city-food-refs">
        {p.refs.map((r) => (
          <li key={r.guide}>
            <a href={r.url} target="_blank" rel="noopener noreferrer">
              <span><strong>{GUIDE_NAMES[r.guide]}</strong><span className="muted small">{t(`cityTab.food.tag.${r.tag ?? 'listed'}`, { n: r.rank })}</span></span>
              {Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span>
            </a>
          </li>
        ))}
      </ul>
      <div className="city-food-acts">
        <a className="btn-secondary city-btn" href={foodMap(p)} target="_blank" rel="noopener noreferrer">{t('cityTab.map')} {Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span></a>
        <button className={`btn-primary city-btn${saved ? ' on' : ''}`} aria-pressed={saved} onClick={() => data.toggle(item)}>{saved ? t('cityTab.food.savedForWeekend') : t('cityTab.food.forWeekend')}</button>
      </div>
      <p className="city-source">{t('cityTab.food.honest')}</p>
    </div>
  )
}

/** v0.25 — Finde: one of the week's places among the ideas (a saved one first). */
function FoodIdea({ data }: { data: Data }) {
  const { t } = useTranslation()
  const { settings } = useApp()
  const food = weekFood(data.today, { from: settings.foodFrom, far: settings.foodFar })
  const all = [...food.near, ...(food.far ? [food.far] : [])]
  const p = all.find((x) => isSaved(data.plan, `food-${x.id}`)) ?? all[0]
  if (!p) return null
  const from = fromPoint(settings.foodFrom)
  const item = foodItem(p)
  return (
    <section className="card city-day city-food-mini" aria-labelledby="city-food-idea">
      <h3 className="city-day-label" id="city-food-idea">{t('cityTab.food.weekendIdea')}</h3>
      <ul className="city-rows-list">
        <Row kind="comer" when="" title={p.name} place={[t(`cityTab.food.cuisine.${p.cuisine}`), from ? t('cityTab.food.walk', { min: walkMinutes(from, p) }) : p.barrio].join(' · ')} href={`#/city/comer/${p.id}`} saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} />
      </ul>
    </section>
  )
}
