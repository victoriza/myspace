import { useTranslation } from 'react-i18next'
import { EndMark, Group, ListRow } from '../../components/Rows'
import { tripFor } from '../../lib/citykit'
import { cityById } from '../../lib/sun'
import { isSaved, type SavedItem } from '../../lib/cityplan'
import { mapSearch, type L, type TripStop } from '../../lib/trip'
import type { Lang } from '../../lib/types'
import { type Data, dayName, type Fmt, linkProps, PlanTile, SaveButton } from './shared'

/** «Tu viaje»: the plan day by day (days gone leave), the big night's options, places to keep, a few tips. */
export function TripView({ data, f }: { data: Data; f: Fmt }) {
  const { t, i18n } = useTranslation()
  const lang = (i18n.language.slice(0, 2) as Lang) ?? 'es'
  const trip = tripFor(data.city, data.today)
  if (!trip) return <p className="page-empty">{t('cityTab.trip.none')}</p>
  const say = (x: string | L) => (typeof x === 'string' ? x : x[lang] ?? x.es)
  const cityName = cityById(data.city)?.name ?? ''
  const row = (s: TripStop, day?: string) => {
    const name = say(s.name)
    const item: SavedItem | undefined = s.saves ? { id: `trip:${s.id}`, kind: s.saves, title: name, day, time: s.time, url: s.url ?? mapSearch(name, cityName) } : undefined
    return (
      <ListRow
        key={s.id}
        className={`plan-row p-${s.saves ?? 'plan'}`}
        lead={<PlanTile kind={s.saves ?? 'plan'} time={day ? s.time : undefined} icon={s.icon} />}
        title={name}
        meta={say(s.line)}
        {...linkProps(s.url ?? mapSearch(name, cityName))}
        end={item ? <SaveButton saved={isSaved(data.plan, item.id)} title={name} onClick={() => data.toggle(item)} /> : undefined}
      />
    )
  }
  const days = trip.days.filter((d) => d.day >= data.today)
  return (
    <>
      {days.map((d) => (
        <Group key={d.day} id={`trip-${d.day}`} title={say(d.title)} side={dayName(d.day, data.today, f)}>
          <ul>{d.stops.map((s) => row(s, d.day))}</ul>
        </Group>
      ))}
      {trip.night && trip.night.day >= data.today ? (
        <Group id="trip-night" title={say(trip.night.title)} side={dayName(trip.night.day, data.today, f)}>
          <ul>{trip.night.options.map((s) => row(s, trip.night!.day))}</ul>
        </Group>
      ) : null}
      <Group id="trip-keep" title={t('cityTab.trip.keep')}>
        <ul>{trip.keep.map((s) => row(s))}</ul>
      </Group>
      <Group id="trip-tips" title={t('cityTab.trip.tips')}>
        <ul className="trip-tips">{trip.tips.map((x, i) => <li key={i}>{say(x)}</li>)}</ul>
      </Group>
      <EndMark title={t('cityTab.endTitle')} />
      <p className="page-note">{say(trip.credit)}</p>
    </>
  )
}
