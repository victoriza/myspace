/**
 * v0.60.1 — the family key: the library (other people's articles, kept at home) is only for Victor's family.
 * The key arrives once in a link (`/unirse/casa/<key>`, or inside a setup link passed from a phone that has it),
 * stays on this phone and goes with every library request; `api/library.ts` compares it with `FAMILY_KEY` on Vercel.
 * No key → no library, and Biblioteca isn't listed at all.
 */
const KEY = 'sf.home.v1'

export const isFamilyKey = (k: unknown): k is string => typeof k === 'string' && /^[A-Za-z0-9_-]{16,128}$/.test(k)

export function familyKey(): string | null {
  try {
    const k = localStorage.getItem(KEY)
    return isFamilyKey(k) ? k : null
  } catch {
    return null
  }
}

export function setFamilyKey(k: string): boolean {
  if (!isFamilyKey(k)) return false
  try {
    localStorage.setItem(KEY, k)
    return true
  } catch {
    return false
  }
}
