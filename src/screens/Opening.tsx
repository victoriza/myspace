import { useEffect, useLayoutEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Greeting, SunSpinner } from '../components/Cosy'
import { SkyStrip, useNow, useSkyScene } from '../components/Sky'
import { HEAD_H } from '../components/TabHeader'
import { CITY_SEA_H, SEA_H } from '../lib/balcony'
import { festaDay } from '../lib/festes'
import { reducedMotion } from '../lib/motion'
import { skyText } from '../lib/sky'
import { useApp } from '../state'
import { placeLine } from './Feed'

/** The opening stands closer to the railing than the tabs do (22-scenes.css has the same number). */
export const OPENING_SCALE = 1.3
/** How long the balcony takes to glide up to its place, with the page behind it (22-scenes.css, `--glide`). */
export const GLIDE_MS = 1100
const GLIDE_EASE = 'cubic-bezier(.45, .05, .2, 1)'

export type Leaving = 'glide' | 'fade'

/**
 * v0.55 — opening the app: you're on your balcony, at the hour it is, while today gets ready. Then (`leaving`) the
 * balcony glides up to the top of the tab and the page comes with it; the greeting stays where it is. Anything
 * that isn't a tab's first page (an article, Hecho por hoy…) is simply uncovered (`fade`).
 * Buenos días is the same scene with more to say (`sub`, `children`).
 */
export function Opening({ view, leaving, keepWords = true, sub, children, className = '', onClick }: { view: 'sea' | 'city'; leaving?: Leaving; /** The page under it starts with the same greeting (Hoy). */ keepWords?: boolean; sub?: string; children?: ReactNode; className?: string; onClick?: () => void }) {
  const { t } = useTranslation()
  const { settings, weather } = useApp()
  const now = useNow()
  const tall = useTall()
  const height = Math.round(tall / OPENING_SCALE)
  const horizon = height - (view === 'city' ? CITY_SEA_H : SEA_H)
  const ink = skyText(useSkyScene(horizon, now), horizon).heroInk
  const festa = festaDay(now, settings.city)
  // Where the balcony ends up: the foot of the header under it (Hoy's can carry the new-version line).
  const [foot, setFoot] = useState(HEAD_H)
  useLayoutEffect(() => {
    if (leaving !== 'glide') return
    const head = document.querySelector('.pane:not(.pane-away) :is(.sky-hero, .sky-strip)')
    if (!head) return
    const bottom = head.getBoundingClientRect().bottom
    setFoot(bottom)
    // The page's own lamps are already on when it arrives.
    for (const a of document.querySelectorAll('.pane:not(.pane-away) :is(.sky-window, .festa-bulb)')) for (const x of a.getAnimations()) x.finish()
    // The page rides up behind the balcony. Added to whatever else it's doing (its own first fade), never instead.
    if (reducedMotion()) return
    const rise = { duration: GLIDE_MS, easing: GLIDE_EASE, fill: 'backwards' as const }
    const moves = [...document.querySelectorAll<HTMLElement>('.pane:not(.pane-away) :is(.feed-main, .with-balcony ~ *)')].map((el) => el.animate([{ transform: `translateY(${window.innerHeight - bottom}px)` }, { transform: 'none' }], rise))
    const nav = document.querySelector('.bottom-nav')?.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 600, delay: 500, easing: 'ease-out', fill: 'backwards' })
    return () => [...moves, nav].forEach((a) => a?.cancel())
  }, [leaving])
  return (
    <div
      className={`opening ${leaving ?? ''} ${keepWords ? 'keep-words' : ''} ${className}`}
      style={{ '--hero-ink': ink, '--up': `${tall - foot}px` } as CSSProperties}
      role={leaving ? undefined : 'status'}
      aria-live={leaving ? undefined : 'polite'}
      aria-hidden={leaving ? true : undefined}
      onClick={leaving ? undefined : onClick}
    >
      <div className="opening-scene" aria-hidden="true"><SkyStrip height={height} balcony={view} /></div>
      <div className="opening-words">
        <Greeting
          place={(leaving ? undefined : sub) ?? placeLine(settings.city, now, t, weather)}
          festa={festa ? t(`festa.${festa}`) : undefined}
          rose={festa === 'santjordi'}
        />
        {children ?? <div className="opening-more"><Preparing /></div>}
      </div>
    </div>
  )
}

/** v0.57 — it's working: a small sun turning, and a line that changes slowly if it takes longer than a moment. */
export function Preparing({ text }: { text?: string }) {
  const { t } = useTranslation()
  const messages = t('loading.messages', { returnObjects: true }) as string[]
  const count = messages.length
  const [i, setI] = useState<number | null>(null)
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n === null ? 0 : (n + 1) % count)), 2800)
    return () => clearInterval(id)
  }, [count])
  return <p className="head-sub preparing-line"><SunSpinner />{i === null ? text ?? t('prepare') : messages[i]}</p>
}

function useTall(): number {
  const [h, setH] = useState(() => window.innerHeight)
  useEffect(() => {
    const on = () => setH(window.innerHeight)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return h
}
