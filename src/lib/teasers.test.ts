import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FeedItem } from './types'

const pages: Record<string, string> = {}
let asked: string[] = []
vi.mock('./fetchers', () => ({
  viaRelay: async (url: string) => {
    asked.push(url)
    if (!(url in pages)) throw new Error('relay 502')
    return pages[url]
  },
}))

const { readTeasers, teaserCandidates, PAGES_PER_SOURCE } = await import('./teasers')
const { resetKvMemory } = await import('./kv')

const now = Date.UTC(2026, 11, 22, 10)
const article = (n: number) => `<html><head><title>T</title><meta property="og:image" content="https://x.test/p.jpg"></head><body><nav>Home</nav><article><h1>T</h1>${Array.from({ length: 6 }, (_, k) => `<p>${Array.from({ length: n / 6 }, (_, i) => `word${k}${i}`).join(' ')}.</p>`).join('')}</article></body></html>`
const hn = (id: number, url: string, extra: Partial<FeedItem> = {}): FeedItem => ({ id: `hn::${id}`, sourceId: 'hn', sourceName: 'Hacker News', type: 'tech', title: `A tool for gardens ${id}`, link: url, date: now - id * 60e3, summary: new URL(url).hostname, ...extra })

describe('v0.63: teasers get their article’s own text', () => {
  beforeEach(() => {
    resetKvMemory()
    asked = []
    for (const k of Object.keys(pages)) delete pages[k]
  })
  it('a readable page becomes the full article; a paywall or a failing page stays a teaser', async () => {
    pages['https://a.test/post'] = article(600)
    pages['https://b.test/paywall'] = article(60)
    const items = [hn(1, 'https://a.test/post'), hn(2, 'https://b.test/paywall'), hn(3, 'https://c.test/down')]
    const out = await readTeasers(items, { seen: {}, now })
    expect(out[0].words).toBeGreaterThan(500)
    expect(out[0].content).toContain('word00')
    expect(out[0].summary).not.toBe('a.test')
    expect(out[0].image).toBe('https://x.test/p.jpg')
    expect(out[1].words).toBeUndefined()
    expect(out[2].words).toBeUndefined()
  })
  it('each page is read once and remembered; offline only what was kept', async () => {
    pages['https://a.test/post'] = article(600)
    await readTeasers([hn(1, 'https://a.test/post')], { seen: {}, now })
    asked = []
    const again = await readTeasers([hn(1, 'https://a.test/post')], { seen: {}, now: now + 3600e3 })
    expect(asked).toEqual([])
    expect(again[0].words).toBeGreaterThan(500)
    const off = await readTeasers([hn(1, 'https://a.test/post'), hn(9, 'https://z.test/x')], { seen: {}, now, offline: true })
    expect(asked).toEqual([])
    expect(off[0].words).toBeGreaterThan(500)
  })
  it('only recent, unseen, calm teasers, a few per source', () => {
    const many = Array.from({ length: 10 }, (_, i) => hn(i + 1, `https://a.test/${i}`))
    expect(teaserCandidates(many, {}, now)).toHaveLength(PAGES_PER_SOURCE)
    const full = hn(20, 'https://a.test/full', { words: 400 })
    const old = hn(21, 'https://a.test/old', { date: now - 10 * 24 * 3600e3 })
    const seen = hn(22, 'https://a.test/seen')
    const politics = hn(23, 'https://a.test/vote', { title: 'Parliament votes on the election budget' })
    expect(teaserCandidates([full, old, seen, politics], { 'hn::22': 1 }, now)).toEqual([])
  })
})
