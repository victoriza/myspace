/**
 * v0.27 — hand-picked lists (venues, food, outdoor spots; later books or more culture) share one shape and one rule:
 * every entry says where its facts come from (`refs`), and the whole set is re-checked by hand at least every
 * `CHECK_EVERY_DAYS` (checklist: project doc `claude/sources-check.md`). `curated.test.ts` checks every list here and
 * fails when `CHECKED` is overdue. A new list: give its entries `Curated`'s fields and add it to `CURATED_LISTS` in
 * the test.
 */
export const CHECKED = '2026-12-08'
export const CHECK_EVERY_DAYS = 120

export function daysSinceCheck(now = new Date(), checked = CHECKED): number {
  return Math.floor((now.getTime() - new Date(`${checked}T00:00:00`).getTime()) / 86400000)
}

/** Where a fact comes from: a page (with a note) or a guide's link. */
export type Ref = string | { url: string }
export const refText = (r: Ref) => (typeof r === 'string' ? r : r.url)

/** What every hand-picked entry has. */
export interface Curated {
  id: string
  city: string
  name: string
  refs: Ref[]
}

/** Problems with a list (duplicate ids, entries with no source, links that aren't https). Empty = fine. */
export function listProblems(list: Curated[]): string[] {
  const out: string[] = []
  const ids = new Set<string>()
  for (const e of list) {
    if (ids.has(e.id)) out.push(`${e.id}: duplicate id`)
    ids.add(e.id)
    if (!e.refs.length) out.push(`${e.id}: no source`)
    for (const r of e.refs) if (typeof r !== 'string' && !/^https:\/\//.test(r.url)) out.push(`${e.id}: ${r.url} is not https`)
    if (!e.name.trim()) out.push(`${e.id}: no name`)
  }
  return out
}
