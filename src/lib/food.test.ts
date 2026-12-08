import { describe, expect, it } from 'vitest'
import { FOOD, FOOD_CHECKED, FOOD_FROM, NEAR_MINUTES, pastFood, walkMinutes, weekFood, weekIndex, weekStart } from './food'

describe('v0.25 — Comer: two a week, from trusted guides', () => {
  it('every place says where it comes from, with an address and a link', () => {
    const ids = new Set<string>()
    for (const p of FOOD) {
      expect(ids.has(p.id), p.id).toBe(false)
      ids.add(p.id)
      expect(p.refs.length, p.id).toBeGreaterThan(0)
      for (const r of p.refs) expect(r.url, p.id).toMatch(/^https:\/\//)
      expect(p.address, p.id).toBeTruthy()
      expect(p.lat).toBeGreaterThan(41.35)
      expect(p.lat).toBeLessThan(41.45)
      expect(p.lon).toBeGreaterThan(2.1)
      expect(p.lon).toBeLessThan(2.25)
    }
    expect(Date.parse(FOOD_CHECKED)).not.toBeNaN()
  })

  it('walks from the Arc de Triomf metro: the Eixample is near, Sants is far', () => {
    const arc = FOOD_FROM[0]
    const m = (id: string) => walkMinutes(arc, FOOD.find((p) => p.id === id)!)
    expect(m('betlem')).toBeLessThanOrEqual(20)
    expect(m('mont-bar')).toBeLessThanOrEqual(NEAR_MINUTES)
    expect(m('suto')).toBeGreaterThan(NEAR_MINUTES)
    expect(walkMinutes(arc, arc)).toBe(5)
  })

  it('weeks start on Monday', () => {
    expect(weekStart('2026-12-08')).toBe('2026-12-07')
    expect(weekStart('2026-12-13')).toBe('2026-12-07')
    expect(weekStart('2026-12-14')).toBe('2026-12-14')
    expect(weekIndex('2026-12-14') - weekIndex('2026-12-07')).toBe(1)
  })

  it('two near places a week, a third further away every other week, never more than 3, none repeated for 8 weeks', () => {
    const seen = new Map<string, number>()
    let thirds = 0
    for (let w = 0; w < 8; w++) {
      const d = new Date('2026-12-07T12:00:00')
      d.setDate(d.getDate() + 7 * w)
      const day = d.toISOString().slice(0, 10)
      const f = weekFood(day)
      expect(f.near).toHaveLength(2)
      for (const p of f.near) expect(walkMinutes(FOOD_FROM[0], p)).toBeLessThanOrEqual(NEAR_MINUTES)
      if (f.far) {
        thirds++
        expect(f.far.exceptional).toBe(true)
        expect(walkMinutes(FOOD_FROM[0], f.far)).toBeGreaterThan(NEAR_MINUTES)
      }
      for (const p of f.near) {
        expect(seen.has(p.id), `${p.id} repeated in week ${w}`).toBe(false)
        seen.set(p.id, w)
      }
    }
    expect(thirds).toBe(4)
    expect(weekFood('2026-12-07', { far: false }).far).toBeNull()
  })

  it('the whole city: no third (nothing is "far"), and earlier weeks never repeat this week', () => {
    expect(weekFood('2026-12-07', { from: 'all' }).far).toBeNull()
    const now = weekFood('2026-12-14')
    const past = pastFood('2026-12-14')
    expect(past.length).toBeGreaterThan(0)
    for (const p of now.near) expect(past.map((x) => x.id)).not.toContain(p.id)
  })
})
