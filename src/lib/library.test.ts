import { describe, expect, it } from 'vitest'
import { ALL_SOURCES } from './sources'
import { librarySlice, SLICE_SIZE, librarySources, MAX_CONTENT, mergeLibrary, PER_LIBRARY_ONLY, PER_SOURCE, storyOfDay, worthKeeping } from './library'
import { defaultSettings } from './storage'
import { filterItems } from './feed'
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
      [item('old-sci', 'sci', 300), item('old-soc', 'soc', 70), item('dup', 'sci', 5)],
      [item('dup', 'sci', 5), item('new', 'sci', 1), item('t', 'tech', 1)],
      t,
      now,
    )
    expect(merged.map((i) => i.id)).toEqual(['new', 'dup', 'old-sci'])
    const many = Array.from({ length: 300 }, (_, i) => item('s' + i, 'sci', i * 0.1))
    expect(mergeLibrary([], many, t, now).length).toBe(PER_SOURCE)
    // v0.65: no overall cap — 40 sources × 25 all stay; lifetimes and the per-source cap decide.
    const spread = Array.from({ length: 1000 }, (_, i) => item('x' + i, 'src' + (i % 40), 1))
    expect(mergeLibrary([], spread, () => 'science', now).length).toBe(1000)
  })
  it('cuts very long texts at a paragraph', () => {
    const huge = Array.from({ length: 400 }, (_, k) => `<p>Paragraph ${k} ${'word '.repeat(40)}</p>`).join('')
    const [i] = mergeLibrary([], [item('h', 'sci', 1, { content: huge })], () => 'science', now)
    expect(i.content!.length).toBeLessThanOrEqual(MAX_CONTENT)
    expect(i.content!.endsWith('</p>')).toBe(true)
  })
})

describe('v0.61: Wikipedia and stories in the library', () => {
  it('library-only sources are never listed or fetched, and keep their own time and caps', () => {
    expect(librarySources(ALL_SOURCES).some((s) => s.libraryOnly)).toBe(false)
    const wiki = Array.from({ length: 30 }, (_, i) => item('w' + i, 'wiki-best-ca', 100 + i * 0.1))
    const merged = mergeLibrary([], wiki, () => undefined, now)
    expect(merged.length).toBe(PER_LIBRARY_ONLY)
    expect(mergeLibrary([], [item('w-old', 'wiki-best-ca', 800)], () => undefined, now)).toEqual([])
  })
  it('newer articles never push the stories out', () => {
    const stories = Array.from({ length: 8 }, (_, i) => item('s' + i, 'story-ca', 900, { story: true }))
    const spread = Array.from({ length: 1000 }, (_, i) => item('x' + i, 'src' + (i % 40), 1))
    const merged = mergeLibrary(stories, spread, (id) => (id.startsWith('src') ? 'science' : undefined), now)
    expect(merged.filter((i) => i.story).length).toBe(8)
  })
  it('one story a day: the same all day, unread ones first, round again when all are read', () => {
    const st = ['a', 'b', 'c'].map((id) => item(id, 'story-es', 1, { story: true }))
    const today = storyOfDay(st, '2026-12-22', {})!
    expect(storyOfDay(st, '2026-12-22', {})!.id).toBe(today.id)
    const seen = { a: 1, b: 1 }
    expect(storyOfDay(st, '2026-12-22', seen)!.id).toBe('c')
    expect(storyOfDay(st, '2026-12-22', { a: 1, b: 1, c: 1 })).toBeDefined()
    expect(storyOfDay([], '2026-12-22', {})).toBeUndefined()
  })
  it('a library article keeps its source’s language, blocked and library-only sources too', () => {
    const s = { ...defaultSettings(), newsLangs: ['es' as const] }
    const ca = item('wca', 'wiki-best-ca', 1, { library: true })
    const es = item('wes', 'wiki-best-es', 1, { library: true })
    const nuvol = item('n', 'nuvol', 1, { library: true })
    const kept = filterItems([ca, es, nuvol], { ...s, hidePolitics: false }, {}, now).kept.map((i) => i.id)
    expect(kept).toEqual(['wes'])
  })
})

describe('v0.64: a big library, a little each day', () => {
  it('a small library is looked at whole; a big one about SLICE_SIZE a day, every entry once over the turns', () => {
    const few = Array.from({ length: SLICE_SIZE }, (_, i) => item('f' + i, 'aeon', 1))
    expect(librarySlice(few, '2026-12-22')).toHaveLength(SLICE_SIZE)
    for (const total of [600, 2000]) {
      const many = Array.from({ length: total }, (_, i) => item('m' + i, 'aeon', 1))
      const tale = item('s', 'story-es', 0, { story: true })
      const slices = Math.ceil(total / SLICE_SIZE)
      const seen = new Set<string>()
      for (let d = 0; d < slices; d++) {
        const slice = librarySlice([...many, tale], new Date(now + d * DAY).toISOString().slice(0, 10))
        expect(slice).toContain(tale)
        const arts = slice.filter((i) => !i.story)
        expect(arts.length).toBeGreaterThan(SLICE_SIZE * 0.6)
        expect(arts.length).toBeLessThan(SLICE_SIZE * 1.4)
        for (const a of arts) {
          expect(seen.has(a.id)).toBe(false)
          seen.add(a.id)
        }
      }
      expect(seen.size).toBe(total)
    }
  })
  it('library articles skip the calm and politics filters (done on the PC), but not the person’s own blocked words', () => {
    const s = { ...defaultSettings(), blockWords: ['tortilla'] }
    const pol = item('p', 'positive-news', 1, { library: true, title: 'Parliament votes on the election budget' })
    const own = item('o', 'positive-news', 1, { library: true, title: 'The perfect tortilla' })
    const kept = filterItems([pol, own], s, {}, now).kept.map((i) => i.id)
    expect(kept).toEqual(['p'])
  })
})

describe('the library in the app', () => {
  it('v0.62: entries are checked one by one, and come back as the day’s stories', async () => {
    const { cleanEntries, fromEntry, toEntry } = await import('./libraryFormat')
    const ok = toEntry(item('ok', 'positive-news', 50), 'en', now - 3 * DAY)
    const out = cleanEntries({ entries: [ok, { id: 'x' }, { ...ok, id: 'js', link: 'javascript:alert(1)' }, { ...ok, id: 'xx', lang: 'fr' }] })
    expect(out.map((e) => e.id)).toEqual(['ok'])
    const back = fromEntry(out[0])
    expect(back).toMatchObject({ id: 'ok', library: true, date: now - 50 * DAY, addedAt: now - 3 * DAY })
    expect(back.timeless).toBeUndefined()
    const wiki = fromEntry(toEntry(item('w', 'wiki-best-ca', 0, { credit: 'CC BY-SA' }), 'ca', now - DAY))
    expect(wiki).toMatchObject({ timeless: true, date: now - DAY, credit: 'CC BY-SA' })
    expect(fromEntry(toEntry(item('s', 'story-es', 0, { story: true }), 'es', now)).story).toBe(true)
    expect(() => cleanEntries('<html>')).toThrow()
  })
  it('v0.62/v0.65: parts of a few hundred KB, stories apart, by month, named by their content', async () => {
    const { splitParts, toEntry, cleanIndex, PART_NAME } = await import('./libraryFormat')
    const hash = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(16).padStart(10, '0') }
    const big = '<p>' + 'word '.repeat(4000) + '</p>'
    // 90 articles published over three months (one every day), added to the library today.
    const entries = Array.from({ length: 90 }, (_, i) => toEntry(item('a' + i, 'positive-news', 90 - i, { content: big }), 'en', now))
    const stories = [toEntry(item('s1', 'story-es', 0, { story: true }), 'es', now)]
    const parts = splitParts([...entries, ...stories], hash, 100_000)
    expect(parts.every((p) => p.json.length < 130_000)).toBe(true)
    expect(parts.filter((p) => p.ref.kind === 'stories')).toHaveLength(1)
    expect(parts.every((p) => PART_NAME.test(p.ref.name))).toBe(true)
    expect(parts.reduce((n, p) => n + p.ref.count, 0)).toBe(91)
    const months = (json: string) => new Set((JSON.parse(json).entries as { published: number }[]).map((e) => new Date(e.published).toISOString().slice(0, 7)))
    expect(parts.filter((p) => p.ref.kind === 'items').every((p) => months(p.json).size === 1)).toBe(true)
    // A run that adds today's article and drops the oldest: the months in between keep their parts and names.
    const next = splitParts([...entries.slice(1), toEntry(item('new', 'positive-news', 0, { content: big }), 'en', now), ...stories], hash, 100_000)
    const kept = new Set(next.map((p) => p.ref.name))
    const middle = parts.filter((p) => p.ref.kind === 'items' && [...months(p.json)][0] === '2026-11')
    expect(middle.length).toBeGreaterThan(0)
    expect(middle.every((p) => kept.has(p.ref.name))).toBe(true)
    expect(cleanIndex({ version: 2, builtAt: now, parts: [parts[0].ref, { name: '../secrets', kind: 'items' }] }).parts).toHaveLength(1)
    expect(() => cleanIndex({ version: 1, items: [] })).toThrow()
  })
  it('v0.62: the phone downloads only the parts it hasn’t got, and drops the ones that left', async () => {
    const { resetKvMemory } = await import('./kv')
    const { setFamilyKey } = await import('./familyKey')
    const { libraryItems, LIBRARY_EVERY } = await import('./libraryStore')
    const { toEntry, LIBRARY_VERSION } = await import('./libraryFormat')
    resetKvMemory()
    setFamilyKey('family-key-for-tests-0123')
    const part = (ids: string[]) => ({ version: LIBRARY_VERSION, entries: ids.map((id) => toEntry(item(id, 'positive-news', 2), 'en', now)) })
    const files: Record<string, unknown> = { 'items-aaaaaaaaaa.json': part(['a', 'b']), 'items-bbbbbbbbbb.json': part(['c']) }
    let index = { version: 2, builtAt: now, parts: [{ name: 'items-aaaaaaaaaa.json', kind: 'items' }, { name: 'items-bbbbbbbbbb.json', kind: 'items' }] }
    const asked: string[] = []
    const realFetch = globalThis.fetch
    globalThis.fetch = (async (url: string) => {
      asked.push(url)
      const name = new URL(url, 'https://x.test').searchParams.get('part')
      return new Response(JSON.stringify(name ? files[name] : index))
    }) as typeof fetch
    try {
      const first = await libraryItems(now)
      expect(first.items.map((i) => i.id).sort()).toEqual(['a', 'b', 'c'])
      expect(asked.filter((u) => u.includes('part=')).length).toBe(2)
      // Within 12 hours: nothing asked.
      asked.length = 0
      await libraryItems(now + 3600e3)
      expect(asked).toEqual([])
      // A new library: one part stays, one leaves, one is new — only the new one is downloaded.
      files['items-cccccccccc.json'] = part(['d'])
      index = { ...index, parts: [index.parts[0], { name: 'items-cccccccccc.json', kind: 'items' }] }
      const later = await libraryItems(now + LIBRARY_EVERY + 1)
      expect(later.items.map((i) => i.id).sort()).toEqual(['a', 'b', 'd'])
      expect(asked.filter((u) => u.includes('part='))).toEqual(['/api/library?part=items-cccccccccc.json'])
      // Offline: the saved library.
      expect((await libraryItems(now + 2 * LIBRARY_EVERY, true)).items).toHaveLength(3)
    } finally {
      globalThis.fetch = realFetch
    }
  })
  it('only fills the time the new stories leave, and old library stories still count', async () => {
    const { pickDaily, filterItems } = await import('./feed')
    const { defaultSettings } = await import('./storage')
    const fresh = Array.from({ length: 3 }, (_, i) => item('n' + i, 'ethic', 0.1, { content: '<p>' + 'w '.repeat(440) + '</p>' }))
    const lib = Array.from({ length: 6 }, (_, i) => ({ ...item('l' + i, 'positive-news', 30 + i, { content: '<p>' + 'w '.repeat(440) + '</p>' }), library: true }))
    const s = { ...defaultSettings(), enabledSources: ['ethic'] }
    const { kept } = filterItems([...fresh, ...lib], s, {}, now)
    expect(kept.filter((i) => i.library).length).toBe(6) // a month old is fine for the library
    const day = pickDaily(kept, 20)
    expect(day.slice(0, 3).every((i) => !i.library)).toBe(true)
    expect(day.some((i) => i.library)).toBe(true)
  })
})

describe('v0.64.1: read library articles are remembered for a year', () => {
  it('a library article read long ago is still "seen"; an ordinary one is forgotten after a month', async () => {
    const { rememberLong, loadSeen, saveSeen } = await import('./storage')
    localStorage.clear()
    const old = Date.now() - 200 * DAY
    saveSeen({ plain: old })
    rememberLong('lib', old)
    const seen = loadSeen()
    expect(seen.lib).toBe(old)
    expect(seen.plain).toBeUndefined()
  })
})
