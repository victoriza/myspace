import { useTranslation } from 'react-i18next'
import { Header } from '../components/ui'
import { useApp } from '../state'

/**
 * v0.42 — "Cómo funciona Balcó" (Tú → Sobre Balcó, /como-funciona): when things appear and when they change, then
 * how sources are chosen and tried, where plans come from and the data line. Short sections, no instructions.
 * The feed's hour and minutes are the person's own settings.
 */
export function HowItWorks() {
  const { t } = useTranslation()
  const { settings } = useApp()
  const list = (key: string) => t(key, { returnObjects: true }) as string[]
  const hour = settings.openHour ?? 7
  const city = (t('how.city.list', { returnObjects: true, hour }) as string[]).map((line) => line.split('|') as [string, string])
  return (
    <div className="screen">
      <Header title={t('how.title')} />
      <main className="how">
        <section>
          <h2>{t('how.feed.title')}</h2>
          <p>{t('how.feed.text', { hour, minutes: settings.minutesPerDay ?? 20 })}</p>
        </section>
        <section>
          <h2>{t('how.city.title')}</h2>
          <ul>
            {city.map(([when, what]) => (
              <li key={when}>
                <b>{when}</b> {what}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2>{t('how.choose.title')}</h2>
          <ul>{list('how.choose.list').map((r) => <li key={r}>{r}</li>)}</ul>
        </section>
        <section>
          <h2>{t('how.tried.title')}</h2>
          <ul>{list('how.tried.list').map((r) => <li key={r}>{r}</li>)}</ul>
        </section>
        <section>
          <h2>{t('how.plans.title')}</h2>
          <p>{t('how.plans.text')}</p>
        </section>
        <section>
          <h2>{t('how.data.title')}</h2>
          <p>{t('how.data.text')}</p>
        </section>
      </main>
    </div>
  )
}
