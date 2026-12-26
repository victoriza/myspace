/**
 * The real sun of your city, worked out on the phone (no network): sunrise and sunset for any day,
 * and the "sky hour" that makes the home sky and the evening theme follow them.
 *
 * The sky's colours are drawn for a fixed day (sunrise 6:30, sunset 20:30). With a city, the real clock
 * is stretched onto that day: real sunrise → 6:30, real sunset → 20:30, and the night in between.
 */

export interface City {
  id: string
  name: string
  lat: number
  lon: number
  /** v0.67: its time zone when it isn't Madrid's (the calendar file needs it). */
  tz?: string
}

/** Cities you can pick in Personalizar → Tu ciudad. Only Barcelona has local sources for now. */
export const CITIES: City[] = [
  { id: 'barcelona', name: 'Barcelona', lat: 41.3874, lon: 2.1686 },
  { id: 'madrid', name: 'Madrid', lat: 40.4168, lon: -3.7038 },
  { id: 'valencia', name: 'València', lat: 39.4699, lon: -0.3763 },
  { id: 'sevilla', name: 'Sevilla', lat: 37.3891, lon: -5.9845 },
  { id: 'bilbao', name: 'Bilbao', lat: 43.263, lon: -2.935 },
  { id: 'zaragoza', name: 'Zaragoza', lat: 41.6488, lon: -0.8891 },
  { id: 'malaga', name: 'Málaga', lat: 36.7213, lon: -4.4214 },
  { id: 'palma', name: 'Palma', lat: 39.5696, lon: 2.6502 },
  { id: 'girona', name: 'Girona', lat: 41.9794, lon: 2.8214 },
  { id: 'tarragona', name: 'Tarragona', lat: 41.1189, lon: 1.2445 },
  { id: 'lleida', name: 'Lleida', lat: 41.6176, lon: 0.62 },
  { id: 'andorra', name: 'Andorra la Vella', lat: 42.5063, lon: 1.5218 },
  { id: 'a-coruna', name: 'A Coruña', lat: 43.3623, lon: -8.4115 },
  { id: 'las-palmas', name: 'Las Palmas', lat: 28.1235, lon: -15.4363, tz: 'Atlantic/Canary' },
  { id: 'lisboa', name: 'Lisboa', lat: 38.7223, lon: -9.1393, tz: 'Europe/Lisbon' },
  { id: 'paris', name: 'Paris', lat: 48.8566, lon: 2.3522 },
  { id: 'london', name: 'London', lat: 51.5072, lon: -0.1276, tz: 'Europe/London' },
  { id: 'edinburgh', name: 'Edinburgh', lat: 55.9533, lon: -3.1883, tz: 'Europe/London' },
  { id: 'berlin', name: 'Berlin', lat: 52.52, lon: 13.405 },
  { id: 'amsterdam', name: 'Amsterdam', lat: 52.3676, lon: 4.9041 },
  { id: 'roma', name: 'Roma', lat: 41.9028, lon: 12.4964 },
  { id: 'new-york', name: 'New York', lat: 40.7128, lon: -74.006, tz: 'America/New_York' },
  { id: 'mexico', name: 'Ciudad de México', lat: 19.4326, lon: -99.1332, tz: 'America/Mexico_City' },
  { id: 'bogota', name: 'Bogotá', lat: 4.711, lon: -74.0721, tz: 'America/Bogota' },
  { id: 'buenos-aires', name: 'Buenos Aires', lat: -34.6037, lon: -58.3816, tz: 'America/Argentina/Buenos_Aires' },
  { id: 'santiago', name: 'Santiago de Chile', lat: -33.4489, lon: -70.6693, tz: 'America/Santiago' },
]

export const cityById = (id?: string): City | undefined => CITIES.find((c) => c.id === id)

const rad = Math.PI / 180

/**
 * Sunrise and sunset on `date` at (lat, lon), as hours on the phone's clock (e.g. 8.12 = 8:07).
 * NOAA's solar equations (about a minute of error). Null during polar day or night.
 */
export function sunTimes(date: Date, lat: number, lon: number): { rise: number; set: number } | null {
  const start = Date.UTC(date.getFullYear(), 0, 1)
  const noon = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12)
  const n = Math.floor((noon - start) / 86400000) + 1
  const g = ((2 * Math.PI) / 365) * (n - 1)
  const eqTime = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g))
  const decl =
    0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g)
  const cosH = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl)
  if (cosH > 1 || cosH < -1) return null
  const ha = Math.acos(cosH) / rad
  const toLocal = (utcMinutes: number) => {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) + utcMinutes * 60000)
    return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600
  }
  return { rise: toLocal(720 - 4 * (lon + ha) - eqTime), set: toLocal(720 - 4 * (lon - ha) - eqTime) }
}

/** The sky's own day: sunrise and sunset its colours are drawn for. */
export const SKY_SUNRISE = 6.5
export const SKY_SUNSET = 20.5

let place: City | null = null
/** Which city's sun the sky follows (null = the sky's own fixed day). Set from settings. */
export function setSkyPlace(city: City | null) {
  place = city
  saveNightWindow()
}
export const skyPlace = () => place

/** Map a real clock hour to the sky's hour, given the real sunrise and sunset. */
export function stretchHour(h: number, rise: number, set: number): number {
  if (h >= rise && h <= set) return SKY_SUNRISE + ((h - rise) / (set - rise)) * (SKY_SUNSET - SKY_SUNRISE)
  const realNight = 24 - (set - rise)
  const skyNight = 24 - (SKY_SUNSET - SKY_SUNRISE)
  const since = h > set ? h - set : h + 24 - set
  return (SKY_SUNSET + (since / realNight) * skyNight) % 24
}

/** Inverse of stretchHour: the real clock hour at which the sky reaches `skyH`. */
export function unstretchHour(skyH: number, rise: number, set: number): number {
  if (skyH >= SKY_SUNRISE && skyH <= SKY_SUNSET) return rise + ((skyH - SKY_SUNRISE) / (SKY_SUNSET - SKY_SUNRISE)) * (set - rise)
  const realNight = 24 - (set - rise)
  const skyNight = 24 - (SKY_SUNSET - SKY_SUNRISE)
  const since = skyH > SKY_SUNSET ? skyH - SKY_SUNSET : skyH + 24 - SKY_SUNSET
  return (set + (since / skyNight) * realNight) % 24
}

/** The hour the sky should show now: the clock, or the clock stretched to the city's real sun. */
export function skyHour(date: Date): number {
  const h = date.getHours() + date.getMinutes() / 60
  if (!place) return h
  const t = sunTimes(date, place.lat, place.lon)
  return t ? stretchHour(h, t.rise, t.set) : h
}

/** In the sky's own day the ground turns dark at ≈20:23 and light again at ≈6:36 (see isNightAt). */
export const SKY_NIGHT_FROM = 20.38
export const SKY_NIGHT_TO = 6.6

/**
 * Today's night window on the real clock, saved for index.html so the evening theme is right
 * before the app's code loads (no flash of the day theme after a real sunset).
 */
export function saveNightWindow(date = new Date()) {
  try {
    if (!place) return localStorage.removeItem('sf.sky.v1')
    const t = sunTimes(date, place.lat, place.lon)
    if (!t) return localStorage.removeItem('sf.sky.v1')
    const day = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
    const from = unstretchHour(SKY_NIGHT_FROM, t.rise, t.set)
    const to = unstretchHour(SKY_NIGHT_TO, t.rise, t.set)
    localStorage.setItem('sf.sky.v1', JSON.stringify({ day, from: Math.round(from * 100) / 100, to: Math.round(to * 100) / 100 }))
  } catch {
    /* storage can be unavailable */
  }
}

/** Format an hour like 17.42 as "17:25". */
export function clock(h: number): string {
  const m = Math.round(h * 60)
  return `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`
}

/** Today's dusk (the sun just down) for a moment that isn't dark yet; null when it already is. */
export function duskOf(now: Date, city?: { lat: number; lon: number }): Date | null {
  const sun = city ? sunTimes(now, city.lat, city.lon) : null
  const dusk = (sun?.set ?? 20.5) + 0.35
  const h = now.getHours() + now.getMinutes() / 60
  if (h >= dusk || h < (sun?.rise ?? 6.5) - 0.8) return null
  const d = new Date(now)
  d.setHours(Math.floor(dusk), Math.round((dusk % 1) * 60), 0, 0)
  return d
}
