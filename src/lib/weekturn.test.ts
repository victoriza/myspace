import { describe, expect, it } from 'vitest'
import { dayKey } from './feed'
import { weekIndex } from './rotation'

/** v0.42.1 — Comer and Libros turn on Monday at the hour the feed opens, not at midnight. */
describe('the week turns on Monday at 7', () => {
  const at = (s: string) => new Date(s).getTime()
  it('Monday 06:30 still belongs to last week; 07:30 is the new one', () => {
    const sunday = weekIndex(dayKey(at('2026-12-13T20:00:00'), 7))
    expect(weekIndex(dayKey(at('2026-12-14T06:30:00'), 7))).toBe(sunday)
    expect(weekIndex(dayKey(at('2026-12-14T07:30:00'), 7))).toBe(sunday + 1)
  })
  it('follows the person’s own hour', () => {
    expect(weekIndex(dayKey(at('2026-12-14T07:30:00'), 8))).toBe(weekIndex(dayKey(at('2026-12-13T20:00:00'), 8)))
  })
})
