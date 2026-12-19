import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { BalconyScene, CLOSE, useTall } from './Scene'
import { useNow, useSkyScene } from '../components/Sky'
import { CITY_SEA_H } from '../lib/balcony'
import { skyText } from '../lib/sky'
import { cityById, clock, sunTimes } from '../lib/sun'
import { kindOf } from '../lib/weather'
import type { Lang } from '../lib/types'
import { useApp } from '../state'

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
 * A slow sunrise in place of the loading screen (v0.16.1: longer and softer). While the feed gets ready it says so
 * ("Preparando tu día…"); once ready, "Empezar" appears and it goes on by itself a moment later.
 * The date, when the sun rose here, the weather if we know it, and how long today's feed is.
 */
export function Morning({ ready, onContinue }: { ready: boolean; onContinue: () => void }) {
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
    if (!ready) return
    const id = setTimeout(onContinue, MORNING_LINGER_MS)
    return () => clearTimeout(id)
  }, [ready, onContinue])

  const tall = useTall()
  const ink = skyText(useSkyScene(tall / CLOSE - CITY_SEA_H, useNow()), 200).heroInk
  return (
    <div className={`opening morning2${ready ? ' is-ready' : ''}`} onClick={ready ? onContinue : undefined}>
      <div className="opening-move"><BalconyScene view={city ? 'city' : 'sea'} height={tall / CLOSE}>{null}</BalconyScene></div>
      <main className="opening-words" style={{ color: ink }}>
        <p className="head-sub">{date.charAt(0).toUpperCase() + date.slice(1)}</p>
        <h1 className="head-title">{t('greeting.morning')}</h1>
        <p className="head-sub scene-line">{line}{weatherBit ? ` ${t('morning.weather', { weather: weatherBit })}` : ''}</p>
        <p className="head-sub scene-line" role="status" aria-live="polite">{ready ? t('morning.ready', { count: settings.minutesPerDay }) : t('morning.preparing')}</p>
        {ready ? <button className="scene-btn" onClick={(e) => { e.stopPropagation(); onContinue() }}>{t('morning.start')}</button> : null}
      </main>
    </div>
  )
}
