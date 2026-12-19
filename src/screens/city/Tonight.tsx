import { useTranslation } from 'react-i18next'
import { ListRow } from '../../components/Rows'
import { prunePlan, tonightPick, type Tonight } from '../../lib/cityplan'
import { hasCityTab, ymd } from '../../lib/cityweek'
import { path } from '../../lib/paths'
import { loadCityPlan, loadCityWeek } from '../../lib/storage'
import { calmCase } from '../../lib/titles'
import type { Settings } from '../../lib/types'
import { PlanTile } from './shared'

/** What Ciudad has for later today (or tomorrow): what you saved and, with `films`, a film on this evening. */
export function tonightFor(settings: Settings, now: Date, films = false): Tonight | null {
  if (!hasCityTab(settings.city) || settings.cityTab === false) return null
  const plan = prunePlan(loadCityPlan(), ymd(now))
  const week = films ? loadCityWeek() : null
  return tonightPick(plan?.city === settings.city ? plan : null, week?.city === settings.city ? week : null, now)
}

/** v0.55 — that plan as one row: what you saved opens El plan, a film its own page. */
export function TonightRow({ plan }: { plan: Tonight }) {
  return (
    <ListRow
      as="div"
      className="tonight-row"
      lead={<PlanTile kind={plan.of} time={plan.time} />}
      title={calmCase(plan.title)}
      meta={plan.place}
      href={path(plan.filmId ? `city/film/${plan.filmId}` : 'city/finde')}
    />
  )
}

export const isEvening = (plan: Tonight) => !!plan.time && plan.time >= '17:00'

/** «Esta noche», or «Tu plan» when it's earlier in the day. */
export function usePlanTitle(plan: Tonight | null, settings: Settings): string {
  const { t } = useTranslation()
  return plan && isEvening(plan) ? t('cityTab.live.tonight') : t('cityTab.weekendTitle', { context: settings.cityCompany && settings.cityCompany !== 'solo' ? 'group' : undefined })
}
