import { AfterLine, BarTodayLine } from './Food'
import { toPath } from '../../lib/paths'
import { useEffect, useState } from 'react'
import { Bulbs, Poster, type PosterKind } from '../../components/Poster'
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
import { type CalmItem, CalmDay, CityIcon, type Data, DayBlock, EndMark, Failed, type Fmt, Row, SaveButton, DayHead, Tonight, agendaItem, shareLine, cinemaName, dayItems, filmItem, tomorrowOf } from './shared'
import { readingItem } from './Books'
import { SECTIONS } from './sections'
import { useApp } from '../../state'

/** The evening starts here: «Esta noche» goes to the top of the week and the poster becomes a line. */
const EVENING = '17:00'

export function WeekView({ week, data, f, days, ctx }: { week: CityWeek; data: Data; f: Fmt; days: string[]; ctx?: string }) {
  const { t } = useTranslation()
  const running = week.agenda.filter((a) => a.until).slice(0, 3)
  // v0.22: one day open at a time (a folded day, or "Ver más" on today/tomorrow).
  const [openDay, setOpenDay] = useState<string | null>(null)
  // v0.44: the coming Friday, Saturday and Sunday live in «Este finde»; «Día a día» doesn't repeat them.
  const finde = weekendAhead(data.today).filter((d) => days.includes(d))
  const daily = days.filter((d) => !finde.includes(d))
  // v0.51: from 17:00 tonight's plans go first; «Día a día» keeps only what's on all day today.
  const now = clock(new Date().getHours() + new Date().getMinutes() / 60)
  const evening = now >= EVENING
  const tonight = evening ? dayItems(stillAhead(week, data.today, now), data.today, data, { films: 2, gigs: 6 }, false).filter((i) => i.at || i.kind === 'musica') : []
  const todayFoot = <BarTodayLine />
  return (
    <div className="city-stack">
      <SunsetLine data={data} />
      {tonight.length ? <Tonight id="week-tonight" className=" week-tonight" items={nudge(tonight, {})} deco={<Bulbs />} foot={todayFoot} /> : null}
      <DontMiss week={week} data={data} f={f} ctx={ctx} now={now} quiet={tonight.length > 0} />

      <ThisWeekend week={week} data={data} f={f} finde={finde} openDay={openDay} onToggle={(d) => setOpenDay((o) => (o === d ? null : d))} />

      {/* v0.27: what each section adds to the week (Comer: the week's places; Libros: its book), from sections.tsx. */}
      {SECTIONS.map((x) => (x.WeekExtra ? <x.WeekExtra key={x.view} data={data} /> : null))}

      <h2 className="city-h2">{t('cityTab.dayByDay')}</h2>
      {running.length ? (
        <DayBlock label={t('cityTab.allWeek')}>
          {running.map((a) => {
            const item = agendaItem(a, days[0])
            return <Row key={a.id} kind={a.kind} when="" title={a.title} place={shareLine([t('cityTab.untilShort', { date: f.date(a.until!) }), a.place])} href={a.url} lang="ca" saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} />
          })}
        </DayBlock>
      ) : null}
      {daily.map((day) => {
        const isToday = day === data.today
        const items = dayItems(week, day, data).filter((i) => !(isToday && evening) || (!i.at && i.kind !== 'musica'))
        return (
          <CalmDay key={day} day={day} today={data.today} f={f} fc={forecastFor(data.weather, day)} items={items} cap={capFor(day, data.today, tomorrowOf(data.today))} unit="plans" open={openDay === day} onToggle={() => setOpenDay((d) => (d === day ? null : day))} foot={isToday && !tonight.length ? todayFoot : undefined} />
        )
      })}

      <Failed week={week} />
      <EndMark title={t('cityTab.endTitle')} />
      <OutsideLinks />
      <p className="city-source">{t('cityTab.sourcesLine')}</p>
    </div>
  )
}

/** The week without today's sessions that have already started. */
function stillAhead(week: CityWeek, today: string, now: string): CityWeek {
  const ahead = (x: { day: string; time?: string }) => x.day !== today || !x.time || x.time >= now
  return {
    ...week,
    films: week.films.map((x) => ({ ...x, sessions: x.sessions.filter(ahead) })),
    gigs: week.gigs.filter(ahead),
    shows: week.shows?.map((x) => ({ ...x, sessions: x.sessions.filter(ahead) })),
    agenda: week.agenda.filter((a) => a.until || ahead(a)),
  }
}

/**
 * v0.51 — «Que no se te pase»: the one that goes first is an edge-to-edge poster, the other a plain line. With
 * «Esta noche» on the page (`quiet`) both are lines: one strong thing per screen.
 */
function DontMiss({ week, data, f, ctx, now, quiet }: { week: CityWeek; data: Data; f: Fmt; ctx?: string; now: string; quiet: boolean }) {
  const { t } = useTranslation()
  const picks = highlights(week)
    .map((p) => {
      if (p.kind === 'lastDays') {
        const a = p.item
        const until = a.until!
        const date = f.dayLong(until)
        const lower = f.lang === 'en' ? date : date.toLowerCase()
        return {
          at: `${until}T24`,
          art: (a.kind === 'expo' ? 'expo' : 'feria') as PosterKind,
          item: agendaItem(a, data.today),
          title: a.title,
          lang: 'ca',
          when: until === data.today ? t('cityTab.until.today') : until === tomorrowOf(data.today) ? t('cityTab.until.tomorrow', { date: lower }) : t('cityTab.until.day', { date: lower }),
          where: shareLine([t(`cityTab.kinds.${a.kind}`), a.place]),
          href: a.url,
        }
      }
      const cinema = cinemaName(data.city!, p.film.cinema)
      return {
        at: `${p.session.day}T${p.session.time}`,
        art: 'cine' as PosterKind,
        item: filmItem(p.film, p.session, cinema),
        title: p.film.title,
        when: `${f.dayLong(p.session.day)}, ${p.session.time}`,
        where: shareLine([cinema, p.film.tags.join(', '), p.kind === 'preview' ? t('cityTab.preview') : t('cityTab.onlyOnce')]),
        href: toPath(['city', 'film', p.film.id]),
      }
    })
    .filter((p) => p.at >= `${data.today}T${now}`)
    .sort((a, b) => a.at.localeCompare(b.at))
  if (!picks.length) return null
  return (
    <section aria-labelledby="city-picks" className="city-picks">
      <h2 id="city-picks" className="city-h2">{t('cityTab.dontMiss', { context: ctx })}</h2>
      {picks.map((p, i) => {
        const site = !p.href?.startsWith('/')
        const inside = (
          <>
            <a className="city-pick-link" href={p.href} {...(site ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
              <h3 className={`city-pick-title${p.title.length > 64 ? ' is-long' : ''}`} lang={p.lang}>{p.title}</h3>
              <span className="city-pick-when">{p.when}</span>
              <span className="city-pick-meta">{p.where}</span>
              {site ? <span className="sr-only"> {t('cityTab.opensSite')}</span> : null}
            </a>
            {/* v0.43: each one can be kept in Tu plan with the same bookmark as everywhere else. */}
            <SaveButton saved={isSaved(data.plan, p.item.id)} title={p.title} onClick={() => data.toggle(p.item)} />
          </>
        )
        return i === 0 && !quiet ? <Poster key={p.item.id} kind={p.art}>{inside}</Poster> : <div key={p.item.id} className="city-pick with-save">{inside}</div>
      })}
    </section>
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
        <CalmDay key={b.day} day={b.day} today={data.today} f={f} evening={b.friday} fc={forecastFor(data.weather, b.day)} items={b.items} cap={CAP_FINDE} unit="plans" open={openDay === b.day} onToggle={() => onToggle(b.day)} />
      ))}
    </section>
  )
}

function readingsOn(week: CityWeek, day: string, data: Data): CalmItem[] {
  return (week.readings ?? []).filter((g) => g.day === day).map((g) => {
    const item = readingItem(g)
    return { key: item.id, kind: 'libro', at: g.time ?? '', rank: rank({ saved: isSaved(data.plan, item.id), once: true, free: true }), node: (lead) => <Row key={item.id} lead={lead} kind="libro" when={g.time ?? ''} title={g.title} place={g.venue} href={g.url} saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} /> }
  })
}

function walkItem(o: Outdoor, day: string, data: Data): CalmItem {
  const item: SavedItem = { id: `walk-${o.id}-${day}`, kind: 'plan', title: o.name, place: o.area, day, url: o.map }
  return { key: item.id, kind: 'walk', at: '', rank: rank({ saved: isSaved(data.plan, item.id), once: true, free: true }), node: (lead) => <Row key={item.id} lead={lead} kind="plan" when="" title={o.name} place={o.area} href={o.map} saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} /> }
}

/** v0.24, one line since v0.51 — on a clear day, one hand-picked place to watch the sunset, until half an hour before it. */
export function SunsetLine({ data }: { data: Data }) {
  const { t } = useTranslation()
  const city = cityById(data.city)
  const now = new Date()
  const sun = city ? sunTimes(now, city.lat, city.lon) : null
  const spot = sunsetSpot(data.city, data.weather, data.today, now.getHours() + now.getMinutes() / 60, sun?.set)
  if (!spot || !sun) return null
  return (
    <section className="city-sunset" aria-labelledby="city-sunset">
      <svg width="34" height="26" viewBox="0 0 34 26" aria-hidden="true"><path d="M8 18a9 9 0 0 1 18 0Z" fill="#F2B632" /><path d="M17 1v4M4 6l3 3M30 6l-3 3" stroke="#F2B632" strokeWidth="2" strokeLinecap="round" /><path d="M1 21h32" stroke="#7DADC6" strokeWidth="2.4" strokeLinecap="round" /></svg>
      <div>
        <h2 id="city-sunset">{t('cityTab.sunsetAt', { time: clock(sun.set) })}</h2>
        <p>{spot.name} · {spot.area}</p>
      </div>
      <a href={spot.map} target="_blank" rel="noopener noreferrer">{t('cityTab.map')}<span className="sr-only"> {t('cityTab.opensSite')}</span></a>
    </section>
  )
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
  // v0.51: what you keep is always on its tint, with the way to a place nearby inside it.
  const savedRow = (i: SavedItem) => (
    <Row key={i.id} lead kind={i.kind} when={i.time ?? (i.day ? '' : t(i.kind === 'libro' ? 'cityTab.bookSaved' : 'cityTab.foodSaved'))} title={i.title} place={i.place} saved onSave={() => data.toggle(i)} href={i.url} foot={<AfterLine item={i} />} />
  )
  return (
    <div className="city-stack">
      {items.length ? (
        <>
          {savedDays.map((d) => <DayBlock key={d} head={<DayHead day={d} today={data.today} f={f} fc={forecastFor(data.weather, d)} />}>{byDay(d).map(savedRow)}</DayBlock>)}
          {anytime.length ? <DayBlock label={t('cityTab.anytime', { context: ctx })}>{anytime.map(savedRow)}</DayBlock> : null}
          <div className="grid-2">
            <button className="btn-secondary city-btn" onClick={share}>{CityIcon.share}{t('cityTab.share')}</button>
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
