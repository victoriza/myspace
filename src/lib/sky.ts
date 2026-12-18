import { skyHour } from './sun'
import { CLEAR, moonPhase, type WeatherLayers } from './weather'
/**
 * The home sky: colours, sun/moon and stars for any time of day.
 * Four looks (dawn, day, sunset, night) blend smoothly by the hour, so 19:30 and 20:30 look different.
 */
export interface SkyLook {
  sky: [string, string, string, string] // top → horizon
  sea: string // just under the horizon
  ground: string // page colour further down
  wave1: string
  wave2: string
  card: string
}

const NIGHT: SkyLook = { sky: ['#0C1129', '#141C3D', '#1E2952', '#26345F'], sea: '#1A2347', ground: '#131A35', wave1: '#1F2A55', wave2: '#25315F', card: '#FBFAFD' }
const DAWN: SkyLook = { sky: ['#E9B9B6', '#F3CDBE', '#FBE3CC', '#FDEFD9'], sea: '#EBD3C8', ground: '#F7EFE7', wave1: '#EAC9BE', wave2: '#F1DACF', card: '#FFFFFF' }
const DAY: SkyLook = { sky: ['#8FC0E6', '#B9D9EF', '#E2EEF3', '#F4F2EA'], sea: '#DCE8EC', ground: '#F5F3EC', wave1: '#C9DDE6', wave2: '#DCE9EE', card: '#FFFFFF' }
const SUNSET: SkyLook = { sky: ['#3F4380', '#8A5E8A', '#E08A6E', '#F8C37A'], sea: '#4A4F80', ground: '#EFE6E8', wave1: '#4E5385', wave2: '#5D5F8C', card: '#FFFDFC' }

/** Hour → look; between two key hours the colours blend. */
const KEYS: [number, SkyLook][] = [
  [0, NIGHT], [5.5, NIGHT], [7.5, DAWN], [10, DAY], [17, DAY], [19.5, SUNSET], [21.5, NIGHT], [24, NIGHT],
]

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const toHex = (c: number[]) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
export function mix(a: string, b: string, t: number): string {
  const [x, y] = [hex(a), hex(b)]
  return toHex(x.map((v, i) => v + (y[i] - v) * t))
}
/** Relative luminance (0 dark … 1 light). */
export function luminance(c: string): number {
  const [r, g, b] = hex(c).map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const smooth = (t: number) => t * t * (3 - 2 * t)

/**
 * v0.16.1 — golden hour and blue hour: warm amber before sunset, deep blue after it. They tint only the sky
 * (not the page colour), so the evening theme still starts at the same moment.
 */
const GOLDEN_SKY = ['#F0A866', '#F6C27E', '#FADDA8', '#FCEDD3']
const BLUE_SKY = ['#18204F', '#2D3C7C', '#6A6AA6', '#C9939C']
/** A soft bump: 1 at `centre`, 0 at ±`half` hours. */
const bump = (h: number, centre: number, half: number) => {
  const x = 1 - Math.abs(h - centre) / half
  return x <= 0 ? 0 : smooth(x)
}
export const goldenAt = (hour: number) => 0.7 * bump(hour, 18.3, 1)
export const blueAt = (hour: number) => 0.65 * bump(hour, 20.85, 0.75)

export function lookAt(hour: number): SkyLook {
  const base = baseLookAt(hour)
  const h = ((hour % 24) + 24) % 24
  const g = goldenAt(h)
  const b = blueAt(h)
  if (!g && !b) return base
  const sky = base.sky.map((c, i) => mix(mix(c, GOLDEN_SKY[i], g), BLUE_SKY[i], b)) as SkyLook['sky']
  return { ...base, sky }
}

function baseLookAt(hour: number): SkyLook {
  const h = ((hour % 24) + 24) % 24
  let i = 0
  while (i < KEYS.length - 2 && h >= KEYS[i + 1][0]) i++
  const [h0, a] = KEYS[i]
  const [h1, b] = KEYS[i + 1]
  const t = smooth(h1 === h0 ? 0 : Math.min(1, Math.max(0, (h - h0) / (h1 - h0))))
  const m = (x: string, y: string) => mix(x, y, t)
  return {
    sky: [m(a.sky[0], b.sky[0]), m(a.sky[1], b.sky[1]), m(a.sky[2], b.sky[2]), m(a.sky[3], b.sky[3])],
    sea: m(a.sea, b.sea),
    ground: m(a.ground, b.ground),
    wave1: m(a.wave1, b.wave1),
    wave2: m(a.wave2, b.wave2),
    card: m(a.card, b.card),
  }
}

export interface SkyScene {
  /** The sky with the weather on it (text colours are picked against this one). */
  look: SkyLook
  /** The same hour's sky without weather (drawn underneath; the weather fades in over it). */
  clearLook: SkyLook
  /** Weather layers, 0…1 each (all zero without a city or without an answer). */
  weather: WeatherLayers
  /** 0 new → 0.5 full → 1 new. */
  moonPhase: number
  /** Text on the sky should be light (sunset, night). */
  lightText: boolean
  /** The page under the horizon is dark (night). */
  darkGround: boolean
  /** Sun position in a 390-wide box whose horizon is at `horizon`; null when it's below the horizon. */
  sun: { x: number; y: number; r: number; color: string; diffuse: boolean } | null
  moon: boolean
  /** 0…1 */
  stars: number
  clouds: number
}

/**
 * v0.24 — seasonal light: through the year the daytime sky shifts a little, paler and cooler in winter (mid-January),
 * warmer near the horizon in summer (mid-July). Only the sky; text colours are still picked against it.
 */
export function seasonOf(date: Date): { cool: number; warm: number } {
  const start = new Date(date.getFullYear(), 0, 1).getTime()
  const day = (date.getTime() - start) / 86400000
  const c = Math.cos((2 * Math.PI * (day - 15)) / 365.25) // 1 mid-January, -1 mid-July
  return { cool: Math.max(0, c), warm: Math.max(0, -c) }
}
const WINTER_SKY = ['#9DB6CF', '#C2D3E2', '#DDE6EC', '#EEF0EE']
const SUMMER_SKY = ['#7DB8E8', '#AED6F0', '#F0E6C8', '#FBE7BE']
export function seasonLook(look: SkyLook, date: Date): SkyLook {
  const { cool, warm } = seasonOf(date)
  // Only where the sky is light (day): night and dusk keep their colours.
  const dayness = Math.min(1, Math.max(0, (luminance(look.sky[1]) - 0.3) / 0.3))
  if (!dayness) return look
  const sky = look.sky.map((c, i) => mix(mix(c, WINTER_SKY[i], 0.35 * cool * dayness), SUMMER_SKY[i], 0.3 * warm * dayness)) as SkyLook['sky']
  return { ...look, sky }
}

const SUNRISE = 6.5
const SUNSET_H = 20.5

/** Greys and softens a sky for clouds, rain and fog (the hour's colours still show through). */
export function weatherLook(look: SkyLook, w: WeatherLayers): SkyLook {
  if (!w.cover && !w.rain && !w.fog) return look
  const night = luminance(look.sky[1]) < 0.06
  const grey = (c: string) => {
    const [r, g, b] = hex(c)
    const v = (r + g + b) / 3
    return toHex([v * 0.97, v, v * 1.05]) // a touch of blue, like real overcast
  }
  const tint = (c: string) => {
    let x = mix(c, grey(c), Math.min(0.85, w.cover * 0.8))
    if (w.rain) x = mix(x, night ? '#151B33' : '#5E6E82', w.rain * 0.35)
    if (w.fog) x = mix(x, night ? '#3A4366' : '#DCDDD9', w.fog * 0.55)
    return x
  }
  return {
    sky: [tint(look.sky[0]), tint(look.sky[1]), tint(look.sky[2]), tint(look.sky[3])],
    sea: tint(look.sea),
    ground: look.ground,
    wave1: tint(look.wave1),
    wave2: tint(look.wave2),
    card: look.card,
  }
}

/**
 * v0.34 — Aspecto "Oscura": the day sky dimmed toward the evening's blue (the hour's colours still show through) and
 * the night's ground and cards, so the Feed matches the evening theme all day. Text inks are picked against it as usual.
 */
export function dimLook(look: SkyLook): SkyLook {
  const evening = lookAt(SUNSET_H + 0.9)
  const night = lookAt(23.5)
  const dayness = Math.min(1, Math.max(0, (luminance(look.sky[1]) - 0.06) / 0.3))
  const d = (c: string, to: string) => mix(c, to, 0.72 * dayness)
  return {
    sky: look.sky.map((c, i) => d(c, evening.sky[i])) as SkyLook['sky'],
    sea: d(look.sea, evening.sea),
    wave1: d(look.wave1, evening.wave1),
    wave2: d(look.wave2, evening.wave2),
    ground: night.ground,
    card: night.card,
  }
}

export function sceneAt(date: Date, horizon: number, weather: WeatherLayers = CLEAR, dim = false): SkyScene {
  // With a city, the clock is stretched so sunrise and sunset fall where the real ones do (see sun.ts).
  const hour = skyHour(date)
  const seasonal = seasonLook(lookAt(hour), date)
  const clearLook = dim ? dimLook(seasonal) : seasonal
  const look = dim ? dimLook(weatherLook(seasonal, weather)) : weatherLook(seasonal, weather)
  const elevation = Math.sin((Math.PI * (hour - SUNRISE)) / (SUNSET_H - SUNRISE)) // 1 at midday, <0 at night
  const up = hour >= SUNRISE - 0.3 && hour <= SUNSET_H + 0.3
  const e = Math.max(0, elevation)
  const sun = up
    ? {
        x: 312,
        // Low suns sit half behind the waves, so they don't run behind the chips for long.
        y: Math.round(horizon + 8 - e * (horizon - 64)),
        r: Math.round(17 + (1 - e) * 19),
        color: mix('#F7A24C', '#F6C552', Math.min(1, e * 1.6)),
        // Behind thick clouds the sun is only a soft halo.
        diffuse: weather.cover > 0.65 || weather.fog > 0.5,
      }
    : null
  const darkness = Math.min(1, Math.max(0, (0.12 - luminance(seasonal.sky[0])) / 0.1)) // the real hour's dark, not Oscura's dim
  return {
    look,
    clearLook,
    weather,
    moonPhase: moonPhase(date),
    lightText: luminance(look.sky[1]) < 0.3,
    darkGround: luminance(look.ground) < 0.3,
    sun,
    moon: !up,
    // Clouds hide the stars.
    stars: darkness * (1 - Math.min(1, weather.cover * 1.2)),
    clouds: Math.max(Math.max(0, 1 - darkness * 1.5) * (luminance(seasonal.sky[1]) < 0.3 ? 0.5 : 0.85), weather.cover),
  }
}

/** Sky colour at a given height (for the chips bar when it sticks to the top). */
export function skyColorAt(look: SkyLook, y: number, height: number): string {
  const stops = [0, 0.4, 0.8, 1]
  const f = Math.min(1, Math.max(0, y / height))
  let i = 0
  while (i < 2 && f > stops[i + 1]) i++
  return mix(look.sky[i], look.sky[i + 1], (f - stops[i]) / (stops[i + 1] - stops[i]))
}

/** WCAG contrast ratio between two colours. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

const LIGHT_INK = '#ffffff'
const DARK_INK = '#0b1020'
function bestInk(bg: string): string {
  const light = contrast(LIGHT_INK, bg)
  const dark = contrast(DARK_INK, bg)
  if (Math.max(light, dark) >= 4.5) return light >= dark ? LIGHT_INK : DARK_INK
  // Mid-tones (a few minutes around dawn/dusk): pure black always reaches 4.5:1 where white doesn't.
  return light >= contrast('#000000', bg) ? LIGHT_INK : '#000000'
}
/** A softer second colour if it stays readable (4.5:1), else the main one. */
function softInk(ink: string, bg: string): string {
  const soft = ink === LIGHT_INK ? mix(bg, LIGHT_INK, 0.85) : ink === DARK_INK ? '#3e4859' : ink
  return contrast(soft, bg) >= 4.5 ? soft : ink
}

/**
 * Text colours for the sky and the sea, picked for contrast at this exact time
 * (checked every 15 minutes of the day in the tests).
 */
export function skyText(scene: SkyScene, horizon: number) {
  const H = horizon + 20
  const greetingBg = skyColorAt(scene.look, 100, H)
  const heroInk = bestInk(skyColorAt(scene.look, 60, H))
  const seaInk = bestInk(scene.look.sea)
  const groundInk = bestInk(scene.look.ground)
  return {
    heroInk,
    heroSub: softInk(bestInk(greetingBg), greetingBg),
    seaStrong: seaInk,
    seaInk: softInk(seaInk, scene.look.sea),
    // v0.50: the chips and the status line sit on the page, under the balcony.
    groundStrong: groundInk,
    groundInk: softInk(groundInk, scene.look.ground),
    light: heroInk === LIGHT_INK,
  }
}
