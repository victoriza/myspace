import { BarTodayLine } from './Food'
import { toPath } from '../../lib/paths'
import { Fragment, useEffect, useState } from 'react'
import { capFor } from '../../lib/calm'
import { useTranslation } from 'react-i18next'
import { Glyph } from '../../components/Cosy'
import { Icon } from '../../components/ui'
import { isSaved, planIcs, planText, type SavedItem } from '../../lib/cityplan'
import { highlights, weekendOf, type CityWeek } from '../../lib/cityweek'
import { toast } from '../../components/Toast'
import { shareUrl } from '../../lib/familyshare'
import { moreLinks } from '../../lib/plans'
import { cityById, clock, sunTimes } from '../../lib/sun'
import type { Lang } from '../../lib/types'
import { forecastFor, isWet } from '../../lib/weather'
import { sunsetSpot, weekendWalk, type Outdoor } from '../../lib/outdoors'
import { CalmDay, CityIcon, type Data, DayBlock, EndMark, Failed, type Fmt, Row, TodayBadge, agendaItem, cinemaName, dayItems, dayRows, tomorrowOf } from './shared'
import { SECTIONS } from './sections'

export function WeekView({ week, data, f, days, ctx }: { week: CityWeek; data: Data; f: Fmt; days: string[]; ctx?: string }) {
  const { t } = useTranslation()
  const picks = highlights(week)
  const running = week.agenda.filter((a) => a.until).slice(0, 3)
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
              <a key={p.film.id} className="card city-pick" href={toPath(['city', 'film', p.film.id])}>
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
            <CalmDay label={f.day(day)} badge={<TodayBadge day={day} today={data.today} />} fc={forecastFor(data.weather, day)} items={items} cap={cap} unit="plans" open={openDay === day} onToggle={() => setOpenDay((d) => (d === day ? null : day))} foot={day === data.today ? <BarTodayLine /> : undefined} />
          </Fragment>
        )
      })}

      {/* v0.27: what each section adds to the week (Comer: the week's places), from sections.tsx. */}
      {SECTIONS.map((x) => (x.WeekExtra ? <x.WeekExtra key={x.view} data={data} /> : null))}
      <Failed week={week} />
      <EndMark title={t('cityTab.endTitle')} />
      <OutsideLinks />
      <p className="city-source">{t('cityTab.sourcesLine')}</p>
    </div>
  )
}

/**
 * v0.24 — outdoors, only when the weather is good: on a clear day, one place to watch the sunset (until half an
 * hour before it); on a good weekend, one walk. Hand-picked (outdoors.ts), at most one each, no hours claimed.
 */
export function OutdoorCard({ o, label, kind }: { o: Outdoor; label: string; kind: 'sunset' | 'walk' }) {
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

export function SunsetCard({ data }: { data: Data }) {
  const { t } = useTranslation()
  const city = cityById(data.city)
  const now = new Date()
  const sun = city ? sunTimes(now, city.lat, city.lon) : null
  const spot = sunsetSpot(data.city, data.weather, data.today, now.getHours() + now.getMinutes() / 60, sun?.set)
  if (!spot || !sun) return null
  return <OutdoorCard o={spot} kind="sunset" label={t('cityTab.sunsetAt', { time: clock(sun.set) })} />
}

export function WalkCard({ data, days, f }: { data: Data; days: string[]; f: Fmt }) {
  const { t } = useTranslation()
  const pick = weekendWalk(data.city, data.weather, days.filter((d) => d >= data.today))
  if (!pick) return null
  return <OutdoorCard o={pick.walk} kind="walk" label={t('cityTab.goodDay', { day: f.dayLong(pick.day) })} />
}

/** A quiet way to look further: other sites, never feeds (they have none, or need keys). */
export function OutsideLinks() {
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

export function WeekendView({ week, data, f, ctx }: { week: CityWeek; data: Data; f: Fmt; ctx?: string }) {
  const { t } = useTranslation()
  const [msg, setMsg] = useState('')
  const [sat, sun] = weekendOf(data.today)
  const items = data.plan?.items ?? []
  const byDay = (d: string) => items.filter((i) => i.day === d).sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'))
  const other = items.filter((i) => i.day && i.day !== sat && i.day !== sun)
  const food = items.filter((i) => !i.day && i.kind !== 'libro')
  const books = items.filter((i) => !i.day && i.kind === 'libro')
  const heading = t('cityTab.shareHeading', { context: ctx, city: cityById(data.city)?.name ?? '' })
  // v0.17: the message ends with a link that adds the plan to the other phone's Finde (made ahead of the tap).
  const [link, setLink] = useState('')
  useEffect(() => {
    let alive = true
    if (data.plan) void shareUrl({ kind: 'plan', plan: data.plan }).then((u) => alive && setLink(u))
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
          {books.length ? <DayBlock label={t('cityTab.bookSaved')}>{books.map(savedRow)}</DayBlock> : null}
          {other.length ? <DayBlock label={t('cityTab.alsoSaved')}>{other.sort((a, b) => (a.day! + (a.time ?? '')).localeCompare(b.day! + (b.time ?? ''))).map((i) => savedRow({ ...i, time: `${f.weekday(i.day!)} ${i.time ?? ''}`.trim() }))}</DayBlock> : null}
          <div className="grid-2">
            <button className="btn-primary city-btn" onClick={share}>{CityIcon.share}{t('cityTab.share')}</button>
            <button className="btn-secondary city-btn" onClick={calendar}>{CityIcon.cal}{t('cityTab.calendar')}</button>
          </div>
          <p className="city-note" role="status">{msg}</p>
        </>
      ) : (
        <p className="city-empty">{t('cityTab.planEmpty', { context: ctx })}</p>
      )}
      <WalkCard data={data} days={[sat, sun]} f={f} />
      {SECTIONS.map((x) => (x.WeekendIdea ? <x.WeekendIdea key={x.view} data={data} /> : null))}
      <h2 className="city-h2">{t('cityTab.weekendIdeas')}</h2>
      {[sat, sun].map((day) => {
        const rows = dayRows(week, day, data, f, { films: 2, gigs: 3 }, false)
        return rows.length ? <DayBlock key={day} label={f.dayLong(day)} fc={forecastFor(data.weather, day)}>{rows}</DayBlock> : null
      })}
    </div>
  )
}

/* ---------- cinema */
