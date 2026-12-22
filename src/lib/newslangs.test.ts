import { afterEach, describe, expect, it, vi } from 'vitest'
import { filterItems } from './feed'
import { inNewsLangs, newsLangs } from './sources'
import { defaultSettings, detectNewsLangs, loadSettings } from './storage'
import type { FeedItem } from './types'

const now = Date.UTC(2026, 11, 16, 9)
const LONG = Array.from({ length: 80 }, (_, k) => 'word' + k).join(' ')
const item = (id: string, sourceId: string, over: Partial<FeedItem> = {}): FeedItem => ({
  id, sourceId, sourceName: sourceId, type: 'news', title: 'A calm title ' + id, link: 'https://x/' + id, date: now - 3600_000, summary: LONG, ...over,
})
const browser = (langs: string[]) => vi.spyOn(navigator, 'languages', 'get').mockReturnValue(langs)

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('news languages (v0.48)', () => {
  it('starts from the browser: any English → all three, else its Spanish/Catalan, else Spanish', () => {
    browser(['en-GB'])
    expect(detectNewsLangs()).toEqual(['es', 'ca', 'en'])
    browser(['ca-ES', 'es-ES', 'en-US'])
    expect(detectNewsLangs()).toEqual(['es', 'ca', 'en'])
    browser(['ca-ES', 'es'])
    expect(detectNewsLangs()).toEqual(['es', 'ca'])
    browser(['ca'])
    expect(detectNewsLangs()).toEqual(['ca'])
    browser(['es-ES'])
    expect(detectNewsLangs()).toEqual(['es'])
    browser(['fr-FR', 'de'])
    expect(detectNewsLangs()).toEqual(['es'])
    expect(defaultSettings().newsLangs).toEqual(['es'])
  })

  it('people who already use Balcó keep all three', () => {
    browser(['es-ES'])
    localStorage.setItem('sf.settings.v1', JSON.stringify({ onboarded: true, enabledSources: ['owid'] }))
    expect(loadSettings().newsLangs).toEqual(['es', 'ca', 'en'])
    localStorage.setItem('sf.settings.v1', JSON.stringify({ onboarded: true, enabledSources: ['owid'], newsLangs: ['ca'] }))
    expect(loadSettings().newsLangs).toEqual(['ca'])
  })

  it('never ends up with none, and keeps the listed order', () => {
    expect(newsLangs({ newsLangs: [] })).toEqual(['es', 'ca', 'en'])
    expect(newsLangs({})).toEqual(['es', 'ca', 'en'])
    expect(newsLangs({ newsLangs: ['en', 'es'] })).toEqual(['es', 'en'])
  })

  it('leaves out news in a language that is off, but pictures show in any', () => {
    const s = { ...defaultSettings(), newsLangs: ['es' as const] }
    expect(inNewsLangs({ lang: 'en', type: 'news' }, s)).toBe(false)
    expect(inNewsLangs({ lang: 'en', type: 'picture' }, s)).toBe(true)
    const custom = { id: 'mine', name: 'Mine', lang: 'ca' as const, type: 'news' as const, kind: 'rss' as const, custom: true }
    const { kept } = filterItems(
      [
        item('a', 'optimist-daily'), // English
        item('b', 'noticias-positivas', { type: 'newsletter' }), // Spanish
        item('c', 'nasa-apod', { type: 'picture' }), // English picture
        item('d', 'mine'), // the person's own, in Catalan
      ],
      { ...s, customSources: [custom] },
      {},
      now,
    )
    expect(kept.map((i) => i.id)).toEqual(['b', 'c'])
  })
})

describe('v0.58.2 blocked sources stay in the code, out of sight', () => {
  it('are kept with a note, and never offered, listed or switched on', async () => {
    const { ALL_SOURCES, SUGGESTED_SOURCES, defaultEnabledSources } = await import('./sources')
    const blocked = ALL_SOURCES.filter((s) => s.blocked)
    expect(blocked.map((s) => s.id).sort()).toEqual(['devuego', 'game-developer', 'hay-luz', 'hn', 'jane-goodall', 'nuvol', 'positive-news', 'sapiens', 'yt-dayoscript'])
    for (const s of blocked) {
      expect(s.blocked).toMatch(/checked \d+ \w+ 20\d\d/)
      expect(SUGGESTED_SOURCES.some((x) => x.id === s.id)).toBe(false)
      for (const l of ['es', 'en', 'ca'] as const) expect(defaultEnabledSources(l)).not.toContain(s.id)
    }
  })
})
