import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { dayPart } from '../lib/daytime'

/** «Buenos días» and where you are: the title of Hoy. v0.54: no pill, no drawing; the sky behind says the rest. */
export function Greeting({ place, festa, rose, onPlace, placeLabel }: { place?: string; festa?: string; rose?: boolean; onPlace?: () => void; placeLabel?: string }) {
  const { t } = useTranslation()
  return (
    <div className="head greeting">
      <p className="head-title greeting-hello">{t(`greeting.${dayPart()}`)}</p>
      {/* v0.24: on a festa day a line wishes it (Sant Jordi gets a rose). */}
      {festa ? <p className="head-sub greeting-line">{festa}{rose ? <Rose size={18} /> : null}</p> : null}
      {/* v0.24: the city line opens tonight's sky. */}
      {place ? onPlace ? (
        <button className="head-sub greeting-place" onClick={onPlace} aria-haspopup="dialog">{place}{placeLabel ? <span className="sr-only">. {placeLabel}</span> : null}</button>
      ) : <p className="head-sub greeting-place">{place}</p> : null}
    </div>
  )
}

/** v0.57 — a small sun turning slowly. Only a rotation of one small layer, so it keeps turning (on the phone's
 * graphics chip) even while the app is busy. */
export function SunSpinner() {
  return (
    <svg className="sun-spinner" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4.6" />
      <path d="M12 1.8v2.6M12 19.6v2.6M1.8 12h2.6M19.6 12h2.6M4.8 4.8l1.8 1.8M17.4 17.4l1.8 1.8M4.8 19.2l1.8-1.8M17.4 6.6l1.8-1.8" />
    </svg>
  )
}

/** Small sun-over-waves strip shown while the feed refreshes in the background. */
/** v0.55 — waiting in the shape of what's coming: the same groups and rows, one warm light passing from tile to tile. */
export function WaitCards({ text, count = 3 }: { text: string; count?: number }) {
  return (
    <div role="status" aria-live="polite" className="wait-rows">
      <p className="sr-only">{text}</p>
      {(count === 1 ? [1] : [3, 2, 2]).map((n, g) => (
        <div key={g} className="group" aria-hidden="true">
          <div className="group-head"><span className="wait-bar" style={{ width: [116, 88, 104][g] }} /></div>
          <div className="card group-card">
            {Array.from({ length: n }, (_, i) => (
              <div key={i} className="list-row"><span className="tile wait-tile" style={{ animationDelay: `${(g * 3 + i) * 0.22}s` }} /><span className="row-main"><span className="wait-bar" style={{ width: `${[62, 78, 54][(i + g) % 3]}%` }} /><span className="wait-bar" style={{ width: `${[44, 36, 50][(i + g) % 3]}%` }} /></span></div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export function MiniLoader() {
  const { t } = useTranslation()
  const messages = t('loading.messages', { returnObjects: true }) as string[]
  const [i, setI] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % messages.length), 2600)
    return () => clearInterval(id)
  }, [messages.length])
  return (
    <div className="mini-loader" role="status" aria-live="polite">
      <svg width="44" height="28" viewBox="0 0 44 28" aria-hidden="true">
        <circle className="mini-sun" cx="22" cy="16" r="7" fill="#E9B949" />
        <rect x="0" y="17" width="44" height="11" fill="var(--paper)" />
        <g className="mini-waves">
          <path d="M-22 19c3.7-2.6 7.3 2.6 11 0s7.3 2.6 11 0 7.3 2.6 11 0 7.3 2.6 11 0 7.3 2.6 11 0 7.3 2.6 11 0 7.3 2.6 11 0" stroke="#4A7A90" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M-22 24c3.7-2.6 7.3 2.6 11 0s7.3 2.6 11 0 7.3 2.6 11 0 7.3 2.6 11 0 7.3 2.6 11 0 7.3 2.6 11 0 7.3 2.6 11 0" stroke="#2E4F6E" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </g>
      </svg>
      <span key={i} className="mini-msg">{messages[i]}</span>
    </div>
  )
}

/** v0.24 — Sant Jordi's rose, drawn in the app's line style. */
export function Rose({ size = 20, className = '' }: { size?: number; className?: string }) {
  return (
    <svg className={`rose ${className}`} aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 13c-3.2 0-5-2.2-5-5 1.6.6 2.6.2 3.4-.8.8 1 2.4 1.2 3.4.2.6 1 1.8 1.2 3.2.6 0 2.8-1.8 5-5 5z" fill="#C8455A" stroke="#9E2E44" strokeWidth="1.2" />
      <path d="M10.4 7.2c.6 1 1.8 1.4 3 .8" stroke="#9E2E44" strokeWidth="1" />
      <path d="M12 13v8" stroke="#4E8A55" strokeWidth="1.6" />
      <path d="M12 17c-1.6-.2-2.8-1-3.4-2.4 1.6-.2 2.8.4 3.4 1.6zM12 18.6c1.4-.4 2.4-1.4 2.8-2.8-1.4.1-2.4.9-2.8 2z" fill="#4E8A55" />
    </svg>
  )
}
