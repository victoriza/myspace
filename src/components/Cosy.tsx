import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { dayPart, themeAt } from '../lib/daytime'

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

/** Small sun-over-waves strip shown while the feed refreshes in the background. */
/** v0.23 — waiting that feels like waiting: placeholder cards with one slow, warm light passing over them. */
export function WaitCards({ text, count = 3 }: { text: string; count?: number }) {
  return (
    <div role="status" aria-live="polite" className="wait-rows">
      <p className="sr-only">{text}</p>
      {(count === 1 ? [1] : [3, 2, 2]).map((n, g) => (
        <div key={g} className="group" aria-hidden="true">
          <div className="group-head"><span className="wait-bar" style={{ width: [116, 88, 104][g], height: 16 }} /></div>
          <div className="card group-card">
            {Array.from({ length: n }, (_, i) => (
              <div key={i} className="list-row"><span className="tile wait-tile" style={{ animationDelay: `${(g * 3 + i) * 0.22}s` }} /><span className="row-main"><span className="wait-bar" style={{ width: `${[62, 78, 54][(i + g) % 3]}%`, height: 13 }} /><span className="wait-bar" style={{ width: `${[44, 36, 50][(i + g) % 3]}%` }} /></span></div>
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

/**
 * After a change in Personalizar: a short, unhurried "preparing your feed" scene.
 * The sun (or the moon at night) rises once over still water, three soft lines, then it fades away.
 * Stays at least ~2.6 s, longer only if the feed is still being built. Plays once; "reduce motion" makes it brief and still.
 */
export function Preparing({ busy, onDone }: { busy: boolean; onDone: () => void }) {
  const { t } = useTranslation()
  const messages = t('prepare.messages', { returnObjects: true }) as string[]
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const night = themeAt() === 'night'
  const [step, setStep] = useState(0)
  const [minDone, setMinDone] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  }, [onDone])

  useEffect(() => {
    const a = setTimeout(() => setStep((s) => Math.max(s, 1)), reduce ? 300 : 1300)
    const b = setTimeout(() => setMinDone(true), reduce ? 700 : 2600)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
    }
  }, [reduce])

  useEffect(() => {
    if (!minDone || busy) return
    setStep(2)
    const a = setTimeout(() => setLeaving(true), reduce ? 250 : 800)
    const b = setTimeout(() => done.current(), reduce ? 300 : 1400)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
    }
  }, [minDone, busy, reduce])

  return (
    <div className={`preparing${night ? ' night' : ''}${leaving ? ' leaving' : ''}`}>
      {night ? (
        <div className="prep-stars" aria-hidden="true">
          {[[14, 18], [30, 9], [52, 22], [71, 12], [86, 26], [42, 33], [8, 38], [92, 6]].map(([x, y], k) => (
            <span key={k} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${0.4 + k * 0.18}s` }} />
          ))}
        </div>
      ) : null}
      <div className={night ? 'prep-moon' : 'prep-sun'} aria-hidden="true" />
      <div className="prep-sea" aria-hidden="true">
        <svg className="prep-wave a" viewBox="0 0 780 40" preserveAspectRatio="none"><path d="M0 20 Q 48.75 6 97.5 20 T 195 20 T 292.5 20 T 390 20 T 487.5 20 T 585 20 T 682.5 20 T 780 20 V40 H0 Z" /></svg>
        <svg className="prep-wave b" viewBox="0 0 780 40" preserveAspectRatio="none"><path d="M0 22 Q 65 10 130 22 T 260 22 T 390 22 T 520 22 T 650 22 T 780 22 V40 H0 Z" /></svg>
      </div>
      <p key={step} className="prep-msg" role="status" aria-live="polite">{messages[Math.min(step, messages.length - 1)]}</p>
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
