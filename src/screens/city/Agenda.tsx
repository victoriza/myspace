import { useTranslation } from 'react-i18next'
import { isSaved } from '../../lib/cityplan'
import { type CityWeek } from '../../lib/cityweek'
import { type Data, DayBlock, type Fmt, Row, agendaItem, shareLine } from './shared'

export function AgendaView({ week, data, f, days }: { week: CityWeek; data: Data; f: Fmt; days: string[] }) {
  const { t } = useTranslation()
  const items = week.agenda.filter((a) => a.kind !== 'plan')
  const list = items.length ? items : week.agenda
  return (
    <div className="city-stack">
      {list.length ? (
        <DayBlock label={t('cityTab.allWeek')}>
          {list.map((a) => {
            const item = agendaItem(a, days[0])
            return (
              <Row
                key={a.id}
                kind={a.kind}
                when=""
                title={a.title}
                place={shareLine([a.until ? t('cityTab.untilShort', { date: f.date(a.until) }) : shareLine([f.day(a.day), a.time]), a.place])}
                href={a.url}
                lang="ca"
                saved={isSaved(data.plan, item.id)}
                onSave={() => data.toggle(item)}
              />
            )
          })}
        </DayBlock>
      ) : (
        <p className="city-empty">{t('cityTab.noAgenda')}</p>
      )}
      <p className="city-source">{t('cityTab.agendaSource')}</p>
    </div>
  )
}
