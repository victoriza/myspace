import { describe, expect, it } from 'vitest'
import { ALL_SOURCES } from './sources'
import { LIBRARY_MAX, librarySources, MAX_CONTENT, mergeLibrary, PER_SOURCE, worthKeeping } from './library'
import type { FeedItem, Topic } from './types'

const DAY = 24 * 3600e3
const now = Date.UTC(2026, 11, 22)
const long = '<p>' + Array.from({ length: 300 }, (_, i) => 'word' + i).join(' ') + '</p>'
const item = (id: string, src: string, daysAgo: number, extra: Partial<FeedItem> = {}): FeedItem => ({ id, sourceId: src, sourceName: src, type: 'news', title: 'A quiet discovery ' + id, link: 'https://x.test/' + id, date: now - daysAgo * DAY, summary: 'Researchers describe it.', content: long, ...extra })
const topics: Record<string, Topic> = { sci: 'science', soc: 'society', tech: 'tech' }

describe('the library', () => {
  it('reads lasting sources only, the blocked ones too', () => {
    const ids = librarySources(ALL_SOURCES).map((s) => s.id)
    expect(ids).toContain('positive-news')
    expect(ids).toContain('nuvol')
    expect(ids).not.toContain('hn')
    expect(librarySources(ALL_SOURCES).some((s) => s.type === 'picture' || s.city)).toBe(false)
  })
  it('keeps full, calm articles; teasers and politics stay out', () => {
    expect(worthKeeping(item('a', 'sci', 1))).toBe(true)
    expect(worthKeeping(item('b', 'sci', 1, { content: '<p>Short teaser.</p>', words: 3, summary: 'Short.' }))).toBe(false)
    expect(worthKeeping(item('c', 'sci', 1, { title: 'Parliament votes on the election budget' }))).toBe(false)
  })
  it('merges without repeats, ages each topic, newest first, capped per source and overall', () => {
    const t = (id: string) => topics[id]
    const merged = mergeLibrary(
      [item('old-sci', 'sci', 100), item('old-soc', 'soc', 40), item('dup', 'sci', 5)],
      [item('dup', 'sci', 5), item('new', 'sci', 1), item('t', 'tech', 1)],
      t,
      now,
    )
    expect(merged.map((i) => i.id)).toEqual(['new', 'dup', 'old-sci'])
    const many = Array.from({ length: 300 }, (_, i) => item('s' + i, 'sci', i * 0.1))
    expect(mergeLibrary([], many, t, now).length).toBe(PER_SOURCE)
    const spread = Array.from({ length: 300 }, (_, i) => item('x' + i, 'src' + (i % 30), 1))
    expect(mergeLibrary([], spread, () => 'science', now).length).toBe(LIBRARY_MAX)
  })
  it('cuts very long texts at a paragraph', () => {
    const huge = Array.from({ length: 400 }, (_, k) => `<p>Paragraph ${k} ${'word '.repeat(40)}</p>`).join('')
    const [i] = mergeLibrary([], [item('h', 'sci', 1, { content: huge })], () => 'science', now)
    expect(i.content!.length).toBeLessThanOrEqual(MAX_CONTENT)
    expect(i.content!.endsWith('</p>')).toBe(true)
  })
})

describe('the library in the app', () => {
  it('takes only well-formed stories and marks them', async () => {
    const { cleanLibrary } = await import('./libraryStore')
    const ok = item('ok', 'nuvol', 50)
    const out = cleanLibrary({ items: [ok, { id: 'x' }, { ...ok, id: 'js', link: 'javascript:alert(1)' }] })
    expect(out.map((i) => i.id)).toEqual(['ok'])
    expect(out[0].library).toBe(true)
    expect(() => cleanLibrary('<html>')).toThrow()
  })
  it('only fills the time the new stories leave, and old library stories still count', async () => {
    const { pickDaily, filterItems } = await import('./feed')
    const { defaultSettings } = await import('./storage')
    const fresh = Array.from({ length: 3 }, (_, i) => item('n' + i, 'ethic', 0.1, { content: '<p>' + 'w '.repeat(440) + '</p>' }))
    const lib = Array.from({ length: 6 }, (_, i) => ({ ...item('l' + i, 'nuvol', 30 + i, { content: '<p>' + 'w '.repeat(440) + '</p>' }), library: true }))
    const s = { ...defaultSettings(), enabledSources: ['ethic'] }
    const { kept } = filterItems([...fresh, ...lib], s, {}, now)
    expect(kept.filter((i) => i.library).length).toBe(6) // a month old is fine for the library
    const day = pickDaily(kept, 20)
    expect(day.slice(0, 3).every((i) => !i.library)).toBe(true)
    expect(day.some((i) => i.library)).toBe(true)
  })
})
