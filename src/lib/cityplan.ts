/**
 * Ciudad (v0.15): restaurants (never more than two) and the plan people save for the weekend.
 * The plan lives only on the phone and is dropped once its days have passed.
 */
import type { Lang } from './types'
import { addDays, dateOf, highlights, ymd, type CityWeek } from './cityweek'
import { cinemasIn } from './citykit'
import { cityById } from './sun'

/* ------------------------------------------------------------------ restaurants */

// v0.25: restaurants moved to food.ts (Comer: two a week from trusted guides).

/* ------------------------------------------------------------------ the saved plan */

export interface SavedItem {
  /** Stable id: film + session, gig id, agenda id or restaurant id. */
  id: string
  kind: 'cine' | 'musica' | 'expo' | 'feria' | 'plan' | 'comer' | 'libro' | 'escena'
  title: string
  place?: string
  /** Cinema or venue id, for pairing restaurants. */
  placeId?: string
  /** YYYY-MM-DD; restaurants have none until placed on a day. */
  day?: string
  time?: string
  url?: string
}

export interface SavedPlan {
  city: string
  items: SavedItem[]
}

/** Drops what has already happened (the plan clears itself after the weekend). */
export function prunePlan(plan: SavedPlan | null, today: string): SavedPlan | null {
  if (!plan) return null
  // Dated things leave once their day has passed; places to eat (no day) stay until you unsave them (v0.27.1).
  const items = plan.items.filter((i) => !i.day || i.day >= today)
  if (!items.length) return null
  return { ...plan, items }
}

export function toggleSaved(plan: SavedPlan | null, city: string, item: SavedItem): SavedPlan {
  const base = plan && plan.city === city ? plan : { city, items: [] }
  const has = base.items.some((i) => i.id === item.id)
  return { ...base, items: has ? base.items.filter((i) => i.id !== item.id) : [...base.items, item] }
}

export const isSaved = (plan: SavedPlan | null, id: string) => !!plan?.items.some((i) => i.id === id)

const sortItems = (items: SavedItem[]) => [...items].sort((a, b) => `${a.day ?? '9'}${a.time ?? '99'}`.localeCompare(`${b.day ?? '9'}${b.time ?? '99'}`))

/** A plain message to send to whoever's coming (WhatsApp, Messages…). */
export function planText(plan: SavedPlan, lang: Lang, heading: string): string {
  const locale = lang === 'en' ? 'en-GB' : lang === 'ca' ? 'ca-ES' : 'es-ES'
  const fmt = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' })
  const lines = [heading]
  let lastDay: string | undefined = '·'
  for (const i of sortItems(plan.items)) {
    if (i.day !== lastDay) {
      lines.push('')
      if (i.day) {
        const d = fmt.format(dateOf(i.day))
        lines.push(d[0].toUpperCase() + d.slice(1))
      }
      lastDay = i.day
    }
    lines.push(`• ${i.time ? `${i.time} ` : ''}${i.title}${i.place ? ` — ${i.place}` : ''}${i.url ? `\n  ${i.url}` : ''}`)
  }
  return lines.join('\n')
}

const icsEscape = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')

/** A calendar file with the dated items (2 hours each when there's a time, all day otherwise). */
export function planIcs(plan: SavedPlan, now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Balcó//Ciudad//ES', 'CALSCALE:GREGORIAN']
  const tz = cityById(plan.city)?.tz ?? 'Europe/Madrid'
  for (const i of sortItems(plan.items)) {
    if (!i.day) continue
    const d = i.day.replace(/-/g, '')
    lines.push('BEGIN:VEVENT', `UID:${i.id.replace(/[^\w-]/g, '')}-${d}@space-feed`, `DTSTAMP:${stamp}`)
    if (i.time) {
      const [h, m] = i.time.split(':').map(Number)
      const end = new Date(dateOf(i.day).getTime() + ((h + 2) * 60 + m) * 60000)
      const endStr = `${ymd(end).replace(/-/g, '')}T${String(end.getHours()).padStart(2, '0')}${String(end.getMinutes()).padStart(2, '0')}00`
      lines.push(`DTSTART;TZID=${tz}:${d}T${i.time.replace(':', '')}00`, `DTEND;TZID=${tz}:${endStr}`)
    } else {
      lines.push(`DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${addDays(i.day, 1).replace(/-/g, '')}`)
    }
    lines.push(`SUMMARY:${icsEscape(i.title)}`)
    if (i.place) lines.push(`LOCATION:${icsEscape(i.place)}`)
    if (i.url) lines.push(`URL:${i.url}`)
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

/* ------------------------------------------------------------------ v0.17: one line on "Hecho por hoy" */

export interface Tonight {
  /** plan: something saved for later today · planTomorrow: saved for tomorrow · film: a film on tonight. */
  kind: 'plan' | 'planTomorrow' | 'film'
  time?: string
  title: string
  place?: string
  /** Its kind of plan (the tile's tint) and, for a film, its page. */
  of: string
  filmId?: string
}

const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`

/**
 * The one plan "Hecho por hoy" may carry (and, if you saved it for today, the end of Hoy): what you saved for later today, else for tomorrow, else one film
 * on this evening (a highlight first, then the cinemas in their order). Nothing before the evening's films
 * are near (from 16:00) and nothing that starts in under half an hour.
 */
export function tonightPick(plan: SavedPlan | null, week: CityWeek | null, now = new Date()): Tonight | null {
  const today = ymd(now)
  const soon = hhmm(new Date(now.getTime() + 30 * 60000))
  const later = (plan?.items ?? []).filter((i) => i.day === today && (!i.time || i.time >= soon)).sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'))
  if (later.length) return { kind: 'plan', time: later[0].time, title: later[0].title, place: later[0].place, of: later[0].kind }
  const tomorrow = addDays(today, 1)
  const next = (plan?.items ?? []).filter((i) => i.day === tomorrow).sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'))
  if (next.length) return { kind: 'planTomorrow', time: next[0].time, title: next[0].title, place: next[0].place, of: next[0].kind }
  if (!week || now.getHours() < 16) return null
  const from = soon < '18:00' ? '18:00' : soon
  const cinemas = cinemasIn(week.city)
  const order = (id: string) => {
    const i = cinemas.findIndex((c) => c.id === id)
    return i < 0 ? 99 : i
  }
  const picked = new Set(highlights(week).flatMap((h) => (h.kind === 'lastDays' ? [] : [h.film.id])))
  const options = week.films.flatMap((film) => film.sessions.filter((s) => s.day === today && s.time >= from).slice(0, 1).map((s) => ({ film, s })))
  options.sort((a, b) => Number(picked.has(b.film.id)) - Number(picked.has(a.film.id)) || order(a.film.cinema) - order(b.film.cinema) || a.s.time.localeCompare(b.s.time))
  const o = options[0]
  if (!o) return null
  return { kind: 'film', time: o.s.time, title: o.film.title, place: cinemas.find((c) => c.id === o.film.cinema)?.name, of: 'cine', filmId: o.film.id }
}
