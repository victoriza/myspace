import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import type { SkyScene } from '../lib/sky'
import { luminance, mix, sceneAt, skyText } from '../lib/sky'
import { layersOf, moonPath } from '../lib/weather'
import { useApp } from '../state'
import { festaAt, hasFireworks, type Festa } from '../lib/festes'
import { kitFor } from '../lib/citykit'
import { meteorsTonight } from '../lib/skyevents-light'
import { BALCONY_H, CITY_SEA_H, SEA_H, catTonight, nightOf, plantFor } from '../lib/balcony'
import { Balcony } from './Balcony'

/** None where the title is (the left, above 90 px): a star there reads like an accent on a letter. */
const STARS: [number, number, number, number][] = [
  [9, 9, 3, 0], [24, 96, 2, 1.2], [63, 14, 3, 2.1], [54, 70, 2, 0.6], [67, 22, 3, 1.8], [12, 150, 2, 2.6], [31, 170, 2, 0.9], [59, 140, 2.5, 1.5], [94, 120, 2, 0.3], [90, 180, 2, 2.2], [46, 118, 2, 3], [72, 96, 2, 1.1],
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
/** `low` (v0.54): Ciudad keeps the sky's right corner for «El plan», so its sun and moon sit under it, behind the hills. */
function SkyLayers({ scene, height, low = false }: { scene: SkyScene; height: number; low?: boolean }) {
  const sunRight = low ? 50 : 78
  const sunY = scene.sun ? (low ? Math.max(104, scene.sun.y) : scene.sun.y) : 0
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
          <span className="sky-sun diffuse" style={{ width: scene.sun.r * (dark ? 3 : 5), height: scene.sun.r * (dark ? 3 : 5), top: sunY - scene.sun.r * (dark ? 1.5 : 2.5), right: sunRight - scene.sun.r * (dark ? 1.5 : 2.5), opacity: dark ? 0.35 : 1 }} />
        ) : (
          <span className="sky-sun" style={{ width: scene.sun.r * 2, height: scene.sun.r * 2, top: sunY - scene.sun.r, right: sunRight - scene.sun.r, background: scene.sun.color, boxShadow: `0 0 ${scene.sun.r * 1.6}px ${scene.sun.r * 0.5}px ${scene.sun.color}66` }} />
        )
      ) : null}
      {scene.moon && scene.stars + (1 - w.cover) > 0.4 ? (
        <svg className="sky-moon" width="30" height="30" viewBox="0 0 30 30" style={{ top: low ? 88 : Math.min(40, height * 0.25), right: low ? 32 : 56, opacity: 1 - w.cover * 0.8 }}>
          <circle cx="15" cy="15" r="15" fill="rgba(243,230,190,0.12)" />
          {/* v0.24.1: around new moon (under 5% lit) only the faint disc shows, like the real sky. */}
          {(1 - Math.cos(2 * Math.PI * scene.moonPhase)) / 2 >= 0.05 ? <path d={moonPath(scene.moonPhase, 15)} fill="#F3E6BE" /> : <circle cx="15" cy="15" r="14.4" fill="none" stroke="rgba(243,230,190,0.22)" strokeWidth="1" />}
        </svg>
      ) : null}
      <div className="sky-clouds" style={{ opacity: scene.clouds, ...windStyle }}>
        {height > 130 ? <span className="cloud c1" style={{ background: c1, top: Math.min(98, height - 70) }} /> : null}
        <span className="cloud c2" style={{ background: c2, top: low ? 92 : Math.min(56, height - 40) }} />
        {WEATHER_CLOUDS.slice(0, extraClouds).map(([x, y, cw, d], i) => (
          <span key={i} className="cloud wx" style={{ left: `${x}%`, top: Math.min(y, height - 50), width: cw, background: cloudColor, animationDuration: `${(d * (1 - w.wind * 0.7)).toFixed(1)}s` }} />
        ))}
      </div>
      {w.fog > 0 ? (
        <div className="sky-fog" style={{ opacity: w.fog * (dark ? 0.25 : 0.8) }}>
          {[0.22, 0.45, 0.68].map((t, i) => <span key={i} style={{ top: `${t * 100}%`, animationDelay: `${-i * 7}s` }} />)}
        </div>
      ) : null}
      {w.rain > 0 || w.snow > 0 ? <div className={`sky-rain${w.snow > 0 ? ' snow' : ''}`} style={{ opacity: Math.max(w.rain, w.snow) * 0.75, ...windStyle }}><i className="rain-far" /><i className="rain-near" /></div> : null}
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
/**
 * v0.50 — Barcelona in soft colour, seen from the balcony (Ciudad): plaster walls under tiled roofs, the hills,
 * Casa Batlló, the Arc de Triomf, the Sagrada Família and the Torre Glòries. `night` (0–1) takes the colours into the dark and `haze`
 * greys them on cloudy days; after dark the same windows light up, once.
 */
const HOUSES: [number, number, number, number][] = [
  [0, 26, 28, 0], [26, 22, 39, 1], [48, 28, 32, 2], [76, 20, 44, 3], [96, 20, 35, 4],
  [149, 18, 36, 5],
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
function CasaBatllo({ c, lit }: Landmark) {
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

/**
 * The landmarks, all drawn with the same care as Casa Batlló: a body, its shadow side, its openings and what makes
 * each one itself. `c` takes every colour into the night, `lit` turns its lamps on.
 */
interface Landmark { c: (day: string) => string; lit: boolean }
const LAMP = '#F6D28A'

/** The Arc de Triomf, 26 wide: red brick, the pale frieze, the arch with its ring and the four crowned finials. */
function ArcTriomf({ c, lit }: Landmark) {
  const stone = c('#F0DFC6')
  return (
    <g className="arc-triomf" transform="translate(172 0)">
      <path className="sky-arc" d="M1 70V44H25V70H18.5V56A5.5 5.5 0 0 0 7.5 56V70Z" fill={c('#CF8F76')} />
      <path d="M21.5 44H25V70H21.5ZM4.5 44H5.8V70H4.5Z" fill={c('#B97A66')} />
      {lit ? <path className="sky-window sky-arc-glow" d="M7.5 70V56A5.5 5.5 0 0 1 18.5 56V70Z" fill={LAMP} style={{ animationDelay: '1.2s' }} /> : null}
      <path d="M7 70V56A6 6 0 0 1 19 56V70" fill="none" stroke={stone} strokeWidth="1.1" />
      {/* The frieze with its figures, and the cornice. */}
      <path d="M1 45.5H25V49H1Z" fill={stone} />
      <path d="M3 48.6V46.6M5.5 48.6V46.2M8 48.6V46.6M10.5 48.6V46.2M13 48.6V46M15.5 48.6V46.2M18 48.6V46.6M20.5 48.6V46.2M23 48.6V46.6" stroke={c('#C99683')} strokeWidth=".9" />
      <path d="M0 43H26V45H0Z" fill={stone} />
      <path d="M1 41.6H25V43H1Z" fill={c('#B97A66')} />
      {[2.5, 8.5, 17.5, 23.5].map((x) => <g key={x}><path d={`M${x - 1.5} 42V36.5H${x + 1.5}V42Z`} fill={c('#CF8F76')} /><path d={`M${x - 1.9} 36.8Q${x - 1.5} 33.5 ${x} 32.5Q${x + 1.5} 33.5 ${x + 1.9} 36.8Z`} fill={stone} /></g>)}
      <path d="M1 59H6.5M19.5 59H25M1 67.8H6.5M19.5 67.8H25" stroke={stone} strokeWidth="1" />
    </g>
  )
}

/** The bell towers of the Nativity façade, [centre, top, half width]: the inner pair is taller. */
const BELLS: [number, number, number][] = [[6, 21, 3.4], [14, 13, 3.7], [30, 13, 3.7], [38, 21, 3.4]]
/** The Sagrada Família, 44 wide: the tower of Jesus with its cross, four bell towers with their slits and mosaic tips, three porches. */
function SagradaFamilia({ c, lit }: Landmark) {
  const stone = c('#D8B88F'), shade = c('#B8946E'), pale = c('#F1E2C6')
  const slit = lit ? LAMP : c('#8E7358')
  return (
    <g className="sagrada-familia" transform="translate(206 0)">
      {/* Behind: the tower of Jesus, finished with its cross. */}
      <path d="M15.5 60V24Q17.5 4 20.5-5H23.5Q26.5 4 28.5 24V60Z" fill={c('#CDAE8A')} />
      <path d="M23.2-5H23.5Q26.5 4 28.5 24V60H25.5V24Q25 6 23.2-5Z" fill={shade} />
      <path d="M18.8 8V14M21.8 2V9M18 19V27M21.8 14V23" stroke={lit ? LAMP : c('#EBD9BC')} strokeWidth="1" strokeLinecap="round" />
      <path d="M20-5H24L23-8H21Z" fill={pale} />
      <path d="M22-7.5V-15M19.2-12H24.8" stroke={lit ? '#FFF1C9' : c('#C39A62')} strokeWidth="1.7" strokeLinecap="round" />
      {/* The nave between the towers. */}
      <path d="M1 70V52Q11 46 22 40Q33 46 43 52V70Z" fill={stone} />
      {BELLS.map(([x, y, w]) => (
        <g key={x}>
          <path d={`M${x - w} 70V${y + 24}Q${x - w + 0.4} ${y + 9} ${x - 1.1} ${y}H${x + 1.1}Q${x + w - 0.4} ${y + 9} ${x + w} ${y + 24}V70Z`} fill={stone} />
          <path d={`M${x + 0.6} ${y}H${x + 1.1}Q${x + w - 0.4} ${y + 9} ${x + w} ${y + 24}V58H${x + w - 1.6}V${y + 24}Q${x + w - 1.8} ${y + 9} ${x + 0.6} ${y}Z`} fill={shade} />
          <path d={[9, 14, 19, 24, 29].map((d) => `M${x - 1.3} ${y + d}v2.6M${x + 0.7} ${y + d}v2.6`).join('')} stroke={slit} strokeWidth=".9" strokeLinecap="round" />
          {/* The mosaic tip: a red bud, a gold ring and the white crown. */}
          <path d={`M${x - 1.1} ${y + 0.5}L${x - 0.7} ${y - 4}H${x + 0.7}L${x + 1.1} ${y + 0.5}Z`} fill={c('#C9785F')} />
          <path d={`M${x - 1.3} ${y - 0.2}H${x + 1.3}`} stroke={c('#E3B65C')} strokeWidth="1" />
          <circle cx={x} cy={y - 5} r="1.5" fill={pale} />
        </g>
      ))}
      {/* The cypress over the middle porch, and the three porches. */}
      <path d="M22 37Q24.6 43 23.8 49H20.2Q19.4 43 22 37Z" fill={c('#8FB09A')} />
      <path d="M1.5 70V61L8 52L14.5 61V70ZM29.5 70V61L36 52L42.5 61V70Z" fill={pale} />
      <path d="M13 70V59L22 47L31 59V70Z" fill={pale} />
      <path d="M4.7 70V64.5Q4.9 60 8 58Q11.1 60 11.3 64.5V70ZM32.7 70V64.5Q32.9 60 36 58Q39.1 60 39.3 64.5V70ZM16.8 70V62.5Q17 57 22 54.5Q27 57 27.2 62.5V70Z" fill={lit ? LAMP : shade} />
      <path d="M22 55V70" stroke={pale} strokeWidth="1.1" />
    </g>
  )
}

/** The Torre Glòries' skin, [x, y, tone, lamp]: small panes, warm at the foot and blue towards the dome. */
const PANES = (() => {
  const rnd = seeded(23)
  const out: [number, number, number, boolean][] = []
  for (let row = 0; row < 18; row++) {
    const y = 66 - row * 3.6
    const edge = y < 12 ? 2.4 * ((12 - y) / 6) : 0
    for (let col = 0; col < 7; col++) {
      const x = 1.7 + col * 3.1
      if (x < 1.2 + edge || x + 2.2 > 22.8 - edge) continue
      const warm = rnd() < 0.95 - row * 0.085
      out.push([x, y, warm ? (rnd() < 0.5 ? 0 : 1) : rnd() < 0.45 ? 2 : rnd() < 0.6 ? 3 : 4, rnd() < 0.3])
    }
  }
  return out
})()
const TONES = ['#CF8E8A', '#DDAFA0', '#6C97B8', '#A7C8DA', '#97A6C6']
const paneD = (list: typeof PANES) => list.map(([x, y]) => `M${x.toFixed(1)} ${y.toFixed(1)}h2.2v2.2h-2.2z`).join('')
const PANE_PATHS = TONES.map((_, i) => paneD(PANES.filter((p) => p[2] === i)))
const PANE_LAMPS = [paneD(PANES.filter((p) => p[3] && p[2] < 2)), paneD(PANES.filter((p) => p[3] && p[2] >= 2))]
/** The Torre Glòries (Agbar), 24 wide: the rounded tower, its coloured panes and the glass dome with its ribs. */
function TorreGlories({ c, lit }: Landmark) {
  return (
    <g className="torre-glories" transform="translate(260 0)">
      <path d="M0 70V12Q0-14 12-18Q24-14 24 12V70Z" fill={c('#88AAC3')} />
      {PANE_PATHS.map((d, i) => <path key={i} d={d} fill={c(TONES[i])} />)}
      <path d="M2.6 1Q5-13.5 12-16.6Q19-13.5 21.4 1Q12 4.4 2.6 1Z" fill={c('#BFD8E4')} />
      <path d="M12-16.6V2.6M12-16.6Q7-10 6.9 2M12-16.6Q17-10 17.1 2M4-5Q12-2.2 20-5M6.6-11Q12-9 17.4-11" fill="none" stroke={c('#7FA3BC')} strokeWidth=".7" />
      {lit ? (
        <>
          <path className="sky-window" d={PANE_LAMPS[0]} fill="#E39A94" style={{ animationDelay: '1s' }} />
          <path className="sky-window" d={PANE_LAMPS[1]} fill="#8FC0E6" style={{ animationDelay: '1.8s' }} />
        </>
      ) : null}
      <path d="M19 70V14Q19-9 13.5-17.4Q24-13 24 12V70Z" fill={c('#4F7390')} opacity=".22" />
      <path d="M8.5 70V65.5Q12 63.5 15.5 65.5V70Z" fill={c('#5F7F98')} />
    </g>
  )
}

export function ColourSkyline({ look, night, haze, windows }: { look: SkyScene['look']; night: number; haze: number; windows: boolean }) {
  const dark = mix(look.sky[0], '#000000', 0.2)
  const c = (day: string) => mix(mix(day, look.sky[3], haze * 0.45), dark, night * 0.94)
  return (
    <svg className="sky-skyline in-colour" viewBox="0 0 390 70" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d="M0 70V44Q40 22 92 34Q134 43 162 45Q190 49 206 70Z" fill={mix(c('#A3C2B1'), look.sky[2], night * 0.25)} />
      <path d="M210 70Q300 4 390 24V70Z" fill={mix(c('#B3CDBB'), look.sky[2], night * 0.25)} />
      {HOUSES.map(([x, w, h, i]) => (
        <g key={x}><rect x={x} y={70 - h} width={w} height={h} fill={c(WALLS[i % WALLS.length])} /><rect x={x} y={70 - h} width={w} height="2.4" fill={c('#C99683')} /></g>
      ))}
      {night < 0.6 ? <path d={HOUSE_PANES} fill="#6F8398" opacity={0.4 * (1 - night / 0.6)} /> : null}
      <CasaBatllo c={c} lit={night > 0.6} />
      <ArcTriomf c={c} lit={night > 0.6} />
      <SagradaFamilia c={c} lit={night > 0.6} />
      <TorreGlories c={c} lit={night > 0.6} />
      {windows ? LIT.map(([x, y, d]) => <rect key={`${x}-${y}`} className="sky-window" x={x} y={y} width="2.4" height="3.4" fill="#F6D28A" style={{ animationDelay: `${0.6 + d * 4}s` }} />) : null}
    </svg>
  )
}

/* ---------- v0.67: Edinburgh from the balcony, as seen from Princes Street (v0.67.1: at the Sagrada Família's level of detail). ---------- */

/** Old Town lands and New Town houses, [x, width, height, wall]: tall and narrow, in grey sandstone. */
const EDI_HOUSES: [number, number, number, number][] = [[20, 12, 20, 2], [32, 10, 24, 0], [42, 13, 18, 3], [274, 11, 32, 0], [285, 10, 30, 1], [295, 9, 27, 2], [317, 11, 28, 1], [328, 10, 24, 3], [338, 9, 20, 0]]
const EDI_WALLS = ['#B9B0A1', '#A79F92', '#C3BAA9', '#9D9688']
/** Windows that light up after dark in the houses and Ramsay Garden. */
const EDI_LIT: [number, number, number][] = [[24, 56, 0.4], [35, 52, 0.75], [244, 48.5, 0.15], [247.5, 53, 0.55], [277, 44, 0.1], [281, 50, 0.5], [288, 45, 0.3], [291, 53, 0.8], [298, 49, 0.2], [320, 47, 0.6], [324, 54, 0.4], [331, 51, 0.9], [341, 56, 0.35]]
/** The trees of Princes Street Gardens at the rock's foot, [x, y, r, tone]. */
const EDI_TREES: [number, number, number, number][] = [
  // The back row, higher and darker, then the front row: different sizes and gaps, like a real treeline.
  [66, 62.5, 4, 2], [86, 61.5, 4.6, 2], [101, 63, 3.6, 2], [123, 62, 4.2, 2], [149, 62.6, 3.8, 2], [171, 61.8, 4.4, 2], [198, 62.4, 4, 2], [222, 61.6, 4.6, 2], [243, 62.8, 3.8, 2],
  [60, 66.5, 4.6, 0], [71, 65.2, 5.8, 1], [80.5, 67, 4.2, 0], [93, 65.6, 6.2, 1], [106, 67, 3.8, 0], [114, 65.8, 5, 1], [131, 66.4, 5.6, 0], [139.5, 67.4, 3.6, 1],
  [152, 65.4, 6, 1], [164, 67, 4.4, 0], [176, 65.8, 5.4, 1], [185.5, 67.2, 3.8, 0], [196, 65.2, 6.2, 1], [210, 66.6, 4.8, 0], [219, 65.6, 5.2, 1], [233, 66.8, 4.4, 0], [244, 65.4, 5.6, 1], [256, 67.2, 4, 0],
]

/**
 * Edinburgh Castle on Castle Rock, x 64–258: the basalt crag and its cliffs, the curtain wall with its battlements,
 * the New Barracks, the War Memorial and the Great Hall under slate, the Royal Palace with its tower, corner turrets,
 * clock and flag, the round Half Moon Battery with its gun ports, the Argyle Tower and the Gatehouse on the Esplanade.
 */
function EdinburghCastle({ c, lit }: Landmark) {
  // After dark the castle is floodlit, as it is every night: its walls keep a warm, soft light over the dark rock.
  const stone = lit ? '#A08A6A' : c('#BDB3A2'), shade = lit ? '#7F6C52' : c('#9F9586'), pale = lit ? '#AD9673' : c('#C9BEAB')
  const slate = lit ? '#4F4741' : c('#6F6C6E'), palace = lit ? '#B19A74' : c('#C8B99E')
  const win = lit ? LAMP : c('#6E665C'), dark = c('#5D5A55')
  const rock = c('#7F8476'), cliff = c('#6B7065'), ledge = c('#8E9A84')
  return (
    <g className="edinburgh-castle">
      {/* Castle Rock: steep cliffs to the north and west, the gentler ridge down to the Esplanade on the east. */}
      <path d="M58 70L66 61Q74 55 83 53L91 47L97 42.5L104 40.5H213L221 43.5L229 46.5H246L253 50L259 57L266 70Z" fill={rock} />
      <path d="M97 42.5L91 47L83 53Q74 55 66 61L70 70H84L88 60L95 52Z" fill={cliff} />
      <path d="M213 40.5L221 43.5L222 52L216 60L209 52Z" fill={cliff} />
      <path d="M101 44L97 55M108 43.5L105.5 57M118 43L116.5 51M131 43L130 49M188 43L190 52M199 43L201.5 55M207 43L210 57" stroke={cliff} strokeWidth=".9" strokeLinecap="round" />
      <path d="M72 63Q82 57 93 59L89 66ZM140 47Q156 44 172 47.5L164 51Q151 49 140 47ZM226 50Q236 48 246 50.5L240 55Z" fill={ledge} />
      {/* The trees of Princes Street Gardens. */}
      {EDI_TREES.map(([x, y, r, t]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={c(['#6F8A6A', '#7E9A78', '#647D60'][t])} />)}

      {/* The New Barracks, plain and long, with its rows of windows. */}
      <path d="M100 39V30.5H130V39Z" fill={pale} />
      <path d="M99.5 30.5H130.5V29.2H99.5Z" fill={shade} />
      {[102, 105.4, 108.8, 112.2, 115.6, 119, 122.4, 125.8].map((x) => <path key={x} d={`M${x} 32.2h1.3v1.7h-1.3zM${x} 35.4h1.3v1.7h-1.3z`} fill={win} />)}
      {/* The Scottish National War Memorial: tall windows, its roof and the small lantern on the ridge. */}
      <path d="M132 39V27H150V39Z" fill={stone} />
      <path d="M131 27.2L141 21L151 27.2Z" fill={slate} />
      <path d="M140.2 21.6V18.2H141.8V21.6ZM139.8 18.4L141 16.4L142.2 18.4Z" fill={pale} />
      {[134.6, 138.6, 142.6, 146.6].map((x) => <path key={x} d={`M${x} 36V30.6Q${x + 0.7} 29.4 ${x + 1.4} 30.6V36Z`} fill={win} />)}
      {/* The Great Hall's steep roof, with its three windows. */}
      <path d="M151 39V28.5H166V39Z" fill={pale} />
      <path d="M150.4 28.7L158.5 22.8L166.6 28.7Z" fill={slate} />
      {[154, 158, 162].map((x) => <path key={x} d={`M${x} 34V31.2Q${x + 0.6} 30.2 ${x + 1.2} 31.2V34Z`} fill={win} />)}
      {/* The Royal Palace, and its tower with the clock, two corner turrets and the flag. */}
      <path d="M166 39V24H190V39Z" fill={palace} />
      <path d="M166 24H190V22.8H166Z" fill={shade} />
      {[168.2, 171.6, 186.2].map((x) => <path key={x} d={`M${x} 27.2h1.5v2.2h-1.5zM${x} 32h1.5v2.2h-1.5z`} fill={win} />)}
      <path d="M176 24V12.6H186V24Z" fill={palace} />
      <path d="M183.6 12.6H186V24H183.6Z" fill={shade} />
      {[176, 178.6, 181.2, 183.8].map((x) => <rect key={x} x={x} y="11.2" width="1.6" height="1.6" fill={palace} />)}
      {[175.4, 186.6].map((x) => <g key={x}><path d={`M${x - 1.1} 17.5V12.8H${x + 1.1}V17.5Q${x} 18.6 ${x - 1.1} 17.5Z`} fill={pale} /><path d={`M${x - 1.4} 12.9L${x} 9.2L${x + 1.4} 12.9Z`} fill={slate} /></g>)}
      <circle cx="181" cy="16.4" r="1.7" fill={lit ? '#FFF1C9' : c('#EDE6D8')} />
      <path d="M181 16.4V15.2M181 16.4H181.9" stroke={dark} strokeWidth=".4" strokeLinecap="round" />
      <path d="M181.2 21.6v-1.8h1.1v1.8z" fill={win} />
      <path d="M181 11.2V1.6" stroke={dark} strokeWidth=".6" />
      {/* The Union flag, as the castle flies it. */}
      <path d="M181.3 1.8H188.3V5.8H181.3Z" fill={c('#2D4A8A')} />
      <path d="M181.3 1.8L188.3 5.8M188.3 1.8L181.3 5.8" stroke={c('#F2EEE6')} strokeWidth=".7" />
      <path d="M184.8 1.8V5.8M181.3 3.8H188.3" stroke={c('#F2EEE6')} strokeWidth="1.2" />
      <path d="M184.8 1.8V5.8M181.3 3.8H188.3" stroke={c('#C2453F')} strokeWidth=".6" />

      {/* The curtain wall along the rock's edge, with its battlements. */}
      <path d="M96 42V37.4H214V42Z" fill={stone} />
      {Array.from({ length: 30 }, (_, i) => <rect key={i} x={96.4 + i * 4} y="35.8" width="2.2" height="1.7" fill={stone} />)}
      <path d="M96 40.8H214" stroke={shade} strokeWidth=".8" />
      {/* The Half Moon Battery: a great round bastion facing the town, its gun ports along the top. */}
      <path d="M187 43V28.6Q200.5 25.6 214.5 28.6L216.5 44Z" fill={stone} />
      <path d="M207 26.9Q211.2 27.4 214.5 28.6L216.5 44H209.5Z" fill={shade} />
      <path d="M187 28.6Q200.5 25.6 214.5 28.6" fill="none" stroke={pale} strokeWidth="1.1" />
      <path d="M187.2 35.6Q200.5 33.2 215.4 35.6" fill="none" stroke={shade} strokeWidth=".7" />
      {[190.5, 195.5, 200.5, 205.5, 210.5].map((x) => <rect key={x} x={x} y="30.2" width="1.8" height="1.6" fill={dark} />)}
      {/* The Argyle Tower over the Portcullis Gate, and the Gatehouse on the Esplanade with its two turrets. */}
      <path d="M214 46V33.4H222.4V46Z" fill={pale} />
      <path d="M213.4 33.6L218.2 28.4L223 33.6Z" fill={slate} />
      <path d="M217.4 38.4v-2.2h1.4v2.2z" fill={win} />
      <path d="M224 48V39.6H238V48Z" fill={stone} />
      {[224, 235.4].map((x) => <g key={x}><path d={`M${x} 48V36.2H${x + 2.6}V48Z`} fill={pale} /><path d={`M${x - 0.3} 36.4L${x + 1.3} 33.6L${x + 2.9} 36.4Z`} fill={slate} /></g>)}
      {[227.4, 230.2, 233].map((x) => <rect key={x} x={x} y="38.4" width="1.6" height="1.4" fill={stone} />)}
      <path d="M228.6 48V44.2Q231 41.6 233.4 44.2V48Z" fill={dark} />
    </g>
  )
}

/** Ramsay Garden, below the Esplanade: white harled walls, red sandstone, a gable and a round turret. */
function RamsayGarden({ c, lit }: Landmark) {
  const harl = c('#E6DCCB'), red = c('#B0644E')
  return (
    <g className="ramsay-garden">
      <path d="M240 58V45.4H251V58Z" fill={harl} />
      <path d="M239.4 45.6L245.5 40L251.6 45.6Z" fill={red} />
      <path d="M242.6 45.4L245.5 42.6L248.4 45.4M245.5 42.6V45.4" fill="none" stroke={c('#8D6A55')} strokeWidth=".5" />
      <path d="M251 58V41.5H256V58Z" fill={harl} />
      <path d="M250.6 41.7L253.5 36.4L256.4 41.7Z" fill={red} />
      <path d="M240 50.4H256" stroke={red} strokeWidth=".7" />
      <path d="M252.8 46.6v-1.8h1.3v1.8z" fill={lit ? LAMP : c('#7A6E62')} />
    </g>
  )
}

/** The Hub, once the Tolbooth Kirk: Edinburgh's tallest spire, with pinnacles round its foot. */
function TheHub({ c, lit }: Landmark) {
  const stone = c('#8E867A'), shade = c('#776F64')
  return (
    <g className="the-hub">
      <path d="M262 70V34H272V70Z" fill={stone} />
      <path d="M269.4 34H272V70H269.4Z" fill={shade} />
      <path d="M264.6 44V39.4Q265.4 38 266.2 39.4V44ZM267.8 44V39.4Q268.6 38 269.4 39.4V44Z" fill={lit ? LAMP : c('#5F584F')} />
      {[262.6, 267, 271.4].map((x) => <path key={x} d={`M${x - 0.8} 34.2L${x} 29.6L${x + 0.8} 34.2Z`} fill={stone} />)}
      <path d="M263.8 34L267 5.5L270.2 34Z" fill={stone} />
      <path d="M267 5.5L270.2 34H267.6Z" fill={shade} />
      <path d="M265.3 24H268.7M265.9 17H268.1" stroke={shade} strokeWidth=".6" />
    </g>
  )
}

/** St Giles' crown spire: the square tower, eight ribs meeting in a crown, pinnacles and the small spire on top. */
function StGiles({ c, lit }: Landmark) {
  const stone = c('#A39A8C'), shade = c('#8C8477')
  return (
    <g className="st-giles">
      <path d="M305 70V30H315V70Z" fill={stone} />
      <path d="M312.6 30H315V70H312.6Z" fill={shade} />
      <path d="M307.4 39V34.8Q308.1 33.6 308.8 34.8V39ZM311.2 39V34.8Q311.9 33.6 312.6 34.8V39Z" fill={lit ? LAMP : c('#655D52')} />
      <path d="M304.6 30H315.4V28.8H304.6Z" fill={shade} />
      {/* The crown: the outer ribs, the inner ribs, and the pinnacles along them. */}
      <path d="M305.4 29Q305.6 21.6 310 19.4Q314.4 21.6 314.6 29" fill="none" stroke={stone} strokeWidth="1.1" />
      <path d="M308 29Q308.2 23.4 310 19.4Q311.8 23.4 312 29" fill="none" stroke={stone} strokeWidth=".8" />
      {[305.4, 314.6].map((x) => <path key={x} d={`M${x - 0.6} 29L${x} 24.6L${x + 0.6} 29Z`} fill={stone} />)}
      <path d="M306.3 24.4V22.6M313.7 24.4V22.6M308.4 22.4V21M311.6 22.4V21" stroke={stone} strokeWidth=".6" strokeLinecap="round" />
      <path d="M309.3 19.8L310 12.4L310.7 19.8Z" fill={stone} />
      <path d="M310 12.6V10.6M309.3 11.2H310.7" stroke={shade} strokeWidth=".45" />
    </g>
  )
}

export function EdinburghSkyline({ look, night, haze, windows }: { look: SkyScene['look']; night: number; haze: number; windows: boolean }) {
  const dark = mix(look.sky[0], '#000000', 0.2)
  const c = (day: string) => mix(mix(day, look.sky[3], haze * 0.45), dark, night * 0.94)
  const lit = night > 0.6
  const far = (day: string) => mix(c(day), look.sky[2], night * 0.25)
  return (
    <svg className="sky-skyline in-colour" viewBox="0 0 390 70" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {/* Arthur's Seat, the sleeping lion, with the Salisbury Crags' cliff band in front. */}
      <path d="M328 70Q338 60 347 52L356 46Q362 40 367 34L371.5 27Q376.5 25.4 380 29.5Q385.5 35.5 390 38V70Z" fill={far('#9FB39C')} />
      <path d="M367 34L371.5 27Q376.5 25.4 380 29.5L376 31Q372 30 367 34Z" fill={far('#8E9F8B')} />
      <path d="M326 70V61L335 54H357L361 58.5L354 70Z" fill={far('#93A48D')} />
      <path d="M335 54H357L358.6 56.4H336.2Z" fill={far('#B9AE98')} />
      {/* Calton Hill's low slope behind the New Town, on the left. */}
      <path d="M0 70V54Q30 44 70 52Q90 56 104 70Z" fill={far('#A3BBA6')} />
      {EDI_HOUSES.map(([x, w, h, i]) => (
        <g key={x}>
          <rect x={x} y={70 - h} width={w} height={h} fill={c(EDI_WALLS[i % EDI_WALLS.length])} />
          <path d={`M${x - 0.5} ${70 - h}L${x + w / 2} ${66 - h}L${x + w + 0.5} ${70 - h}Z`} fill={c('#6F6459')} />
          <rect x={x + w - 3} y={67.6 - h - 2.4} width="1.6" height="3" fill={c('#8A8073')} />
        </g>
      ))}
      <RamsayGarden c={c} lit={lit} />
      <TheHub c={c} lit={lit} />
      <StGiles c={c} lit={lit} />
      <EdinburghCastle c={c} lit={lit} />
      {windows ? EDI_LIT.map(([x, y, d]) => <rect key={`${x}-${y}`} className="sky-window" x={x} y={y} width="2.2" height="3.2" fill={LAMP} style={{ animationDelay: `${0.6 + d * 4}s` }} />) : null}
    </svg>
  )
}

/**
 * v0.23: `bar` = the page's title (and Back) shown in a slim bar at the top once the strip has scrolled away
 * (scroll-driven CSS, recent Chrome; elsewhere there is simply no bar). The strip's clouds drift slower than the page.
 */
export function SkyStrip({ height, children, className = '', balcony, windowsOn = false, at, bar }: { height: number; /** This moment's sky instead of now's (Hecho por hoy's dusk). */ at?: Date; children?: ReactNode; className?: string; /** v0.5/v0.54: seen from the balcony — the open sea (Tú) or the city in colour (Ciudad). */ balcony?: 'sea' | 'city'; windowsOn?: boolean; bar?: { title: string; onBack?: () => void; backLabel?: string } }) {
  const clock = useNow()
  const now = at ?? clock
  const { settings } = useApp()
  const city = balcony === 'city'
  const horizon = height - (city ? CITY_SEA_H : balcony ? SEA_H : 18)
  const scene = useSkyScene(horizon, now)
  const ink = skyText(scene, horizon)
  const night = nightOf(scene.look)
  // The strip is short, so its second line sits low over clouds or rain: it uses the full-strength colour.
  const style = { '--strip-ink': ink.heroInk, '--strip-sub': ink.heroInk, '--strip-h': `${height}px` } as CSSProperties
  const cat = balcony === 'sea' && !scene.sun && scene.lightText && scene.weather.rain < 0.1 && catTonight(now)
  return (
    <div className={`sky-strip${ink.light ? ' on-dark' : ''}${balcony ? ' with-balcony' : ''} ${className}`} style={style}>
      <div className="sky-strip-sky" aria-hidden="true">
        <SkyLayers scene={scene} height={balcony ? horizon + 20 : height} low={city} />
        {/* A soft veil behind the lines lower in the strip, where clouds, rain or dusk can lighten the sky. */}
        <div className="sky-strip-veil" />
        {balcony ? (
          <>
            <div className="balcony-sea" style={{ top: horizon, background: balconySea(scene).sea }} />
            {city && kitFor(settings.city)?.skyline === 'barcelona' ? <ColourSkyline look={scene.look} night={night} haze={Math.max(scene.weather.cover, scene.weather.fog)} windows={ink.light || windowsOn} /> : null}
            {city && kitFor(settings.city)?.skyline === 'edinburgh' ? <EdinburghSkyline look={scene.look} night={night} haze={Math.max(scene.weather.cover, scene.weather.fog)} windows={ink.light || windowsOn} /> : null}
            <Waves top={horizon} scene={scene} balcony />
            <div className="balcony-place" style={{ bottom: 0 }}>
              <Balcony night={night} plant={plantFor(now)} garland={ink.light && festaAt(now, settings.city) === 'nadal'} cat={cat} boat={!city && !cat} />
            </div>
          </>
        ) : (
          <div className="sky-strip-waves"><Waves top={0} scene={scene} /></div>
        )}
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
