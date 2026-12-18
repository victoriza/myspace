import { AfterLine, BarTodayLine } from './Food'
import { toPath } from '../../lib/paths'
import { Fragment, useEffect, useState } from 'react'
import { CAP_FINDE, capFor, nudge, pickCalm, rank, weekendAhead } from '../../lib/calm'
import { useTranslation } from 'react-i18next'
import { Icon } from '../../components/ui'
import { isSaved, planIcs, planText, type SavedItem } from '../../lib/cityplan'
import { highlights, type CityWeek } from '../../lib/cityweek'
import { toast } from '../../components/Toast'
import { shareUrl } from '../../lib/familyshare'
import { moreLinks } from '../../lib/plans'
import { cityById, clock, sunTimes } from '../../lib/sun'
import type { Lang } from '../../lib/types'
import { forecastFor, isWet } from '../../lib/weather'
import { sunsetSpot, weekendWalk, type Outdoor } from '../../lib/outdoors'
import { type CalmItem, CalmDay, CityIcon, type Data, DayBlock, EndMark, Failed, type Fmt, Row, SaveButton, TodayBadge, agendaItem, cinemaName, dayItems, filmItem, tomorrowOf } from './shared'
import { readingItem } from './Books'
import { SECTIONS } from './sections'
import { useApp } from '../../state'

export function WeekView({ week, data, f, days, ctx }: { week: CityWeek; data: Data; f: Fmt; days: string[]; ctx?: string }) {
  const { t } = useTranslation()
  const picks = highlights(week)
  const running = week.agenda.filter((a) => a.until).slice(0, 3)
  // v0.22: one day open at a time (a folded day, or "Ver más" on today/tomorrow).
  const [openDay, setOpenDay] = useState<string | null>(null)
  // v0.44: the coming Friday, Saturday and Sunday live in «Este finde»; «Día a día» doesn't repeat them.
  const finde = weekendAhead(data.today).filter((d) => days.includes(d))
  const daily = days.filter((d) => !finde.includes(d))
  return (
    <div className="city-stack">
      <SunsetCard data={data} />
      {picks.length ? (
        <section aria-labelledby="city-picks" className="city-stack">
          <h2 id="city-picks" className="city-h2">{t('cityTab.dontMiss', { context: ctx })}</h2>
          {/* v0.43: each one can be kept in Tu plan with the same bookmark as everywhere else. */}
          {picks.map((p) => {
            if (p.kind === 'lastDays') {
              const item = agendaItem(p.item, days[0])
              return (
                <div key={p.item.id} className="card city-pick with-save">
                  <a className="city-pick-link" href={p.item.url} target="_blank" rel="noopener noreferrer">
                    <span className="city-pick-tags"><span className={`city-tag k-${p.item.kind}`}>{t(`cityTab.kinds.${p.item.kind}`)}</span><span className="city-badge">{t('cityTab.lastDays')}</span></span>
                    <span className="city-pick-title" lang="ca">{p.item.title}</span>
                    <span className="city-pick-meta">{t('cityTab.closes', { date: f.dayLong(p.item.until!) })}{p.item.place ? ` · ${p.item.place}` : ''}</span>
                  </a>
                  <SaveButton saved={isSaved(data.plan, item.id)} title={p.item.title} onClick={() => data.toggle(item)} />
                </div>
              )
            }
            const item = filmItem(p.film, p.session, cinemaName(data.city!, p.film.cinema))
            return (
              <div key={p.film.id} className="card city-pick with-save">
                <a className="city-pick-link" href={toPath(['city', 'film', p.film.id])}>
                  <span className="city-pick-tags"><span className="city-tag k-cine">{t('cityTab.kinds.cine')}</span><span className="city-badge">{p.kind === 'preview' ? t('cityTab.preview') : t('cityTab.onlyOnce')}</span></span>
                  <span className="city-pick-title">{p.film.title}</span>
                  <span className="city-pick-meta">{f.day(p.session.day)} · {p.session.time} · {cinemaName(data.city!, p.film.cinema)} · {p.film.tags.join(', ')}</span>
                </a>
                <SaveButton saved={isSaved(data.plan, item.id)} title={p.film.title} onClick={() => data.toggle(item)} />
              </div>
            )
          })}
        </section>
      ) : null}

      <ThisWeekend week={week} data={data} f={f} finde={finde} openDay={openDay} onToggle={(d) => setOpenDay((o) => (o === d ? null : d))} />

      <h2 className="city-h2">{t('cityTab.dayByDay')}</h2>
      {running.length ? (
        <DayBlock label={t('cityTab.allWeek')}>
          {running.map((a) => {
            const item = agendaItem(a, days[0])
            return <Row key={a.id} kind={a.kind} when={t('cityTab.untilShort', { date: f.date(a.until!) })} title={a.title} place={a.place} href={a.url} lang="ca" saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} />
          })}
        </DayBlock>
      ) : null}
      {daily.map((day, i) => {
        const items = dayItems(week, day, data)
        const cap = capFor(day, data.today, tomorrowOf(data.today))
        const firstFolded = cap === 0 && items.length > 0 && !daily.slice(0, i).some((d) => capFor(d, data.today, tomorrowOf(data.today)) === 0 && dayItems(week, d, data).length > 0)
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
 * v0.44 — «Este finde», where a family plans its going out: the coming Friday evening, Saturday and Sunday, up to 3
 * plans a day, one of each kind first (a concert, a show, a film…), chosen like everywhere else (saved and your rooms
 * first, then once-only, small or free). A show or a film that runs all weekend is picked on one day only, so the
 * days show different things; «Ver N más» opens the whole day. The weekend walk (a good day) and the bookshops'
 * readings join the day they fall on.
 */
function ThisWeekend({ week, data, f, finde, openDay, onToggle }: { week: CityWeek; data: Data; f: Fmt; finde: string[]; openDay: string | null; onToggle: (day: string) => void }) {
  const { t } = useTranslation()
  const { settings } = useApp()
  if (!finde.length) return null
  const walk = weekendWalk(data.city, data.weather, finde.filter((d) => new Date(`${d}T12:00:00`).getDay() !== 5))
  const picked = new Set<string>()
  const same = (key: string) => key.split('@')[0] // a film or a show, whatever its session
  const blocks = finde.map((day) => {
    const friday = new Date(`${day}T12:00:00`).getDay() === 5
    let items: CalmItem[] = [...dayItems(week, day, data, { films: 2, gigs: 6 }, false), ...readingsOn(week, day, data)]
    if (walk?.day === day) items.push(walkItem(walk.walk, day, data))
    if (friday) items = items.filter((i) => !i.at || i.at >= '17:00') // the evening, and what runs all day
    items = items.map((i) => (picked.has(same(i.key)) && i.rank > 1 ? { ...i, rank: i.rank + 3 } : i))
    const nudged = nudge(items, { wet: isWet(forecastFor(data.weather, day)), company: settings.cityCompany })
    for (const i of pickCalm(nudged, CAP_FINDE)) picked.add(same(items[i].key))
    return { day, friday, items }
  })
  if (!blocks.some((b) => b.items.length)) return null
  return (
    <section aria-labelledby="city-finde" className="city-stack city-finde">
      <h2 id="city-finde" className="city-h2">{t('cityTab.thisWeekend')}</h2>
      {blocks.map((b) => (
        <CalmDay key={b.day} label={b.friday ? t('cityTab.fridayNight', { day: f.dayLong(b.day) }) : f.dayLong(b.day)} badge={<TodayBadge day={b.day} today={data.today} />} fc={forecastFor(data.weather, b.day)} items={b.items} cap={CAP_FINDE} unit="plans" open={openDay === b.day} onToggle={() => onToggle(b.day)} />
      ))}
    </section>
  )
}

function readingsOn(week: CityWeek, day: string, data: Data): CalmItem[] {
  return (week.readings ?? []).filter((g) => g.day === day).map((g) => {
    const item = readingItem(g)
    return { key: item.id, kind: 'libro', at: g.time ?? '', rank: rank({ saved: isSaved(data.plan, item.id), once: true, free: true }), node: <Row key={item.id} kind="libro" when={g.time ?? ''} title={g.title} place={g.venue} href={g.url} saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} /> }
  })
}

function walkItem(o: Outdoor, day: string, data: Data): CalmItem {
  const item: SavedItem = { id: `walk-${o.id}-${day}`, kind: 'plan', title: o.name, place: o.area, day, url: o.map }
  return { key: item.id, kind: 'walk', at: '', rank: rank({ saved: isSaved(data.plan, item.id), once: true, free: true }), node: <Row key={item.id} kind="plan" when="" title={o.name} place={o.area} href={o.map} saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} /> }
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

/* ---------- Tu plan (v0.43, was «Finde»): everything saved, by day, then «Cuando quieras». v0.44: the weekend's ideas moved to Ciudad's «Este finde». */

export function WeekendView({ data, f, ctx }: { week: CityWeek; data: Data; f: Fmt; ctx?: string }) {
  const { t } = useTranslation()
  const [msg, setMsg] = useState('')
  const items = data.plan?.items ?? []
  const byDay = (d: string) => items.filter((i) => i.day === d).sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'))
  const savedDays = [...new Set(items.map((i) => i.day).filter((d): d is string => !!d))].sort()
  // Restaurants and bars first, then the book: kept with no day.
  const anytime = items.filter((i) => !i.day).sort((a, b) => Number(a.kind === 'libro') - Number(b.kind === 'libro'))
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
    <Fragment key={i.id}>
      <Row kind={i.kind} when={i.time ?? ''} title={i.title} place={i.place} saved onSave={() => data.toggle(i)} href={i.url} />
      <AfterLine item={i} />
    </Fragment>
  )
  return (
    <div className="city-stack">
      {items.length ? (
        <>
          {savedDays.map((d) => <DayBlock key={d} label={f.dayLong(d)} badge={<TodayBadge day={d} today={data.today} />} fc={forecastFor(data.weather, d)}>{byDay(d).map(savedRow)}</DayBlock>)}
          {anytime.length ? <DayBlock label={t('cityTab.anytime')}>{anytime.map(savedRow)}</DayBlock> : null}
          <div className="grid-2">
            <button className="btn-primary city-btn" onClick={share}>{CityIcon.share}{t('cityTab.share')}</button>
            <button className="btn-secondary city-btn" onClick={calendar}>{CityIcon.cal}{t('cityTab.calendar')}</button>
          </div>
          <p className="city-note" role="status">{msg}</p>
        </>
      ) : (
        <p className="city-empty">{t('cityTab.planEmpty', { context: ctx })}</p>
      )}
    </div>
  )
}

/* ---------- cinema */
