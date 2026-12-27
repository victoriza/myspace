import { kitFor } from '../../lib/citykit'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Glide } from '../../components/Glide'
import { DetailHead, EndMark, Group, line, ListRow, Tile, TileIcon } from '../../components/Rows'
import { isSaved } from '../../lib/cityplan'
import { cinemasIn } from '../../lib/citykit'
import { dateOf, highlights, type CityWeek, type Film, type Session } from '../../lib/cityweek'
import { reducedMotion } from '../../lib/motion'
import { toPath } from '../../lib/paths'
import { useDayState } from '../../lib/remember'
import { spotOf } from '../../lib/spots'
import { NearSpot } from './Food'
import { Bookmark, type Data, dayName, type Fmt, Gone, LinksGroup, nowHM, pickRow, Row, cinemaName, filmItem } from './shared'

export function Times({ film, sessions, data }: { film: Film; sessions: Session[]; data: Data }) {
  const { t } = useTranslation()
  return (
    <span className="times" role="group" aria-label={t('cityTab.times', { title: film.title })}>
      {sessions.map((s) => {
        const item = filmItem(film, s, cinemaName(data.city!, film.cinema))
        const on = isSaved(data.plan, item.id)
        return (
          <button key={item.id + (s.version ?? '')} className={`time-btn k-cine${on ? ' on' : ''}`} aria-pressed={on} onClick={() => data.toggle(item)}>
            {s.time}
            {s.version && film.tags.length > 1 ? <span className="time-v">{s.version}</span> : null}
            {on ? <Bookmark filled size={14} /> : null}
          </button>
        )
      })}
    </span>
  )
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
  if (!cut && !open) return <p ref={ref} className="synopsis" lang={lang}>{text}</p>
  return (
    <button className="synopsis-btn" aria-expanded={open} onClick={toggle}>
      <p ref={ref} className={`synopsis${open ? ' open' : ''}`} lang={lang}>{text}</p>
      <span className="sr-only">{open ? t('cityTab.synopsisLess') : t('cityTab.synopsisMore')}</span>
    </button>
  )
}

/**
 * Cine. The week's one film not to miss on the big card, the day you pick, and each cinema's films that day — one row a
 * film, with its first session still ahead; the rest of its times are on the film's page.
 */
export function CinemaView({ week, data, f, days }: { week: CityWeek; data: Data; f: Fmt; days: string[] }) {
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
  const cinemas = cinemasIn(data.city)
  const special = highlights(week).filter((p) => p.kind !== 'lastDays')[0]
  const heroFilm = special?.film.id
  const now = shown === data.today ? nowHM() : ''
  // Series and special screenings, by their first day.
  const cycles = new Map<string, { name: string; first: string; last: string; film: Film }>()
  for (const film of week.films) {
    const name = film.cycle ?? (film.label && /preestreno/i.test(film.label) && film.id !== heroFilm ? `${film.label}: ${film.title}` : null)
    if (!name || !film.sessions.length) continue
    const c = cycles.get(name)
    const first = film.sessions[0].day
    const last = film.sessions[film.sessions.length - 1].day
    if (!c) cycles.set(name, { name, first, last, film })
    else {
      if (first < c.first) c.first = first
      if (last > c.last) c.last = last
    }
  }
  return (
    <>
      {special ? <Group id="cine-special" title={t('cityTab.dontMiss')}><ul><Row {...pickRow(special, data, f, t)} /></ul></Group> : null}
      <div className="card day-picker has-glide" role="group" aria-label={t('cityTab.pickDay')}>
        <Glide active={day} className="day-glide" />
        {days.map((d) => (
          <button key={d} data-glide={d} className={`day-btn${d === day ? ' on' : ''}`} aria-pressed={d === day} onClick={() => pickDay(d)}>
            <strong>{dateOf(d).getDate()}</strong>
            <span>{d === data.today ? t('cityTab.today').toLowerCase() : f.weekdayShort(d)}</span>
          </button>
        ))}
      </div>
      {cinemas.map((cin) => {
        const films = week.films
          .filter((x) => x.cinema === cin.id)
          .map((film) => ({ film, sessions: film.sessions.filter((s) => s.day === shown && (!now || s.time >= now)) }))
          .filter((x) => x.sessions.length)
          .sort((a, b) => a.sessions[0].time.localeCompare(b.sessions[0].time))
        return (
          <Group key={cin.id + (changed ? `-${changed}` : '')} id={`cin-${cin.id}`} className={`cinema${leaving ? ' day-leaving' : changed ? ' day-arriving' : ''}`} title={line(cin.name, shown === data.today ? t('cityTab.today').toLowerCase() : f.mid(f.dayLong(shown)))} side={cin.area}>
            <ul>
              {films.map(({ film, sessions }) => {
                // The session you saved is the one the row shows.
                const s = sessions.find((x) => isSaved(data.plan, filmItem(film, x, cin.name).id)) ?? sessions[0]
                const item = filmItem(film, s, cin.name)
                const rest = [...new Set(sessions.map((x) => x.time))].filter((x) => x !== s.time)
                return <Row key={film.id} kind="cine" time={s.time} title={film.title} meta={line(film.label, ...film.tags, rest.length ? t('cityTab.stage.also', { times: rest.join(', ') }) : undefined)} href={toPath(['city', 'film', film.id])} saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} />
              })}
              {week.failed.includes(cin.id) ? <ListRow lead={<Tile tone="cine">{TileIcon.cine}</Tile>} title={cin.name} meta={t('cityTab.cinemaFailed')} href={cin.url} external /> : !films.length ? <ListRow lead={<Tile tone="cine">{TileIcon.cine}</Tile>} title={t('cityTab.noFilms')} end={null} /> : null}
            </ul>
          </Group>
        )
      })}
      {cycles.size ? (
        <LinksGroup id="city-cycles" title={t('cityTab.cycles')} links={[...cycles.values()].slice(0, 4).map((c) => ({ key: c.name, name: c.name, meta: c.first === c.last ? f.dayLong(c.first) : `${f.day(c.first)} – ${f.day(c.last)}`, href: toPath(['city', 'film', c.film.id]), icon: 'star' as const, tone: 'cine' as const }))} />
      ) : null}
      <EndMark title={t('cityTab.endTitle')} />
      <p className="page-note">{kitFor(data.city)?.credits?.cine ?? t('cityTab.cinemaSource')}</p>
    </>
  )
}

/** A film: what it is, every session this week (each can be saved), tickets, and somewhere near for before or after. */
export function FilmView({ week, data, f, id }: { week: CityWeek; data: Data; f: Fmt; id: string }) {
  const { t } = useTranslation()
  const film = week.films.find((x) => x.id === id)
  if (!film) return <Gone text={t('cityTab.filmGone')} view="cine" />
  const sessionDays = [...new Set(film.sessions.map((s) => s.day))]
  const cin = cinemaName(data.city!, film.cinema)
  return (
    <>
      <DetailHead
        icon="cine"
        tone="cine"
        title={film.original && film.original !== film.title ? <span lang="en">{film.original}</span> : cin}
        meta={line(film.label, film.cycle, film.director, film.minutes ? t('cityTab.minutes', { count: film.minutes }) : undefined, ...film.tags)}
      />
      {film.synopsis ? (
        <div className="prose">
          <p className="synopsis full">{film.synopsis}</p>
          <p className="prose-by">{t('cityTab.synopsisFrom', { site: film.cinema === 'phenomena' ? 'Phenomena' : 'SensaCine' })}</p>
        </div>
      ) : null}
      <Group id="film-sessions" title={t('cityTab.sessions')} side={cin}>
        <ul>
          {sessionDays.map((d) => (
            <SessionRow key={d} day={d} data={data} f={f}><Times film={film} sessions={film.sessions.filter((s) => s.day === d)} data={data} /></SessionRow>
          ))}
          <ListRow lead={<Tile tone="cine">{TileIcon.ticket}</Tile>} title={t('cityTab.tickets')} meta={cin} href={film.url} external />
        </ul>
      </Group>
      <NearSpot spot={spotOf('cine', film.cinema)} />
    </>
  )
}

/** A day and its times, each one a button that saves that session (Cine and Escena). */
export function SessionRow({ day, data, f, children }: { day: string; data: Data; f: Fmt; children: React.ReactNode }) {
  return (
    <li className="list-row session-row">
      <span className="session-day">{dayName(day, data.today, f)}</span>
      {children}
    </li>
  )
}
