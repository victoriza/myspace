import { SectionArt, type SectionArtKind } from './SectionArt'
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import type { SkyScene } from '../lib/sky'
import { luminance, mix, sceneAt, skyText } from '../lib/sky'
import { layersOf, moonPath } from '../lib/weather'
import { useApp } from '../state'
import { festaAt, hasFireworks, type Festa } from '../lib/festes'
import { meteorsTonight } from '../lib/skyevents-light'
import { BALCONY_H, CITY_SEA_H, SEA_H, catTonight, nightOf, plantFor } from '../lib/balcony'
import { Balcony } from './Balcony'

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
  const { weather, settings } = useApp()
  const layers = useMemo(() => layersOf(weather), [weather])
  const dim = settings.appearance === 'dark' // v0.34: Aspecto "Oscura"
  return useMemo(() => sceneAt(now, horizon, layers, dim), [now, horizon, layers, dim])
}

const grad = (s: string[]) => `linear-gradient(180deg, ${s[0]} 0%, ${s[1]} 40%, ${s[2]} 80%, ${s[3]} 100%)`

/** Sky, sun or moon, stars, clouds, rain and fog for a box `height` tall. Shared by the home sky and the strips. */
/** `aside` (v0.50): Ciudad keeps the sky's right corner for «Tu plan», so its sun and moon sit elsewhere. */
function SkyLayers({ scene, height, aside = false }: { scene: SkyScene; height: number; aside?: boolean }) {
  const sunRight = aside ? 172 : 78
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
          <span className="sky-sun diffuse" style={{ width: scene.sun.r * (dark ? 3 : 5), height: scene.sun.r * (dark ? 3 : 5), top: scene.sun.y - scene.sun.r * (dark ? 1.5 : 2.5), right: sunRight - scene.sun.r * (dark ? 1.5 : 2.5), opacity: dark ? 0.35 : 1 }} />
        ) : (
          <span className="sky-sun" style={{ width: scene.sun.r * 2, height: scene.sun.r * 2, top: scene.sun.y - scene.sun.r, right: sunRight - scene.sun.r, background: scene.sun.color, boxShadow: `0 0 ${scene.sun.r * 1.6}px ${scene.sun.r * 0.5}px ${scene.sun.color}66` }} />
        )
      ) : null}
      {scene.moon && scene.stars + (1 - w.cover) > 0.4 ? (
        <svg className="sky-moon" width="30" height="30" viewBox="0 0 30 30" style={{ top: aside ? 60 : Math.min(40, height * 0.25), right: aside ? 150 : 56, opacity: 1 - w.cover * 0.8 }}>
          <circle cx="15" cy="15" r="15" fill="rgba(243,230,190,0.12)" />
          {/* v0.24.1: around new moon (under 5% lit) only the faint disc shows, like the real sky. */}
          {(1 - Math.cos(2 * Math.PI * scene.moonPhase)) / 2 >= 0.05 ? <path d={moonPath(scene.moonPhase, 15)} fill="#F3E6BE" /> : <circle cx="15" cy="15" r="14.4" fill="none" stroke="rgba(243,230,190,0.22)" strokeWidth="1" />}
        </svg>
      ) : null}
      <div className="sky-clouds" style={{ opacity: scene.clouds, ...windStyle }}>
        <span className="cloud c1" style={{ background: c1, top: Math.min(62, height - 70) }} />
        <span className="cloud c2" style={{ background: c2, top: Math.min(118, height - 40) }} />
        {WEATHER_CLOUDS.slice(0, extraClouds).map(([x, y, cw, d], i) => (
          <span key={i} className="cloud wx" style={{ left: `${x}%`, top: Math.min(y, height - 50), width: cw, background: cloudColor, animationDuration: `${(d * (1 - w.wind * 0.7)).toFixed(1)}s` }} />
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

/** v0.50: seen from the balcony the day's sea is a soft blue, paler under cloud; at night it's the sky's own. */
function balconySea(scene: SkyScene): { sea: string; wave1: string; wave2: string } {
  const { sea, wave1, wave2 } = scene.look
  const t = 0.8 * (1 - nightOf(scene.look)) * (1 - 0.55 * Math.max(scene.weather.cover, scene.weather.fog))
  return { sea: mix(sea, '#8DB9CF', t), wave1: mix(wave1, '#7DADC6', t), wave2: mix(wave2, '#89B6CC', t) }
}

function Waves({ top, scene, balcony = false }: { top: number; scene: SkyScene; balcony?: boolean }) {
  const L = balcony ? balconySea(scene) : scene.look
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
 * The sky behind the home screen's header. v0.50: it scrolls away with the page, balcony and all.
 * Gradient sky, sun or moon (in its real phase), stars at night, slow clouds by day, the city's weather,
 * drifting waves on the horizon, and a "sea" that fades into the page colour.
 */
/**
 * v0.23 — a small moment on the home sky, at most once a day each: two birds crossing the dawn sky, or one
 * shooting star at night (only when the stars show). Saved on the phone (`sf.skymoment.v1`).
 */
export type SkyMoment = 'birds' | 'star' | 'meteors' | 'fireworks' | null
export function pickSkyMoment(scene: SkyScene, now: Date, reduce: boolean, city?: string): SkyMoment {
  if (reduce) return null
  const day = now.toDateString()
  const h = now.getHours() + now.getMinutes() / 60
  let seen: { birds?: string; star?: string; meteors?: string; fireworks?: string } = {}
  try {
    seen = JSON.parse(localStorage.getItem('sf.skymoment.v1') ?? '{}') ?? {}
  } catch {
    seen = {}
  }
  let m: SkyMoment = null
  const dark = scene.stars > 0.4 || (scene.lightText && !scene.sun)
  // v0.24: a festa's fireworks (Sant Joan, La Mercè, Cap d'Any) and a meteor shower's peak night come first.
  if (dark && hasFireworks(festaAt(now, city)) && seen.fireworks !== day) m = 'fireworks'
  else if (scene.stars > 0.4 && meteorsTonight(now) && seen.meteors !== day) m = 'meteors'
  else if (scene.sun && h >= 6 && h < 10.5 && scene.weather.rain < 0.3 && seen.birds !== day) m = 'birds'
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

/** v0.24 — fireworks: [left %, top px, colour, delay s]; each bursts once and fades. */
// Over the sea side of the sky (right), away from the greeting's text.
const FIREWORKS: [number, number, string, number][] = [[66, 30, '#F6C35A', 0.4], [80, 64, '#F4A3B8', 1.6], [58, 86, '#A8D8F0', 2.8], [76, 14, '#F6C35A', 4], [64, 58, '#F4A3B8', 5.2], [82, 100, '#FFF1C9', 6.4]]

/**
 * v0.24 — what a festa leaves on the sky (static, it settles once): Reis' three stars in the east, Sant Joan's bonfire glow on the horizon. Only with Barcelona as the city.
 */
export function FestaLayer({ festa, scene, height }: { festa: Festa | null; scene: SkyScene; height: number }) {
  const dark = scene.lightText || !scene.sun
  if (festa === 'reis' && dark)
    return (
      <div className="festa-kings" aria-hidden="true">
        {[[20, 0.6], [34, 1.4], [48, 2.2]].map(([x, d], i) => <span key={i} style={{ left: `${x}%`, top: Math.min(54 + i * 8, height - 40), animationDelay: `${d}s` }} />)}
      </div>
    )
  if (festa === 'santjoan') return <div className="festa-bonfire" aria-hidden="true" style={{ top: height - 90 }} />
  return null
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
  if (moment === 'meteors')
    return (
      <>
        {[[0, 0, 0], [1, 22, 3.4], [2, -18, 7.2]].map(([k, dx, delay]) => (
          <svg key={k} className="sky-shoot meteor" style={{ right: 70 + dx * 3, animationDelay: `${delay}s`, top: 30 + k * 26 }} width="90" height="40" viewBox="0 0 90 40" aria-hidden="true">
            <path d="M86 4 L20 32" stroke="url(#sf-tail)" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="86" cy="4" r="1.6" fill="#fff" />
          </svg>
        ))}
        <svg width="0" height="0" aria-hidden="true"><defs><linearGradient id="sf-tail" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient></defs></svg>
      </>
    )
  if (moment === 'fireworks')
    return (
      <div className="sky-fireworks" aria-hidden="true">
        {FIREWORKS.map(([x, y, c, d], i) => (
          <svg key={i} className="firework" style={{ left: `${x}%`, top: y, animationDelay: `${d}s` }} width="70" height="70" viewBox="-35 -35 70 70">
            {Array.from({ length: 12 }, (_, k) => {
              const a = (k / 12) * Math.PI * 2
              return <line key={k} x1={Math.cos(a) * 8} y1={Math.sin(a) * 8} x2={Math.cos(a) * 30} y2={Math.sin(a) * 30} stroke={c} strokeWidth="1.6" strokeLinecap="round" />
            })}
          </svg>
        ))}
      </div>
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

/** A little more sea under the balcony, seen when you pull the Feed down (the tide). */
const PULL_ROOM = 120
export function SkyBackdrop({ scene, horizon, now, moment = null, festa = null }: { scene: SkyScene; horizon: number; now: Date; moment?: SkyMoment; festa?: Festa | null }) {
  const L = scene.look
  const skyH = horizon + 20
  const { sea } = balconySea(scene)
  const cat = !scene.sun && scene.lightText && scene.weather.rain < 0.1 && catTonight(now)
  return (
    <div className="sky-backdrop" aria-hidden="true" style={{ height: horizon + SEA_H + PULL_ROOM }}>
      <div className="sky-top" style={{ height: skyH }}>
        <SkyLayers scene={scene} height={skyH} />
        <FestaLayer festa={festa} scene={scene} height={skyH} />
        <SkyMomentLayer moment={moment} dark={scene.lightText} />
      </div>
      <div className="sky-sea" style={{ top: horizon + 18, background: `linear-gradient(180deg, ${sea} 0px, ${sea} 60px, var(--ground) ${SEA_H + PULL_ROOM - 18}px)` }} />
      <Waves top={horizon} scene={scene} balcony />
      {/* v0.50: the balcony over the sea, at the header's foot. */}
      <div className="balcony-place" style={{ top: horizon + SEA_H - BALCONY_H }}>
        <Balcony night={nightOf(L)} plant={plantFor(now)} garland={festa === 'nadal' && scene.lightText} cat={cat} boat={!cat} />
      </div>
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
const BLOCKS: [number, number, number][] = [[118, 22, 24], [142, 16, 38], [160, 26, 28], [190, 14, 32], [296, 18, 28], [316, 26, 20], [344, 22, 34], [368, 22, 18]]
/**
 * v0.41.2 — the Arc de Triomf, between the centre and the Sagrada Família as seen from the sea: two piers, the open
 * arch (the sky shows through), the cornice and the four corner finials, to scale (lower than the blocks around it).
 */
const ARC = (() => {
  const x0 = 207, w = 24, t = 70 - 27, ox0 = x0 + 7, ox1 = x0 + w - 7, r = (ox1 - ox0) / 2, top = 55
  const outer = `M${x0} 70 L${x0} ${t + 3} L${x0 - 1} ${t + 3} L${x0 - 1} ${t + 1} L${x0 + w + 1} ${t + 1} L${x0 + w + 1} ${t + 3} L${x0 + w} ${t + 3} L${x0 + w} 70 Z`
  const finials = [x0 + 1.5, x0 + 7.5, x0 + w - 7.5, x0 + w - 1.5].map((fx) => `M${fx - 1.3} ${t + 1} L${fx - 1.3} ${t - 3} Q ${fx} ${t - 5.5} ${fx + 1.3} ${t - 3} L${fx + 1.3} ${t + 1} Z`).join('')
  return { d: `${outer}${finials} M${ox0} 70 L${ox0} ${top} A ${r} ${r} 0 0 1 ${ox1} ${top} L${ox1} 70 Z`, glow: `M${ox0} 70 L${ox0} ${top} A ${r} ${r} 0 0 1 ${ox1} ${top} L${ox1} 70 Z` }
})()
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
      <path className="sky-arc" d={ARC.d} fill={ink} fillRule="evenodd" />
      {/* At dusk and night the arch's opening glows softly, like the lamps on the promenade behind it; once. */}
      {windows ? <path className="sky-window sky-arc-glow" d={ARC.glow} fill="#F6D28A" style={{ animationDelay: '1.2s' }} /> : null}
      {windows ? WINDOWS.map(([x, y, d], i) => <rect key={i} className="sky-window" x={x} y={y} width="2.4" height="3" fill="#F6D28A" style={{ animationDelay: `${0.6 + d * 4}s` }} />) : null}
    </svg>
  )
}

/**
 * v0.50 — the same city in soft colour, seen from the balcony (Ciudad): plaster walls under tiled roofs, the hills,
 * Casa Batlló, the Arc de Triomf, the Sagrada Família and the Torre Glòries. `night` (0–1) takes the colours into the dark and `haze`
 * greys them on cloudy days; after dark the same windows light up, once.
 */
const HOUSES: [number, number, number, number][] = [
  [0, 26, 28, 0], [26, 22, 39, 1], [48, 28, 32, 2], [76, 20, 44, 3], [96, 20, 35, 4],
  [150, 18, 34, 5], [168, 13, 42, 1],
  [292, 20, 33, 0], [312, 26, 25, 4], [338, 24, 41, 3], [362, 28, 30, 2],
]
const WALLS = ['#E3BFA3', '#EAD3B4', '#DDB39C', '#EFDFC8', '#E5C9A4', '#E8CBB8']
const HOUSE_WINDOWS = HOUSES.flatMap(([x, w, h]) => {
  const out: [number, number][] = []
  for (let y = 70 - h + 7; y < 64; y += 8) for (let xx = x + 4; xx < x + w - 4; xx += 6.5) out.push([xx, y])
  return out
})
const HOUSE_PANES = HOUSE_WINDOWS.map(([x, y]) => `M${x} ${y}h2.4v4h-2.4z`).join('')
const LIT = (() => {
  const rnd = seeded(11)
  return HOUSE_WINDOWS.filter(() => rnd() < 0.2).map(([x, y]) => [x, y, rnd()] as const)
})()
/**
 * v0.50.1 — Casa Batlló, 30 wide on the skyline's floor: the dragon's back for a roof, the little tower with its
 * cross, balconies like masks and the wide rounded windows of the main floor.
 */
function CasaBatllo({ c, lit }: { c: (day: string) => string; lit: boolean }) {
  const glass = lit ? '#F6D28A' : c('#7F98A6')
  return (
    <g className="casa-batllo" transform="translate(117 0)">
      <path d="M0 70V31Q15 27 30 31V70Z" fill={c('#BCD2CF')} />
      {/* Broken-tile mosaic, a few soft specks. */}
      {[[4, 36, '#D9B7A0'], [14.5, 34.5, '#E6D3A6'], [25.5, 38, '#A9BFD6'], [9.8, 44, '#A9BFD6'], [20.4, 43, '#D9B7A0'], [3, 51, '#E6D3A6'], [27, 50, '#D9B7A0']].map(([x, y, f]) => <circle key={`${x}`} cx={x} cy={y} r="1" fill={c(f as string)} />)}
      <path d="M-1 32C0 23 7 19 14 21C19 22.5 22 20 26 22C30 24 31 28 31 32Q15 27.5 -1 32Z" fill={c('#86AFA5')} />
      <path d="M-1 31C0 23 7 19 14 21C19 22.5 22 20 26 22C30 24 31 28 31 31" fill="none" stroke={c('#CF9A80')} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M5 30V15Q6.8 11 8.6 15V30Z" fill={c('#EFE3CF')} />
      <path d="M6.8 12.500V6.500M4.8 8.800H8.8" stroke={c('#CF9A80')} strokeWidth="1.3" strokeLinecap="round" />
      {[37.5, 46].map((y) => [6, 15, 24].map((x) => (
        <g key={`${x}-${y}`}><rect x={x - 1.7} y={y - 2.6} width="3.4" height="4" rx="1.2" fill={glass} /><path d={`M${x - 3.2} ${y + 1}Q${x} ${y + 5.4} ${x + 3.2} ${y + 1}Z`} fill={c('#F4EBDA')} /></g>
      )))}
      <path d="M2.5 62V58Q3 54 7 54Q10 54 10.5 57Q11 53 15 53Q19 53 19.5 57Q20 54 23 54Q27 54 27.5 58V62Z" fill={glass} stroke={c('#EFE3CF')} strokeWidth="1.4" />
      <path d="M8.5 54.500V62M21.5 54.500V62" stroke={c('#EFE3CF')} strokeWidth="1.4" />
      <path d="M5 70V66.500Q7 64.5 9 66.500V70ZM13 70V66.500Q15 64.5 17 66.500V70ZM21 70V66.500Q23 64.5 25 66.500V70Z" fill={c('#93A9AE')} />
    </g>
  )
}

export function ColourSkyline({ look, night, haze, windows }: { look: SkyScene['look']; night: number; haze: number; windows: boolean }) {
  const dark = mix(look.sky[0], '#000000', 0.2)
  const c = (day: string) => mix(mix(day, look.sky[3], haze * 0.45), dark, night * 0.94)
  return (
    <svg className="sky-skyline in-colour" viewBox="0 0 390 70" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d="M0 70V44Q40 22 92 34T170 42V70Z" fill={mix(c('#A3C2B1'), look.sky[2], night * 0.25)} />
      <path d="M210 70Q300 4 390 24V70Z" fill={mix(c('#B3CDBB'), look.sky[2], night * 0.25)} />
      {HOUSES.map(([x, w, h, i]) => (
        <g key={x}><rect x={x} y={70 - h} width={w} height={h} fill={c(WALLS[i % WALLS.length])} /><rect x={x} y={70 - h} width={w} height="2.4" fill={c('#C99683')} /></g>
      ))}
      {night < 0.6 ? <path d={HOUSE_PANES} fill="#6F8398" opacity={0.4 * (1 - night / 0.6)} /> : null}
      {[[230, 52], [238, 64], [246, 57]].map(([x, h]) => <path key={x} d={`M${x - 5} 70V${70 - h + 16}Q${x} ${70 - h - 2} ${x + 5} ${70 - h + 16}V70Z`} fill={c('#D3B48E')} />)}
      <path d="M262 70V12Q262-14 274-18Q286-14 286 12V70Z" fill={c('#86A9C2')} />
      <CasaBatllo c={c} lit={night > 0.6} />
      {/* A little further left than on the one-ink skyline, so the sky shows between it and the Sagrada Família. */}
      <g transform="translate(-20 0)">
        <path className="sky-arc" d={ARC.d} fill={c('#CF9A80')} fillRule="evenodd" />
        {windows ? <path className="sky-window sky-arc-glow" d={ARC.glow} fill="#F6D28A" style={{ animationDelay: '1.2s' }} /> : null}
      </g>
      {windows ? LIT.map(([x, y, d]) => <rect key={`${x}-${y}`} className="sky-window" x={x} y={y} width="2.4" height="3.4" fill="#F6D28A" style={{ animationDelay: `${0.6 + d * 4}s` }} />) : null}
    </svg>
  )
}

/**
 * v0.23: `bar` = the page's title (and Back) shown in a slim bar at the top once the strip has scrolled away
 * (scroll-driven CSS, recent Chrome; elsewhere there is simply no bar). The strip's clouds drift slower than the page.
 */
export function SkyStrip({ height, children, className = '', balcony = false, windowsOn = false, bar, art }: { height: number; children?: ReactNode; className?: string; /** v0.50: Ciudad's strip — the city in colour, seen over the sea from the balcony. */ balcony?: boolean; windowsOn?: boolean; bar?: { title: string; onBack?: () => void; backLabel?: string; sub?: string | null }; art?: SectionArtKind }) {
  const now = useNow()
  const { settings } = useApp()
  const horizon = height - (balcony ? CITY_SEA_H : 18)
  const scene = useSkyScene(horizon, now)
  const ink = skyText(scene, horizon)
  const night = nightOf(scene.look)
  // The strip is short, so its second line sits low over clouds or rain: it uses the full-strength colour.
  // v0.37: Escena's strip is a velvet curtain, not the sky: always light ink on it.
  const velvet = art === 'escena'
  const style = { '--strip-ink': velvet ? '#FFF6E6' : ink.heroInk, '--strip-sub': velvet ? '#FFF6E6' : ink.heroInk, '--strip-h': `${height}px` } as CSSProperties
  return (
    <div className={`sky-strip${ink.light || velvet ? ' on-dark' : ''}${art ? ` with-art art-on-${art}` : ''} ${className}`} style={style}>
      <div className="sky-strip-sky" aria-hidden="true">
        {velvet ? null : <SkyLayers scene={scene} height={balcony ? horizon + 20 : height} aside={balcony} />}
        {/* A soft veil behind the lines lower in the strip, where clouds, rain or dusk can lighten the sky. */}
        <div className="sky-strip-veil" />
        {balcony ? (
          <>
            <div className="balcony-sea" style={{ top: horizon, background: balconySea(scene).sea }} />
            <ColourSkyline look={scene.look} night={night} haze={Math.max(scene.weather.cover, scene.weather.fog)} windows={ink.light || windowsOn} />
            <Waves top={horizon} scene={scene} balcony />
            <div className="balcony-place" style={{ bottom: 0 }}>
              <Balcony night={night} plant={plantFor(now)} garland={ink.light && festaAt(now, settings.city) === 'nadal'} />
            </div>
          </>
        ) : null}
        {balcony || art === 'escena' || art === 'cine' || art === 'comer' ? null : <div className="sky-strip-waves"><Waves top={0} scene={scene} /></div>}
        {art ? <SectionArt kind={art} night={ink.light} /> : null}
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
          {/* v0.28: where you are on the page (Cine: the cinema); a new one rises in softly. */}
          {bar.sub ? <span key={bar.sub} className="strip-bar-sub"><span aria-hidden="true">·</span> {bar.sub}</span> : null}
        </div>
      ) : null}
    </div>
  )
}
