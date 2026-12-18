import { scroller, useScrollRoot } from '../../lib/scrollRoot'
import { path, toPath } from '../../lib/paths'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useDayState } from '../../lib/remember'
import { useTranslation } from 'react-i18next'
import { Header, Icon } from '../../components/ui'
import { isSaved } from '../../lib/cityplan'
import { FOOD } from '../../lib/food'
import { CINEMAS, dateOf, type CityWeek, type Film, type Session } from '../../lib/cityweek'
import { go } from '../../router'
import { Poster } from '../../components/Poster'
import { Glide } from '../../components/Glide'
import { reducedMotion } from '../../lib/motion'
import { claimMoment } from '../../lib/moments'
import { isNightAt } from '../../lib/daytime'
import { type Data, DayHead, type Fmt, cinemaName, filmItem, Bookmark, Gone, nextSession, shareLine } from './shared'
import { ShareIcon } from '../../components/bits'
import { SITE } from '../../lib/share'
import { spotOf } from '../../lib/spots'
import { NearSpot } from './Food'

export function Times({ film, sessions, data }: { film: Film; sessions: Session[]; data: Data }) {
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
            {on ? <Bookmark filled size={14} /> : null}
          </button>
        )
      })}
    </span>
  )
}

export function FilmMeta({ film }: { film: Film }) {
  const { t } = useTranslation()
  return (
    <span className="city-film-meta">
      {[film.director, film.minutes ? t('cityTab.minutes', { count: film.minutes }) : null].filter(Boolean).join(' · ')}
    </span>
  )
}

/** v0.28: a 35 or 70 mm print gets the projector's beam on "lights down". */
const isPrint = (tag: string) => /\b(35|70)\s?mm\b/i.test(tag)

/**
 * v0.28 — "lights down": in the evening (after 18:00, once the sky is dark), the first time Cine opens that
 * evening, the sky strip dims like a cinema and a warm beam crosses the 35/70 mm tags once. It is that open's
 * one moment (claimMoment), so nothing else special plays with it. Remembered for the evening in sf.lights.v1.
 */
const LIGHTS_KEY = 'sf.lights.v1'
function useLightsDown(): boolean {
  const [on] = useState(() => {
    const now = new Date()
    if (reducedMotion() || now.getHours() < 18 || !isNightAt(now)) return false
    const key = now.toDateString()
    try {
      if (localStorage.getItem(LIGHTS_KEY) === key) return false
    } catch { /* storage off: still fine */ }
    if (!claimMoment('lights')) return false
    try { localStorage.setItem(LIGHTS_KEY, key) } catch { /* ignore */ }
    return true
  })
  return on
}

/**
 * v0.28: a synopsis opens in place (≈0.45 s) when tapped and folds back on a second tap. Only a synopsis that
 * is actually cut short becomes a button; the film page keeps the whole text as before.
 */
export function Synopsis({ text, lang }: { text: string; lang?: string }) {
  const { t } = useTranslation()
  const ref = useRef<HTMLParagraphElement | null>(null)
  const [cut, setCut] = useState(false)
  const [open, setOpen] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current
    if (el && !open) setCut(el.scrollHeight > el.clientHeight + 2)
  }, [text, open])
  const toggle = () => {
    const el = ref.current
    if (!el) return setOpen((v) => !v)
    const from = el.offsetHeight
    setOpen((v) => !v)
    if (reducedMotion() || !el.animate) return
    requestAnimationFrame(() => {
      const to = el.offsetHeight
      el.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 450, easing: 'cubic-bezier(.22,.8,.3,1)' })
    })
  }
  if (!cut && !open) return <p ref={ref} className="city-synopsis" lang={lang}>{text}</p>
  return (
    <button className="city-synopsis-btn" aria-expanded={open} onClick={toggle}>
      <p ref={ref} className={`city-synopsis${open ? ' open' : ''}`} lang={lang}>{text}</p>
      <span className="sr-only">{open ? t('cityTab.synopsisLess') : t('cityTab.synopsisMore')}</span>
    </button>
  )
}

export function CinemaView({ week, data, f, days, onBarSub }: { week: CityWeek; data: Data; f: Fmt; days: string[]; onBarSub?: (s: string | null) => void }) {
  const { t } = useTranslation()
  const [day, setDay] = useDayState('city.cine.day', days[0], (x) => days.includes(x as string)) // v0.20
  // v0.28: the day highlight glides at once (and the day is kept at once); the films of the old day fade down
  // (160 ms), then the new ones rise.
  const [shown, setShown] = useState(day)
  const [leaving, setLeaving] = useState(false)
  const [changed, setChanged] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const pickDay = (d: string) => {
    if (d === day) return
    setDay(d)
    clearTimeout(timer.current)
    if (reducedMotion()) return setShown(d)
    setLeaving(true)
    timer.current = setTimeout(() => {
      setShown(d)
      setLeaving(false)
      setChanged((n) => n + 1)
    }, 160)
  }
  const lights = useLightsDown()
  // v0.28: the slim bar says which cinema you're scrolling through.
  const stack = useRef<HTMLDivElement | null>(null)
  const scrollRoot = useScrollRoot()
  useEffect(() => {
    if (!onBarSub) return
    const { el, target } = scroller(scrollRoot) // v0.33: Ciudad scrolls inside its tab
    let frame = 0
    const update = () => {
      frame = 0
      // The cinema whose card has reached the bar (the top third of the screen) is the one you're in;
      // at the end of a short page, the last one.
      const atEnd = el.scrollTop > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 2
      const sections = [...(stack.current?.querySelectorAll<HTMLElement>('.city-cinema') ?? [])]
      const passed = sections.filter((s) => atEnd || s.getBoundingClientRect().top <= innerHeight * 0.35)
      onBarSub(passed.length ? passed[passed.length - 1].dataset.name ?? null : null)
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    target.addEventListener('scroll', onScroll, { passive: true })
    return () => { target.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame); onBarSub(null) }
  }, [onBarSub, shown, scrollRoot])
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
    <div ref={stack} className={`city-stack${lights ? ' lights-down' : ''}`}>
      <div className="city-days has-glide" role="group" aria-label={t('cityTab.pickDay')}>
        <Glide active={day} className="city-dayBtn on day-glide" />
        {days.map((d) => (
          <button key={d} data-glide={d} className={`city-dayBtn${d === day ? ' on' : ''}`} aria-pressed={d === day} onClick={() => pickDay(d)}>
            <span>{d === data.today ? t('cityTab.today') : f.weekday(d)}</span>
            <strong>{dateOf(d).getDate()}</strong>
          </button>
        ))}
      </div>
      {/* v0.51: the first season or preview is the page's poster; any others, a line each. */}
      {cycles.length ? (
        <section aria-labelledby="city-cycles" className="city-picks">
          <h2 id="city-cycles" className="sr-only">{t('cityTab.cycles')}</h2>
          {cycles.map((c, i) => {
            const link = (
              <a className="city-pick-link" href={toPath(['city', 'film', c.film.id])}>
                <h3 className={`city-pick-title${c.name.length > 64 ? ' is-long' : ''}`}>{c.name}</h3>
                <span className="city-pick-when">{c.first === c.last ? f.dayLong(c.first) : `${f.day(c.first)} – ${f.day(c.last)}`}</span>
                <span className="city-pick-meta">{cinemaName(data.city!, c.film.cinema)}</span>
              </a>
            )
            return i === 0 ? <Poster key={c.name} kind="cine">{link}</Poster> : <div key={c.name} className="city-pick">{link}</div>
          })}
        </section>
      ) : null}
      {cinemas.map((cin) => {
        const films = week.films
          .filter((x) => x.cinema === cin.id)
          .map((film) => ({ film, sessions: film.sessions.filter((s) => s.day === shown) }))
          .filter((x) => x.sessions.length)
          .sort((a, b) => a.sessions[0].time.localeCompare(b.sessions[0].time))
        const pair = nearFood.find((r) => r.near?.includes(cin.id))
        return (
          <section key={cin.id + (changed ? `-${changed}` : '')} data-name={cin.name} className={`city-cinema${leaving ? ' day-leaving' : changed ? ' day-arriving' : ''}`} aria-labelledby={`cin-${cin.id}`}>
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
                    <a className="city-film-title" href={toPath(['city', 'film', film.id])}>
                      {film.label ? <span className="city-badge">{film.label}</span> : null}
                      <span>{film.title}</span>
                    </a>
                    {film.original ? <span className="city-film-orig" lang="en">{film.original}</span> : null}
                    <FilmMeta film={film} />
                    {film.synopsis ? <Synopsis text={film.synopsis} /> : null}
                    <div className="city-film-when">
                      <Times film={film} sessions={sessions} data={data} />
                      {film.tags.length ? <span className="city-film-tags">{film.tags.map((x) => <span key={x} className={`city-fmt${isPrint(x) ? ' print' : ''}`}>{x}</span>)}</span> : null}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="city-note">{t('cityTab.noFilms')}</p>
            )}
            {pair ? (
              <p className="city-pair">{t('cityTab.pairNear', { name: pair.name })} <a href={path(`city/comer/${pair.id}`)}>{t('cityTab.seeFood')}</a></p>
            ) : null}
          </section>
        )
      })}
      <p className="city-source">{t('cityTab.cinemaSource')}</p>
    </div>
  )
}

export function FilmView({ week, data, f, id }: { week: CityWeek; data: Data; f: Fmt; id: string }) {
  const { t } = useTranslation()
  const film = week.films.find((x) => x.id === id)
  if (!film) {
    return (
      <>
        <Header title={t('cityTab.views.cine')} onBack={() => go('city', 'cine')} />
        <main className="city-main"><Gone text={t('cityTab.filmGone')} view="cine" /></main>
      </>
    )
  }
  const days = [...new Set(film.sessions.map((s) => s.day))]
  const cin = CINEMAS[data.city!]?.find((c) => c.id === film.cinema)
  return (
    <>
      <Header title={film.title} onBack={() => go('city', 'cine')} right={<ShareIcon title={film.title} text={shareLine([`«${film.title}»`, cin?.name, nextSession(film.sessions, data.today, f)])} url={SITE + toPath(['city', 'film', film.id])} />} />
      <main className="city-main city-stack">
        <section className="city-film-page">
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
        <section className="city-film-page" aria-labelledby="film-sessions">
          <h2 id="film-sessions" className="city-h2">{t('cityTab.sessions')}</h2>
          {days.map((d) => (
            <div key={d} className="city-session-day">
              <DayHead day={d} today={data.today} f={f} />
              <Times film={film} sessions={film.sessions.filter((s) => s.day === d)} data={data} />
            </div>
          ))}
        </section>
        <a className="btn-secondary city-btn" href={film.url} target="_blank" rel="noopener noreferrer">{t('cityTab.tickets')} {Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span></a>
        <NearSpot spot={spotOf('cine', film.cinema)} />
      </main>
    </>
  )
}

/* ---------- music, exhibitions & fairs, food */

/* ---------- live music (v0.19): small rooms, weekly nights, tonight */
