import { useTranslation } from 'react-i18next'
import { moreLinks, planWhen, type PlansCard } from '../lib/plans'
import { cityById } from '../lib/sun'
import { hasCityTab } from '../lib/cityweek'
import type { Lang } from '../lib/types'
import { Icon } from './ui'

const LOCALE: Record<Lang, string> = { es: 'es-ES', en: 'en-GB', ca: 'ca-ES' }

/**
 * "Esta semana en Barcelona": three quiet plans and a few links out. Not an article, so it's "seen"
 * once you tap a plan or a link. Counts as 2 minutes of the day.
 */
export function PlansCardView({ card, seen, onOpen, arriveIndex }: { card: PlansCard; seen: boolean; onOpen: () => void; arriveIndex?: number }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Lang
  const city = cityById(card.city)?.name ?? card.city
  const fmtDay = new Intl.DateTimeFormat(LOCALE[lang], { weekday: 'short', day: 'numeric' })
  const fmtDate = new Intl.DateTimeFormat(LOCALE[lang], { day: 'numeric', month: 'short' })
  const arriveCls = arriveIndex !== undefined ? ' arrive' : ''
  const arriveStyle = arriveIndex !== undefined ? { animationDelay: `${Math.min(arriveIndex, 7) * 70}ms` } : undefined
  return (
    <section className={`card plans-card${seen ? ' is-seen' : ''}${arriveCls}`} style={arriveStyle} aria-labelledby="plans-title" data-item="plans">
      <span className="card-top">
        <span className="angle angle-city">{t('plans.tag')}</span>
        <span className="plans-where">{t('plans.in', { city })}</span>
        {seen ? <span className="seen-mark">{Icon.check}{t('feed.seen')}</span> : <span className="new-dot" role="img" aria-label={t('feed.new')} />}
      </span>
      <h2 id="plans-title" className="title">{t('plans.title')}</h2>
      <ul className="plans-list">
        {card.plans.map((p) => {
          const w = planWhen(p, lang)
          const when = w.kind === 'day' ? fmtDay.format(w.date) : w.kind === 'until' ? t('plans.until', { date: fmtDate.format(w.date) }) : t('plans.allWeek')
          return (
            <li key={p.id}>
              <a href={p.url} target="_blank" rel="noopener noreferrer" onClick={onOpen} className="plan">
                <span className="plan-when">{when}</span>
                <span className="plan-text">
                  <span className="plan-title" lang="ca">{p.title}</span>
                  {p.place ? <span className="plan-place">{p.place}</span> : null}
                </span>
                <span className="sr-only"> {t('plans.opensSite')}</span>
              </a>
            </li>
          )
        })}
      </ul>
      {hasCityTab(card.city) ? (
        <a href="#/city" className="plans-week" onClick={onOpen}>{t('plans.seeWeek')}</a>
      ) : null}
      <div className="plans-links">
        {moreLinks(lang).map((l) => (
          <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" onClick={onOpen} className="plans-link">
            {t(`plans.links.${l.id}`)} <span aria-hidden="true">↗</span>
          </a>
        ))}
      </div>
      <p className="plans-source">{t('plans.source')}</p>
    </section>
  )
}
