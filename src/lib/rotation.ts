/**
 * v0.27 — a calm weekly rotation, shared by hand-picked lists (Comer today; books or more culture later).
 * Weeks start on Monday; the order is a fixed shuffle by id (the same on every phone, not the list's order), so each
 * list turns one place a week and nothing comes back until the list has gone round.
 */

/** Monday of the week (local), as YYYY-MM-DD. */
export function weekStart(day: string): string {
  const d = new Date(`${day}T12:00:00`)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Weeks since Monday 5 Jan 2026. */
export const weekIndex = (day: string) => Math.round((Date.parse(`${weekStart(day)}T12:00:00Z`) - Date.parse('2026-01-05T12:00:00Z')) / (7 * 86400000))

/** The YYYY-MM-DD day `n` weeks before/after `day`. */
export function weeksFrom(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00`)
  d.setDate(d.getDate() + 7 * n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** A stable hash (FNV-1a) for the fixed shuffle. */
export function hashId(s: string): number {
  let h = 2166136261
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}

/** The list in its fixed weekly order. */
export const shuffled = <T extends { id: string }>(xs: T[]) => [...xs].sort((a, b) => hashId(a.id) - hashId(b.id))

/** The entry for week `w` (wraps around; null for an empty list). */
export function turn<T extends { id: string }>(xs: T[], w: number): T | null {
  if (!xs.length) return null
  const order = shuffled(xs)
  return order[((w % order.length) + order.length) % order.length]
}

/** Split a list in two halves by a measure (closer / further), each to turn on its own. */
export function halves<T>(xs: T[], measure: (x: T) => number): [T[], T[]] {
  const sorted = [...xs].sort((a, b) => measure(a) - measure(b))
  const half = Math.ceil(sorted.length / 2)
  return [sorted.slice(0, half), sorted.slice(half)]
}
