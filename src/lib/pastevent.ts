import { normalize } from './filters'

/**
 * v0.26.1 — announcements of events that have already happened ("join our workshop on Oct 13–14!" read in
 * December). Hidden as "Ya pasó" in Filtros → Ocultado hoy. To keep real news (a report about a past conference),
 * it needs all three: an event word, an invitation ("join us", "inscríbete", "t'hi esperem", "will take place"…)
 * and dates in the text that have all gone by. No date found → kept.
 */
const EVENT = /\b(workshop|webinar|seminar|symposium|conference|summit|hackathon|meetup|jornadas?|taller|seminario|congreso|simposio|charla|conferencia|xerrada|seminari|congres|jornades)\b/
const INVITE = /\b(join (us|our)|register|registration|sign up|save the date|will take place|apply now|inscribete|inscripcion|inscripciones|apuntate|te esperamos|os esperamos|tendra lugar|inscriu-te|inscripcio|t'hi esperem|us hi esperem|tindra lloc)\b/

const MONTHS: Record<string, number> = {
  jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3, may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7, sep: 8, sept: 8, september: 8, oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11,
  enero: 0, febrero: 1, marzo: 2, abril: 3, mayo: 4, junio: 5, julio: 6, agosto: 7, septiembre: 8, setiembre: 8, octubre: 9, noviembre: 10, diciembre: 11,
  gener: 0, febrer: 1, marc: 2, maig: 4, juny: 5, juliol: 6, agost: 7, setembre: 8, novembre: 10, desembre: 11,
}
const M = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join('|')
// "Oct 13–14, 2026" · "October 13" · "13–14 October 2026" · "13 y 14 de octubre" · "13 d'octubre de 2026"
const MONTH_FIRST = new RegExp(`\\b(${M})\\.?\\s+(\\d{1,2})(?:\\s*(?:-|–|to|and)\\s*(\\d{1,2}))?(?:,?\\s+(\\d{4}))?\\b`, 'g')
const DAY_FIRST = new RegExp(`\\b(\\d{1,2})(?:\\s*(?:-|–|y|al|i|a|and|to)\\s*(\\d{1,2}))?\\s+(?:de\\s+|d')?(${M})\\b(?:\\s+(?:de\\s+|del\\s+)?(\\d{4}))?`, 'g')

/** The last day of each event date found in the text (end of a range), as local midnight + 1 day. */
export function eventEnds(text: string, published: number): number[] {
  const t = normalize(text).replace(/[’]/g, "'")
  const pub = new Date(published)
  const ends: number[] = []
  const add = (month: number, day: number, year?: string) => {
    if (!(day >= 1 && day <= 31)) return
    let y = year ? Number(year) : pub.getFullYear()
    let d = new Date(y, month, day + 1)
    // No year: an event announced in late December for January is next year's.
    if (!year && d.getTime() < published - 120 * 86400000) d = new Date(++y, month, day + 1)
    ends.push(d.getTime())
  }
  for (const m of t.matchAll(MONTH_FIRST)) add(MONTHS[m[1]], Number(m[3] ?? m[2]), m[4])
  for (const m of t.matchAll(DAY_FIRST)) add(MONTHS[m[3]], Number(m[2] ?? m[1]), m[4])
  return ends
}

/** True when the item invites to an event whose dates have all passed. */
export function isPastEvent(item: { title: string; summary: string; date: number }, now: number): boolean {
  const text = `${item.title}. ${item.summary}`
  const n = normalize(text)
  if (!EVENT.test(n) || !INVITE.test(n.replace(/[’]/g, "'"))) return false
  const ends = eventEnds(text, item.date)
  return ends.length > 0 && ends.every((e) => e <= now)
}
