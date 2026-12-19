import { useMemo } from 'react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { PlanArt } from '../../components/PlanArt'
import { BigCard, EndMark, Group, line, ListRow, Tile, TileIcon } from '../../components/Rows'
import i18n from '../../i18n'
import { CAP_TODAY, CAP_TOMORROW, pickCalm, rank } from '../../lib/calm'
import { isSaved, type SavedItem } from '../../lib/cityplan'
import type { CityWeek } from '../../lib/cityweek'
import { toPath } from '../../lib/paths'
import { useDayState } from '../../lib/remember'
import { spotOf } from '../../lib/spots'
import { STAGE_KINDS, stageMap, stageVenue, type Show, type StageKind } from '../../lib/stage'
import { SessionRow } from './Cinema'
import { NearSpot } from './Food'
import { Bookmark, type CalmItem, type Data, type DayEntry, DayList, dayName, FadeList, type Fmt, Gone, nowHM, PlanCard, tomorrowOf, whenLine } from './shared'

/**
 * v0.37 — Escena: stand-up, impro and theatre in small rooms, from the city's open agenda (stage.ts). Shaped like
 * Música: tonight's pick on the big card, the filters, then today, tomorrow and the days ahead.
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

/** «Teatreneu, Gràcia, desde 14 €» */
export function showPlace(s: Show, t: TFunction) {
  const v = stageVenue(s.venueId)
  return line(v?.name, v?.barrio, priceOf(s, t))
}
const formatPrice = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ','))
const priceOf = (s: Show, t: TFunction) => (s.free ? t('cityTab.free').toLowerCase() : s.from != null ? t('cityTab.stage.from', { price: formatPrice(s.from) }) : undefined)

/** One row per show and day: the first time (or the one you saved), and the others after the place. */
export function stageItems(shows: Show[], day: string, data: Data, from = ''): CalmItem[] {
  const t = i18n.t.bind(i18n)
  return shows.flatMap((s) => {
    const times = s.sessions.filter((x) => x.day === day && x.time >= from).map((x) => x.time)
    if (!times.length) return []
    const time = times.find((x) => isSaved(data.plan, showItem(s, day, x).id)) ?? times[0]
    const item = showItem(s, day, time)
    const saved = isSaved(data.plan, item.id)
    const rest = times.filter((x) => x !== time)
    return [{
      key: `show-${s.id}@${day}`,
      kind: s.kind,
      at: time,
      // Stand-up and impro first (the page's point), then the one-off nights, then the long runs.
      rank: rank({ saved, small: stageVenue(s.venueId)?.small, once: new Set(s.sessions.map((x) => x.day)).size === 1 || s.kind !== 'teatro' }),
      row: { kind: 'escena', time, title: s.title, meta: line(showPlace(s, t), rest.length ? t('cityTab.stage.also', { times: rest.join(', ') }) : undefined), href: toPath(['city', 'funcion', s.id]), saved, onSave: () => data.toggle(item) },
    }]
  })
}

export function StageView({ week, data, f, days }: { week: CityWeek; data: Data; f: Fmt; days: string[] }) {
  const { t } = useTranslation()
  const [kind, setKind] = useDayState<StageKind | 'all'>('city.stage.kind', 'all', (x) => x === 'all' || STAGE_KINDS.includes(x as StageKind))
  const [smallOnly, setSmallOnly] = useDayState('city.stage.small', false, (x) => typeof x === 'boolean')
  const all = useMemo(() => week.shows ?? [], [week.shows])
  const shows = all.filter((s) => (kind === 'all' || s.kind === kind) && (!smallOnly || stageVenue(s.venueId)?.small))
  const now = nowHM()
  const on = (list: Show[], day: string) => stageItems(list, day, data, day === data.today ? now : '')
  // The big card: today's best, else the first day with something. The filters don't change it.
  const heroDay = days.find((d) => on(all, d).length)
  const firstDay = heroDay ? on(all, heroDay) : []
  const hero = firstDay[pickCalm(firstDay, 1)[0]]
  const entries: DayEntry[] = days.map((day) => ({
    day,
    label: day === data.today && now >= '17:00' ? t(hero ? 'cityTab.alsoTonight' : 'cityTab.live.tonight') : dayName(day, data.today, f),
    items: on(shows, day).filter((i) => i.key !== hero?.key),
    cap: day === data.today ? CAP_TODAY : day === tomorrowOf(data.today) ? CAP_TOMORROW : 0,
  }))
  return (
    <>
      {hero ? <PlanCard plan={{ ...hero.row, meta: line(whenLine(hero.at, heroDay!, data, f, t), hero.row.meta) }} art="escena" /> : null}
      <div className="pills">
        <button className={`chip${smallOnly ? ' on' : ''}`} aria-pressed={smallOnly} onClick={() => setSmallOnly((v) => !v)}>{t('cityTab.live.small')}</button>
        <div className="pills-set" role="radiogroup" aria-label={t('cityTab.stage.kind')}>
          {(['all', ...STAGE_KINDS] as const).map((k) => (
            <button key={k} role="radio" aria-checked={kind === k} className={`chip${kind === k ? ' on' : ''}`} onClick={() => setKind(k)}>
              {k === 'all' ? t('cityTab.chips.all') : t(`cityTab.stage.kinds.${k}`)}
            </button>
          ))}
        </div>
      </div>
      <FadeList k={`${kind}|${smallOnly}`}>
        <DayList entries={entries} data={data} f={f} />
        {!shows.length ? <p className="page-empty">{kind === 'all' ? t('cityTab.stage.empty') : t('cityTab.stage.emptyKind', { kind: t(`cityTab.stage.kinds.${kind}`) })}</p> : null}
      </FadeList>
      <EndMark title={t('cityTab.endTitle')} />
      <p className="page-note">{t('cityTab.live.sourcesLine')} <a href="https://guia.barcelona.cat/" target="_blank" rel="noopener noreferrer">{t('cityTab.stage.guideName')}</a>, <a href="https://opendata-ajuntament.barcelona.cat/" target="_blank" rel="noopener noreferrer">Open Data BCN</a></p>
    </>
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
  return (
    <>
      <BigCard
        className="detail-card"
        art={<PlanArt kind="escena" />}
        title={t(`cityTab.stage.kinds.${s.kind}`)}
        meta={line(s.by, s.minutes && t('cityTab.stage.minutes', { n: s.minutes }), priceOf(s, t), s.until > (week.from ?? data.today) && t('cityTab.stage.until', { date: f.date(s.until) }).toLowerCase())}
      />
      <Group id="show-sessions" title={t('cityTab.stage.thisWeek')} side={v?.name}>
        <ul>
          {[...byDay.entries()].map(([day, times]) => (
            <SessionRow key={day} day={day} data={data} f={f}>
              <span className="times">
                {/* Like Cine's times: tapping a time saves that session (it fills in, with the bookmark). */}
                {times.map((time) => {
                  const item = showItem(s, day, time)
                  const saved = isSaved(data.plan, item.id)
                  return (
                    <button key={time} className={`time-btn k-escena${saved ? ' on' : ''}`} aria-pressed={saved} aria-label={t(saved ? 'cityTab.unsave' : 'cityTab.save', { title: `${s.title}, ${f.day(day)} ${time}` })} onClick={() => data.toggle(item)}>
                      {time}
                      {saved ? <Bookmark filled size={14} /> : null}
                    </button>
                  )
                })}
              </span>
            </SessionRow>
          ))}
        </ul>
      </Group>
      {v ? (
        <Group id="show-room" title={t('cityTab.stage.room')} className="links-group">
          <ul>
            <ListRow lead={<Tile>{TileIcon.map}</Tile>} title={v.name} meta={line(v.address, v.barrio)} href={stageMap(v)} external />
            <ListRow lead={<Tile tone="escena">{TileIcon.ticket}</Tile>} title={t('cityTab.stage.tickets')} meta={v.name} href={v.site} external />
            <ListRow lead={<Tile>{TileIcon.link}</Tile>} title={t('cityTab.stage.guide')} meta={t('cityTab.stage.guideName')} href={s.url} external />
          </ul>
        </Group>
      ) : null}
      <NearSpot spot={spotOf('escena', s.venueId)} />
    </>
  )
}

/** In the week overview: a show is a plan like any other, on its first day ahead. */
export function stageWeekItems(week: CityWeek, day: string, data: Data, onlyFirst: boolean, from = ''): CalmItem[] {
  const shows = (week.shows ?? []).filter((s) => stageVenue(s.venueId)?.small && (!onlyFirst || s.sessions.find((x) => x.day >= data.today)?.day === day))
  // Two a day at most in the overview: stand-up and impro first.
  return stageItems(shows, day, data, from)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 2)
    .map((i) => ({ ...i, row: { ...i.row, meta: showPlace(shows.find((s) => i.key === `show-${s.id}@${day}`)!, i18n.t.bind(i18n)) } }))
}
