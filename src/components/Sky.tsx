import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import type { SkyScene } from '../lib/sky'
import { luminance, mix, sceneAt, skyText } from '../lib/sky'
import { layersOf, moonPath } from '../lib/weather'
import { useApp } from '../state'

const STARS: [number, number, number, number][] = [
  [9, 40, 3, 0], [24, 96, 2, 1.2], [38, 28, 3, 2.1], [54, 70, 2, 0.6], [67, 22, 3, 1.8], [12, 150, 2, 2.6], [31, 170, 2, 0.9], [59, 140, 2.5, 1.5], [94, 120, 2, 0.3], [90, 180, 2, 2.2], [46, 118, 2, 3], [72, 96, 2, 1.1],
]
/** Extra clouds for cloudy weather: [left %, top px, width px, drift s]. */
const WEATHER_CLOUDS: [number, number, number, number][] = [
  [-6, 30, 150, 48], [40, 18, 170, 60], [70, 52, 140, 52], [8, 84, 130, 66], [52, 100, 160, 56], [80, 128, 120, 70],
]

/** The time, updated every minute (the sky moves slowly with it). */
export function useNow(everyMs = 60_000): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), everyMs)
    return () => clearInterval(id)
  }, [everyMs])
  return now
}

/** This moment's sky with the city's weather on it (clear without a city, a switch or an answer). */
export function useSkyScene(horizon: number, now: Date): SkyScene {
  const { weather } = useApp()
  const layers = useMemo(() => layersOf(weather), [weather])
  return useMemo(() => sceneAt(now, horizon, layers), [now, horizon, layers])
}

const grad = (s: string[]) => `linear-gradient(180deg, ${s[0]} 0%, ${s[1]} 40%, ${s[2]} 80%, ${s[3]} 100%)`

/** Sky, sun or moon, stars, clouds, rain and fog for a box `height` tall. Shared by the home sky and the strips. */
function SkyLayers({ scene, height }: { scene: SkyScene; height: number }) {
  const L = scene.look
  const w = scene.weather
  const hasWeather = w.cover > 0.05 || w.rain > 0 || w.fog > 0
  const extraClouds = Math.round(w.cover * WEATHER_CLOUDS.length)
  // On a dark sky (dusk, night) clouds are only a little lighter than the sky, so light text stays readable over them.
  // Same decision as the text on the sky: when the text is light, clouds stay dark enough behind it.
  const dark = skyText(scene, height - 20).light || luminance(L.sky[1]) < 0.3
  const cloudColor = dark ? mix(L.sky[2], '#ffffff', 0.1) : mix(L.sky[3], '#ffffff', 0.55)
  const c1 = dark ? mix(L.sky[2], '#ffffff', 0.14) : mix(L.sky[3], '#ffffff', 0.7)
  const c2 = dark ? mix(L.sky[2], '#ffffff', 0.12) : mix(L.sky[3], '#ffffff', 0.6)
  const windStyle = { '--wind': String(1 - w.wind * 0.7), '--rain': dark ? 'rgba(255,255,255,0.16)' : 'rgba(235,242,250,0.5)' } as CSSProperties
  return (
    <>
      {/* The hour's clear sky, and the weather's sky fading in over it (slowly, when an answer arrives). */}
      <div className="sky-fill" style={{ background: grad(scene.clearLook.sky) }} />
      <div className="sky-fill sky-weather" style={{ background: grad(L.sky), opacity: hasWeather ? 1 : 0 }} />
      <div className="sky-stars" style={{ opacity: scene.stars }}>
        {STARS.filter(([, y]) => y < height - 12).map(([x, y, s, d], i) => (
          <span key={i} style={{ left: `${x}%`, top: y, width: s, height: s, animationDelay: `${d}s` }} />
        ))}
      </div>
      {scene.sun ? (
        scene.sun.diffuse ? (
          // Behind clouds the sun is a soft halo; at dusk (light text on the sky) a smaller, fainter one, so the text stays readable.
          <span className="sky-sun diffuse" style={{ width: scene.sun.r * (dark ? 3 : 5), height: scene.sun.r * (dark ? 3 : 5), top: scene.sun.y - scene.sun.r * (dark ? 1.5 : 2.5), right: 78 - scene.sun.r * (dark ? 1.5 : 2.5), opacity: dark ? 0.35 : 1 }} />
        ) : (
          <span className="sky-sun" style={{ width: scene.sun.r * 2, height: scene.sun.r * 2, top: scene.sun.y - scene.sun.r, right: 78 - scene.sun.r, background: scene.sun.color, boxShadow: `0 0 ${scene.sun.r * 1.6}px ${scene.sun.r * 0.5}px ${scene.sun.color}66` }} />
        )
      ) : null}
      {scene.moon && scene.stars + (1 - w.cover) > 0.4 ? (
        <svg className="sky-moon" width="30" height="30" viewBox="0 0 30 30" style={{ top: Math.min(40, height * 0.25), right: 56, opacity: 1 - w.cover * 0.8 }}>
          <circle cx="15" cy="15" r="15" fill="rgba(243,230,190,0.12)" />
          <path d={moonPath(scene.moonPhase, 15)} fill="#F3E6BE" />
        </svg>
      ) : null}
      <div className="sky-clouds" style={{ opacity: scene.clouds, ...windStyle }}>
        <span className="cloud c1" style={{ background: c1, top: Math.min(62, height - 70) }} />
        <span className="cloud c2" style={{ background: c2, top: Math.min(118, height - 40) }} />
        {WEATHER_CLOUDS.slice(0, extraClouds).map(([x, y, cw, d], i) => (
          <span key={i} className="cloud wx" style={{ left: `${x}%`, top: Math.min(y, height - 50), width: cw, background: cloudColor, animationDuration: `calc(${d}s * var(--wind))` }} />
        ))}
      </div>
      {w.fog > 0 ? (
        <div className="sky-fog" style={{ opacity: w.fog * (dark ? 0.25 : 0.8) }}>
          {[0.22, 0.45, 0.68].map((t, i) => <span key={i} style={{ top: `${t * 100}%`, animationDelay: `${-i * 7}s` }} />)}
        </div>
      ) : null}
      {w.rain > 0 || w.snow > 0 ? <div className={`sky-rain${w.snow > 0 ? ' snow' : ''}`} style={{ opacity: Math.max(w.rain, w.snow) * 0.75, ...windStyle }} /> : null}
    </>
  )
}

function Waves({ top, scene }: { top: number; scene: SkyScene }) {
  const L = scene.look
  return (
    <div className="sky-waves" style={{ top }}>
      <svg className="sky-wave a" viewBox="0 0 780 60" preserveAspectRatio="none">
        <path d="M0 30 Q 24 24 48.75 30 T 97.5 30 T 146 30 T 195 30 T 244 30 T 292.5 30 T 341 30 T 390 30 T 439 30 T 487.5 30 T 536 30 T 585 30 T 634 30 T 682.5 30 T 731 30 T 780 30 V60 H0 Z" fill={L.wave1} />
      </svg>
      <svg className="sky-wave b" viewBox="0 0 780 60" preserveAspectRatio="none">
        <path d="M0 30 Q 32 25 65 30 T 130 30 T 195 30 T 260 30 T 325 30 T 390 30 T 455 30 T 520 30 T 585 30 T 650 30 T 715 30 T 780 30 V60 H0 Z" fill={L.wave2} />
      </svg>
    </div>
  )
}

/**
 * The sky behind the home screen: fixed in place, so the cards slide over it as you scroll.
 * Gradient sky, sun or moon (in its real phase), stars at night, slow clouds by day, the city's weather,
 * drifting waves on the horizon, and a "sea" that fades into the page colour.
 */
/**
 * v0.23 — a small moment on the home sky, at most once a day each: two birds crossing the dawn sky, or one
 * shooting star at night (only when the stars show). Saved on the phone (`sf.skymoment.v1`).
 */
export type SkyMoment = 'birds' | 'star' | null
export function pickSkyMoment(scene: SkyScene, now: Date, reduce: boolean): SkyMoment {
  if (reduce) return null
  const day = now.toDateString()
  const h = now.getHours() + now.getMinutes() / 60
  let seen: { birds?: string; star?: string } = {}
  try {
    seen = JSON.parse(localStorage.getItem('sf.skymoment.v1') ?? '{}') ?? {}
  } catch {
    seen = {}
  }
  let m: SkyMoment = null
  if (scene.sun && h >= 6 && h < 10.5 && scene.weather.rain < 0.3 && seen.birds !== day) m = 'birds'
  else if (scene.stars > 0.4 && seen.star !== day) m = 'star'
  if (m) {
    try {
      localStorage.setItem('sf.skymoment.v1', JSON.stringify({ ...seen, [m]: day }))
    } catch {
      /* private mode */
    }
  }
  return m
}

function SkyMomentLayer({ moment, dark }: { moment: SkyMoment; dark: boolean }) {
  if (moment === 'birds')
    return (
      <svg className="sky-birds" width="60" height="26" viewBox="0 0 60 26" aria-hidden="true">
        <g fill="none" stroke={dark ? '#E8ECF6' : '#3B4A6B'} strokeWidth="1.6" strokeLinecap="round">
          <path className="sky-bird a" d="M4 10 q6 -6 12 0 q6 -6 12 0" />
          <path className="sky-bird b" d="M30 20 q5 -5 10 0 q5 -5 10 0" />
        </g>
      </svg>
    )
  if (moment === 'star')
    return (
      <svg className="sky-shoot" width="90" height="40" viewBox="0 0 90 40" aria-hidden="true">
        <defs><linearGradient id="sf-tail" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient></defs>
        <path d="M86 4 L20 32" stroke="url(#sf-tail)" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="86" cy="4" r="1.8" fill="#fff" />
      </svg>
    )
  return null
}

export function SkyBackdrop({ scene, horizon, moment = null }: { scene: SkyScene; horizon: number; moment?: SkyMoment }) {
  const L = scene.look
  const skyH = horizon + 20
  return (
    <div className="sky-backdrop" aria-hidden="true">
      <div className="sky-top" style={{ height: skyH }}>
        <SkyLayers scene={scene} height={skyH} />
        <SkyMomentLayer moment={moment} dark={scene.lightText} />
      </div>
      <div className="sky-sea" style={{ top: horizon + 18, background: `linear-gradient(180deg, ${L.sea} 0px, ${mix(L.sea, L.ground, 0.5)} 90px, ${L.ground} 260px)` }} />
      <Waves top={horizon} scene={scene} />
    </div>
  )
}

/**
 * v0.16 — the same sky as a strip at the top of other screens (Ciudad, Personalizar, Más, the reader…):
 * same hour, same weather, waves at its foot. The content sits on it with ink picked for contrast
 * (`--strip-ink`, `--strip-sub`), and the page continues below.
 */
/** A tiny seeded random, so the skyline's windows are always the same. */
function seeded(n: number) {
  let h = n
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}
const BLOCKS: [number, number, number][] = [[118, 22, 24], [142, 16, 38], [160, 26, 28], [190, 14, 32], [206, 20, 22], [296, 18, 28], [316, 26, 20], [344, 22, 34], [368, 22, 18]]
const WINDOWS = (() => {
  const rnd = seeded(7)
  const out: [number, number, number][] = []
  for (const [x, w, h] of [...BLOCKS, [262, 24, 58] as [number, number, number]])
    for (let y = 70 - h + 6; y < 66; y += 7) for (let xx = x + 3; xx < x + w - 3; xx += 6) if (rnd() < 0.4) out.push([xx, y, rnd()])
  return out
})()

/**
 * v0.16.1 — Barcelona's skyline at the foot of the City strip: Montjuïc and Collserola, a bullet tower, spires and
 * flat blocks. By day a soft silhouette; at dusk and night its windows light up one by one (once, then still).
 */
export function Skyline({ ink, windows = false, className = '' }: { ink: string; windows?: boolean; className?: string }) {
  return (
    <svg className={`sky-skyline ${className}`} viewBox="0 0 390 70" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d="M0 70 L0 44 Q 40 20 90 36 Q 120 42 140 40 L140 70 Z" fill={ink} opacity="0.7" />
      <path d="M230 70 Q 300 4 390 24 L390 70 Z" fill={ink} opacity="0.55" />
      {BLOCKS.map(([x, w, h], i) => <rect key={i} x={x} y={70 - h} width={w} height={h} fill={ink} />)}
      <path d="M262 70 L262 12 Q 262 -14 274 -18 Q 286 -14 286 12 L286 70 Z" fill={ink} />
      {[[236, 50], [244, 60], [252, 54]].map(([x, h]) => <path key={x} d={`M${x - 4} 70 L${x - 4} ${70 - h + 14} Q ${x} ${70 - h} ${x + 4} ${70 - h + 14} L${x + 4} 70 Z`} fill={ink} />)}
      {windows ? WINDOWS.map(([x, y, d], i) => <rect key={i} className="sky-window" x={x} y={y} width="2.4" height="3" fill="#F6D28A" style={{ animationDelay: `${0.6 + d * 4}s` }} />) : null}
    </svg>
  )
}

/**
 * v0.23: `bar` = the page's title (and Back) shown in a slim bar at the top once the strip has scrolled away
 * (scroll-driven CSS, recent Chrome; elsewhere there is simply no bar). The strip's clouds drift slower than the page.
 */
export function SkyStrip({ height, children, className = '', skyline = false, windowsOn = false, bar }: { height: number; children?: ReactNode; className?: string; skyline?: boolean; windowsOn?: boolean; bar?: { title: string; onBack?: () => void; backLabel?: string } }) {
  const now = useNow()
  const scene = useSkyScene(height - 18, now)
  const ink = skyText(scene, height - 18)
  // The strip is short, so its second line sits low over clouds or rain: it uses the full-strength colour.
  const style = { '--strip-ink': ink.heroInk, '--strip-sub': ink.heroInk, '--strip-h': `${height}px` } as CSSProperties
  return (
    <div className={`sky-strip${ink.light ? ' on-dark' : ''} ${className}`} style={style}>
      <div className="sky-strip-sky" aria-hidden="true">
        <SkyLayers scene={scene} height={height} />
        {/* A soft veil behind the lines lower in the strip, where clouds, rain or dusk can lighten the sky. */}
        <div className="sky-strip-veil" />
        {skyline ? <Skyline ink={ink.light ? mix(scene.look.sky[0], '#000000', 0.35) : mix(scene.look.sky[3], '#4A5A70', 0.35)} windows={ink.light || windowsOn} /> : null}
        <div className="sky-strip-waves"><Waves top={0} scene={scene} /></div>
      </div>
      <div className="sky-strip-content">{children}</div>
      {bar ? (
        <div className="strip-bar">
          {bar.onBack ? (
            <button className="icon-btn strip-bar-back" aria-label={bar.backLabel} onClick={bar.onBack}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
            </button>
          ) : null}
          <span className="strip-bar-title">{bar.title}</span>
        </div>
      ) : null}
    </div>
  )
}
