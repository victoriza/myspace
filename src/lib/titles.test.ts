import { describe, expect, it } from 'vitest'
import { calmCase, isShouting, lineup } from './titles'

describe('v0.23.1: calmer titles', () => {
  it('turns capitals into normal case, leaves normal titles alone', () => {
    expect(calmCase('MARTES MANOUCHE #209')).toBe('Martes Manouche #209')
    expect(calmCase('DENYS HORDOVSKYI QUINTET w/ JORDI SÁNCHEZ')).toBe('Denys Hordovskyi Quintet w/ Jordi Sánchez')
    expect(calmCase('La Jam de Jazz')).toBe('La Jam de Jazz')
    expect(calmCase('Kid Kapichi')).toBe('Kid Kapichi')
    expect(isShouting('NOFX')).toBe(false) // too short to judge
  })

  it('shortens a line-up to two names and how many more', () => {
    expect(lineup('David Sanchez . Violeta Barrio . Alberto Farragi . Alvaro Lopez')).toEqual({ names: ['David Sanchez', 'Violeta Barrio'], more: 2 })
    expect(lineup('Garage night: tres bandas de Sants')).toBeNull()
    expect(lineup('Rikas')).toBeNull()
  })
})
