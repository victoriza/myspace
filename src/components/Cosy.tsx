import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { dayPart, sunY, themeAt } from '../lib/daytime'
import type { WeatherKind } from '../lib/weather'

/** The header logo, alive: the sun's height follows the time of day and it glows very slowly. */
export function LivingLogo() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 10 * 60 * 1000)
    return () => clearInterval(id)
  }, [])
  const part = dayPart(now)
  const y = sunY(now)
  const sun = part === 'evening' ? '#E8913A' : '#E9B949'
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" className="living-logo">
      <defs>
        <clipPath id="logo-clip"><rect width="28" height="28" rx="7" /></clipPath>
        <radialGradient id="logo-glow"><stop offset="0" stopColor={sun} stopOpacity="0.55" /><stop offset="1" stopColor={sun} stopOpacity="0" /></radialGradient>
      </defs>
      <g clipPath="url(#logo-clip)">
        <rect width="28" height="28" fill="#1E2952" />
        <circle className="logo-glow" cx="14" cy={y} r="9" fill="url(#logo-glow)" />
        <circle cx="14" cy={y} r="5" fill={sun} />
        <rect x="0" y="16.5" width="28" height="12" fill="#1E2952" />
        <path d="M6 18c2.7-2 5.3 2 8 0s5.3 2 8 0M6 22c2.7-2 5.3 2 8 0s5.3 2 8 0" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  )
}

/** "Good morning ☀️" + a short line, by time of day. */
/** Small line icons for the city line: the weather when we know it, else the pin. */
const PLACE_ICONS: Record<string, ReactNode> = {
  pin: <><path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></>,
  moon: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />,
  partly: <><path d="M8 4.5v1.5M3.5 9H5M4.8 5.8l1 1" /><path d="M6.5 11.5a3.5 3.5 0 0 1 6.3-2.2" /><path d="M8 19h9a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6 1.3A2.9 2.9 0 0 0 8 19z" /></>,
  cloud: <path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.3 1.5A3.3 3.3 0 0 0 7 18z" />,
  rain: <><path d="M7 15h10a4 4 0 0 0 0-8 6 6 0 0 0-11.3 1.5A3.3 3.3 0 0 0 7 15z" /><path d="M9 18l-1 2M13 18l-1 2M17 18l-1 2" /></>,
  fog: <path d="M4 9h16M6 13h12M4 17h16" />,
  snow: <><path d="M7 14h10a4 4 0 0 0 0-8 6 6 0 0 0-11.3 1.5A3.3 3.3 0 0 0 7 14z" /><path d="M9 18h.01M13 19h.01M17 18h.01" strokeWidth="2.6" /></>,
}
export type PlaceIcon = keyof typeof PLACE_ICONS

/** The weather's icon (the city line, Ciudad's days). */
export function weatherIconFor(kind: WeatherKind, night = false): PlaceIcon {
  if (kind === 'clear' || kind === 'mostlyClear') return night ? 'moon' : 'sun'
  if (kind === 'partly') return night ? 'cloud' : 'partly'
  if (kind === 'overcast') return 'cloud'
  if (kind === 'fog') return 'fog'
  if (kind === 'snow') return 'snow'
  return 'rain'
}

/** A small line icon (decorative: the text next to it says the same). */
export function Glyph({ icon, size = 16 }: { icon: PlaceIcon; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{PLACE_ICONS[icon]}</svg>
}

export function Greeting({ place, icon = 'pin', festa, rose, onPlace, placeLabel, almanac }: { place?: string; icon?: PlaceIcon; festa?: string; rose?: boolean; onPlace?: () => void; placeLabel?: string; almanac?: string }) {
  const { t } = useTranslation()
  const part = dayPart()
  return (
    <div className="greeting">
      <p className="greeting-hello">
        {t(`greeting.${part}`)}
        {/* v0.18: a drawn sun rising (or the moon), in the same line style as the app's icons, instead of an emoji. */}
        {part === 'morning' ? (
          <svg className="greeting-glyph" aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 17h16" /><g className="greeting-rise"><path d="M7.5 17a4.5 4.5 0 0 1 9 0" /><path d="M12 6v2M5.6 9.6l1.4 1.4M18.4 9.6 17 11" /></g></svg>
        ) : part !== 'afternoon' ? (
          <svg className="greeting-glyph" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path className="greeting-rise" d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></svg>
        ) : null}
      </p>
      {/* v0.24: on a festa day the line under the greeting wishes it (Sant Jordi gets a rose). v0.31.1: only then —
          the everyday subtitle said what the greeting already says. */}
      {festa ? (
        <p className="greeting-line muted small">
          {festa}
          {rose ? <Rose size={18} /> : null}
        </p>
      ) : null}
      {/* v0.31.1: the city line and the almanac share one soft pill. */}
      {place ? <div className="greeting-pill">{place ? (
        // v0.24: the city line opens tonight's sky.
        onPlace ? (
          <p className="greeting-line muted small greeting-place-row">
            <button className="greeting-place" onClick={onPlace} aria-haspopup="dialog">
              <svg aria-hidden="true" width={icon === 'pin' ? 14 : 17} height={icon === 'pin' ? 14 : 17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{PLACE_ICONS[icon]}</svg>
              {place}
              {placeLabel ? <span className="sr-only"> · {placeLabel}</span> : null}
            </button>
          </p>
        ) : (
          <p className="greeting-line greeting-place muted small">
            <svg aria-hidden="true" width={icon === 'pin' ? 14 : 17} height={icon === 'pin' ? 14 : 17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{PLACE_ICONS[icon]}</svg>
            {place}
          </p>
        )
      ) : null}
      {/* v0.29: the almanac — daylight, or what's in season — a quieter second line in the same pill. */}
      {place && almanac ? <p className="greeting-line almanac-line">{almanac}</p> : null}
      </div> : null}
    </div>
  )
}

/** Small sun-over-waves strip shown while the feed refreshes in the background. */
/** v0.23 — waiting that feels like waiting: placeholder cards with one slow, warm light passing over them. */
export function WaitCards({ text, count = 3 }: { text: string; count?: number }) {
  return (
    <div role="status" aria-live="polite">
      <p className="wait-text">{text}</p>
      <div className="wait-cards" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="wait-card">
            <div className="wait-bar" style={{ width: '30%' }} />
            <div className="wait-bar big" style={{ width: `${[72, 58, 80][i % 3]}%` }} />
            <div className="wait-bar big" style={{ width: `${[52, 40, 62][i % 3]}%` }} />
          </div>
        ))}
      </div>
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
