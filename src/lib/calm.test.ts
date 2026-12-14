import { describe, expect, it } from 'vitest'
import { capFor, pickCalm, rank, weekendAhead } from './calm'

describe('v0.22: a few plans, calmly', () => {
  it('caps: 3 today, 2 tomorrow, one line for the other days', () => {
    expect(capFor('2026-12-08', '2026-12-08', '2026-12-09')).toBe(3)
    expect(capFor('2026-12-09', '2026-12-08', '2026-12-09')).toBe(2)
    expect(capFor('2026-12-11', '2026-12-08', '2026-12-09')).toBe(0)
    // v0.42.1: the coming weekend shows 2 from Monday on (Tue 8 → Sat 12, Sun 13), later days fold.
    expect(capFor('2026-12-12', '2026-12-08', '2026-12-09')).toBe(2)
    expect(capFor('2026-12-13', '2026-12-08', '2026-12-09')).toBe(2)
    expect(capFor('2026-12-15', '2026-12-08', '2026-12-09')).toBe(0)
  })

  it('ranks saved, then your rooms, then one-offs and small/free, weekly nights last', () => {
    expect(rank({ saved: true })).toBeLessThan(rank({ starred: true }))
    expect(rank({ starred: true })).toBeLessThan(rank({ once: true, small: true }))
    expect(rank({ once: true })).toBeLessThan(rank({}))
    expect(rank({ small: true })).toBeLessThan(rank({}))
    expect(rank({})).toBeLessThan(rank({ regular: true }))
  })

  it('shows a whole day when it has no more than its cap, in time order', () => {
    const items = [
      { kind: 'musica', rank: 4, at: '22:00' },
      { kind: 'cine', rank: 4, at: '19:00' },
    ]
    expect(pickCalm(items, 3)).toEqual([1, 0])
  })

  it('prefers variety, then rank, and returns the picked ones in time order', () => {
    const items = [
      { kind: 'musica', rank: 3, at: '20:00' }, // 0
      { kind: 'musica', rank: 3, at: '21:00' }, // 1
      { kind: 'musica', rank: 3, at: '22:00' }, // 2
      { kind: 'cine', rank: 4, at: '19:30' }, // 3
      { kind: 'expos', rank: 4, at: '' }, // 4
    ]
    expect(pickCalm(items, 3)).toEqual([3, 0, 4])
  })

  it('a saved plan or your room is never pushed out by variety', () => {
    const items = [
      { kind: 'musica', rank: 0, at: '23:00' }, // saved
      { kind: 'musica', rank: 1, at: '22:00' }, // your room
      { kind: 'cine', rank: 4, at: '19:00' },
      { kind: 'expos', rank: 4, at: '18:00' },
    ]
    expect(pickCalm(items, 2)).toEqual([1, 0])
  })
})

describe('v0.44 weekendAhead — the days «Este finde» shows', () => {
  it('Monday to Thursday: Friday, Saturday, Sunday', () => {
    expect(weekendAhead('2026-12-14')).toEqual(['2026-12-18', '2026-12-19', '2026-12-20'])
    expect(weekendAhead('2026-12-17')).toEqual(['2026-12-18', '2026-12-19', '2026-12-20'])
  })
  it('Friday: Saturday and Sunday; Saturday: Sunday; Sunday: none', () => {
    expect(weekendAhead('2026-12-18')).toEqual(['2026-12-19', '2026-12-20'])
    expect(weekendAhead('2026-12-19')).toEqual(['2026-12-20'])
    expect(weekendAhead('2026-12-20')).toEqual([])
  })
  it('across the new year', () => {
    expect(weekendAhead('2026-12-30')).toEqual(['2027-01-01', '2027-01-02', '2027-01-03'])
  })
})
