/**
 * v0.23.1 — calmer titles. Agendas often write gigs in capitals and list the whole line-up
 * ("DAVID SANCHEZ . VIOLETA BARRIO . ALBERTO FARRAGI"). On the phone that reads as shouting and runs to four lines.
 * We show them in normal case and, for line-ups, the first two names + "y N más".
 */
const SMALL = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'y', 'i', 'e', 'en', 'a', 'al', 'and', 'the', 'of', 'w/', 'amb', 'per', 'con', 'with', 'by', 'presenta', 'presents'])

/** Mostly capitals? (at least 6 letters, ≥ 75 % of them upper case) */
export function isShouting(s: string): boolean {
  const letters = s.match(/\p{L}/gu) ?? []
  if (letters.length < 6) return false
  const upper = letters.filter((c) => c === c.toUpperCase() && c !== c.toLowerCase()).length
  return upper / letters.length >= 0.75
}

/** "MARTES MANOUCHE #209" → "Martes Manouche #209"; "DENYS QUINTET w/ JORDI" → "Denys Quintet w/ Jordi". */
export function calmCase(s: string): string {
  if (!isShouting(s)) return s
  return s
    .toLowerCase()
    .split(/(\s+)/)
    .map((w, i) => {
      if (/^\s+$/.test(w) || !w) return w
      if (i > 0 && SMALL.has(w)) return w
      // Roman numerals and short acronyms with digits stay as they were written.
      if (/^(ii|iii|iv|vi|vii|viii|ix|xi|dj|mc|bcn|usa|uk)$/.test(w)) return w.toUpperCase()
      return w.replace(/^(\P{L}*)(\p{L})/u, (_, pre: string, c: string) => pre + c.toUpperCase())
    })
    .join('')
}

/** A line-up of 3+ names split by " . ", " · ", " / " or " + " (or commas): the first two and how many more. */
export function lineup(s: string): { names: string[]; more: number } | null {
  const parts = s
    .split(/\s+[.·/+|]\s+|\s*,\s+/)
    .map((p) => p.trim())
    .filter(Boolean)
  if (parts.length < 3 || parts.some((p) => p.split(/\s+/).length > 6)) return null
  return { names: parts.slice(0, 2), more: parts.length - 2 }
}
