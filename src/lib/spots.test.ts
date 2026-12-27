import { KITS } from './citykit'
import { describe, expect, it } from 'vitest'
import { nudge, pickCalm } from './calm'
import { geoOf } from './cityweek'
import { landmarkIn, NEAR_WALK, nearSpot, SPOTS, spotId, spotOf } from './spots'
import { STAGE_VENUES } from './stage'
import { VENUES } from './venues'

describe('spots (v0.49)', () => {
  it('every cinema, music room and stage room has a place on the map, inside its city', () => {
    const keys = [...Object.values(KITS).flatMap((k) => k.cinemas.map((c) => `cine:${c.id}`)), ...VENUES.map((v) => `sala:${v.id}`), ...STAGE_VENUES.map((v) => `escena:${v.id}`)]
    for (const k of keys) expect(SPOTS[k], k).toBeDefined()
    expect(Object.keys(SPOTS).sort()).toEqual([...keys].sort())
    const edinburgh = new Set(['cine:cameo', ...STAGE_VENUES.filter((v) => v.city === 'edinburgh').map((v) => `escena:${v.id}`)])
    for (const [k, s] of Object.entries(SPOTS)) {
      if (edinburgh.has(k)) {
        expect(s.lat > 55.9 && s.lat < 55.99 && s.lon > -3.28 && s.lon < -3.1, k).toBe(true)
        continue
      }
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

describe('plans without a room (v0.49.2)', () => {
  it('a landmark in the title places the plan there', () => {
    expect(landmarkIn('El Festival de Nadal vuelve a Plaça de Catalunya: doce días gratis')?.id).toBe('placa-catalunya')
    expect(landmarkIn('40a Mostra de Vins i Caves de Catalunya a l’Arc de Triomf')?.id).toBe('arc-de-triomf')
    expect(landmarkIn('Fira de Santa Llúcia')?.id).toBe('catedral')
    expect(landmarkIn('Concierto en el Born')).toBeUndefined()
    expect(spotOf('plan', 'lloc:placa-catalunya')).toEqual({ lat: 41.387, lon: 2.17 })
    expect(nearSpot(spotOf('plan', 'lloc:arc-de-triomf'), 'barcelona').bar?.bar.name).toBe('Bodega Jané')
  })
  it('an agenda row carries its own coordinates, written into the saved plan', () => {
    expect(geoOf({ geo_epgs_4326_lat: '41.3911234', geo_epgs_4326_lon: '2.18061' })).toEqual({ lat: 41.39112, lon: 2.18061 })
    expect(geoOf({ geo_epgs_4326_lat: '', geo_epgs_4326_lon: '' })).toBeUndefined()
    expect(geoOf({ geo_epgs_4326_lat: '0', geo_epgs_4326_lon: '0' })).toBeUndefined()
    const id = spotId({ lat: 41.39112, lon: 2.18061 })
    expect(id).toBe('@41.39112,2.18061')
    expect(id.length).toBeLessThanOrEqual(40) // family links keep place ids up to 40 characters
    expect(spotOf('feria', id)).toEqual({ lat: 41.39112, lon: 2.18061 })
  })
})
