import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Skyline } from '../components/Sky'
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

  return (
    <div className={`loading morning${ready ? ' is-ready' : ''}`} onClick={ready ? onContinue : undefined}>
      <div className="morning-sky" aria-hidden="true" />
      <div className="stars morning-stars" aria-hidden="true">
        {[[12, 70], [30, 40], [52, 92], [70, 30], [86, 76], [20, 140], [64, 150], [42, 20], [92, 120]].map(([x, y], k) => (
          <span key={k} style={{ left: `${x}%`, top: y, animationDelay: `${k * 0.4}s` }} />
        ))}
      </div>
      <div className="morning-glow" aria-hidden="true" />
      <div className="morning-sun" aria-hidden="true" />
      {city ? <Skyline ink="#5A4F7E" className="morning-skyline" /> : null}
      <div className="waves morning-waves" aria-hidden="true">
        <svg className="wave w1" viewBox="0 0 780 60" preserveAspectRatio="none"><path d="M0 30 Q 48.75 14 97.5 30 T 195 30 T 292.5 30 T 390 30 T 487.5 30 T 585 30 T 682.5 30 T 780 30 V60 H0 Z" fill="#C99A9A" /></svg>
        <svg className="wave w2" viewBox="0 0 780 60" preserveAspectRatio="none"><path d="M0 30 Q 65 16 130 30 T 260 30 T 390 30 T 520 30 T 650 30 T 780 30 V60 H0 Z" fill="#B48A94" /></svg>
        <div className="sea morning-sea" />
      </div>
      <main className="morning-text">
        <p className="morning-date">{date}</p>
        <h1>{t('greeting.morning')}</h1>
        <p>
          {line}
          {weatherBit ? ` ${t('morning.weather', { weather: weatherBit })}` : ''}
        </p>
        <p className="morning-status" role="status" aria-live="polite">
          {ready ? t('morning.ready', { count: settings.minutesPerDay }) : t('morning.preparing')}
          {!ready ? <span className="dots morning-dots" aria-hidden="true"><span /><span /><span /></span> : null}
        </p>
      </main>
      {ready ? (
        <button className="morning-start" onClick={(e) => { e.stopPropagation(); onContinue() }}>{t('morning.start')}</button>
      ) : null}
    </div>
  )
}
