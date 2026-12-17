import { describe, expect, it } from 'vitest'
import { nudge, pickCalm } from './calm'
import { CINEMAS } from './cityweek'
import { NEAR_WALK, nearSpot, SPOTS, spotOf } from './spots'
import { STAGE_VENUES } from './stage'
import { VENUES } from './venues'

describe('spots (v0.49)', () => {
  it('every cinema, music room and stage room has a place on the map, inside Barcelona', () => {
    const keys = [...CINEMAS.barcelona.map((c) => `cine:${c.id}`), ...VENUES.map((v) => `sala:${v.id}`), ...STAGE_VENUES.map((v) => `escena:${v.id}`)]
    for (const k of keys) expect(SPOTS[k], k).toBeDefined()
    expect(Object.keys(SPOTS).sort()).toEqual([...keys].sort())
    for (const [k, s] of Object.entries(SPOTS)) {
      expect(s.lat, k).toBeGreaterThan(41.32)
      expect(s.lat, k).toBeLessThan(41.47)
      expect(s.lon, k).toBeGreaterThan(2.07)
      expect(s.lon, k).toBeLessThan(2.23)
    }
  })

  it('a saved plan finds its place from its kind and place id', () => {
    expect(spotOf('cine', 'phenomena')).toBe(SPOTS['cine:phenomena'])
    expect(spotOf('escena', 'teatreneu')).toBe(SPOTS['escena:teatreneu'])
    expect(spotOf('musica', 'harlem')).toBe(SPOTS['sala:harlem'])
    expect(spotOf('comer', 'harlem')).toBeUndefined()
    expect(spotOf('cine')).toBeUndefined()
  })

  it('«Antes o después» only offers what is a short walk away', () => {
    const near = nearSpot(SPOTS['sala:harlem'], 'barcelona')
    expect(near.bar).toBeDefined()
    expect(near.bar!.min).toBeLessThanOrEqual(NEAR_WALK)
    if (near.food) expect(near.food.min).toBeLessThanOrEqual(NEAR_WALK)
    expect(nearSpot({ lat: 41.46, lon: 2.09 }, 'barcelona')).toEqual({}) // Collserola: nothing near
    expect(nearSpot(SPOTS['sala:harlem'], 'madrid')).toEqual({})
    expect(nearSpot(undefined, 'barcelona')).toEqual({})
  })
})

describe('nudges (v0.49)', () => {
  const day = [
    { kind: 'walk', rank: 2.5, at: '' },
    { kind: 'cine', rank: 3, at: '18:00' },
    { kind: 'musica', rank: 3, at: '21:00' },
    { kind: 'plan', rank: 0, at: '12:00' }, // saved
  ]
  it('rain brings indoor plans first and the walk last; saved stays first', () => {
    const dry = pickCalm(nudge(day, {}), 2).map((i) => day[i].kind)
    expect(dry).toEqual(['plan', 'walk'])
    const wet = nudge(day, { wet: true })
    expect(wet.map((i) => i.rank)).toEqual([4.5, 2.5, 3, 0])
    expect(pickCalm(wet, 2).map((i) => day[i].kind)).toEqual(['plan', 'cine'])
  })
  it('«Planes para» leans a little: films and shows in a pair, gigs with friends, nothing alone', () => {
    expect(nudge(day, { company: 'pair' }).map((i) => i.rank)).toEqual([2.5, 2.75, 3, 0])
    expect(nudge(day, { company: 'friends' }).map((i) => i.rank)).toEqual([2.5, 3, 2.75, 0])
    expect(nudge(day, { company: 'solo' })).toEqual(day)
  })
})
