import { describe, expect, it } from 'vitest'
import { markOpened, tabFrom, takeJustOpened } from './motion'

describe('v0.18 — motion helpers', () => {
  it('the card you just opened is remembered once', () => {
    markOpened('a')
    expect(takeJustOpened()).toBe('a')
    expect(takeJustOpened()).toBeNull()
  })
  it('the sun dot travels from the last tab, not on the first screen or the same tab', () => {
    expect(tabFrom(0)).toBeNull()
    expect(tabFrom(2)).toBe(0)
    expect(tabFrom(2)).toBeNull()
    expect(tabFrom(1)).toBe(2)
  })
})
