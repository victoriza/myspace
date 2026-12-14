import { BARS } from './bars'
import { describe, expect, it } from 'vitest'
import { BOOK_FALLBACK, GOODREADS_PICKS } from './books'
import { CHECK_EVERY_DAYS, CHECKED, daysSinceCheck, listProblems, type Curated } from './curated'
import { FOOD } from './food'
import { SUNSET_SPOTS, WALKS } from './outdoors'
import { STAGE_VENUES } from './stage'
import { VENUES } from './venues'

/** v0.27 — every hand-picked list, checked the same way. Add new ones (books…) here. */
const CURATED_LISTS: Record<string, Curated[]> = { venues: VENUES, food: FOOD, bars: BARS, sunsetSpots: SUNSET_SPOTS, walks: WALKS, books: BOOK_FALLBACK, goodreads: GOODREADS_PICKS, stage: STAGE_VENUES }

describe('hand-picked lists', () => {
  for (const [name, list] of Object.entries(CURATED_LISTS))
    it(`${name}: every entry has a name, a unique id and where its facts come from`, () => {
      expect(list.length).toBeGreaterThan(0)
      expect(listProblems(list)).toEqual([])
    })

  it(`were checked by hand in the last ${CHECK_EVERY_DAYS} days — if this fails, do the check (claude/sources-check.md) and bump CHECKED in curated.ts`, () => {
    expect(daysSinceCheck(new Date(), CHECKED), `last checked on ${CHECKED}`).toBeLessThanOrEqual(CHECK_EVERY_DAYS)
  })

  it('counts days from the check date', () => {
    expect(daysSinceCheck(new Date(2026, 11, 18, 12), '2026-12-08')).toBe(10)
  })
})
