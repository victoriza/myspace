import { path } from '../../lib/paths'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { dayKey } from '../../lib/feed'
import { toPath } from '../../lib/paths'
import { calmCase, lineup } from '../../lib/titles'
import { nudge, pickCalm, rank, type Candidate } from '../../lib/calm'
import { useTranslation } from 'react-i18next'
import { BigCard, DayTile, Group, line, ListRow, Tile, TileIcon, type TileIconName, type Tone } from '../../components/Rows'
import { After, hasAfter } from './After'
import { artFor, PlanArt, type ArtKind } from '../../components/PlanArt'
import { useOnline } from '../../components/bits'
import { isSaved, prunePlan, toggleSaved, type SavedItem, type SavedPlan } from '../../lib/cityplan'
import { foodMap, type FoodPlace } from '../../lib/food'
import { cinemasIn, fetchCityWeek } from '../../lib/citykit'
import { dateOf, isFresh, ymd, type AgendaItem, type CityWeek, type Film, type Gig, type Highlight, type Session } from '../../lib/cityweek'
import { viaRelay } from '../../lib/fetchers'
import { loadCityPlan, loadCityWeek, saveCityPlan, saveCityWeek } from '../../lib/storage'
import type { Lang } from '../../lib/types'
import { forecastFor, isWet, kindOf, type DayForecast } from '../../lib/weather'
import { VENUES } from '../../lib/venues'
import { SECRETA_NAME, type SecretaPlan } from '../../lib/secreta'
import { stageWeekItems } from './Stage'
import i18n from '../../i18n'
import { toast } from '../../components/Toast'
import { go } from '../../router'
import { SITE } from '../../lib/share'
import { landmarkIn, spotId } from '../../lib/spots'
import type { TFunction } from 'i18next'
import { useApp } from '../../state'


/** The day after a YYYY-MM-DD day. */
export const tomorrowOf = (d: string) => { const x = dateOf(d); x.setDate(x.getDate() + 1); return ymd(x) }

export const LOCALE: Record<Lang, string> = { es: 'es-ES', en: 'en-GB', ca: 'ca-ES' }

export type View = '' | 'finde' | 'cine' | 'musica' | 'expos' | 'comer' | 'libros' | 'film' | 'salas' | 'sala' | 'bar' | 'escena' | 'funcion' | 'viaje'

export const G = (d: ReactNode, size = 20) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
)
export const CityIcon = {
  pin: G(<><path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></>, 15),
  share: G(<><path d="M12 4v11" /><path d="M8 8l4-4 4 4" /><path d="M5 13v6h14v-6" /></>, 18),
  cal: G(<><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>, 18),
}

/* ------------------------------------------------------------------ data */

export function useCity() {
  const { settings } = useApp()
  const { i18n } = useTranslation()
  const online = useOnline()
  const city = settings.city
  const [week, setWeek] = useState<CityWeek | null>(() => loadCityWeek(city))
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const today = ymd(new Date())
  const [plan, setPlan] = useState<SavedPlan | null>(() => prunePlan(loadCityPlan(city), today))
  // v0.66: each city keeps its own week and plan — another city (travelling, or back home) brings its own.
  const [shownCity, setShownCity] = useState(city)
  if (shownCity !== city) {
    setShownCity(city)
    setWeek(loadCityWeek(city))
    setPlan(prunePlan(loadCityPlan(city), today))
    setFailed(false)
  }

  // The week is read again when Ciudad opens or when you come back to the app (v0.41.3: the tab stays alive, so
  // a phone left open all day used to keep the morning's week) — only if the saved one is from another day, another
  // city or over 6 hours old.
  const weekRef = useRef(week)
  useEffect(() => {
    weekRef.current = week
  }, [week])
  const busy = useRef(false)
  useEffect(() => {
    if (!city || !online) return
    let alive = true
    const load = () => {
      if (busy.current || isFresh(weekRef.current, city)) return
      busy.current = true
      setLoading(true)
      fetchCityWeek(city, i18n.language as Lang, viaRelay)
        .then((w) => {
          if (!alive) return
          if (w) {
            saveCityWeek(w)
            setWeek(w)
          } else if (!weekRef.current) setFailed(true)
        })
        .catch(() => alive && !weekRef.current && setFailed(true))
        .finally(() => {
          busy.current = false
          if (alive) setLoading(false)
        })
    }
    load()
    const onVisible = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', onVisible)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, online])

  const toggle = useCallback(
    (item: SavedItem) => {
      if (!city) return
      const adding = !isSaved(loadCityPlan(city), item.id)
      setPlan((p) => {
        const next = toggleSaved(p, city, item)
        saveCityPlan(next)
        return next
      })
      // v0.43: a gentle sign that it went to Tu plan, with a way there (not on Tu plan itself).
      if (adding && !window.location.pathname.startsWith('/ciudad/tu-plan')) toast(i18n.t('cityTab.savedToast', { context: settings.cityCompany && settings.cityCompany !== 'solo' ? 'group' : undefined }), { label: i18n.t('cityTab.savedToastSee'), onClick: () => go('city', 'finde') })
    },
    [city, settings.cityCompany],
  )
  const { weather } = useApp()
  // v0.42.1: Comer and Libros turn on Monday at the hour the feed opens (7:00 by default), with the feed.
  const weekDay = dayKey(Date.now(), settings.openHour ?? 7)
  return { city, week, loading, failed, plan, toggle, today, weekDay, weather }
}

/* ------------------------------------------------------------------ small pieces */

export function useFormats() {
  const { i18n } = useTranslation()
  const lang = i18n.language as Lang
  return useMemo(() => {
    const loc = LOCALE[lang]
    const dayShort = new Intl.DateTimeFormat(loc, { weekday: 'short', day: 'numeric' })
    const dayLong = new Intl.DateTimeFormat(loc, { weekday: 'long', day: 'numeric' })
    const dateShort = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short' })
    const wd = new Intl.DateTimeFormat(loc, { weekday: 'short' })
    const long = new Intl.DateTimeFormat(loc, { weekday: 'long' })
    const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
    return {
      lang,
      day: (d: string) => cap(dayShort.format(dateOf(d)).replace('.', '')),
      dayLong: (d: string) => cap(dayLong.format(dateOf(d)).replace(',', '')),
      /** A day's name in the middle of a sentence: small letters, except in English. */
      mid: (s: string) => (lang === 'en' ? s : s.toLowerCase()),
      weekdayLong: (d: string) => cap(long.format(dateOf(d))),
      /** The short weekday of a day tile: «lun», «dl.» */
      weekdayShort: (d: string) => wd.format(dateOf(d)),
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

/** The bookmark drawn the same everywhere (rows, cards, session times, the wide button). */
export function Bookmark({ filled, size = 18 }: { filled: boolean; size?: number }) {
  return (
    <svg className="bookmark" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 4h10v16l-5-4-5 4z" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  )
}

/** v0.18: saving fills the bookmark and lets out a small sun, once. */
export function SaveButton({ saved, title, onClick }: { saved: boolean; title: string; onClick: () => void }) {
  const { t } = useTranslation()
  const [justSaved, setJustSaved] = useState(false)
  return (
    <button
      className={`save-btn${saved ? ' on' : ''}${justSaved && saved ? ' just-saved' : ''}`}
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
      <Bookmark filled={saved} size={21} />
    </button>
  )
}

/* ------------------------------------------------------------------ rows (v0.54: one shape, from components/Rows.tsx) */

/** A plan as a row: its time (or its kind's icon) on the left, the title, one quiet line, the bookmark. */
export interface PlanRow {
  kind: string
  time?: string
  icon?: TileIconName
  title: string
  meta?: string
  href?: string
  lang?: string
  saved: boolean
  onSave: () => void
  /** One of your rooms (★). */
  star?: boolean
  /** What belongs to this plan: a bar near it. */
  below?: ReactNode
}

const ICONS: Record<string, TileIconName> = { cine: 'cine', escena: 'escena', musica: 'musica', comer: 'comer', libro: 'libro', expo: 'expo', feria: 'feria', plan: 'plan' }
export const toneOf = (kind: string): Tone => (ICONS[kind] as Tone) ?? 'neutral'

/** v0.23.1: calmer titles — normal case instead of capitals; a long line-up shows two names and "y N más". */
export function calmTitle(title: string): string {
  const up = lineup(title)
  return up ? i18n.t('cityTab.andMore', { names: up.names.map(calmCase).join(', '), count: up.more }) : calmCase(title)
}

/** Where a link goes: our own pages open in place, the rest in their own tab. */
export const linkProps = (href?: string) => (href ? (inApp(href) ? { href: inApp(href)! } : { href, external: true }) : {})

/** A plan's square: its time, else its kind's icon. */
export const PlanTile = ({ kind, time, icon }: { kind: string; time?: string; icon?: TileIconName }) => <Tile tone={toneOf(kind)}>{time || TileIcon[icon ?? ICONS[kind] ?? 'plan']}</Tile>

export function Row({ kind, time, icon, title, meta, saved, onSave, href, lang, star, below }: PlanRow) {
  const { t } = useTranslation()
  const shown = calmTitle(title)
  return (
    <ListRow
      className={`plan-row p-${kind}`}
      lead={<PlanTile kind={kind} time={time} icon={icon} />}
      title={shown}
      lang={lang}
      meta={star ? <><span className="row-star" role="img" aria-label={t('cityTab.live.mine')}>★</span>{meta}</> : meta}
      {...linkProps(href)}
      end={<SaveButton saved={saved} title={shown} onClick={onSave} />}
      below={below}
    />
  )
}

/** The day's weather next to its name, in words (only when the sky's weather is on and Open-Meteo answered). */
export function DayWeather({ fc }: { fc?: DayForecast }) {
  const { t } = useTranslation()
  if (!fc) return null
  const kind = kindOf(fc.code)
  // A good chance of rain on a day that's otherwise only cloudy is said as a maybe.
  const word = isWet(fc) && !['drizzle', 'rain', 'snow', 'storm'].includes(kind) ? t('cityTab.maybeRain') : t(`weather.kinds.${kind}`)
  return (
    <span className="day-weather">
      <span aria-hidden="true">{word.charAt(0).toUpperCase() + word.slice(1)}, {fc.max}°</span>
      <span className="sr-only">{t('cityTab.dayWeather', { kind: t(`weather.kinds.${kind}`), max: fc.max })}{isWet(fc) && fc.rain >= 0 ? `, ${t('cityTab.rainChance', { n: fc.rain })}` : ''}</span>
    </span>
  )
}

/** «Sábado, hoy», «Domingo 20». */
export const dayName = (day: string, today: string, f: Fmt) => (day === today ? i18n.t('cityTab.dayToday', { weekday: f.weekdayLong(day) }) : f.dayLong(day))

/** The big card of a City page: a drawing for its kind, the plan's words and its bookmark. */
export function PlanCard({ plan, art, className }: { plan: PlanRow; art?: ArtKind; className?: string }) {
  const shown = calmTitle(plan.title)
  return (
    <BigCard
      className={`plan-card p-${plan.kind} ${className ?? ''}`}
      art={<PlanArt kind={art ?? artFor(plan.kind)} />}
      title={shown}
      lang={plan.lang}
      meta={plan.meta}
      {...linkProps(plan.href)}
      end={<SaveButton saved={plan.saved} title={shown} onClick={plan.onSave} />}
      below={plan.below}
    />
  )
}

/** «Que no se te pase» as the big card: what closes soon, a preview, a print shown once. */
export function pickRow(p: Highlight, data: Data, f: Fmt, t: TFunction): PlanRow {
  if (p.kind === 'lastDays') {
    const item = agendaItem(p.item, data.today)
    const until = p.item.until!
    return { kind: p.item.kind, title: p.item.title, lang: 'ca', href: p.item.url, meta: line(until === data.today ? t('cityTab.lastDayToday') : t('cityTab.closes', { date: f.mid(f.dayLong(until)) }), p.item.place), saved: isSaved(data.plan, item.id), onSave: () => data.toggle(item) }
  }
  const cinema = cinemaName(data.city!, p.film.cinema)
  const item = filmItem(p.film, p.session, cinema)
  return {
    kind: 'cine',
    title: p.film.title,
    href: toPath(['city', 'film', p.film.id]),
    meta: line(p.kind === 'preview' ? t('cityTab.preview') : t('cityTab.onlyOnce'), t('cityTab.onAt', { day: f.mid(dayName(p.session.day, data.today, f)), time: p.session.time }), cinema, ...p.film.tags.filter((x) => /mm$/.test(x))),
    saved: isSaved(data.plan, item.id),
    onSave: () => data.toggle(item),
  }
}

/** A few quiet links out of Balcó, as rows like the rest. */
export function LinksGroup({ id, title, links, className = '', children }: { id: string; title: string; links: { key: string; name: string; meta?: string; href: string; icon?: TileIconName; tone?: Tone }[]; className?: string; children?: ReactNode }) {
  return (
    <Group nav={className === 'outside'} id={id} title={title} className={`links-group ${className}`}>
      <ul>
        {links.map((l) => <ListRow key={l.key} lead={<Tile tone={l.tone}>{TileIcon[l.icon ?? 'link']}</Tile>} title={l.name} meta={l.meta} {...linkProps(l.href)} />)}
        {children}
      </ul>
    </Group>
  )
}

/** When a big card's plan is: «Esta noche a las 20:30», «Lunes 21 a las 18:00», «Sábado, hoy». */
export function whenLine(at: string, day: string, data: Data, f: Fmt, t: TFunction): string {
  if (day !== data.today) return at ? t('cityTab.onAt', { day: f.dayLong(day), time: at }) : f.dayLong(day)
  return at >= '17:00' ? t('cityTab.tonightAt', { time: at }) : at ? t('cityTab.onAt', { day: t('cityTab.today'), time: at }) : t('cityTab.today')
}

/** v0.28: a list that changes with a filter comes in calmly (not the first time it's drawn). */
export function FadeList({ k, children }: { k: string; children: ReactNode }) {
  const [first] = useState(k)
  const [moved, setMoved] = useState(false)
  if (k !== first && !moved) setMoved(true)
  return <div key={k} className={moved ? 'list-change' : undefined}>{children}</div>
}

/** The bottom row that opens what doesn't fit («Ver 2 más») or folds it again. */
export function MoreRow({ open, count, label, onToggle }: { open: boolean; count?: number; label: string; onToggle: () => void }) {
  return <ListRow className="more-row-line" lead={<Tile>{open ? foldIcon : `+${count ?? 0}`}</Tile>} title={label} onClick={onToggle} expanded={open} end={<span className={`row-turn${open ? ' open' : ''}`}>{turnIcon}</span>} />
}
const turnIcon = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
const foldIcon = <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 10 6-6 6 6M6 20l6-6 6 6" transform="translate(0 0)" /></svg>

/** Film session → saved item. */
export const filmItem = (f: Film, s: Session, cinemaName: string): SavedItem => ({
  id: `${f.id}@${s.day}T${s.time}`,
  kind: 'cine',
  title: f.title,
  place: cinemaName,
  placeId: f.cinema,
  day: s.day,
  time: s.time,
  url: f.url,
})
/**
 * v0.46 — a shared link to something that has gone (a film no longer showing, a show off the agenda): one line and its
 * section, never a dead end.
 */
export function Gone({ text, view }: { text: string; view: 'cine' | 'escena' | 'musica' | 'comer' | 'libros' }) {
  const { t } = useTranslation()
  return (
    <div className="page-empty gone">
      <p>{text}</p>
      <a className="btn-quiet" href={path(`city/${view}`)}>{t('cityTab.goneSee', { section: t(`cityTab.views.${view}`) })}</a>
    </div>
  )
}

/** v0.46: what a detail page shares. */
export interface Shared {
  title: string
  text: string
}
export const shareLine = (parts: (string | undefined | null | false)[]) => parts.filter(Boolean).join(' · ')
/** The next session from today on, as "vie 18, 20:00" (none when they've all passed). */
export function nextSession(sessions: { day: string; time?: string }[], today: string, f: Fmt): string | undefined {
  const s = [...sessions].filter((x) => x.day >= today).sort((a, b) => (a.day + (a.time ?? '')).localeCompare(b.day + (b.time ?? '')))[0]
  return s ? [f.mid(f.day(s.day)), s.time].filter(Boolean).join(', ') : undefined
}

/** v0.43.1: a saved concert opens its room's page (a full address, so the shared plan and the calendar carry it too), else the source's page. */
export const gigItem = (g: Gig): SavedItem => ({ id: `gig-${g.id}`, kind: 'musica', title: g.title, place: g.venue, placeId: g.venueId, day: g.day, time: g.time, url: g.venueId ? SITE + toPath(['city', 'sala', g.venueId]) : g.url })
/** Our own pages open in place, whether written as a path or as a full www.balco.app address. */
const inApp = (href: string) => (href.startsWith(SITE + '/') ? href.slice(SITE.length) : href.startsWith('/') && !href.startsWith('//') ? href : null)
/** v0.31: a Barcelona Secreta plan, saved for the day it's shown on. */
/** v0.49.2: where a plan without a room is — the agenda's own coordinates, else a landmark its title names. */
const placeOf = (title: string, at?: { lat: number; lon: number }) => (at ? spotId(at) : landmarkIn(title) ? `lloc:${landmarkIn(title)!.id}` : undefined)
export const secretaItem = (s: SecretaPlan, day: string, t: TFunction): SavedItem => ({ id: `secreta-${s.id}-${day}`, kind: 'plan', title: s.title, place: line(t('cityTab.free'), s.booking && t('cityTab.booking'), SECRETA_NAME), placeId: placeOf(s.title), day, url: s.url })
export const agendaItem = (a: AgendaItem, day: string): SavedItem => ({ id: `agenda-${a.id}`, kind: a.kind, title: a.title, place: a.place, placeId: placeOf(`${a.title} ${a.place ?? ''}`, a.at), day: a.until ? day : a.day, time: a.time, url: a.url })
export const foodItem = (p: FoodPlace): SavedItem => ({ id: `food-${p.id}`, kind: 'comer', title: p.name, place: p.address, url: foodMap(p) })

export const cinemaName = (city: string, id: string) => cinemasIn(city).find((c) => c.id === id)?.name ?? id

/** Up to `max` films for a day in the overview: special formats at the small cinema first. */
export function filmsForDay(films: Film[], day: string, max: number): { film: Film; session: Session }[] {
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

export type Data = ReturnType<typeof useCity>
export type Fmt = ReturnType<typeof useFormats>

export function Failed({ week }: { week: CityWeek }) {
  const { t } = useTranslation()
  if (!week.failed.length) return null
  return <p className="page-note">{t('cityTab.partly', { list: week.failed.map((x) => t(`cityTab.sources.${x}`)).join(', ') })}</p>
}

/* ---------- a day's plans */

export type CalmItem = Candidate & { key: string; row: PlanRow; /** What saving it keeps (with where it is). */ item?: SavedItem }

const barrioOf = (venueId?: string) => VENUES.find((v) => v.id === venueId && !v.pending)?.barrio
export const gigMeta = (g: Gig, t: TFunction) => line(g.venue, barrioOf(g.venueId), g.free ? t('cityTab.free').toLowerCase() : g.payWhatYouLike ? t('cityTab.payWhatYouLike').toLowerCase() : undefined, g.note)

/** The time now, "18:05". */
export const nowHM = () => {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/**
 * A day's plans with what the calm caps need (kind, rank, time). `from`: only what starts at that time or later
 * (today, what has already begun is left out; plans with no time stay).
 */
export function dayItems(week: CityWeek, day: string, data: Data, caps = { films: 2, gigs: 3 }, onlyFirst = true, t: TFunction = i18n.t.bind(i18n), from = day === data.today ? nowHM() : ''): CalmItem[] {
  const { city, plan, toggle } = data
  const out: CalmItem[] = []
  const add = (item: SavedItem, c: Omit<Candidate, 'rank'>, r: Parameters<typeof rank>[0], row: Omit<PlanRow, 'saved' | 'onSave' | 'title'> & { title?: string }) => {
    const saved = isSaved(plan, item.id)
    out.push({ key: item.id, item, ...c, rank: rank({ ...r, saved }), row: { title: item.title, ...row, saved, onSave: () => toggle(item) } })
  }
  // In the overview each film shows once, on its first day in the window (the Cine page has every session).
  const firstDay = (film: Film) => film.sessions.find((s) => s.day >= data.today)?.day
  const fresh = (onlyFirst ? week.films.filter((film) => firstDay(film) === day) : week.films).map((film) => (from ? { ...film, sessions: film.sessions.filter((s) => s.day !== day || s.time >= from) } : film))
  for (const { film, session } of filmsForDay(fresh, day, caps.films)) {
    const item = filmItem(film, session, cinemaName(city!, film.cinema))
    const once = /preestreno|preestrena|preview/i.test(film.label ?? '') || film.tags.some((tg) => /mm$/.test(tg)) || (week.films.find((x) => x.id === film.id)?.sessions.length ?? 0) === 1
    add(item, { kind: 'cine', at: session.time }, { once }, { kind: 'cine', time: session.time, meta: line(item.place, ...film.tags), href: toPath(['city', 'film', film.id]) })
  }
  for (const g of week.gigs.filter((x) => x.day === day && (!from || !x.time || x.time >= from)).slice(0, caps.gigs)) {
    const item = gigItem(g)
    add(item, { kind: 'musica', at: g.time ?? '' }, { once: true, small: !!VENUES.find((v) => v.id === g.venueId)?.small, free: g.free }, { kind: 'musica', time: g.time, meta: gigMeta(g, t), href: item.url })
  }
  // v0.37: Escena — two shows a day at most in the overview, on their first day ahead (every day at the weekend).
  out.push(...stageWeekItems(week, day, data, onlyFirst, from))
  // v0.31: Barcelona Secreta's free plans — in the week on their first day still ahead, at the weekend on each of their days.
  for (const s of week.secreta ?? []) {
    const ahead = s.days.filter((d) => d >= data.today)
    if (!(onlyFirst ? ahead[0] === day : ahead.includes(day))) continue
    const item = secretaItem(s, day, t)
    add(item, { kind: 'plan', at: '' }, { once: s.days.length === 1, free: true }, { kind: 'plan', meta: item.place, href: s.url })
  }
  for (const a of week.agenda.filter((x) => !x.until && x.day === day && (!from || !x.time || x.time >= from))) {
    const item = agendaItem(a, day)
    add(item, { kind: a.kind, at: a.time ?? '' }, {}, { kind: a.kind, time: a.time, meta: a.place, href: a.url, lang: a.lang ?? 'ca' })
  }
  return out
}

/** One day: its name and weather, up to `cap` plans in time order, and «Ver N más», which opens the rest in place. */
export interface DayEntry {
  day: string
  label: string
  items: CalmItem[]
  /** 0 = the day waits as one line under «Más adelante». */
  cap: number
  /** Rows that always follow the day's plans (today: the sunset, a beer nearby). */
  foot?: ReactNode
  /** Say what's near the evening's last plan. */
  after?: boolean
}

function DayGroup({ entry, data, open, onToggle }: { entry: DayEntry; data: Data; open: boolean; onToggle: () => void }) {
  const { t } = useTranslation()
  const { settings } = useApp()
  const fc = forecastFor(data.weather, entry.day)
  // v0.49: the day's weather and «Planes para» nudge the order a little (never hide anything).
  const items = nudge(entry.items, { wet: isWet(fc), company: settings.cityCompany })
  if (!items.length && !entry.foot) return null
  const all = open || items.length <= entry.cap
  const shown = pickCalm(items, all ? items.length : entry.cap)
  const hidden = items.length - shown.length
  // Today, the evening's last plan with a bar (or a restaurant) around the corner says so, right under it.
  const last = entry.after ? [...shown].reverse().find((i) => items[i].at >= '17:00' && hasAfter(items[i].item, settings)) : undefined
  return (
    <Group id={`day-${entry.day}`} title={entry.label} side={<DayWeather fc={fc} />} className={`day${open ? (entry.cap === 0 ? ' day-unfold' : ' day-open') : ''}`}>
      <ul>
        {shown.map((i) => <Row key={items[i].key} {...items[i].row} below={i === last ? <After item={items[i].item!} /> : undefined} />)}
        {hidden > 0 ? <MoreRow open={false} count={hidden} label={t('cityTab.calm.more', { count: hidden })} onToggle={onToggle} /> : open ? <MoreRow open label={entry.cap === 0 ? t('cityTab.calm.fold') : t('cityTab.calm.less')} onToggle={onToggle} /> : null}
        {entry.foot}
      </ul>
    </Group>
  )
}

/**
 * The days of a page: the ones with room for a few plans first, then the rest as one line each (the day, its best plan
 * and how many more). One day open at a time, in place.
 */
export function DayList({ entries, data, f, restTitle }: { entries: DayEntry[]; data: Data; f: Fmt; restTitle?: string }) {
  const { t } = useTranslation()
  const { settings } = useApp()
  const [open, setOpen] = useState<string | null>(null)
  const toggle = (day: string) => setOpen((o) => (o === day ? null : day))
  const full = entries.filter((e) => e.cap > 0)
  const folded = entries.filter((e) => e.cap === 0 && e.items.length)
  // The folded days, cut where one is open: the lines before it, the day itself, the lines after.
  // The plan that names each line: the day's best one not already named on an earlier day (a long run says it once).
  const named = new Map<string, PlanRow>()
  const used = new Set(full.flatMap((e) => e.items.map((i) => i.row.title)))
  for (const e of folded) {
    const items = nudge(e.items, { wet: isWet(forecastFor(data.weather, e.day)), company: settings.cityCompany })
    const order = [items[pickCalm(items, 1)[0]], ...[...items].sort((a, b) => a.rank - b.rank)]
    const best = order.find((i) => !used.has(i.row.title)) ?? order[0]
    used.add(best.row.title)
    named.set(e.day, best.row)
  }
  const parts: (DayEntry | DayEntry[])[] = []
  for (const e of folded) {
    const last = parts[parts.length - 1]
    if (e.day === open) parts.push(e)
    else if (Array.isArray(last)) last.push(e)
    else parts.push([e])
  }
  return (
    <>
      {full.map((e) => <DayGroup key={e.day} entry={e} data={data} open={open === e.day} onToggle={() => toggle(e.day)} />)}
      {parts.map((p, i) =>
        Array.isArray(p) ? (
          <Group key={`rest-${p[0].day}`} id={`days-rest-${i}`} title={i === 0 ? restTitle ?? t('cityTab.calm.restTitle') : undefined} className="days-rest">
            <ul>
              {p.map((e) => {
                const best = named.get(e.day)!
                return (
                  <ListRow
                    key={e.day}
                    className="day-line"
                    lead={<DayTile n={dateOf(e.day).getDate()} weekday={f.weekdayShort(e.day)} />}
                    title={<><span className="sr-only">{f.dayLong(e.day)}: </span><span lang={best.lang}>{calmTitle(best.title)}</span></>}
                    meta={e.items.length > 1 ? t('cityTab.calm.others', { count: e.items.length - 1 }) : line(best.time, best.meta)}
                    onClick={() => toggle(e.day)}
                    expanded={false}
                  />
                )
              })}
            </ul>
          </Group>
        ) : (
          <DayGroup key={p.day} entry={p} data={data} open onToggle={() => toggle(p.day)} />
        ),
      )}
    </>
  )
}
