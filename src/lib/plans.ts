/**
 * Barcelona's open agenda (Open Data BCN, CC BY 4.0 — the data behind Agenda 500 / guia.barcelona.cat), read through
 * our relay like any feed, and the quiet links out for more plans. Used by the Ciudad tab (cityweek.ts → exhibitions
 * and fairs). Until v0.15.1 this also made the Feed's "Esta semana" card; plans now live only in Ciudad.
 */
import type { Lang } from './types'

const AGENDA_RESOURCE = '877ccf66-9106-4ae2-be51-95a9f6469e4c'
const API = 'https://opendata-ajuntament.barcelona.cat/data/api/action'
const FIELDS = ['register_id', 'name', 'institution_name', 'addresses_neighborhood_name', 'secondary_filters_name', 'start_date', 'end_date']

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** The agenda's rows for a date window: a small SQL query first, then the plain API as a fallback. */
export async function fetchAgendaRows(from: Date, to: Date, get: (url: string) => Promise<string>): Promise<Record<string, unknown>[]> {
  const sql =
    `SELECT ${FIELDS.map((f) => `"${f}"`).join(',')} FROM "${AGENDA_RESOURCE}" ` +
    `WHERE "start_date" <= '${iso(to)}T23:59:59' AND ("end_date" >= '${iso(from)}' OR "end_date" IS NULL) LIMIT 600`
  try {
    const rows = recordsOf(await get(`${API}/datastore_search_sql?sql=${encodeURIComponent(sql)}`))
    if (rows.length) return rows
  } catch {
    /* SQL can be switched off on the portal: fall back */
  }
  return recordsOf(await get(`${API}/datastore_search?resource_id=${AGENDA_RESOURCE}&limit=1500`))
}

function recordsOf(text: string): Record<string, unknown>[] {
  const data = JSON.parse(text) as { success?: boolean; result?: { records?: Record<string, unknown>[] } }
  return data?.success && Array.isArray(data.result?.records) ? data.result!.records! : []
}

/** "Fira de Santa Llúcia" → "fira-de-santa-llucia" (guia.barcelona.cat accepts any slug before the id). */
export const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'activitat'

/** Links out for more plans (no public feeds; just a quiet way to look further). */
export function moreLinks(lang: Lang): { id: 'concerts' | 'weekend' | 'fairs' | 'more'; name: string; url: string }[] {
  return [
    { id: 'concerts', name: 'Songkick', url: 'https://www.songkick.com/metro-areas/28714-spain-barcelona' },
    {
      id: 'weekend',
      name: 'Time Out',
      url: lang === 'ca' ? 'https://www.timeout.cat/barcelona/ca' : lang === 'en' ? 'https://www.timeout.com/barcelona/things-to-do' : 'https://www.timeout.es/barcelona/es/que-hacer/el-fin-de-semana-ideal',
    },
    { id: 'fairs', name: 'Fira de Barcelona', url: 'https://www.firabarcelona.com/' },
    { id: 'more', name: 'Eventbrite', url: 'https://www.eventbrite.es/d/spain--barcelona/events/' },
  ]
}
