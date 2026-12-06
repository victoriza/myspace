import { useTranslation } from 'react-i18next'
import { cityById, clock, sunTimes } from '../lib/sun'
import { kindOf } from '../lib/weather'
import type { Lang } from '../lib/types'
import { useApp } from '../state'

const LOCALE: Record<Lang, string> = { es: 'es-ES', en: 'en-GB', ca: 'ca-ES' }
const KEY = 'sf.morning.v1'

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
 * A short sunrise in place of the loading screen: the date, when the sun rose here, the weather if we know it,
 * and how long today's feed is. The feed loads underneath; a tap (anywhere) goes straight to it.
 */
export function Morning({ onContinue }: { onContinue: () => void }) {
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
  return (
    <div className="loading morning" role="status" aria-live="polite" onClick={onContinue}>
      <div className="morning-sky" aria-hidden="true" />
      <div className="stars morning-stars" aria-hidden="true">
        {[[12, 70], [30, 40], [52, 92], [70, 30], [86, 76], [20, 140], [64, 150]].map(([x, y], k) => (
          <span key={k} style={{ left: `${x}%`, top: y, animationDelay: `${k * 0.4}s` }} />
        ))}
      </div>
      <div className="morning-sun" aria-hidden="true" />
      <div className="waves morning-waves" aria-hidden="true">
        <svg className="wave w1" viewBox="0 0 780 60" preserveAspectRatio="none"><path d="M0 30 Q 48.75 14 97.5 30 T 195 30 T 292.5 30 T 390 30 T 487.5 30 T 585 30 T 682.5 30 T 780 30 V60 H0 Z" fill="#C99A9A" /></svg>
        <svg className="wave w2" viewBox="0 0 780 60" preserveAspectRatio="none"><path d="M0 30 Q 65 16 130 30 T 260 30 T 390 30 T 520 30 T 650 30 T 780 30 V60 H0 Z" fill="#B48A94" /></svg>
        <div className="sea morning-sea" />
      </div>
      <div className="morning-text">
        <p className="morning-date">{date}</p>
        <h1>{t('greeting.morning')}</h1>
        <p>
          {line}
          {weatherBit ? ` ${t('morning.weather', { weather: weatherBit })}` : ''}
        </p>
        <p>{t('morning.ready', { count: settings.minutesPerDay })}</p>
      </div>
      <button className="loading-tap morning-tap" onClick={onContinue}>{t('morning.start')}</button>
    </div>
  )
}
