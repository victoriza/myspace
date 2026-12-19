import { useTranslation } from 'react-i18next'
import { EndMark, Group, line } from '../../components/Rows'
import { isSaved } from '../../lib/cityplan'
import type { AgendaItem, CityWeek } from '../../lib/cityweek'
import { type Data, dayName, type Fmt, agendaItem, PlanCard, type PlanRow, Row } from './shared'

/** Expos y ferias: what closes soonest on the big card, then the rest. */
export function AgendaView({ week, data, f, days }: { week: CityWeek; data: Data; f: Fmt; days: string[] }) {
  const { t } = useTranslation()
  const only = week.agenda.filter((a) => a.kind !== 'plan')
  const list = (only.length ? only : week.agenda).filter((a) => (a.until ?? a.day) >= data.today)
  const row = (a: AgendaItem): PlanRow => {
    const item = agendaItem(a, days[0])
    const when = a.until === data.today ? t('cityTab.lastDayToday') : a.until ? t('cityTab.untilShort', { date: f.date(a.until) }) : dayName(a.day, data.today, f)
    return { kind: a.kind, time: a.until ? undefined : a.time, title: a.title, meta: line(when, a.place), href: a.url, lang: 'ca', saved: isSaved(data.plan, item.id), onSave: () => data.toggle(item) }
  }
  const hero = [...list].sort((a, b) => Number(!!b.notable) - Number(!!a.notable) || (a.until ?? a.day).localeCompare(b.until ?? b.day))[0]
  const rest = list.filter((a) => a !== hero)
  return (
    <>
      {hero ? <PlanCard plan={row(hero)} /> : <p className="page-empty">{t('cityTab.noAgenda')}</p>}
      {rest.length ? <Group id="agenda-all" title={t('cityTab.allWeek')}><ul>{rest.map((a) => <Row key={a.id} {...row(a)} />)}</ul></Group> : null}
      <EndMark title={t('cityTab.endTitle')} />
      <p className="page-note">{t('cityTab.agendaSource')}</p>
    </>
  )
}
