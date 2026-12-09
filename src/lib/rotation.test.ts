import { describe, expect, it } from 'vitest'
import { halves, turn, weekIndex, weekStart, weeksFrom } from './rotation'

describe('v0.27 — the weekly rotation', () => {
  const list = Array.from({ length: 5 }, (_, i) => ({ id: `p${i}` }))
  it('turns one entry a week and goes round the whole list before repeating', () => {
    const seen = new Set(Array.from({ length: 5 }, (_, w) => turn(list, w)!.id))
    expect(seen.size).toBe(5)
    expect(turn(list, 5)!.id).toBe(turn(list, 0)!.id)
    expect(turn(list, -1)!.id).toBe(turn(list, 4)!.id)
    expect(turn([], 3)).toBeNull()
  })
  it('the same order whatever the list order (same on every phone)', () => {
    expect(turn([...list].reverse(), 2)!.id).toBe(turn(list, 2)!.id)
  })
  it('splits by a measure into closer and further halves', () => {
    const [a, b] = halves([5, 1, 4, 2, 3], (x) => x)
    expect(a).toEqual([1, 2, 3])
    expect(b).toEqual([4, 5])
  })
  it('weeks start on Monday', () => {
    expect(weekStart('2026-12-13')).toBe('2026-12-07')
    expect(weeksFrom('2026-12-07', -1)).toBe('2026-11-30')
    expect(weekIndex('2026-12-14') - weekIndex('2026-12-07')).toBe(1)
  })
})
