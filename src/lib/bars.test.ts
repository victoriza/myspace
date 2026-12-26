import { describe, expect, it } from 'vitest'
import { BARS, BARS_SHOWN, findBar, nearBars } from './bars'

describe('v0.36 — Una caña cerca', () => {
  it('the list is classic bars only, each with a source, all in Barcelona', () => {
    expect(BARS.length).toBeGreaterThanOrEqual(15)
    for (const b of BARS.filter((x) => x.city === 'barcelona')) {
      expect(['bodega', 'taberna', 'vermuteria']).toContain(b.kind)
      expect(b.refs.length).toBeGreaterThan(0)
      expect(b.lat).toBeGreaterThan(41.33)
      expect(b.lat).toBeLessThan(41.45)
      expect(b.lon).toBeGreaterThan(2.1)
      expect(b.lon).toBeLessThan(2.23)
    }
  })

  it('from Arc de Triomf: the three closest are the Born bars, nearest first', () => {
    const near = nearBars('arc')
    expect(near).toHaveLength(BARS_SHOWN)
    expect(near.map((x) => x.bar.barrio)).toEqual(['El Born', 'El Born', 'El Born'])
    expect(near[0].bar.id).toBe('bodega-jane')
    expect(near.map((x) => x.min)).toEqual([...near.map((x) => x.min)].sort((a, b) => a - b))
  })

  it('follows the starting point: from Gràcia, the Gràcia bodegas', () => {
    expect(nearBars('gracia').every((x) => x.bar.barrio === 'Gràcia')).toBe(true)
  })

  it('the whole city as the starting point, or another city: no bars', () => {
    expect(nearBars('all')).toEqual([])
    expect(nearBars('arc', 'madrid')).toEqual([])
  })

  it('finds a bar by id', () => {
    expect(findBar('el-xampanyet')?.address).toBe('Montcada 22')
    expect(findBar('nope')).toBeUndefined()
  })
})
