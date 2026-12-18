import { describe, expect, it } from 'vitest'
import { catTonight, nightOf, plantFor } from './balcony'
import { lookAt } from './sky'

describe('the balcony', () => {
  it('has a plant for every month, poinsettia at Christmas', () => {
    for (let m = 0; m < 12; m++) expect(plantFor(new Date(2027, m, 10))).toBeTruthy()
    expect(plantFor(new Date(2026, 11, 18))).toBe('poinsettia')
    expect(plantFor(new Date(2027, 4, 10))).toBe('geranium')
  })
  it('gets the cat some nights, not most, and keeps it past midnight', () => {
    let n = 0
    for (let d = 0; d < 365; d++) {
      const eve = new Date(2027, 0, 1 + d, 22)
      if (catTonight(eve)) n++
      expect(catTonight(new Date(2027, 0, 2 + d, 1))).toBe(catTonight(eve))
    }
    expect(n).toBeGreaterThan(60)
    expect(n).toBeLessThan(125)
  })
  it('is day at noon and night at 23:00', () => {
    expect(nightOf(lookAt(13))).toBe(0)
    expect(nightOf(lookAt(23))).toBe(1)
  })
})
