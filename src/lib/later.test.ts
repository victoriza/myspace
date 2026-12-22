import { beforeEach, describe, expect, it } from 'vitest'
import { isLater, LATER_MAX, laterItem, laterList, markLaterRead, prune, resetLaterCache, toggleLater } from './later'
import type { FeedItem } from './types'

const item = (id: string): FeedItem => ({ id, sourceId: 's', sourceName: 'S', type: 'news', title: 'T ' + id, link: 'https://x.test/' + id, date: 0, summary: '', content: '<p>full text</p>' })
const DAY = 24 * 3600e3

describe('v0.59 para más tarde', () => {
  beforeEach(() => {
    localStorage.clear()
    resetLaterCache()
  })
  it('saves the whole story, newest first, and a second tap takes it off', () => {
    expect(toggleLater(item('a'), 1)).toBe(true)
    expect(toggleLater(item('b'), 2)).toBe(true)
    expect(laterList().map((l) => l.item.id)).toEqual(['b', 'a'])
    expect(laterItem('a')?.content).toBe('<p>full text</p>')
    resetLaterCache() // survives a new visit
    expect(isLater('a')).toBe(true)
    expect(toggleLater(item('a'), 3)).toBe(false)
    expect(isLater('a')).toBe(false)
  })
  it('a read one leaves a week after it was opened; unread ones stay', () => {
    toggleLater(item('a'), 0)
    toggleLater(item('b'), 0)
    markLaterRead('a', DAY)
    expect(prune(laterList(), 7 * DAY).map((l) => l.item.id).sort()).toEqual(['a', 'b'])
    expect(prune(laterList(), 8.5 * DAY).map((l) => l.item.id)).toEqual(['b'])
  })
  it('never more than the limit: the oldest go', () => {
    for (let i = 0; i < LATER_MAX + 5; i++) toggleLater(item('i' + i), i)
    expect(laterList().length).toBe(LATER_MAX)
    expect(isLater('i0')).toBe(false)
    expect(isLater('i' + (LATER_MAX + 4))).toBe(true)
  })
})
