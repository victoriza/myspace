import { useState } from 'react'
import { path } from '../../lib/paths'
import { useTranslation } from 'react-i18next'
import { Awning } from '../../components/Poster'
import { Icon } from '../../components/ui'
import { isSaved, type SavedItem } from '../../lib/cityplan'
import { BAR_GUIDES, barDirections, barMap, findBar, nearBars, type Bar } from '../../lib/bars'
import { FOOD, foodMap, fromPoint, GUIDE_NAMES, pastFood, walkMinutes, weekFood, weekStart, type FoodPlace } from '../../lib/food'
import type { Lang } from '../../lib/types'
import { useApp } from '../../state'
import { nearSpot, spotOf, type Spot } from '../../lib/spots'
import type { TFunction } from 'i18next'
import { type Data, type Fmt, Row, SaveButton, SaveWide, agendaItem, foodItem, shareLine, Gone } from './shared'

/**
 * v0.25 — Comer: the week's two places near you and, every other week, one exceptional place further away
 * (never more than 3), from the guides in food.ts. Each says who recommends it; no ratings, no reviews.
 */
export function FoodCard({ p, data, far, lead }: { p: FoodPlace; data: Data; far?: boolean; lead?: boolean }) {
  const { t, i18n } = useTranslation()
  const { settings } = useApp()
  const from = fromPoint(settings.foodFrom)
  const item = foodItem(p)
  const saved = isSaved(data.plan, item.id)
  return (
    <section className={`city-food${far ? ' far' : ''}${far || lead ? ' lead' : ''}`} aria-labelledby={`food-${p.id}`}>
      <span className="city-food-kind">
        {far ? <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3l2.3 5.6 6 .5-4.6 3.9 1.4 5.9L12 15.8 6.9 18.9l1.4-5.9L3.7 9.1l6-.5z" /></svg> : null}
        {t(`cityTab.food.cuisine.${p.cuisine}`)}
        {p.price ? <span className="city-food-price"> · {'€'.repeat(p.price)}</span> : null}
        <SaveButton saved={saved} title={p.name} onClick={() => data.toggle(item)} />
      </span>
      <h2 id={`food-${p.id}`} className="city-food-name"><a href={path(`city/comer/${p.id}`)}>{p.name}</a></h2>
      <span className="city-food-area">
        {FoodIcon.walk}
        {[p.barrio, from ? t('cityTab.food.walk', { min: walkMinutes(from, p) }) : null].filter(Boolean).join(' · ')}
      </span>
      {p.note ? <p>{p.note[i18n.language as Lang]}</p> : null}
      <span className="city-food-src">{p.refs.map((r) => <span key={r.guide}>{refLabel(r, t)}</span>)}</span>
    </section>
  )
}

export const refLabel = (r: FoodPlace['refs'][number], t: TFunction) =>
  r.tag === 'star' ? `${GUIDE_NAMES[r.guide]} · ${t('cityTab.food.star')}` : r.tag === 'sol' ? `${GUIDE_NAMES[r.guide]} · ${t('cityTab.food.sol')}` : r.tag === 'top50' && r.rank && r.rank <= 10 ? `${GUIDE_NAMES[r.guide]} · ${t('cityTab.food.top', { n: r.rank })}` : GUIDE_NAMES[r.guide]

export const FoodIcon = {
  /** v0.36: a small glass, for the bars. */
  glass: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6.5 4h11l-1.4 15.2a1.8 1.8 0 0 1-1.8 1.6H9.7a1.8 1.8 0 0 1-1.8-1.6z" /><path d="M7.1 9h9.8" /></svg>,
  /** v0.49: a plate with a fork, for a restaurant near a plan. */
  plate: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="14" cy="12" r="6.5" /><circle cx="14" cy="12" r="3.2" /><path d="M4 4v6.5M2.5 4v4a1.5 1.5 0 0 0 3 0V4M4 10.5V20" /></svg>,
  walk: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="13" cy="4.5" r="1.8" /><path d="M10 21l2-6-3-3 1-5 4 3 3 1M9 12l-3 2" /></svg>,
}

export function FoodView({ data, f }: { data: Data; f: Fmt }) {
  const { t } = useTranslation()
  const { settings } = useApp()
  const opts = { from: settings.foodFrom, far: settings.foodFar }
  const food = weekFood(data.weekDay, opts)
  const past = pastFood(data.weekDay, opts)
  const [open, setOpen] = useState(false)
  const from = fromPoint(settings.foodFrom)
  const monday = weekStart(data.today)
  const sunday = (() => {
    const d = new Date(`${monday}T12:00:00`)
    d.setDate(d.getDate() + 6)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })()
  return (
    <div className="city-stack">
      <FoodFairs data={data} f={f} />
      <BarsNear />
      <h2 className="city-h2 city-food-h2">{t('cityTab.food.week')} <span>{(() => { const r = f.range(monday, sunday); return r.month ? t('cityTab.weekRange', r) : t('cityTab.weekRangeX', r) })()}</span></h2>
      {/* v0.51: one tint on the page — the place worth the walk, else the first of the week. */}
      {food.near.map((p, i) => <FoodCard key={p.id} p={p} data={data} lead={!food.far && i === 0} />)}
      {food.far ? (
        <>
          <h2 className="city-h2">{t('cityTab.food.far')}</h2>
          <FoodCard p={food.far} data={data} far />
        </>
      ) : null}
      {past.length ? (
        open ? (
          <section className="city-day" aria-labelledby="food-past">
            <button className="calm-line city-food-past" aria-expanded onClick={() => setOpen(false)} id="food-past">
              <span className="calm-line-day">{t('cityTab.food.past')}</span>
              <span className="calm-line-count">{t('cityTab.food.places', { count: past.length })}</span>
              <span className="calm-line-chev open">{Icon.chevron}</span>
            </button>
            <ul className="city-rows-list calm-unfold">
              {past.map((p) => {
                const item = foodItem(p)
                return <Row key={p.id} kind="comer" when="" title={p.name} place={[t(`cityTab.food.cuisine.${p.cuisine}`), from ? t('cityTab.food.walk', { min: walkMinutes(from, p) }) : p.barrio].join(' · ')} href={path(`city/comer/${p.id}`)} saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} />
              })}
            </ul>
          </section>
        ) : (
          <button className="calm-line" aria-expanded={false} onClick={() => setOpen(true)}>
            <span className="calm-line-day">{t('cityTab.food.past')}</span>
            <span className="calm-line-count">{t('cityTab.food.places', { count: past.length })}</span>
            <span className="calm-line-chev">{Icon.chevron}</span>
          </button>
        )
      ) : null}
    </div>
  )
}

/** v0.25 — one place: what it is, how far, who recommends it (links), how to get there, save it for the weekend. */
export function FoodPlaceView({ data, id }: { data: Data; id: string }) {
  const { t, i18n } = useTranslation()
  const { settings } = useApp()
  const p = FOOD.find((x) => x.id === id)
  if (!p) return <Gone text={t('cityTab.food.gone')} view="comer" />
  const from = fromPoint(settings.foodFrom)
  const item = foodItem(p)
  const saved = isSaved(data.plan, item.id)
  return (
    <div className="city-stack city-food-page">
      <p className="city-food-kind">
        {t(`cityTab.food.cuisine.${p.cuisine}`)}
        {p.price ? <span className="city-food-price"> · {'€'.repeat(p.price)}</span> : null}
        <span className="city-food-price"> · {p.barrio}</span>
      </p>
      {p.note ? <p className="city-food-note">{p.note[i18n.language as Lang]}</p> : null}
      <ul className="city-food-facts">
        <li>{FoodIcon.walk}<span className="city-food-where"><span>{p.address}</span>{from ? <span className="muted small">{t('cityTab.food.walkFrom', { min: walkMinutes(from, p), place: from.name })}</span> : null}</span></li>
      </ul>
      <h2 className="city-h2">{t('cityTab.food.recommended')}</h2>
      <ul className="city-food-refs">
        {p.refs.map((r) => (
          <li key={r.guide}>
            <a href={r.url} target="_blank" rel="noopener noreferrer">
              <span><strong>{GUIDE_NAMES[r.guide]}</strong><span className="muted small">{t(`cityTab.food.tag.${r.tag ?? 'listed'}`, { n: r.rank })}</span></span>
              {Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span>
            </a>
          </li>
        ))}
      </ul>
      <div className="city-food-acts">
        <a className="btn-secondary city-btn" href={foodMap(p)} target="_blank" rel="noopener noreferrer">{t('cityTab.map')} {Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span></a>
        <SaveWide saved={saved} onClick={() => data.toggle(item)} />
      </div>
    </div>
  )
}

/** The week's places under the awning (v0.27: Comer's `WeekExtra` in sections.tsx): the first one large, the others as rows. */
export function FoodWeekMini({ data }: { data: Data }) {
  const { t, i18n } = useTranslation()
  const { settings } = useApp()
  const food = weekFood(data.weekDay, { from: settings.foodFrom, far: settings.foodFar })
  const from = fromPoint(settings.foodFrom)
  const list = [...food.near, ...(food.far ? [food.far] : [])]
  return (
    <section className="city-food-mini" aria-labelledby="city-food-mini">
      <Awning />
      <h2 className="city-h2" id="city-food-mini">{t('cityTab.food.mini')}</h2>
      <ul className="city-rows-list">
        {list.map((p, i) => {
          const item = foodItem(p)
          const walk = from ? t('cityTab.food.walk', { min: walkMinutes(from, p) }) : p.barrio
          const note = i === 0 ? p.note?.[i18n.language as Lang] : undefined
          return <Row key={p.id} kind="comer" when="" title={p.name} place={[t(`cityTab.food.cuisine.${p.cuisine}`), walk].join(' · ')} extra={note ? <span className="city-food-mini-note">{note}</span> : undefined} href={path(`city/comer/${p.id}`)} saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} />
        })}
      </ul>
    </section>
  )
}

/* ------------------------------------------------------------------ v0.36 · una caña cerca */

/** Saved for today (dated, so it leaves the plan tomorrow). */
/** v0.43: a bar is kept like a restaurant — in Tu plan's «Cuando quieras», with no day. */
export const barItem = (b: Bar): SavedItem => ({ id: `bar-${b.id}`, kind: 'comer', title: b.name, place: b.address, url: barMap(b) })

/** The three closest bodegas, tabernas and vermuterías to Comer's starting point. */
export function BarsNear() {
  const { t } = useTranslation()
  const { settings } = useApp()
  const bars = nearBars(settings.foodFrom, settings.city)
  if (!bars.length) return null
  return (
    <section className="city-bars" aria-labelledby="city-bars-h">
      <h2 className="city-h2" id="city-bars-h">{t('cityTab.bars.near')}</h2>
      <ul className="city-bars-list">
        {bars.map(({ bar, min }) => (
          <li key={bar.id}>
            <a href={path(`city/bar/${bar.id}`)}>
              <span className="city-bar-icon">{FoodIcon.glass}</span>
              <span className="city-bar-text">
                <span className="city-bar-name">{bar.name}</span>
                <span className="city-bar-meta">{[t(`cityTab.bars.kind.${bar.kind}`), bar.barrio].join(' · ')}</span>
              </span>
              <span className="city-bar-walk">{t('cityTab.food.walk', { min })}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * v0.49 — «Antes o después» under a film, a show or a music room: the closest classic bar and the closest restaurant
 * from our lists, each only within a short walk (`NEAR_WALK`). «Planes para» decides which comes first: with friends
 * the bar, in a pair the restaurant. Nothing near → nothing shown.
 */
export function NearSpot({ spot }: { spot?: Spot }) {
  const { t } = useTranslation()
  const { settings } = useApp()
  const { bar, food } = nearSpot(spot, settings.city)
  if (!bar && !food) return null
  const rows = [
    bar ? { key: 'bar', href: path(`city/bar/${bar.bar.id}`), name: bar.bar.name, meta: [t(`cityTab.bars.kind.${bar.bar.kind}`), bar.bar.barrio].join(' · '), min: bar.min } : null,
    food ? { key: 'food', href: path(`city/comer/${food.place.id}`), name: food.place.name, meta: [t(`cityTab.food.cuisine.${food.place.cuisine}`), food.place.barrio].join(' · '), min: food.min } : null,
  ].filter((r): r is NonNullable<typeof r> => !!r)
  if (settings.cityCompany === 'pair') rows.reverse()
  return (
    <section className="city-bars city-near" aria-labelledby="city-near-h">
      <h2 className="city-h2" id="city-near-h">{t('cityTab.near.title')}</h2>
      <ul className="city-bars-list">
        {rows.map((r) => (
          <li key={r.key}>
            <a href={r.href}>
              <span className="city-bar-icon">{r.key === 'bar' ? FoodIcon.glass : FoodIcon.plate}</span>
              <span className="city-bar-text">
                <span className="city-bar-name">{r.name}</span>
                <span className="city-bar-meta">{r.meta}</span>
              </span>
              <span className="city-bar-walk">{t('cityTab.food.walk', { min: r.min })}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * v0.49 — in Tu plan, under a saved evening film, show or gig (v0.49.2: and a plan at a known place — the agenda's
 * coordinates or a landmark like Plaça de Catalunya): one quiet line to the closest bar (the restaurant first
 * in a pair), within a short walk. Nothing near → no line.
 */
export function AfterLine({ item }: { item: SavedItem }) {
  const { t } = useTranslation()
  const { settings } = useApp()
  // An evening plan, or a dated plan with no time (a festival, a fair): somewhere for before or after.
  if (!item.day || (item.time && item.time < '17:00')) return null
  const { bar, food } = nearSpot(spotOf(item.kind, item.placeId), settings.city)
  const pick = settings.cityCompany === 'pair' ? food ?? bar : bar ?? food
  if (!pick) return null
  const isBar = 'bar' in pick
  const name = isBar ? pick.bar.name : pick.place.name
  const href = isBar ? path(`city/bar/${pick.bar.id}`) : path(`city/comer/${pick.place.id}`)
  return (
    <span className="city-after">
      <a href={href}>
        <span className="city-after-icon">{isBar ? FoodIcon.glass : FoodIcon.plate}</span>
        <span>{t('cityTab.near.after')} <strong>{name}</strong> · <span className="city-after-walk">{t('cityTab.food.walk', { min: pick.min })}</span></span>
      </a>
    </span>
  )
}

/** A bar: what it is, how far, who recommends it, how to get there, its hours on the map; save it for today. */
export function BarPageView({ data, id }: { data: Data; id: string }) {
  const { t } = useTranslation()
  const { settings } = useApp()
  const b = findBar(id)
  if (!b) return <Gone text={t('cityTab.food.gone')} view="comer" />
  const from = fromPoint(settings.foodFrom)
  const item = barItem(b)
  const saved = isSaved(data.plan, item.id)
  const ext = <>{Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span></>
  return (
    <div className="city-stack city-food-page">
      <p className="city-food-kind">{t(`cityTab.bars.kind.${b.kind}`)}<span className="city-food-price"> · {b.barrio}</span></p>
      <ul className="city-food-facts">
        <li>{FoodIcon.walk}<span className="city-food-where"><span>{b.address}</span>{from ? <span className="muted small">{t('cityTab.food.walkFrom', { min: walkMinutes(from, b), place: from.name })}</span> : null}</span></li>
      </ul>
      <h2 className="city-h2">{t('cityTab.food.recommended')}</h2>
      <ul className="city-food-refs">
        {b.refs.map((r) => (
          <li key={r.url}>
            <a href={r.url} target="_blank" rel="noopener noreferrer"><span><strong>{BAR_GUIDES[r.guide]}</strong></span>{ext}</a>
          </li>
        ))}
      </ul>
      <ul className="city-food-refs">
        <li><a href={barDirections(b)} target="_blank" rel="noopener noreferrer"><span>{t('cityTab.bars.directions')}</span>{ext}</a></li>
        <li><a href={barMap(b)} target="_blank" rel="noopener noreferrer"><span>{t('cityTab.bars.hours')}</span>{ext}</a></li>
      </ul>
      <div className="city-food-acts">
        <SaveWide saved={saved} onClick={() => data.toggle(item)} />
      </div>
    </div>
  )
}

/** One line at the foot of today's block in the week: the closest bar. */
export function BarTodayLine() {
  const { t } = useTranslation()
  const { settings } = useApp()
  const first = nearBars(settings.foodFrom, settings.city, 1)[0]
  if (!first) return null
  return (
    <a className="city-bar-line" href={path(`city/bar/${first.bar.id}`)}>
      <span className="city-bar-icon small">{FoodIcon.glass}</span>
      <span>{t('cityTab.bars.near')} · <strong>{first.bar.name}</strong>, <span className="nowrap">{t('cityTab.food.walk', { min: first.min })}</span></span>
      <span className="city-bar-chev" aria-hidden="true">{Icon.chevron}</span>
    </a>
  )
}

/** v0.36.1 — a wine, cava or food fair in the city this week (from the agenda's fairs), at the top of Comer y beber. */
export function FoodFairs({ data, f }: { data: Data; f: Fmt }) {
  const { t } = useTranslation()
  const fairs = (data.week?.agenda ?? []).filter((a) => a.food && (a.until ?? a.day) >= data.today).slice(0, 2)
  if (!fairs.length) return null
  return (
    <section className="city-food-fairs" aria-labelledby="city-food-fairs-h">
      <h2 className="city-h2" id="city-food-fairs-h">{t('cityTab.bars.fairs')}</h2>
      <ul className="city-rows-list">
        {fairs.map((a) => {
          const item = agendaItem(a, data.today)
          return <Row key={a.id} kind={a.kind} when="" title={a.title} place={shareLine([a.until ? t('cityTab.untilShort', { date: f.date(a.until) }) : f.day(a.day), a.place])} href={a.url} lang="ca" saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} />
        })}
      </ul>
    </section>
  )
}
