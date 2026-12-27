import { kitFor } from '../../lib/citykit'
import { useTranslation } from 'react-i18next'
import { EndMark, Group, line } from '../../components/Rows'
import { isSaved } from '../../lib/cityplan'
import type { AgendaItem, CityWeek } from '../../lib/cityweek'
import { type Data, dayName, type Fmt, agendaItem, type PlanRow, Row } from './shared'

/** Expos y ferias: what closes soonest first. */
export function AgendaView({ week, data, f, days }: { week: CityWeek; data: Data; f: Fmt; days: string[] }) {
  const { t } = useTranslation()
  const only = week.agenda.filter((a) => a.kind !== 'plan')
  const list = (only.length ? only : week.agenda).filter((a) => (a.until ?? a.day) >= data.today)
  const row = (a: AgendaItem): PlanRow => {
    const item = agendaItem(a, days[0])
    // Something that opens later this week says when it opens (Turner in January on 29 Dec), not when it closes.
    const when = a.until === data.today ? t('cityTab.lastDayToday') : a.until && a.day > data.today ? t('cityTab.fromShort', { date: f.date(a.day) }) : a.until ? t('cityTab.untilShort', { date: f.date(a.until) }) : dayName(a.day, data.today, f)
    return { kind: a.kind, time: a.until ? undefined : a.time, title: a.title, meta: line(when, a.place), href: a.url, lang: a.lang ?? 'ca', saved: isSaved(data.plan, item.id), onSave: () => data.toggle(item) }
  }
  const rows = [...list].sort((a, b) => Number(!!b.notable) - Number(!!a.notable) || (a.until ?? a.day).localeCompare(b.until ?? b.day))
  return (
    <>
      {rows.length ? <Group id="agenda-all" title={t('cityTab.allWeek')}><ul>{rows.map((a) => <Row key={a.id} {...row(a)} />)}</ul></Group> : <p className="page-empty">{t('cityTab.noAgenda')}</p>}
      <EndMark title={t('cityTab.endTitle')} />
      <p className="page-note">{kitFor(data.city)?.credits?.expos ?? t('cityTab.agendaSource')}</p>
    </>
  )
}
