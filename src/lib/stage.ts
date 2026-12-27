import type { Curated } from './curated'
import type { Lang } from './types'
import { slug } from './plans'

/**
 * v0.37 — Escena: stand-up, impro and theatre in small rooms. Everything comes from the city's open agenda (Open Data
 * BCN, the data behind guia.barcelona.cat), which lists a show with its address, its date range and a timetable table
 * (days, hours, prices) — but not the room's name. So the rooms are a hand-picked list matched by street and number,
 * each checked on the guide's own page for one of its shows (name, address, the room's website), part of the 120-day
 * source check. Small rooms first; a few bigger ones (`small: false`) show only with "Sala pequeña" off.
 *
 * Only the days and hours the timetable gives are shown: a show with no readable timetable isn't shown at all.
 */
export type StageKind = 'comedia' | 'impro' | 'teatro'
export const STAGE_KINDS: StageKind[] = ['comedia', 'impro', 'teatro']

export interface StageVenue extends Curated {
  city: string
  /** How the agenda spells the street (matched with ILIKE '%road%') and the street number. */
  road: string
  number: string
  address: string
  barrio: string
  small: boolean
  site: string
}

const GUIA = (id: string) => ({ url: `https://guia.barcelona.cat/es/detall/x_${id}.html` })
const v = (id: string, name: string, road: string, number: string, address: string, barrio: string, site: string, guia: string, small = true): StageVenue => ({
  id, city: 'barcelona', name, road, number, address, barrio, small, site, refs: [GUIA(guia), { url: site }],
})

/** Checked on guia.barcelona.cat (one show's page each) on 12 Dec 2026. */
export const STAGE_VENUES: StageVenue[] = [
  // Gràcia
  v('teatreneu', 'Teatreneu', 'Terol', '26', 'Terol, 26', 'Gràcia', 'https://www.teatreneu.com/', '99400751772'),
  v('golems', "Teatre Golem's", 'Sant Llu', '64', 'Sant Lluís, 64', 'Gràcia', 'https://www.golems.cat/', '99400777011'),
  v('texas', 'Espai Texas', 'Bail', '205', 'Bailèn, 205', 'Gràcia', 'https://espaitexas.cat/', '99400787091'),
  v('pangoli', 'Sala Pangolí', 'Bail', '194', 'Bailèn, 194', 'Gràcia', 'https://www.salapangoli.com/', '99400778329'),
  v('random', 'Espai Random', 'Sant Gabriel', '15', 'Sant Gabriel, 15', 'Gràcia', 'https://www.espairandom.cat/', '99400790982'),
  // Ciutat Vella
  v('ars', 'Sala Ars Teatre', 'Jonqueres', '15', 'Jonqueres, 15', 'Sant Pere', 'https://www.salaarsteatre.com/', '99400771234'),
  v('antic', 'Antic Teatre', 'Verdaguer i Call', '12', 'Verdaguer i Callís, 12', 'Sant Pere', 'https://www.anticteatre.com/', '99400790772'),
  v('llantiol', 'El Llantiol', 'Riereta', '7', 'Riereta, 7', 'el Raval', 'https://www.llantiol.com/', '99400792930'),
  v('fenix', 'Sala Fènix', 'Riereta', '31', 'Riereta, 31', 'el Raval', 'https://www.salafenix.com/', '99400788099'),
  v('tantarantana', 'Tantarantana', 'Flors', '22', 'Flors, 22', 'el Raval', 'https://www.tantarantana.com/', '99400771866'),
  // Eixample, Sants, Fort Pienc, Poblenou
  v('balmes', 'Balmes Teatre', 'Balmes', '137', 'Balmes, 137', 'Eixample', 'https://teatrebalmes.com/', '99400781371'),
  v('eixample', 'Eixample Teatre', 'Arag', '140', 'Aragó, 140', 'Eixample', 'https://www.eixampleteatre.cat/', '99400790345'),
  v('heartbreak', 'Heartbreak Hotel', 'Bacard', '35', 'Bacardí, 35', 'Sants', 'https://heartbreakhotel.cat/', '99400789561'),
  v('versus', 'Sala Versus Glòries', 'Castillejos', '179', 'Castillejos, 179', 'Fort Pienc', 'https://www.salaversusglories.cat/', '99400788644'),
  v('beckett', 'Sala Beckett', 'Pere IV', '228', 'Pere IV, 228', 'Poblenou', 'https://www.salabeckett.cat/', '99400792996'),
  // Bigger rooms: only with "Sala pequeña" off.
  v('muntaner', 'Teatre Muntaner', 'Muntaner', '4', 'Muntaner, 4', 'Sant Antoni', 'https://cat.teatremuntaner.com/', '99400778299', false),
  v('gaudi', 'Teatre Gaudí', 'Sant Antoni Maria Claret', '120', 'Sant Antoni M. Claret, 120', 'Sagrada Família', 'https://teatregaudibarcelona.com/', '99400788651', false),
  v('goya', 'Teatre Goya', 'Joaqu', '68', 'Joaquín Costa, 68', 'el Raval', 'https://www.teatregoya.cat/', '99400787013', false),
  v('villarroel', 'La Villarroel', 'Villarroel', '87', 'Villarroel, 87', 'Eixample', 'https://www.lavillarroel.cat/', '99400786391', false),
  // v0.68 — Edinburgh (Victor's trip): hand-picked shows (edinburgh.ts), never matched against Barcelona's agenda.
  { id: 'the-stand', city: 'edinburgh', name: 'The Stand Comedy Club', road: '', number: '', address: '5 York Place', barrio: 'New Town', small: true, site: 'https://www.thestand.co.uk/', refs: [{ url: 'https://www.thestand.co.uk/performance/21406/the-thursday-show/20261210/faqs' }] },
  { id: 'lyceum', city: 'edinburgh', name: 'Royal Lyceum Theatre', road: '', number: '', address: 'Grindlay Street', barrio: 'West End', small: false, site: 'https://lyceum.org.uk/', refs: [{ url: 'https://lyceum.org.uk/events/a-christmas-carol' }] },
]

export const stageVenue = (id: string) => STAGE_VENUES.find((x) => x.id === id)
export const stageMap = (x: StageVenue) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${x.name}, ${x.address}, ${x.city === 'edinburgh' ? 'Edinburgh' : 'Barcelona'}`)}`
/** Barcelona's rooms: the ones matched against the city's open agenda. */
const BCN_STAGE = () => STAGE_VENUES.filter((x) => x.city === 'barcelona')

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** The room a row's address belongs to (street spelled loosely, number exact). */
export function venueAt(road: string, number: string): StageVenue | undefined {
  const r = fold(road)
  return BCN_STAGE().find((x) => x.number === String(number).trim() && r.includes(fold(x.road)))
}

/* ------------------------------------------------------------------ titles */

const SHOW_WORD = /^(espectacle|teatre|mon[oò]leg|com[eè]dia)\b/i
/** Kids' shows, workshops, concerts and talks are not Escena. */
const NOT_STAGE = /\b(familiar|infantil|titelles|taller|concert|cant coral|xerrada|conferència|presentació|visita|exposició)\b/i

/** 'Espectacle "Lo puto mejor", de Ramón cómico' → { title: 'Lo puto mejor', by: 'Ramón cómico' }. */
export function showTitle(raw: string): { title: string; by?: string } | null {
  const s = raw.replace(/\s+/g, ' ').trim()
  // The first quoted part is the title: "…", “…”, ‘…’ or '…' (an apostrophe inside "Me'n vaig!" stays in it).
  for (const [a, b] of [['"', '"'], ['“', '”'], ['‘', '’'], ["'", "'"], ['`', "'"]]) {
    const i = s.indexOf(a)
    const j = i >= 0 ? s.indexOf(b, i + 1) : -1
    if (i < 0 || j <= i + 1) continue
    const rest = s.slice(j + 1).replace(/^[\s,.:;-]+/, '')
    const by = rest.replace(/^(de la |del |de |d'|d’|a càrrec de la |a càrrec del |a càrrec de |a càrrec d'|a càrrec d’|amb |per |escrita per )/i, '').trim()
    return { title: s.slice(i + 1, j).trim(), by: by ? by.replace(/^Cia\.?\s*/i, 'Cia. ') : undefined }
  }
  const plain = s.replace(SHOW_WORD, '').trim()
  return plain ? { title: plain } : null
}

/** What kind of show a title is: impro, stand-up/comedy, or theatre. */
export function stageKind(raw: string): StageKind {
  if (/\bimpro\w*/i.test(raw)) return 'impro'
  if (/mon[oòó]log|n[oó]logos|stand[ -]?up|comedy|c[oó]mic|humor|\briure\b|risas|\bcomedia\b|\bcom[eè]dia\b/i.test(raw)) return 'comedia'
  return 'teatro'
}

/* ------------------------------------------------------------------ the timetable */

const WEEKDAYS = ['diumenge', 'dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte'] // Date#getDay order
const MONTHS = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre']
const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** "a les 12.00 h, a les 20.30 h i a les 22.30 h" → ['12:00', '20:30', '22:30']; "de 17.00 h a 19.30 h" → ['17:00']. */
export function hoursIn(text: string): string[] {
  const out: string[] = []
  for (const m of text.matchAll(/(?:a les|de)\s+(\d{1,2})[.:](\d{2})\s*h/gi)) out.push(`${pad(+m[1])}:${m[2]}`)
  return [...new Set(out)]
}

/** A day-month in a window: the year that puts it nearest the show's dates. */
function dateNear(day: number, month: number, near: Date): string {
  const options = [near.getFullYear() - 1, near.getFullYear(), near.getFullYear() + 1].map((y) => new Date(y, month, day))
  options.sort((a, b) => Math.abs(a.getTime() - near.getTime()) - Math.abs(b.getTime() - near.getTime()))
  return ymd(options[0])
}

/**
 * The days a "Dies" cell names, as a rule: weekdays (also "de dilluns a divendres"), dates ("24, 25 i 31 desembre"),
 * minus what comes after "excepte".
 */
export function dayRule(text: string, near: Date): { weekdays: Set<number>; dates: Set<string>; except: Set<string>; exceptWeekdays: Set<number> } {
  const t = fold(text.replace(/\s+/g, ' '))
  const [inc, exc = ''] = t.split(/\bexcepte\b/)
  const read = (part: string) => {
    const weekdays = new Set<number>()
    const dates = new Set<string>()
    const range = part.match(/\bde (\w+) a (\w+)\b/)
    const wd = WEEKDAYS.map(fold)
    if (range && wd.includes(range[1]) && wd.includes(range[2])) {
      for (let i = wd.indexOf(range[1]); ; i = (i + 1) % 7) {
        weekdays.add(i)
        if (i === wd.indexOf(range[2])) break
      }
    }
    wd.forEach((w, i) => new RegExp(`\\b${w}\\b`).test(part) && weekdays.add(i))
    if (/\b(cada dia|tots els dies|diari)\b/.test(part)) for (let i = 0; i < 7; i++) weekdays.add(i)
    // Numbers wait for their month: "24, 25 i 31 desembre, 5 i 6 gener".
    let pending: number[] = []
    for (const tok of part.split(/[\s,]+/)) {
      if (/^\d{1,2}$/.test(tok)) pending.push(+tok)
      else {
        const mi = MONTHS.map(fold).indexOf(tok)
        if (mi >= 0) {
          for (const d of pending) dates.add(dateNear(d, mi, near))
          pending = []
        }
      }
    }
    return { weekdays, dates }
  }
  const a = read(inc)
  const b = read(exc)
  return { weekdays: a.weekdays, dates: a.dates, except: b.dates, exceptWeekdays: b.weekdays }
}

/** "Del 9 desembre al 30 desembre" / "De l'1 gener al 28 febrer" → [from, to]. */
export function periodRange(text: string, near: Date): [string, string] | null {
  const t = fold(text)
  const m = t.match(/(\d{1,2}) (\w+) al? (?:l')?(\d{1,2}) (\w+)/)
  if (!m) return null
  const mi1 = MONTHS.map(fold).indexOf(m[2])
  const mi2 = MONTHS.map(fold).indexOf(m[4])
  if (mi1 < 0 || mi2 < 0) return null
  const a = dateNear(+m[1], mi1, near)
  let b = dateNear(+m[3], mi2, near)
  if (b < a) b = `${+b.slice(0, 4) + 1}${b.slice(4)}`
  return [a, b]
}

const cellText = (html: string) => html.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
const cell = (row: string, cls: string) => {
  const m = row.match(new RegExp(`<td[^>]*class="[^"]*${cls}[^"]*"[^>]*>([\\s\\S]*?)</td>`, 'i'))
  return m ? cellText(m[1]) : null
}

export interface Timetable {
  sessions: { day: string; time: string }[]
  /** The lowest price the table gives (advance tickets included), or 0 when it says free. */
  from?: number
  free?: boolean
  minutes?: number
}

/**
 * Reads the agenda's timetable table for the days `days` (YYYY-MM-DD), inside the show's own dates. Rows carry a
 * "Dies" cell and an "Hores" cell; a "Període" cell (rowspan) sets the dates for the rows under it.
 */
export function readTimetable(html: string, start: string, end: string, days: string[]): Timetable {
  const near = new Date(`${start}T12:00:00`)
  const out: Timetable = { sessions: [] }
  let period: [string, string] | null = null
  let rule: ReturnType<typeof dayRule> | null = null
  for (const row of html.split(/<tr[\s>]/i).slice(1)) {
    const p = cell(row, 'timetable-period')
    if (p != null) period = periodRange(p, near)
    const d = cell(row, 'timetable-day')
    if (d != null) rule = dayRule(d, near)
    const h = cell(row, 'timetable-hour')
    const price = cell(row, 'timetable-price')
    if (price != null) {
      if (/gratu[iï]t|gratis|lliure|free/i.test(price)) out.free = true
      const nums = [...price.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:a|-|€)/g)].map((m) => parseFloat(m[1].replace(',', '.'))).filter((n) => n > 0 && n < 500)
      if (nums.length) out.from = Math.min(out.from ?? Infinity, ...nums)
    }
    const desc = cell(row, 'timetable-description')
    if (desc) {
      const hm = desc.match(/(\d+)\s*hor[ae]s?(?:\s*(?:i\s*)?(\d+)\s*minuts)?/i)
      const mm = desc.match(/durada:?\s*(\d+)\s*minuts/i)
      if (mm) out.minutes = +mm[1]
      else if (hm) out.minutes = +hm[1] * 60 + (hm[2] ? +hm[2] : 0)
    }
    if (!rule || h == null) continue
    const times = hoursIn(h)
    if (!times.length) continue
    for (const day of days) {
      if (day < start || day > end) continue
      if (period && (day < period[0] || day > period[1])) continue
      const wd = new Date(`${day}T12:00:00`).getDay()
      const on = (rule.weekdays.has(wd) && !rule.exceptWeekdays.has(wd)) || rule.dates.has(day)
      if (!on || rule.except.has(day)) continue
      for (const time of times) out.sessions.push({ day, time })
    }
  }
  const seen = new Set<string>()
  out.sessions = out.sessions.filter((s) => !seen.has(s.day + s.time) && !!seen.add(s.day + s.time)).sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time))
  if (out.free) out.from = undefined
  return out
}

/* ------------------------------------------------------------------ shows */

export interface Show {
  id: string
  title: string
  by?: string
  kind: StageKind
  venueId: string
  sessions: { day: string; time: string }[]
  from?: number
  free?: boolean
  minutes?: number
  /** Last day of its run (may be after the window). */
  until: string
  url: string
  /** v0.68: only some sessions are known (a hand-picked show); its page says there are more on the room's site. */
  more?: boolean
}

/** The agenda's rows at our rooms → the window's shows, with their sessions. Rows with no readable session are left out. */
export function pickShows(rows: Record<string, unknown>[], days: string[], lang: Lang): Show[] {
  const str = (x: unknown) => (typeof x === 'string' ? x.trim() : x == null ? '' : String(x))
  const out: Show[] = []
  const seen = new Set<string>()
  for (const r of rows) {
    const name = str(r.name)
    const id = str(r.register_id).replace(/^﻿/, '')
    if (!name || !id || seen.has(id) || !SHOW_WORD.test(name) && !/impro|mon[òo]log|stand[ -]?up|comedy/i.test(name)) continue
    if (NOT_STAGE.test(name)) continue
    const venue = venueAt(str(r.addresses_road_name), str(r.addresses_start_street_number))
    if (!venue) continue
    const parsed = showTitle(name)
    if (!parsed) continue
    const start = str(r.start_date).slice(0, 10)
    const end = (str(r.end_date) || str(r.start_date)).slice(0, 10)
    const tt = readTimetable(str(r.timetable), start, end, days)
    if (!tt.sessions.length) continue
    seen.add(id)
    out.push({
      id,
      title: parsed.title,
      by: parsed.by,
      kind: stageKind(name),
      venueId: venue.id,
      sessions: tt.sessions,
      from: tt.from,
      free: tt.free,
      minutes: tt.minutes,
      until: end,
      url: `https://guia.barcelona.cat/${lang}/detall/${slug(parsed.title)}_${id}.html`,
    })
  }
  return out.sort((a, b) => (a.sessions[0].day + a.sessions[0].time).localeCompare(b.sessions[0].day + b.sessions[0].time))
}

/** The SQL condition for "at one of our rooms". */
export const stageWhere = () =>
  BCN_STAGE().map((x) => `("addresses_road_name" ILIKE '%${x.road.replace(/'/g, "''")}%' AND "addresses_start_street_number"='${x.number}')`).join(' OR ')
