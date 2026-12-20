import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { hasCityTab } from '../lib/cityweek'
import { cityById, clock, sunTimes } from '../lib/sun'
import { kindOf } from '../lib/weather'
import type { Lang } from '../lib/types'
import { useApp } from '../state'
import { Opening, Preparing, type Leaving } from './Opening'

const LOCALE: Record<Lang, string> = { es: 'es-ES', en: 'en-GB', ca: 'ca-ES' }
const KEY = 'sf.morning.v1'
/** After the feed is ready, the morning stays this long before going on by itself (a tap goes on at once). */
export const MORNING_LINGER_MS = 3200

/** v0.16 — "Buenos días" plays the first time the app opens on a morning (before 13:00), once a day. */
export function morningDue(now = new Date()): boolean {
  const h = now.getHours()
  if (h < 5 || h >= 13) return false
  try {
    return localStorage.getItem(KEY) !== now.toDateString()
  } catch {
    return false
  }
}
export function markMorningShown(now = new Date()) {
  try {
    localStorage.setItem(KEY, now.toDateString())
  } catch {
    /* storage can be unavailable */
  }
}

/**
 * The first open of a morning: the sun comes up behind the city, seen from the balcony (v0.55). While the day gets
 * ready it says so; once ready, "Empezar" appears and it goes on by itself a moment later.
 * The date, when the sun rose here, the weather if we know it, and how long today is.
 */
export function Morning({ ready, leaving, keepWords, onContinue }: { ready: boolean; leaving?: Leaving; keepWords?: boolean; onContinue: () => void }) {
  const { t, i18n } = useTranslation()
  const { settings, weather } = useApp()
  const lang = i18n.language as Lang
  const now = new Date()
  const date = new Intl.DateTimeFormat(LOCALE[lang], { weekday: 'long', day: 'numeric', month: 'long' }).format(now)
  const city = cityById(settings.city)
  const sun = city ? sunTimes(now, city.lat, city.lon) : null
  const weatherBit = weather ? t('weather.line', { temp: weather.temp, kind: t(`weather.kinds.${kindOf(weather.code, weather.cloud)}`) }) : null
  const line = city && sun
    ? t(now.getHours() + now.getMinutes() / 60 < sun.rise ? 'morning.risesAt' : 'morning.roseAt', { city: city.name, time: clock(sun.rise) })
    : t('morning.plain')

  useEffect(() => {
    if (!ready || leaving) return
    const id = setTimeout(onContinue, MORNING_LINGER_MS)
    return () => clearTimeout(id)
  }, [ready, leaving, onContinue])

  return (
    <Opening view={hasCityTab(settings.city) ? 'city' : 'sea'} leaving={leaving} keepWords={keepWords} className={`morning${ready ? ' is-ready' : ''}`} sub={date.charAt(0).toUpperCase() + date.slice(1)} onClick={ready ? onContinue : undefined}>
      <div className="opening-more">
        <p className="head-sub">{line}{weatherBit ? ` ${t('morning.weather', { weather: weatherBit })}` : ''}</p>
        {ready ? <p className="head-sub">{t('morning.ready', { count: settings.minutesPerDay })}</p> : <Preparing text={t('morning.preparing')} />}
        {ready ? <button className="opening-btn" onClick={(e) => { e.stopPropagation(); onContinue() }}>{t('morning.start')}</button> : null}
      </div>
    </Opening>
  )
}
