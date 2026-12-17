/**
 * v0.22 — a few plans, calmly. Ciudad shows only a handful a day; the rest is one tap away, in place.
 *
 * - Today: 3. Tomorrow: 2. The coming Saturday and Sunday: 2 (v0.42.1, so the weekend is visible from Monday).
 *   The other days: one quiet line ("Jue 11 · 6 planes") that opens that day.
 * - Música: Tonight 3, tomorrow 2, the other days one line.
 * - A day with no more than its cap is shown whole (no "Ver 1 más").
 *
 * Which ones come first is simple and readable, no scores from elsewhere:
 *   1. what you saved, 2. your rooms (★), 3. what happens only once (a one-off screening, a concert — before a
 *   weekly night), 4. small rooms and free, then variety (not three of the same kind on one day), then the earliest.
 * The picked ones are shown in time order.
 */
export const CAP_TODAY = 3
export const CAP_TOMORROW = 2
export const CAP_TONIGHT = 3
export const CAP_WEEKEND = 2
/** v0.44: «Este finde» in Ciudad — up to 3 plans a day (one of each kind first). */
export const CAP_FINDE = 3

export interface Candidate {
  /** For variety: 'cine' | 'musica' | 'expos' | … */
  kind: string
  /** Lower comes first (see `rank`). */
  rank: number
  /** "21:00"; untimed sort last. */
  at: string
}

/** Rank from the plain facts of a plan: lower is first. */
export function rank(p: { saved?: boolean; starred?: boolean; once?: boolean; small?: boolean; free?: boolean; regular?: boolean }): number {
  if (p.saved) return 0
  if (p.starred) return 1
  let r = 4
  if (p.once) r -= 1
  if (p.small || p.free) r -= 0.5
  if (p.regular) r += 1
  return r
}

/**
 * v0.49 — two quiet nudges to the order, never a filter (nothing is hidden, saved plans and your rooms stay first):
 * - Rain that day: indoor plans (cine, escena, expos, books) a little earlier, the walk later.
 * - «Planes para»: in a pair, films and shows a little earlier; with friends, gigs a little earlier; alone, as it is.
 */
export type Company = 'solo' | 'pair' | 'friends'
const INDOOR = new Set(['cine', 'escena', 'expo', 'libro'])
const OUTDOOR = new Set(['walk'])
const LEANS: Record<Company, Set<string>> = { solo: new Set(), pair: new Set(['cine', 'escena']), friends: new Set(['musica']) }
export function nudge<T extends Candidate>(items: T[], o: { wet?: boolean; company?: Company }): T[] {
  const lean = LEANS[o.company ?? 'solo'] ?? LEANS.solo
  return items.map((i) => {
    if (i.rank <= 1) return i
    let r = i.rank
    if (o.wet && INDOOR.has(i.kind)) r -= 0.5
    if (o.wet && OUTDOOR.has(i.kind)) r += 2
    if (lean.has(i.kind)) r -= 0.25
    return r === i.rank ? i : { ...i, rank: r }
  })
}

/** How many to show for a day: 3 today, 2 tomorrow and the coming weekend, 0 (one line) for the rest. */
export function capFor(day: string, today: string, tomorrow: string): number {
  if (day === today) return CAP_TODAY
  if (day === tomorrow) return CAP_TOMORROW
  const dow = new Date(`${day}T12:00:00`).getDay()
  const ahead = (new Date(`${day}T12:00:00`).getTime() - new Date(`${today}T12:00:00`).getTime()) / 86_400_000
  if ((dow === 6 || dow === 0) && ahead <= 6) return CAP_WEEKEND
  return 0
}

/**
 * The indexes of the `n` to show first, in time order. Variety first: the best of each kind, then the best of
 * the rest. With n ≥ the count, every one (time order).
 */
export function pickCalm<T extends Candidate>(items: T[], n: number): number[] {
  const byTime = (a: number, b: number) => (items[a].at || '99').localeCompare(items[b].at || '99') || a - b
  const all = items.map((_, i) => i)
  if (n >= items.length) return all.sort(byTime)
  const best = [...all].sort((a, b) => items[a].rank - items[b].rank || byTime(a, b))
  const picked: number[] = []
  const kinds = new Set<string>()
  for (const i of best) {
    if (picked.length >= n) break
    if (!kinds.has(items[i].kind)) {
      picked.push(i)
      kinds.add(items[i].kind)
    }
  }
  for (const i of best) {
    if (picked.length >= n) break
    if (!picked.includes(i)) picked.push(i)
  }
  // Saved plans and your rooms always beat variety: swap one in if variety pushed it out.
  for (const i of best) {
    if (items[i].rank > 1 || picked.includes(i)) continue
    const worst = picked.reduce((w, j) => (items[j].rank > items[w].rank ? j : w), picked[0])
    if (items[worst].rank > items[i].rank) picked[picked.indexOf(worst)] = i
  }
  return picked.sort(byTime)
}

/**
 * v0.44 — the days «Este finde» shows: the coming Friday, Saturday and Sunday still ahead of today (Monday–Thursday:
 * all three; Friday: Saturday and Sunday, as Friday night is "today"; Saturday: Sunday; Sunday: none).
 */
export function weekendAhead(today: string): string[] {
  const at = (d: string) => new Date(`${d}T12:00:00`)
  const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const dow = at(today).getDay()
  if (dow === 0) return []
  const out: string[] = []
  for (let ahead = 1; ahead <= 7 - dow; ahead++) {
    const d = at(today)
    d.setDate(d.getDate() + ahead)
    if ([5, 6, 0].includes(d.getDay())) out.push(key(d))
  }
  return out
}
