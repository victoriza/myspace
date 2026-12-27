import { useState, type ReactNode } from 'react'
import { startIn } from '../../lib/citykit'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { DetailHead, EndMark, Group, line, ListRow, Tile, TileIcon, type TileIconName } from '../../components/Rows'
import { BAR_GUIDES, barDirections, barMap, findBar, nearBars, type Bar } from '../../lib/bars'
import { isSaved, type SavedItem } from '../../lib/cityplan'
import { FOOD, foodMap, GUIDE_NAMES, type Start, pastFood, walkMinutes, weekFood, type FoodPlace } from '../../lib/food'
import { path } from '../../lib/paths'
import { nearSpot, type Spot } from '../../lib/spots'
import type { Lang } from '../../lib/types'
import { useApp } from '../../state'
import { agendaItem, type Data, dayName, type Fmt, foodItem, Gone, MoreRow, type PlanRow, Row, SaveButton } from './shared'

/**
 * Comer y beber: the week's two places near you and, every other week, one exceptional place further away (never more
 * than 3), from the guides in food.ts; the closest bars. Each says who recommends it; no ratings, no reviews.
 */

/** A restaurant as a row: «Catalana, €€, ≈ 15 min a pie». */
function foodRow(p: FoodPlace, data: Data, from: Start, t: TFunction): PlanRow {
  const item = foodItem(p)
  return {
    kind: 'comer',
    title: p.name,
    meta: line(t(`cityTab.food.cuisine.${p.cuisine}`), p.price && '€'.repeat(p.price), from ? t('cityTab.food.walk', { min: walkMinutes(from, p) }) : p.barrio),
    href: path(`city/comer/${p.id}`),
    saved: isSaved(data.plan, item.id),
    onSave: () => data.toggle(item),
  }
}

/** A bar as a row: it opens its page. */
function BarRow({ bar, min }: { bar: Bar; min: number }) {
  const { t } = useTranslation()
  return <ListRow className="bar-row" lead={<Tile tone="comer">{TileIcon.bar}</Tile>} title={bar.name} meta={line(t(`cityTab.bars.kind.${bar.kind}`), bar.barrio, t('cityTab.food.walk', { min }))} href={path(`city/bar/${bar.id}`)} />
}

export function FoodView({ data, f }: { data: Data; f: Fmt }) {
  const { t } = useTranslation()
  const { settings } = useApp()
  const opts = { from: startIn(settings), far: settings.foodFar, city: settings.city }
  const food = weekFood(data.weekDay, opts)
  const past = pastFood(data.weekDay, opts)
  const [open, setOpen] = useState(false)
  const from = startIn(settings)
  return (
    <>
      {food.near.length || food.far ? (
        <Group id="food-week" title={t('cityTab.food.week')}>
          <ul>
            {food.near.map((p) => <Row key={p.id} {...foodRow(p, data, from, t)} />)}
            {food.far ? <Row {...foodRow(food.far, data, from, t)} icon="star" meta={line(t('cityTab.food.far'), foodRow(food.far, data, from, t).meta)} /> : null}
          </ul>
        </Group>
      ) : null}
      <BarsNear />
      <FoodFairs data={data} f={f} />
      {past.length ? (
        <Group className={open ? 'day-open' : ''}>
          <ul>
            {open ? past.map((p) => <Row key={p.id} {...foodRow(p, data, from, t)} />) : null}
            <MoreRow open={open} count={past.length} label={t('cityTab.food.past')} onToggle={() => setOpen((v) => !v)} />
          </ul>
        </Group>
      ) : null}
      <EndMark title={t('cityTab.endTitle')} />
    </>
  )
}

/** The way there and who recommends it, the same on a restaurant's and a bar's page. */
function PlacePage({ icon, meta, save, way, guides }: { icon: TileIconName; meta: { title: string; line: string; note?: string }; save: ReactNode; way: ReactNode; guides: { key: string; name: string; meta?: string; url: string }[] }) {
  const { t } = useTranslation()
  return (
    <>
      <DetailHead icon={icon} tone="comer" title={meta.title} meta={meta.line} end={save} />
      {meta.note ? <div className="prose"><p>{meta.note}</p></div> : null}
      <Group className="links-group"><ul>{way}</ul></Group>
      <Group id="place-guides" title={t('cityTab.food.recommended')} className="links-group">
        <ul>{guides.map((g) => <ListRow key={g.key} lead={<Tile tone="comer">{TileIcon.star}</Tile>} title={g.name} meta={g.meta} href={g.url} external />)}</ul>
      </Group>
    </>
  )
}

/** v0.25 — one place: what it is, how far, how to get there, who recommends it (links). */
export function FoodPlaceView({ data, id }: { data: Data; id: string }) {
  const { t, i18n } = useTranslation()
  const { settings } = useApp()
  const p = FOOD.find((x) => x.id === id)
  if (!p) return <Gone text={t('cityTab.food.gone')} view="comer" />
  const from = startIn(settings)
  const item = foodItem(p)
  return (
    <PlacePage
      icon="comer"
      meta={{ title: t(`cityTab.food.cuisine.${p.cuisine}`), line: line(p.price && '€'.repeat(p.price), p.barrio), note: p.note?.[i18n.language as Lang] }}
      save={<SaveButton saved={isSaved(data.plan, item.id)} title={p.name} onClick={() => data.toggle(item)} />}
      way={<ListRow lead={<Tile>{TileIcon.map}</Tile>} title={t('cityTab.map')} meta={line(p.address, from && t('cityTab.food.walkFrom', { min: walkMinutes(from, p), place: from.name }))} href={foodMap(p)} external />}
      guides={p.refs.map((r) => ({ key: r.guide, name: GUIDE_NAMES[r.guide], meta: t(`cityTab.food.tag.${r.tag ?? 'listed'}`, { n: r.rank }), url: r.url }))}
    />
  )
}

/** The week's places as rows of «Para comer y leer». */
export function FoodWeekRows({ data }: { data: Data }) {
  const { t } = useTranslation()
  const { settings } = useApp()
  const food = weekFood(data.weekDay, { from: startIn(settings), far: settings.foodFar, city: settings.city })
  const from = startIn(settings)
  return <>{[...food.near, ...(food.far ? [food.far] : [])].map((p) => <Row key={p.id} {...foodRow(p, data, from, t)} />)}</>
}

/* ------------------------------------------------------------------ v0.36 · una caña cerca */

/** v0.43: a bar is kept like a restaurant — in Tu plan's «Cuando quieras», with no day. */
export const barItem = (b: Bar): SavedItem => ({ id: `bar-${b.id}`, kind: 'comer', title: b.name, place: b.address, url: barMap(b) })

/** The three closest bodegas, tabernas and vermuterías to Comer's starting point. */
export function BarsNear() {
  const { t } = useTranslation()
  const { settings } = useApp()
  const bars = nearBars(startIn(settings), settings.city)
  if (!bars.length) return null
  return <Group id="bars-near" title={t('cityTab.bars.near')}><ul>{bars.map(({ bar, min }) => <BarRow key={bar.id} bar={bar} min={min} />)}</ul></Group>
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
    bar ? <BarRow key="bar" bar={bar.bar} min={bar.min} /> : null,
    food ? <ListRow key="food" lead={<Tile tone="comer">{TileIcon.comer}</Tile>} title={food.place.name} meta={line(t(`cityTab.food.cuisine.${food.place.cuisine}`), food.place.barrio, t('cityTab.food.walk', { min: food.min }))} href={path(`city/comer/${food.place.id}`)} /> : null,
  ]
  if (settings.cityCompany === 'pair') rows.reverse()
  return <Group id="near-spot" className="near" title={t('cityTab.near.title')}><ul>{rows}</ul></Group>
}

/** A bar: what it is, how to get there, its hours on the map (we never claim them), who recommends it. */
export function BarPageView({ data, id }: { data: Data; id: string }) {
  const { t } = useTranslation()
  const { settings } = useApp()
  const b = findBar(id)
  if (!b) return <Gone text={t('cityTab.food.gone')} view="comer" />
  const from = startIn(settings)
  const item = barItem(b)
  return (
    <PlacePage
      icon="bar"
      meta={{ title: t(`cityTab.bars.kind.${b.kind}`), line: b.barrio }}
      save={<SaveButton saved={isSaved(data.plan, item.id)} title={b.name} onClick={() => data.toggle(item)} />}
      way={<>
        <ListRow lead={<Tile>{TileIcon.map}</Tile>} title={t('cityTab.bars.directions')} meta={line(b.address, from && t('cityTab.food.walkFrom', { min: walkMinutes(from, b), place: from.name }))} href={barDirections(b)} external />
        <ListRow lead={<Tile>{TileIcon.past}</Tile>} title={t('cityTab.bars.hours')} href={barMap(b)} external />
      </>}
      guides={b.refs.map((r) => ({ key: r.url, name: BAR_GUIDES[r.guide], url: r.url }))}
    />
  )
}

/** v0.36.1 — a wine, cava or food fair in the city this week (from the agenda's fairs). */
export function FoodFairs({ data, f }: { data: Data; f: Fmt }) {
  const { t } = useTranslation()
  const fairs = (data.week?.agenda ?? []).filter((a) => a.food && (a.until ?? a.day) >= data.today).slice(0, 2)
  if (!fairs.length) return null
  return (
    <Group id="food-fairs" className="fairs" title={t('cityTab.bars.fairs')}>
      <ul>
        {fairs.map((a) => {
          const item = agendaItem(a, data.today)
          return <Row key={a.id} kind={a.kind} title={a.title} meta={line(a.until && a.day > data.today ? t('cityTab.fromShort', { date: f.date(a.day) }) : a.until ? t('cityTab.untilShort', { date: f.date(a.until) }) : dayName(a.day, data.today, f), a.place)} href={a.url} lang={a.lang ?? 'ca'} saved={isSaved(data.plan, item.id)} onSave={() => data.toggle(item)} />
        })}
      </ul>
    </Group>
  )
}
