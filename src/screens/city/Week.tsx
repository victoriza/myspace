import { Fragment, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { EndMark, Group, line, ListRow, Tile } from '../../components/Rows'
import { toast } from '../../components/Toast'
import i18n from '../../i18n'
import { CAP_FINDE, CAP_TODAY, capFor, nudge, pickCalm, rank, weekendAhead, type Company } from '../../lib/calm'
import { isSaved, planIcs, planText, type SavedItem } from '../../lib/cityplan'
import { highlights, type CityWeek } from '../../lib/cityweek'
import { shareUrl } from '../../lib/familyshare'
import { sunsetSpot, weekendWalk, type Outdoor } from '../../lib/outdoors'
import { moreLinks } from '../../lib/plans'
import { kitFor } from '../../lib/citykit'
import { useApp } from '../../state'
import { cityById, clock, sunTimes } from '../../lib/sun'
import type { Lang } from '../../lib/types'
import { forecastFor, isWet } from '../../lib/weather'
import { BookWeekRow, readingItem } from './Books'
import { After } from './After'
import { FoodWeekRows } from './Food'
import { type CalmItem, CityIcon, type Data, type DayEntry, DayList, DayWeather, Failed, type Fmt, LinksGroup, PlanCard, pickRow, type PlanRow, Row, agendaItem, dayItems, dayName, nowHM, tomorrowOf } from './shared'

/** v0.54: from this hour the week opens on tonight. */
const EVENING = '17:00'

/**
 * Ciudad's week. One big card first (by day, what shouldn't slip by; from 17:00, tonight's plan), then the days with a
 * few plans each — today, tomorrow and the coming weekend —, what runs all week, something to eat and to read, and the
 * days further on as one line each.
 */
export function WeekView({ week, data, f, days }: { week: CityWeek; data: Data; f: Fmt; days: string[] }) {
  const { t } = useTranslation()
  const { settings } = useApp()
  const now = nowHM()
  const tomorrow = tomorrowOf(data.today)
  const finde = weekendAhead(data.today).filter((d) => days.includes(d))

  // The evening: tonight's plans, the best of them on the big card.
  const tonight = now >= EVENING ? [...dayItems(week, data.today, data, { films: 3, gigs: 5 }, false), ...readingsOn(week, data.today, data)].filter((i) => i.at >= now) : []
  const best = tonight[pickCalm(tonight, 1)[0]]
  const picks = highlights(week)
  // What closes today or tomorrow can't wait; otherwise the first.
  const pick = best ? null : picks.find((p) => p.kind === 'lastDays' && p.item.until! <= tomorrow) ?? picks[0]
  const hero: PlanRow | null = best
    ? { ...best.row, below: best.item ? <After item={best.item} /> : undefined, meta: line(t('cityTab.tonightAt', { time: best.at }), best.row.meta) }
    : pick ? pickRow(pick, data, f, t) : null
  const heroKey = best ? keyOf(best.key) : pick ? (pick.kind === 'lastDays' ? `agenda-${pick.item.id}` : pick.film.id) : ''
  const others = (items: CalmItem[]) => items.filter((i) => keyOf(i.key) !== heroKey)

  // Today and tomorrow as they come; the weekend (below) has its own pick.
  const entry = (day: string): DayEntry => ({ day, label: dayName(day, data.today, f), items: others(dayItems(week, day, data)), cap: capFor(day, data.today, tomorrow) })
  const todayEntry: DayEntry = best
    ? { day: data.today, label: t('cityTab.alsoTonight'), items: tonight.filter((i) => i !== best), cap: CAP_TODAY }
    : { ...entry(data.today), foot: <SunsetRow data={data} />, after: true }
  const soon = days.filter((d) => d !== data.today && !finde.includes(d))
  const entries = [todayEntry, ...soon.filter((d) => d === tomorrow).map(entry), ...weekendEntries(week, data, f, finde, heroKey, settings.cityCompany), ...soon.filter((d) => d !== tomorrow).map(entry)]
  const near = entries.filter((e) => e.cap > 0)
  const later = entries.filter((e) => e.cap === 0)

  const running = week.agenda.filter((a) => a.until && `agenda-${a.id}` !== heroKey).sort((a, b) => Number(!!b.notable) - Number(!!a.notable)).slice(0, 3)
  return (
    <>
      {hero ? <PlanCard plan={hero} /> : null}
      <DayList entries={near} data={data} f={f} />
      {running.length ? (
        <Group id="city-running" title={t('cityTab.allWeek')}>
          <ul>
            {running.map((a) => {
              const item = agendaItem(a, days[0])
              return <Row key={a.id} kind={a.kind} title={a.title} meta={line(a.day > data.today ? t('cityTab.fromShort', { date: f.date(a.day) }) : t('cityTab.untilShort', { date: f.date(a.until!) }), a.place)} href={a.url} lang={a.lang ?? 'ca'} saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} />
            })}
          </ul>
        </Group>
      ) : null}
      <Group id="city-eat-read" title={t('cityTab.eatAndRead')}>
        <ul><FoodWeekRows data={data} /><BookWeekRow data={data} /></ul>
      </Group>
      <DayList entries={later} data={data} f={f} />
      <Failed week={week} />
      <EndMark title={t('cityTab.endTitle')} />
      <OutsideLinks />
      <p className="page-note">{kitFor(data.city)?.credit ?? t('cityTab.sourcesLine')}</p>
    </>
  )
}

/** A film or a show is the same plan whatever its session; a concert is its own. */
const keyOf = (key: string) => key.split('@')[0]

/**
 * v0.44 — the coming Friday evening, Saturday and Sunday, where a family plans its going out: up to 3 plans a day, one
 * of each kind first (a concert, a show, a film…), chosen like everywhere else (saved and your rooms first, then
 * once-only, small or free). A show or a film that runs all weekend is picked on one day only, so the days show
 * different things; «Ver N más» opens the whole day. The weekend walk (a good day) and the bookshops' readings join the
 * day they fall on.
 */
function weekendEntries(week: CityWeek, data: Data, f: Fmt, finde: string[], heroKey: string, company?: Company): DayEntry[] {
  const walk = weekendWalk(data.city, data.weather, finde.filter((d) => new Date(`${d}T12:00:00`).getDay() !== 5))
  const picked = new Set<string>([heroKey])
  return finde.map((day) => {
    const friday = new Date(`${day}T12:00:00`).getDay() === 5
    let items: CalmItem[] = [...dayItems(week, day, data, { films: 2, gigs: 6 }, false), ...readingsOn(week, day, data)]
    if (walk?.day === day) items.push(walkItem(walk.walk, day, data))
    if (friday) items = items.filter((i) => !i.at || i.at >= EVENING) // the evening, and what runs all day
    items = items.map((i) => (picked.has(keyOf(i.key)) && i.rank > 1 ? { ...i, rank: i.rank + 3 } : i))
    const nudged = nudge(items, { wet: isWet(forecastFor(data.weather, day)), company })
    for (const i of pickCalm(nudged, CAP_FINDE)) picked.add(keyOf(items[i].key))
    return { day, label: friday ? i18n.t('cityTab.fridayNight', { day: f.dayLong(day) }) : f.dayLong(day), items, cap: CAP_FINDE }
  })
}

function readingsOn(week: CityWeek, day: string, data: Data): CalmItem[] {
  return (week.readings ?? []).filter((g) => g.day === day).map((g) => {
    const item = readingItem(g)
    const saved = isSaved(data.plan, item.id)
    return { key: item.id, item, kind: 'libro', at: g.time ?? '', rank: rank({ saved, once: true, free: true }), row: { kind: 'libro', time: g.time, title: g.title, meta: g.venue, href: g.url, saved, onSave: () => data.toggle(item) } }
  })
}

function walkItem(o: Outdoor, day: string, data: Data): CalmItem {
  const item: SavedItem = { id: `walk-${o.id}-${day}`, kind: 'plan', title: o.name, place: o.area, day, url: o.map }
  const saved = isSaved(data.plan, item.id)
  return { key: item.id, kind: 'walk', at: '', rank: rank({ saved, once: true, free: true }), row: { kind: 'plan', icon: 'walk', title: o.name, meta: i18n.t('cityTab.walkRow', { area: o.area }), href: o.map, saved, onSave: () => data.toggle(item) } }
}

/** v0.24 — on a clear day, one hand-picked place to watch the sunset, until half an hour before it. */
export function SunsetRow({ data }: { data: Data }) {
  const { t } = useTranslation()
  const city = cityById(data.city)
  const now = new Date()
  const sun = city ? sunTimes(now, city.lat, city.lon) : null
  const spot = sunsetSpot(data.city, data.weather, data.today, now.getHours() + now.getMinutes() / 60, sun?.set)
  if (!spot || !sun) return null
  return <ListRow className="sunset-row" lead={<Tile tone="comer">{clock(sun.set)}</Tile>} title={spot.name} meta={t('cityTab.sunsetRow', { area: spot.area })} href={spot.map} external />
}

/** A quiet way to look further: other sites, never feeds (they have none, or need keys). */
export function OutsideLinks() {
  const { t, i18n } = useTranslation()
  const { settings } = useApp()
  const links = kitFor(settings.city)?.links ?? moreLinks
  return <LinksGroup id="city-outside" className="outside" title={t('cityTab.outside')} links={links(i18n.language as Lang).map((l) => ({ key: l.id, name: t(`cityTab.outsideLinks.${l.id}`), meta: l.name, href: l.url }))} />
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
      <Row kind={i.kind} time={i.time} title={i.title} meta={i.place} saved onSave={() => data.toggle(i)} href={i.url} below={<After item={i} />} />
    </Fragment>
  )
  return (
    <>
      {items.length ? (
        <>
          {savedDays.map((d) => <Group key={d} id={`plan-${d}`} className="day" title={dayName(d, data.today, f)} side={<DayWeather fc={forecastFor(data.weather, d)} />}><ul>{byDay(d).map(savedRow)}</ul></Group>)}
          {anytime.length ? <Group id="plan-anytime" className="day" title={t('cityTab.anytime')}><ul>{anytime.map(savedRow)}</ul></Group> : null}
          <div className="two-btns">
            <button className="btn-primary" onClick={share}>{CityIcon.share}{t('cityTab.share')}</button>
            <button className="btn-secondary" onClick={calendar}>{CityIcon.cal}{t('cityTab.calendar')}</button>
          </div>
          <p className="page-note" role="status">{msg}</p>
        </>
      ) : (
        <p className="page-empty">{t('cityTab.planEmpty', { context: ctx })}</p>
      )}
    </>
  )
}
