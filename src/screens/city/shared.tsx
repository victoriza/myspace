import { path } from '../../lib/paths'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { dayKey } from '../../lib/feed'
import { toPath } from '../../lib/paths'
import { calmCase, lineup } from '../../lib/titles'
import { CAP_TONIGHT, nudge, pickCalm, rank, type Candidate } from '../../lib/calm'
import { useTranslation } from 'react-i18next'
import { Glyph, weatherIconFor } from '../../components/Cosy'
import { useOnline } from '../../components/bits'
import { Icon } from '../../components/ui'
import { isSaved, prunePlan, toggleSaved, type SavedItem, type SavedPlan } from '../../lib/cityplan'
import { foodMap, type FoodPlace } from '../../lib/food'
import { CINEMAS, dateOf, fetchCityWeek, isFresh, ymd, type AgendaItem, type CityWeek, type Film, type Gig, type Session } from '../../lib/cityweek'
import { viaRelay } from '../../lib/fetchers'
import { loadCityPlan, loadCityWeek, saveCityPlan, saveCityWeek } from '../../lib/storage'
import type { Lang } from '../../lib/types'
import { isWet, kindOf, type DayForecast } from '../../lib/weather'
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

export type View = '' | 'finde' | 'cine' | 'musica' | 'expos' | 'comer' | 'libros' | 'film' | 'salas' | 'sala' | 'bar' | 'escena' | 'funcion'

export const G = (d: ReactNode, size = 20) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
)
export const CityIcon = {
  pin: G(<><path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></>, 15),
  save: G(<path d="M7 4h10v17l-5-4-5 4z" />),
  saved: G(<path d="M7 4h10v17l-5-4-5 4z" fill="currentColor" />),
  share: G(<><path d="M12 4v11" /><path d="M8 8l4-4 4 4" /><path d="M5 13v6h14v-6" /></>, 18),
  cal: G(<><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>, 18),
}

/* ------------------------------------------------------------------ data */

export function useCity() {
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
      const adding = !isSaved(loadCityPlan(), item.id)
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
    const wdLong = new Intl.DateTimeFormat(loc, { weekday: 'long' })
    const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
    return {
      lang,
      /** v0.51: the big number of a day, and its name («Sábado»). */
      num: (d: string) => String(dateOf(d).getDate()),
      name: (d: string) => cap(wdLong.format(dateOf(d))),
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
/** v0.43 — the one saving gesture, as a full button on a place's or a book's page: "Guardar" → "Guardado". */
export function SaveWide({ saved, onClick }: { saved: boolean; onClick: () => void }) {
  const { t } = useTranslation()
  return (
    <button className={`btn-primary city-btn save-wide${saved ? ' on' : ''}`} aria-pressed={saved} onClick={onClick}>
      <Bookmark filled={saved} />
      {saved ? t('cityTab.savedBtn') : t('cityTab.saveBtn')}
    </button>
  )
}

/** The bookmark drawn the same everywhere (rows, cards, session times, the wide button). */
export function Bookmark({ filled, size = 18 }: { filled: boolean; size?: number }) {
  return (
    <svg className="bookmark" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 3.5h12v17l-6-4-6 4z" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}

export function SaveButton({ saved, title, onClick }: { saved: boolean; title: string; onClick: () => void }) {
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

/**
 * One plan. v0.51: plain rows with a thin line between them; `lead` is the day's one plan on its section's pale tint
 * (the time above, a bigger title), with room for a line under it (`foot`).
 */
export function Row({ kind, when, title, place, extra, saved, onSave, href, lang, lead, foot }: { kind: string; when?: string; title: string; place?: string; extra?: ReactNode; saved: boolean; onSave: () => void; href?: string; lang?: string; lead?: boolean; foot?: ReactNode }) {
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
    <li className={`city-row k-${kind}${lead ? ' lead' : ''}`}>
      {when === '' ? <span className="city-row-when" aria-hidden="true" /> : <span className="city-row-when">{when ?? t('cityTab.anyTime')}</span>}
      {href ? (
        inApp(href) ? (
          <a className="city-row-link" href={inApp(href)!}>{text}</a>
        ) : (
          <a className="city-row-link" href={href} target="_blank" rel="noopener noreferrer">{text}<span className="sr-only"> {t('cityTab.opensSite')}</span></a>
        )
      ) : (
        text
      )}
      <SaveButton saved={saved} title={shown} onClick={onSave} />
      {foot}
    </li>
  )
}

/** v0.17 — the day's weather next to its name (only when the sky's weather is on and Open-Meteo answered). */
export function DayWeather({ fc }: { fc?: DayForecast }) {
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

/** v0.51 — a day, everywhere in Ciudad: its big number, its name («Sábado, mañana») and its weather. */
export function DayHead({ day, today, f, fc, evening }: { day: string; today: string; f: Fmt; fc?: DayForecast; evening?: boolean }) {
  const { t } = useTranslation()
  return (
    <h3 className="city-day-label">
      <span className="day-num">{f.num(day)}</span> <span className="day-name">{dayName(day, today, f, t, evening)}</span>
      <DayWeather fc={fc} />
    </h3>
  )
}
export function dayName(day: string, today: string, f: Fmt, t: TFunction, evening?: boolean) {
  if (day === today) return t('cityTab.today')
  const tomorrow = day === tomorrowOf(today)
  const key = tomorrow ? (evening ? 'tomorrowNight' : 'tomorrow') : evening ? 'night' : ''
  return key ? t(`cityTab.dayNames.${key}`, { day: f.name(day) }) : f.name(day)
}

/** A list under a day's head, or under plain words («Toda la semana», «Cuando quieras»). */
export function DayBlock({ head, label, children }: { head?: ReactNode; label?: string; children: ReactNode }) {
  return (
    <section className="city-day">
      {head ?? <h3 className="city-list-label">{label}</h3>}
      <ul className="city-rows-list">{children}</ul>
    </section>
  )
}

/** v0.51 — «Esta noche»: an edge-to-edge band, up to 3 plans and "Ver N más" (the week after 17:00, Música, Escena). */
export function Tonight({ id, className = '', items, none, deco, foot }: { id: string; className?: string; items: CalmItem[]; none?: string; deco?: ReactNode; foot?: ReactNode }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const picked = pickCalm(items, open ? items.length : CAP_TONIGHT)
  return (
    <section className={`live-tonight${className}`} aria-labelledby={id}>
      {deco}
      <h2 id={id}>{t('cityTab.live.tonight')}</h2>
      {items.length ? <ul className="city-rows-list">{picked.map((i) => items[i].node(false))}</ul> : none ? <p className="live-tonight-sub">{none}</p> : null}
      {items.length > CAP_TONIGHT ? (
        <button className="calm-more on-dark" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? t('cityTab.calm.less') : t('cityTab.calm.tonightMore', { count: items.length - CAP_TONIGHT })}
        </button>
      ) : null}
      {foot}
    </section>
  )
}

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
    <div className="city-empty city-gone">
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
  return s ? [f.day(s.day).toLowerCase(), s.time].filter(Boolean).join(', ') : undefined
}

/** v0.43.1: a saved concert opens its room's page (a full address, so the shared plan and the calendar carry it too), else the source's page. */
export const gigItem = (g: Gig): SavedItem => ({ id: `gig-${g.id}`, kind: 'musica', title: g.title, place: g.venue, placeId: g.venueId, day: g.day, time: g.time, url: g.venueId ? SITE + toPath(['city', 'sala', g.venueId]) : g.url })
/** Our own pages open in place, whether written as a path or as a full www.balco.app address. */
const inApp = (href: string) => (href.startsWith(SITE + '/') ? href.slice(SITE.length) : href.startsWith('/') && !href.startsWith('//') ? href : null)
/** v0.31: a Barcelona Secreta plan, saved for the day it's shown on. */
/** v0.49.2: where a plan without a room is — the agenda's own coordinates, else a landmark its title names. */
const placeOf = (title: string, at?: { lat: number; lon: number }) => (at ? spotId(at) : landmarkIn(title) ? `lloc:${landmarkIn(title)!.id}` : undefined)
export const secretaItem = (s: SecretaPlan, day: string, t: TFunction): SavedItem => ({ id: `secreta-${s.id}-${day}`, kind: 'plan', title: s.title, place: [t('cityTab.free'), s.booking ? t('cityTab.booking') : '', SECRETA_NAME].filter(Boolean).join(' · '), placeId: placeOf(s.title), day, url: s.url })
export const agendaItem = (a: AgendaItem, day: string): SavedItem => ({ id: `agenda-${a.id}`, kind: a.kind, title: a.title, place: a.place, placeId: placeOf(`${a.title} ${a.place ?? ''}`, a.at), day: a.until ? day : a.day, time: a.time, url: a.url })
export const foodItem = (p: FoodPlace): SavedItem => ({ id: `food-${p.id}`, kind: 'comer', title: p.name, place: p.address, url: foodMap(p) })

export const cinemaName = (city: string, id: string) => CINEMAS[city]?.find((c) => c.id === id)?.name ?? id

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
  return <p className="city-note">{t('cityTab.partly', { list: week.failed.map((x) => t(`cityTab.sources.${x}`)).join(', ') })}</p>
}

export function EndMark({ title, text }: { title: string; text?: string }) {
  return (
    <div className="city-end">
      <svg width="54" height="22" viewBox="0 0 54 22" aria-hidden="true"><circle cx="27" cy="12" r="7" fill="var(--sun)" /><path d="M0 16 Q 7 12 13 16 T 27 16 T 41 16 T 54 16" fill="none" stroke="#9DBBC8" strokeWidth="2" /></svg>
      <strong>{title}</strong>
      {text ? <span>{text}</span> : null}
    </div>
  )
}

/* ---------- week overview */

/** `node(lead)` draws the row; `lead` = the day's one plan on a tint. */
export type CalmItem = Candidate & { key: string; node: (lead: boolean) => ReactNode }

/** A day's plans with what the calm caps need (kind, rank, time). */
export function dayItems(week: CityWeek, day: string, data: Data, caps = { films: 2, gigs: 3 }, onlyFirst = true, t: TFunction = i18n.t.bind(i18n)): CalmItem[] {
  const { city, plan, toggle } = data
  const out: CalmItem[] = []
  // In the overview each film shows once, on its first day in the window (the Cine page has every session).
  const firstDay = (film: Film) => film.sessions.find((s) => s.day >= data.today)?.day
  const fresh = onlyFirst ? week.films.filter((film) => firstDay(film) === day) : week.films
  for (const { film, session } of filmsForDay(fresh, day, caps.films)) {
    const item = filmItem(film, session, cinemaName(city!, film.cinema))
    const once = /preestreno|preestrena|preview/i.test(film.label ?? '') || film.tags.some((tg) => /mm$/.test(tg)) || film.sessions.length === 1
    out.push({ key: item.id, kind: 'cine', at: session.time, rank: rank({ saved: isSaved(plan, item.id), once }), node: (lead) => (
      <Row key={item.id} lead={lead} kind="cine" when={session.time} title={film.title} place={`${item.place} · ${film.tags.join(', ')}`} href={toPath(['city', 'film', film.id])} saved={isSaved(plan, item.id)} onSave={() => toggle(item)} />
    ) })
  }
  for (const g of week.gigs.filter((x) => x.day === day).slice(0, caps.gigs)) {
    const item = gigItem(g)
    const small = !!VENUES.find((v) => v.id === g.venueId)?.small
    out.push({ key: item.id, kind: 'musica', at: g.time ?? '', rank: rank({ saved: isSaved(plan, item.id), once: true, small, free: g.free }), node: (lead) => <Row key={item.id} lead={lead} kind="musica" when={g.time ?? ''} title={g.title} place={g.venue} extra={<GigFlags g={g} />} href={item.url} saved={isSaved(plan, item.id)} onSave={() => toggle(item)} /> })
  }
  // v0.37: Escena — two shows a day at most in the overview, on their first day ahead (every day in Finde).
  out.push(...stageWeekItems(week, day, data, onlyFirst))
  // v0.31: Barcelona Secreta's free plans — in the week on their first day still ahead, in Finde on each of their days.
  for (const s of week.secreta ?? []) {
    const ahead = s.days.filter((d) => d >= data.today)
    if (!(onlyFirst ? ahead[0] === day : ahead.includes(day))) continue
    const item = secretaItem(s, day, t)
    out.push({ key: item.id, kind: 'plan', at: '', rank: rank({ saved: isSaved(plan, item.id), once: s.days.length === 1, free: true }), node: (lead) => <Row key={item.id} lead={lead} kind="plan" when="" title={s.title} place={item.place} href={s.url} saved={isSaved(plan, item.id)} onSave={() => toggle(item)} /> })
  }
  for (const a of week.agenda.filter((x) => !x.until && x.day === day)) {
    const item = agendaItem(a, day)
    out.push({ key: item.id, kind: a.kind, at: a.time ?? '', rank: rank({ saved: isSaved(plan, item.id) }), node: (lead) => <Row key={item.id} lead={lead} kind={a.kind} when={a.time} title={a.title} place={a.place} href={a.url} lang="ca" saved={isSaved(plan, item.id)} onSave={() => toggle(item)} /> })
  }
  return out
}

/**
 * v0.22 — a day with a cap: the picked few (in time order) and "Ver N más", which opens the whole day in place.
 * With cap 0 the day is one quiet line ("Jue 11 · 6 planes ›") that opens it.
 */
export function CalmDay({ day, today, f, evening, fc, items: given, cap, unit, open, onToggle, foot }: { day: string; today: string; f: Fmt; evening?: boolean; fc?: DayForecast; items: CalmItem[]; cap: number; unit: 'plans' | 'gigs' | 'shows'; open: boolean; onToggle: () => void; foot?: ReactNode }) {
  const { t } = useTranslation()
  const { settings } = useApp()
  // v0.49: the day's weather and «Planes para» nudge the order a little (never hide anything).
  const items = nudge(given, { wet: isWet(fc), company: settings.cityCompany })
  if (!items.length && !foot) return null
  if (cap === 0 && !open) {
    return (
      <button className="calm-line" aria-expanded={false} onClick={onToggle}>
        <span className="calm-line-day"><span className="day-num small">{f.num(day)}</span> {dayName(day, today, f, t)}</span>
        <DayWeather fc={fc} />
        <span className="calm-line-count">{t(`cityTab.calm.${unit}`, { count: items.length })}</span>
        <span className="calm-line-chev" aria-hidden="true">{Icon.chevron}</span>
      </button>
    )
  }
  const picked = pickCalm(items, cap || items.length)
  // v0.51: one plan a day on its tint — a saved one, else the day's best pick. It keeps its place in the time order,
  // and stays the same one when the day opens.
  const lead = picked.reduce((best, i) => (items[i].rank < items[best].rank ? i : best), picked[0])
  const shown = open ? pickCalm(items, items.length) : picked
  const hidden = items.length - shown.length
  // v0.23: a folded day unfolds in place; "Ver más" lets its rows come in one by one.
  const motion = open ? (cap === 0 ? ' calm-unfold' : ' calm-more-open') : ''
  return (
    <section className={`city-day${motion}`}>
      <DayHead day={day} today={today} f={f} fc={fc} evening={evening} />
      {shown.length ? <ul className="city-rows-list">{shown.map((i) => items[i].node(i === lead))}</ul> : null}
      {hidden > 0 ? (
        <button className="calm-more" aria-expanded={false} onClick={onToggle}>{t('cityTab.calm.more', { count: hidden })}</button>
      ) : open && items.length > cap ? (
        <button className="calm-more" aria-expanded={true} onClick={onToggle}>{cap === 0 ? t('cityTab.calm.fold') : t('cityTab.calm.less')}</button>
      ) : null}
      {foot}
    </section>
  )
}

export function GigFlags({ g }: { g: Gig }) {
  const { t } = useTranslation()
  const flags = [g.free ? t('cityTab.free') : null, g.payWhatYouLike ? t('cityTab.payWhatYouLike') : null, g.note].filter(Boolean)
  return flags.length ? <span className="city-row-flags" lang={g.note && !g.free && !g.payWhatYouLike ? 'ca' : undefined}>{flags.join(' · ')}</span> : null
}
