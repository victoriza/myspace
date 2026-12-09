import { useMemo } from 'react'
import { useDayState } from '../../lib/remember'
import { useTranslation } from 'react-i18next'
import { Header, Icon } from '../../components/ui'
import { isSaved } from '../../lib/cityplan'
import { FOOD } from '../../lib/food'
import { CINEMAS, dateOf, type CityWeek, type Film, type Session } from '../../lib/cityweek'
import { go } from '../../router'
import { type Data, type Fmt, cinemaName, filmItem } from './shared'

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

export function CinemaView({ week, data, f, days }: { week: CityWeek; data: Data; f: Fmt; days: string[] }) {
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

export function FilmView({ week, data, f, id }: { week: CityWeek; data: Data; f: Fmt; id: string }) {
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
