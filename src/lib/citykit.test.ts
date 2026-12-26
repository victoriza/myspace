import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cinemasIn, fetchCityWeek, foodFromIn, foodFromPatch, hasCityTab, homeCity, kitFor, KITS, startIn, travelling, travelPatch, type CityKit } from './citykit'
import { cityPatch, citySourceIds } from './sources'
import { defaultSettings, loadCityPlan, loadCityWeek, loadSettings, saveCityPlan, saveCityWeek, saveSettings } from './storage'
import { festaAt, festaDay } from './festes'
import { almanacFor } from './almanac'
import { cityById } from './sun'
import type { CityWeek } from './cityweek'
import type { SavedPlan } from './cityplan'

// A made-up second city, as a future kit would be: its own cinema, reader and starting points.
const valencia: CityKit = {
  id: 'valencia',
  cinemas: [{ id: 'filmoteca', name: 'Filmoteca', area: 'Plaça de l’Ajuntament', url: 'https://example.org/filmoteca' }],
  readWeek: async (_lang, _get, now) => week('valencia', now.getTime()),
  foodFrom: [{ id: 'mercat', name: 'Mercat Central', lat: 39.4735, lon: -0.379 }],
  defaultFoodFrom: 'mercat',
  links: () => [],
}
const week = (city: string, at: number): CityWeek => ({ city, from: '2026-12-25', at, films: [], gigs: [], agenda: [], shows: [], readings: [], secreta: [], failed: [] })
const plan = (city: string, id: string): SavedPlan => ({ city, items: [{ id, kind: 'plan', title: id, day: '2027-01-02' }] }) as SavedPlan

beforeEach(() => {
  localStorage.clear()
  KITS.valencia = valencia
})
afterEach(() => {
  delete KITS.valencia
})

describe('v0.66: one kit per city', () => {
  it('a city has a Ciudad tab only with a kit; its cinemas and week come from the kit', async () => {
    expect(hasCityTab('barcelona')).toBe(true)
    expect(hasCityTab('lisboa')).toBe(false)
    expect(cityById('lisboa')).toBeTruthy() // the sky and weather still know it
    expect(hasCityTab('valencia')).toBe(true)
    expect(cinemasIn('valencia').map((c) => c.id)).toEqual(['filmoteca'])
    expect(cinemasIn('barcelona').map((c) => c.id)).toEqual(['phenomena', 'glories'])
    expect(cinemasIn('lisboa')).toEqual([])
    expect((await fetchCityWeek('valencia', 'es', async () => ''))?.city).toBe('valencia')
    expect(await fetchCityWeek('lisboa', 'es', async () => '')).toBeNull()
    expect(kitFor('barcelona')?.skyline).toBe('barcelona')
  })
  it('festes and the season line belong to their city', () => {
    const christmas = new Date(2026, 11, 25, 19)
    expect(festaAt(christmas, 'barcelona')).toBe('nadal')
    expect(festaDay(christmas, 'barcelona')).toBe('nadal')
    expect(festaAt(christmas, 'valencia')).toBeNull()
    const odd = new Date(2026, 0, 1)
    expect(almanacFor(odd, cityById('barcelona'))?.kind).toBe('season')
    expect(almanacFor(odd, cityById('valencia'))?.kind).toBe('light')
  })
})

describe('v0.66: home and here', () => {
  it('travelling changes only where you are: Hoy’s sources and home stay', () => {
    const s = { ...defaultSettings(), ...cityPatch(defaultSettings(), { city: 'barcelona' }) }
    expect(s.homeCity).toBe('barcelona')
    const away = { ...s, ...travelPatch(s, 'valencia') }
    expect(away.city).toBe('valencia')
    expect(homeCity(away)).toBe('barcelona')
    expect(travelling(away)).toBe(true)
    expect(away.enabledSources).toEqual(s.enabledSources)
    // Switching the home news off while away leaves you where you are.
    const quiet = { ...away, ...cityPatch(away, { cityNews: false }) }
    expect(quiet.city).toBe('valencia')
    expect(quiet.enabledSources.some((id) => citySourceIds('barcelona').includes(id))).toBe(false)
    const back = { ...away, ...travelPatch(away, null) }
    expect(back.city).toBe('barcelona')
    expect(travelling(back)).toBe(false)
  })
  it('settings from before v0.66 (no homeCity) treat the city as home', () => {
    const s = { ...defaultSettings(), city: 'barcelona' }
    expect(homeCity(s)).toBe('barcelona')
    expect(travelling(s)).toBe(false)
  })
})

describe('v0.66: kept per city', () => {
  it('Tu plan: each city keeps its own; an empty plan leaves', () => {
    saveCityPlan(plan('barcelona', 'a'))
    saveCityPlan(plan('valencia', 'b'))
    expect(loadCityPlan('barcelona')?.items.map((i) => i.id)).toEqual(['a'])
    expect(loadCityPlan('valencia')?.items.map((i) => i.id)).toEqual(['b'])
    expect(loadCityPlan('lisboa')).toBeNull()
    saveCityPlan({ city: 'valencia', items: [] })
    expect(loadCityPlan('valencia')).toBeNull()
    expect(loadCityPlan('barcelona')).not.toBeNull()
  })
  it('the week: each city keeps its own, the last three cities only', () => {
    saveCityWeek(week('barcelona', 1))
    saveCityWeek(week('valencia', 2))
    expect(loadCityWeek('barcelona')?.at).toBe(1)
    expect(loadCityWeek('valencia')?.at).toBe(2)
    saveCityWeek(week('madrid', 3))
    saveCityWeek(week('lisboa', 4))
    expect(loadCityWeek('barcelona')).toBeNull()
    expect(loadCityWeek('lisboa')?.at).toBe(4)
  })
  it('Comer’s starting point: one per city, from that city’s kit', () => {
    let s = { ...defaultSettings(), city: 'barcelona' }
    expect(startIn(s)?.name).toBe('Arc de Triomf')
    s = { ...s, ...foodFromPatch(s, 'sagrada') }
    s = { ...s, city: 'valencia' }
    expect(startIn(s)?.name).toBe('Mercat Central')
    s = { ...s, ...foodFromPatch(s, 'all') }
    expect(startIn(s)).toBeNull()
    expect(foodFromIn({ ...s, city: 'barcelona' })).toBe('sagrada')
    expect(startIn({ ...s, city: 'lisboa' })).toBeNull()
  })
  it('an old single starting point is dropped when settings load', () => {
    saveSettings({ ...defaultSettings(), city: 'barcelona', foodFrom: 'sagrada' as unknown as Record<string, string> })
    expect(loadSettings().foodFrom).toBeUndefined()
  })
})
