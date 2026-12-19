import { useTranslation } from 'react-i18next'
import { TileIcon } from '../../components/Rows'
import type { SavedItem } from '../../lib/cityplan'
import { path } from '../../lib/paths'
import { nearSpot, spotOf } from '../../lib/spots'
import type { Settings } from '../../lib/types'
import { useApp } from '../../state'

/** The closest bar to a plan (in a pair, the restaurant first), within a short walk of where it happens. */
function afterOf(item: SavedItem | undefined, settings: Settings) {
  // An evening plan, or a dated plan with no time (a festival, a fair).
  if (!item?.day || (item.time && item.time < '17:00')) return null
  const { bar, food } = nearSpot(spotOf(item.kind, item.placeId), settings.city)
  const b = bar ? { name: bar.bar.name, min: bar.min, href: path(`city/bar/${bar.bar.id}`), icon: 'bar' as const } : null
  const f = food ? { name: food.place.name, min: food.min, href: path(`city/comer/${food.place.id}`), icon: 'comer' as const } : null
  return settings.cityCompany === 'pair' ? f ?? b : b ?? f
}
export const hasAfter = (item: SavedItem | undefined, settings: Settings) => !!afterOf(item, settings)

/** v0.49 / v0.54.1 — «Después: Bodega Jané, ≈ 5 min a pie», inside the plan it belongs to. Nothing near → nothing. */
export function After({ item }: { item: SavedItem }) {
  const { t } = useTranslation()
  const { settings } = useApp()
  const a = afterOf(item, settings)
  return a ? <a className="after k-comer" href={a.href}>{TileIcon[a.icon]}<span className="after-name">{t('cityTab.near.after', { name: a.name })}</span>{' '}<span className="after-min">≈ {a.min} min</span></a> : null
}
