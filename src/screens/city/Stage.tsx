import { useMemo, useState } from 'react'
import { toPath } from '../../lib/paths'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { Glide } from '../../components/Glide'
import { Icon } from '../../components/ui'
import { CAP_TONIGHT, pickCalm, rank } from '../../lib/calm'
import { isSaved, type SavedItem } from '../../lib/cityplan'
import type { CityWeek } from '../../lib/cityweek'
import { firstInVisit } from '../../lib/motion'
import { useDayState } from '../../lib/remember'
import { STAGE_KINDS, stageMap, stageVenue, type Show, type StageKind } from '../../lib/stage'
import { forecastFor } from '../../lib/weather'
import { CalmDay, type CalmItem, type Data, EndMark, type Fmt, Row, tomorrowOf, Bookmark, Gone } from './shared'
import { spotOf } from '../../lib/spots'
import { NearSpot } from './Food'

/**
 * v0.37 — Escena: stand-up, impro and theatre in small rooms, from the city's open agenda (stage.ts). Shaped like
 * Música: Tonight first (≤3, then "Ver N más"), today's daytime and tomorrow 2, the other days one line each.
 * "Sala pequeña" is on by default; the kind chips stay as you left them until the end of the day.
 */
export const showItem = (s: Show, day: string, time: string): SavedItem => ({
  id: `show-${s.id}@${day}T${time}`,
  kind: 'escena',
  title: s.title,
  place: stageVenue(s.venueId)?.name,
  placeId: s.venueId,
  day,
  time,
  url: stageVenue(s.venueId)?.site ?? s.url,
})

/** "Teatreneu · Gràcia · desde 14 €" */
export function showPlace(s: Show, t: TFunction, withBarrio = true) {
  const v = stageVenue(s.venueId)
  return [v?.name, withBarrio ? v?.barrio : '', s.free ? t('cityTab.free') : s.from != null ? t('cityTab.stage.from', { price: formatPrice(s.from) }) : ''].filter(Boolean).join(' · ')
}
const formatPrice = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ','))

export function KindTag({ kind }: { kind: StageKind }) {
  const { t } = useTranslation()
  return <span className={`stage-kind sk-${kind}`}>{t(`cityTab.stage.kinds.${kind}`)}</span>
}

/** One row per show and day: the first time, and the others after the place ("también 22:30"). */
function ShowRow({ s, day, data, now }: { s: Show; day: string; data: Data; now?: string }) {
  const { t } = useTranslation()
  const times = s.sessions.filter((x) => x.day === day && (!now || x.time > now)).map((x) => x.time)
  if (!times.length) return null
  const item = showItem(s, day, times[0])
  const extra = (
    <span className="city-row-flags stage-flags">
      <KindTag kind={s.kind} />
      {times.length > 1 ? <span>{t('cityTab.stage.also', { times: times.slice(1).join(' · ') })}</span> : null}
    </span>
  )
  return <Row kind="escena" when={times[0]} title={s.title} place={showPlace(s, t)} extra={extra} href={toPath(['city', 'funcion', s.id])} saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} />
}

const nowHM = () => {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function stageItems(shows: Show[], day: string, data: Data, now?: string): CalmItem[] {
  return shows
    .filter((s) => s.sessions.some((x) => x.day === day && (!now || x.time > now)))
    .map((s) => {
      const first = s.sessions.find((x) => x.day === day && (!now || x.time > now))!
      const item = showItem(s, day, first.time)
      return {
        key: `${s.id}@${day}`,
        kind: s.kind,
        at: first.time,
        // Stand-up and impro first (the page's point), then the one-off nights, then the long runs.
        rank: rank({ saved: isSaved(data.plan, item.id), small: stageVenue(s.venueId)?.small, once: new Set(s.sessions.map((x) => x.day)).size === 1 || s.kind !== 'teatro' }),
        node: <ShowRow key={`${s.id}@${day}`} s={s} day={day} data={data} now={now} />,
      }
    })
}

export function StageView({ week, data, f, days }: { week: CityWeek; data: Data; f: Fmt; days: string[] }) {
  const { t } = useTranslation()
  const [kind, setKind] = useDayState<StageKind | 'all'>('city.stage.kind', 'all', (x) => x === 'all' || STAGE_KINDS.includes(x as StageKind))
  const [smallOnly, setSmallOnly] = useDayState('city.stage.small', false, (x) => typeof x === 'boolean')
  const shows = useMemo(
    () => (week.shows ?? []).filter((s) => (kind === 'all' || s.kind === kind) && (!smallOnly || stageVenue(s.venueId)?.small)),
    [week.shows, kind, smallOnly],
  )
  const now = nowHM()
  const tonightFrom = now > '17:00' ? now : '17:00'
  const tonight = stageItems(shows, data.today, data, tonightFrom)
  const [tonightOpen, setTonightOpen] = useState(false)
  const [openDay, setOpenDay] = useState<string | null>(null)
  const listKey = `${kind}|${smallOnly}`
  const [lastKey, setLastKey] = useState(listKey)
  const [changedOnce, setChangedOnce] = useState(false)
  if (listKey !== lastKey) {
    setLastKey(listKey)
    setChangedOnce(true)
  }
  const change = changedOnce ? ' list-change' : ''
  // The spotlight comes on once a visit, softly.
  const [spot] = useState(() => firstInVisit('city/escena/spot'))
  const picked = tonightOpen ? pickCalm(tonight, tonight.length) : pickCalm(tonight, CAP_TONIGHT)
  return (
    <div className="city-stack">
      <div className="live-filters">
        <button className={`chip${smallOnly ? ' on' : ''}`} aria-pressed={smallOnly} onClick={() => setSmallOnly((v) => !v)}>{t('cityTab.live.small')}</button>
        <span className="live-filters-sep" aria-hidden="true" />
        <div className="live-chips has-glide" role="radiogroup" aria-label={t('cityTab.stage.kind')}>
          <Glide active={kind} />
          {(['all', ...STAGE_KINDS] as const).map((k) => (
            <button key={k} data-glide={k} role="radio" aria-checked={kind === k} className={`chip${kind === k ? ' on' : ''}`} onClick={() => setKind(k)}>
              {k === 'all' ? t('cityTab.chips.all') : t(`cityTab.stage.kinds.${k}`)}
            </button>
          ))}
        </div>
      </div>

      <section key={`tonight-${listKey}`} className={`live-tonight stage-tonight${change}${spot ? ' spot-on' : ''}`} aria-labelledby="stage-tonight">
        <span className="stage-spot" aria-hidden="true" />
        <h2 id="stage-tonight">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3.5l2.4 5.2 5.6.6-4.2 3.8 1.2 5.6L12 15.9l-5 2.8 1.2-5.6L4 9.3l5.6-.6z" /></svg>
          {t('cityTab.live.tonight')}
        </h2>
        <p className="live-tonight-sub">{tonight.length ? t('cityTab.stage.tonightSub', { day: f.dayLong(data.today), count: tonight.length }) : t('cityTab.stage.tonightNone', { day: f.dayLong(data.today) })}</p>
        {tonight.length ? <ul className="city-rows-list">{picked.map((i) => tonight[i].node)}</ul> : null}
        {tonight.length > CAP_TONIGHT ? (
          <button className="calm-more on-dark" aria-expanded={tonightOpen} onClick={() => setTonightOpen((v) => !v)}>
            {tonightOpen ? t('cityTab.calm.less') : t('cityTab.calm.tonightMore', { count: tonight.length - CAP_TONIGHT })} {tonightOpen ? null : <span aria-hidden="true" className="calm-more-chev">{Icon.chevron}</span>}
          </button>
        ) : null}
      </section>

      <div key={`days-${listKey}`} className={`live-days${change}`}>
        <h2 className="city-h3 live-week-title">{t('cityTab.live.weekTitle')}</h2>
        {days.map((day) => {
          // Today: what's on before the evening (the evening is above).
          const items = day === data.today ? stageItems(shows, day, data, now).filter((i) => i.at < tonightFrom || i.at <= '17:00') : stageItems(shows, day, data)
          const label = day === data.today ? t('cityTab.live.todayDay', { day: f.day(day) }) : day === tomorrowOf(data.today) ? t('cityTab.live.tomorrowDay', { day: f.day(day) }) : f.day(day)
          const cap = day === data.today || day === tomorrowOf(data.today) ? 2 : 0
          return <CalmDay key={day} label={label} fc={forecastFor(data.weather, day)} items={items} cap={cap} unit="shows" open={openDay === day} onToggle={() => setOpenDay((d) => (d === day ? null : day))} />
        })}
        {!shows.length ? <p className="city-empty">{kind === 'all' ? t('cityTab.stage.empty') : t('cityTab.stage.emptyKind', { kind: t(`cityTab.stage.kinds.${kind}`) })}</p> : null}
      </div>

      <EndMark title={t('cityTab.endTitle')} />
      <p className="city-source">{t('cityTab.live.sourcesLine')} <a href="https://guia.barcelona.cat/" target="_blank" rel="noopener noreferrer">{t('cityTab.stage.guideName')}</a> · <a href="https://opendata-ajuntament.barcelona.cat/" target="_blank" rel="noopener noreferrer">Open Data BCN</a></p>
    </div>
  )
}

/** A show's page: its sessions this week (each can be saved), price and length, the room, tickets on the room's site. */
export function ShowPageView({ week, data, f, id }: { week: CityWeek; data: Data; f: Fmt; id: string }) {
  const { t } = useTranslation()
  const s = (week.shows ?? []).find((x) => x.id === id)
  if (!s) return <Gone text={t('cityTab.stage.gone')} view="escena" />
  const v = stageVenue(s.venueId)
  const byDay = new Map<string, string[]>()
  for (const x of s.sessions) byDay.set(x.day, [...(byDay.get(x.day) ?? []), x.time])
  const meta = [s.by, s.minutes ? t('cityTab.stage.minutes', { n: s.minutes }) : ''].filter(Boolean).join(' · ')
  return (
    <div className="city-stack show-page k-escena">
      <div className="show-tags">
        <KindTag kind={s.kind} />
        {s.until > (week.from ?? data.today) ? <span className="show-until">{t('cityTab.stage.until', { date: f.date(s.until) })}</span> : null}
      </div>
      {meta ? <p className="show-meta">{meta}</p> : null}
      <section className="card city-day">
        <h2 className="city-day-label">{t('cityTab.stage.thisWeek')}</h2>
        <ul className="show-sessions">
          {[...byDay.entries()].map(([day, times]) => (
            <li key={day} className="show-session">
              <span className="show-session-day">{day === data.today ? t('cityTab.live.todayDay', { day: f.day(day) }) : day === tomorrowOf(data.today) ? t('cityTab.live.tomorrowDay', { day: f.day(day) }) : f.day(day)}</span>
              <span className="show-session-times">
                {/* Like Cine's times: tapping a time saves that session (it fills in, with the gold bookmark). */}
                {times.map((time) => {
                  const item = showItem(s, day, time)
                  const saved = isSaved(data.plan, item.id)
                  return (
                    <button key={time} className={`city-time${saved ? ' on' : ''}`} aria-pressed={saved} aria-label={t(saved ? 'cityTab.unsave' : 'cityTab.save', { title: `${s.title} · ${f.day(day)} ${time}` })} onClick={() => data.toggle(item)}>
                      {time}
                      {saved ? <Bookmark filled size={14} /> : null}
                    </button>
                  )
                })}
              </span>
            </li>
          ))}
        </ul>
      </section>
      {s.free || s.from != null ? <p className="show-price">{s.free ? t('cityTab.free') : t('cityTab.stage.from', { price: formatPrice(s.from!) })}</p> : null}
      {v ? (
        <section>
          <h2 className="city-h3">{t('cityTab.stage.room')}</h2>
          <ul className="card show-links">
            <li><a href={stageMap(v)} target="_blank" rel="noopener noreferrer"><span><strong>{v.name}</strong><span className="muted small">{v.address} · {v.barrio}</span></span>{Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span></a></li>
            <li><a href={v.site} target="_blank" rel="noopener noreferrer"><span>{t('cityTab.stage.tickets')}</span>{Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span></a></li>
            <li><a href={s.url} target="_blank" rel="noopener noreferrer"><span>{t('cityTab.stage.guide')}</span>{Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span></a></li>
          </ul>
        </section>
      ) : null}
      <NearSpot spot={spotOf('escena', s.venueId)} />
    </div>
  )
}

/** In the week overview: a show is a plan like any other, on its first day ahead. */
export function stageWeekItems(week: CityWeek, day: string, data: Data, onlyFirst: boolean): CalmItem[] {
  const shows = (week.shows ?? []).filter((s) => stageVenue(s.venueId)?.small && (!onlyFirst || s.sessions.find((x) => x.day >= data.today)?.day === day))
  // Two a day at most in the overview: stand-up and impro first.
  return stageItems(shows, day, data)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 2)
}
