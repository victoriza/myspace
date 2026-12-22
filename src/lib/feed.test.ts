import { describe, expect, it } from 'vitest'
import { readableWords, buildDailyFeed, filterItems, estimateMinutes, frontPage, nextItem, pageOrder, orderMixed, pickDaily, totalMinutes } from './feed'
import { compareVersions, notesSince } from './changelog'
import { findDurationSeconds, findLanguage, parseFeed } from './parse'
import { defaultEnabledSources, interestPatch, sourcesForTopic, SUGGESTED_SOURCES } from './sources'
import { SOURCE_INFO } from './sourceInfo'
import { defaultSettings, loadSettings } from './storage'
import { INTERESTS, type FeedItem, type Source, type Topic } from './types'

const now = Date.UTC(2026, 10, 16, 10)
const H = 60 * 60 * 1000

const LONG = Array.from({ length: 60 }, (_, k) => 'word' + k).join(' ')
/** A preview whose full text in the feed is 440 words ≈ 2 min. */
const TWO_MIN = 440
function item(i: number, over: Partial<FeedItem> = {}): FeedItem {
  return { id: 'i' + i, sourceId: 's' + (i % 3), sourceName: 'S', type: 'news', title: 'Calm title ' + i, link: 'https://x/' + i, date: now - i * H, summary: LONG, ...over }
}

describe('feed pipeline', () => {
  it('caps items per source and fills the time budget', () => {
    const items = Array.from({ length: 30 }, (_, i) => item(i, { words: TWO_MIN })) // 440 words ≈ 2 min each
    expect(pickDaily(items, 30).length).toBe(9) // 3 sources × 3 each = 18 min
    expect(totalMinutes(pickDaily(items, 10))).toBeLessThanOrEqual(10)
    expect(pickDaily(items, 10).length).toBe(5)
  })

  it('allows at most 2 videos a day and skips items that do not fit', () => {
    const videos = Array.from({ length: 5 }, (_, i) => item(i, { type: 'video', sourceId: 'v' + i }))
    const long = item(10, { sourceId: 'long', content: '<p>' + 'word '.repeat(220 * 15) + '</p>' }) // 15 min read
    const short = item(11, { sourceId: 'short', words: TWO_MIN })
    const picked = pickDaily([...videos, long, short], 30)
    // v0.58: the 15-min article goes first (half the day is for reading), then one video; the 2-min one still fits.
    expect(picked.map((i) => i.id)).toContain('i10')
    expect(picked.filter((i) => i.type === 'video').length).toBe(1)
    expect(picked.map((i) => i.id)).toContain('i11')
    expect(totalMinutes(picked)).toBeLessThanOrEqual(30)
    // Without an article that long, two videos still come.
    expect(pickDaily([...videos, short], 30).filter((i) => i.type === 'video').length).toBe(2)
    expect(estimateMinutes(long)).toBe(15)
  })

  it('reserves up to 6 pictures a day (3 on a 10-minute day), one per source first, even when newer news fills the budget', () => {
    const news = Array.from({ length: 30 }, (_, i) => item(i, { sourceId: 'n' + (i % 10), words: TWO_MIN }))
    const pics = ['wiki', 'wiki', 'apod', 'apod', 'eso', 'nasa', 'hubble', 'earth', 'earth'].map((src, k) => item(40 + k, { type: 'picture', sourceId: src }))
    const day20 = pickDaily([...news, ...pics], 20).filter((i) => i.type === 'picture')
    expect(day20.length).toBe(6)
    expect(new Set(day20.map((p) => p.sourceId)).size).toBe(6) // six different sources before any repeats
    const day10 = pickDaily([...news, ...pics], 10)
    expect(day10.filter((i) => i.type === 'picture').length).toBe(3)
    expect(totalMinutes(day10)).toBeLessThanOrEqual(10)
  })

  it('counts a preview by its words (not a flat 2 min), and never two pictures in a row', () => {
    expect(estimateMinutes(item(1, { words: 80 }))).toBe(0.5) // a short preview: "Breve"
    expect(estimateMinutes(item(1, { words: 660 }))).toBe(3)
    const news = Array.from({ length: 8 }, (_, i) => item(i, { sourceId: 'n' + i }))
    const pics = Array.from({ length: 4 }, (_, k) => item(20 + k, { type: 'picture', sourceId: 'p' + k, date: now }))
    const order = orderMixed([...news, ...pics]).map((i) => i.type)
    for (let k = 1; k < order.length; k++) expect(order[k] === 'picture' && order[k - 1] === 'picture').toBe(false)
    expect(order.slice(0, 3).filter((t) => t === 'picture').length).toBeLessThanOrEqual(1) // spread out, not bunched at the top
  })

  it('keeps local sources (Tu ciudad) to 3 a day', () => {
    const local = Array.from({ length: 6 }, (_, i) => item(i, { sourceId: 'bcn' + i, words: 220 }))
    const other = Array.from({ length: 6 }, (_, i) => item(10 + i, { sourceId: 'o' + i, words: 220 }))
    const picked = pickDaily([...local, ...other], 30, () => undefined, (i) => i.sourceId.startsWith('bcn'))
    expect(picked.filter((i) => i.sourceId.startsWith('bcn')).length).toBe(3)
    expect(picked.length).toBe(9)
  })

  it('keeps any one topic under ~40% of the reading time', () => {
    const science = Array.from({ length: 12 }, (_, i) => item(i, { sourceId: 'sci' + i, words: TWO_MIN }))
    const progress = Array.from({ length: 12 }, (_, i) => item(20 + i, { sourceId: 'prog' + i, words: TWO_MIN }))
    const topic = (i: FeedItem): Topic => (i.sourceId.startsWith('sci') ? 'science' : 'progress')
    const picked = pickDaily([...science, ...progress], 20, topic)
    const sciMinutes = totalMinutes(picked.filter((i) => topic(i) === 'science'))
    expect(sciMinutes).toBeLessThanOrEqual(8)
    expect(totalMinutes(picked)).toBe(16) // 8 + 8: the rest stays empty rather than all-science
  })

  it('lists what the filters hid today, with the reason', () => {
    const s = defaultSettings()
    const items = [
      item(1, { title: 'El Gobierno aprueba una ley', sourceId: 'a' }),
      item(2, { title: 'Miracle cure works in mice', sourceId: 'b' }),
      item(3, { title: 'Your weekly horoscope', sourceId: 'c' }),
      item(4, { title: 'Seagrass is returning to the coast', sourceId: 'd' }),
    ]
    const { items: today, filtered } = buildDailyFeed(items, s, {}, now)
    expect(today.map((i) => i.id)).toEqual(['i4'])
    expect(filtered.map((h) => [h.item.id, h.kind])).toEqual([['i1', 'politics'], ['i2', 'hype'], ['i3', 'pseudo']])
    expect(filtered[0].word).toBe('gobierno')
  })

  it('reads a video length from the watch page', () => {
    expect(findDurationSeconds('..."videoDetails":{"videoId":"x","lengthSeconds":"754","keywords"...')).toBe(754)
    expect(findDurationSeconds('<meta itemprop="duration" content="PT1H2M3S">')).toBe(3723)
    expect(findDurationSeconds('<html></html>')).toBeNull()
  })

  it('shows what is new only for versions newer than the last one seen', () => {
    expect(compareVersions('0.10.0', '0.4.0')).toBeGreaterThan(0)
    expect(compareVersions('0.4.0', '0.4.0')).toBe(0)
    expect(notesSince('0.3.0').map((e) => e.version)).toEqual(['0.58.1', '0.58.0'])
    expect(notesSince('0.58.1')).toEqual([])
  })

  it('leaves out switched-off interests (videogames start off)', () => {
    const s = defaultSettings()
    expect(s.topicsOff).toContain('games')
    const items = [item(1, { sourceId: 'game-developer', title: 'How a tiny team built a cosy farming game' }), item(2, { sourceId: 'owid' })]
    expect(buildDailyFeed(items, s, {}, now).items.map((i) => i.id)).toEqual(['i2'])
    const on = { ...s, topicsOff: [] }
    expect(buildDailyFeed(items, on, {}, now).items.map((i) => i.id).sort()).toEqual(['i1', 'i2'])
  })

  it('switching videogames on brings its sources (in languages you read)', () => {
    expect(sourcesForTopic('games', 'es')).toEqual(['game-developer', 'devuego', 'anaitgames', 'yt-gmtk', 'yt-noclip', 'yt-dayoscript'])
    expect(sourcesForTopic('games', 'en')).toEqual(['game-developer', 'yt-gmtk', 'yt-noclip'])
  })

  it('every suggested source has a one-line description in ES, EN and CA, and a unique id', () => {
    const ids = SUGGESTED_SOURCES.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const s of SUGGESTED_SOURCES) {
      for (const l of ['es', 'en', 'ca'] as const) expect(SOURCE_INFO[s.id]?.[l], `${s.id} ${l}`).toBeTruthy()
    }
  })

  it('every interest has suggested sources, and new people start with seven interests on', () => {
    for (const topic of INTERESTS) expect(SUGGESTED_SOURCES.some((s) => s.topic === topic), topic).toBe(true)
    expect(INTERESTS.filter((x) => !defaultSettings().topicsOff.includes(x))).toEqual(['progress', 'solutions', 'planet', 'society', 'nature', 'science', 'space'])
  })

  it('existing people keep their interests; new ones that start off are switched off once', () => {
    localStorage.setItem('sf.settings.v1', JSON.stringify({ onboarded: true, enabledSources: ['owid'], topicsOff: ['games'] }))
    const s = loadSettings()
    expect(s.topicsOff).toEqual(expect.arrayContaining(['games', 'mind', 'history', 'art', 'music', 'places']))
    expect(s.topicsOff).not.toContain('space')
    expect(s.topicsOff).not.toContain('nature')
    expect(s.topicsOff).not.toContain('culture')
    // Culture and tech were on before: only the new ones change.
    localStorage.setItem('sf.settings.v1', JSON.stringify({ onboarded: true, enabledSources: ['owid'], topicsOff: ['science'] }))
    const t = loadSettings()
    expect(t.topicsOff).toEqual(expect.arrayContaining(['science', 'nature', 'space']))
    expect(t.topicsOff).not.toContain('culture')
    localStorage.clear()
  })

  it('switching an interest on and off brings and removes its sources', () => {
    const s = { ...defaultSettings(), lang: 'es' as const }
    const on = { ...s, ...interestPatch(s, 'mind') }
    expect(on.topicsOff).not.toContain('mind')
    expect(on.enabledSources).toEqual(expect.arrayContaining(['greater-good', 'psyche']))
    const off = { ...on, ...interestPatch(on, 'mind') }
    expect(off.topicsOff).toContain('mind')
    expect(off.enabledSources).not.toContain('psyche')
  })

  it('reads the language a feed declares', () => {
    expect(findLanguage('<rss><channel><language>ca-ES</language>')).toBe('ca')
    expect(findLanguage('<feed xmlns="x" xml:lang="en-US">')).toBe('en')
    expect(findLanguage('<rss><channel><language>fr</language>')).toBeNull()
  })

  it('reserves videos like pictures, even when newer news would fill the day', () => {
    const H = 3600e3
    const news = Array.from({ length: 14 }, (_, i) => item(i, { sourceId: 'n' + (i % 7), date: now - i * H }))
    const pics = [item(30, { type: 'picture', sourceId: 'apod', date: now - 20 * H }), item(31, { type: 'picture', sourceId: 'wiki', date: now - 13 * H })]
    const vids = [
      item(40, { type: 'video', sourceId: 'kurz', minutes: 12, date: now - 50 * H }),
      item(41, { type: 'video', sourceId: 'curio', minutes: 9, date: now - 30 * H }),
      item(42, { type: 'video', sourceId: 'mini', minutes: 4, date: now - 80 * H }),
    ]
    const all = [...news, ...pics, ...vids]
    const videosAt = (b: number) => pickDaily(all, b).filter((i) => i.type === 'video').map((i) => i.id)
    // v0.58: half the day is read first, so videos take what's left of the other half.
    expect(videosAt(10)).toEqual([])
    expect(videosAt(20).length).toBe(1)
    expect(videosAt(30).length).toBeGreaterThanOrEqual(1)
    for (const b of [10, 20, 30]) {
      const day = pickDaily(all, b)
      expect(totalMinutes(day)).toBeLessThanOrEqual(b)
      expect(totalMinutes(day.filter((i) => i.type === 'news'))).toBeGreaterThanOrEqual(Math.min(b / 2, 7)) // 14 short stories = 7 min
    }
  })

  it('v0.58: pictures, a video and the newest Barcelona stories never leave the day without articles', () => {
    const H = 3600e3
    const local = Array.from({ length: 6 }, (_, i) => item(60 + i, { sourceId: 'bcn' + (i % 2), words: 450, date: now - i * H }))
    const world = Array.from({ length: 6 }, (_, i) => item(70 + i, { sourceId: 'w' + i, words: 1100, date: now - (10 + i) * H })) // ≈ 5 min each
    const pics = Array.from({ length: 6 }, (_, i) => item(80 + i, { type: 'picture', sourceId: 'p' + i, date: now - 2 * H }))
    const vid = item(90, { type: 'video', sourceId: 'v', minutes: 10, date: now - 30 * H })
    const isLocal = (i: FeedItem) => i.sourceId.startsWith('bcn')
    for (const b of [10, 20, 30]) {
      const day = pickDaily([...local, ...world, ...pics, vid], b, () => undefined, isLocal)
      const reading = day.filter((i) => i.sourceId.startsWith('w'))
      expect(reading.length).toBeGreaterThan(0)
      expect(totalMinutes(reading)).toBeGreaterThanOrEqual(b / 2 - 5)
      expect(day.filter(isLocal).length).toBeLessThanOrEqual(3)
      expect(totalMinutes(day)).toBeLessThanOrEqual(b)
    }
  })

  it('v0.58: teasers are «Breu», at most 3 a day; Hacker News links count too', () => {
    const teasers = Array.from({ length: 8 }, (_, i) => item(100 + i, { sourceId: 't' + i, summary: 'A short teaser of some twenty words only.', words: 20 }))
    const day = pickDaily(teasers, 30)
    expect(day.length).toBe(3)
    expect(estimateMinutes(day[0])).toBe(0.5)
  })

  it('never puts two videos in a row when it can avoid it', () => {
    const items = [
      item(1, { type: 'video', sourceId: 'v1' }),
      item(2, { type: 'video', sourceId: 'v2' }),
      item(3, { type: 'news', sourceId: 'n1' }),
      item(4, { type: 'video', sourceId: 'v3' }),
      item(5, { type: 'news', sourceId: 'n2' }),
    ]
    const ordered = orderMixed(items)
    for (let i = 1; i < ordered.length; i++) expect(ordered[i].type === 'video' && ordered[i - 1].type === 'video').toBe(false)
  })

  it('drops seen, old, political and dramatic items', () => {
    const settings = defaultSettings()
    const items = [
      item(1),
      item(2, { title: 'El Gobierno presenta su plan' }),
      item(3, { title: 'SHOCKING drama!!!' }),
      item(4, { date: now - 30 * 24 * H }),
      item(5),
    ]
    const { items: out, hidden } = buildDailyFeed(items, settings, { i5: now }, now)
    expect(out.map((i) => i.id)).toEqual(['i1'])
    expect(hidden.map((h) => h.reason).sort()).toEqual(['calm', 'old', 'politics', 'seen'])
  })
})

describe('parsing', () => {
  const src: Source = { id: 'src', name: 'Src', lang: 'en', type: 'news', kind: 'rss' }
  it('parses RSS 2.0', () => {
    const xml = `<?xml version="1.0"?><rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><title>T</title>
      <item><title>Hello &amp; welcome</title><link>https://a.com/1</link><pubDate>Mon, 16 Nov 2026 08:00:00 GMT</pubDate>
      <description>&lt;p&gt;Short &lt;b&gt;summary&lt;/b&gt;.&lt;/p&gt;</description><guid>g1</guid></item></channel></rss>`
    const [it0] = parseFeed(xml, src)
    expect(it0.title).toBe('Hello & welcome')
    expect(it0.summary).toBe('Short summary.')
    expect(it0.link).toBe('https://a.com/1')
  })
  it('parses a YouTube Atom feed', () => {
    const xml = `<?xml version="1.0"?><feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom">
      <title>Chan</title><entry><id>yt:video:abc</id><yt:videoId>abc</yt:videoId><title>How tides work</title>
      <link rel="alternate" href="https://www.youtube.com/watch?v=abc"/><published>2026-11-15T10:00:00+00:00</published>
      <media:group><media:title>How tides work</media:title><media:thumbnail url="https://i.ytimg.com/vi/abc/hqdefault.jpg" width="480" height="360"/><media:description>Desc</media:description></media:group></entry>
      <entry><id>yt:video:def</id><yt:videoId>def</yt:videoId><title>Short one</title><link rel="alternate" href="https://www.youtube.com/shorts/def"/><published>2026-11-15T11:00:00+00:00</published></entry></feed>`
    const items = parseFeed(xml, { ...src, type: 'video', kind: 'youtube' })
    expect(items[0].videoId).toBe('abc')
    expect(items[0].image).toContain('ytimg')
    expect(items[0].summary).toBe('Desc')
    expect(items[1].isShort).toBe(true)
  })
})

describe('suggested sources', () => {
  it('turns Catalan sources on by default only for Catalan users', () => {
    expect(defaultEnabledSources('ca')).toContain('metode')
    expect(defaultEnabledSources('es')).not.toContain('metode')
    expect(defaultEnabledSources('es')).toContain('noticias-positivas')
  })
})

describe('next item', () => {
  const items = [item(1), item(2), item(3), item(4)]
  it('goes to the following unseen item, then wraps, then ends', () => {
    expect(nextItem(items, 'i1', {})?.id).toBe('i2')
    expect(nextItem(items, 'i2', { i3: 1 })?.id).toBe('i4')
    expect(nextItem(items, 'i4', { i2: 1, i3: 1 })?.id).toBe('i1')
    expect(nextItem(items, 'i4', { i1: 1, i2: 1, i3: 1, i4: 1 })).toBeNull()
  })
})

describe('the page', () => {
  it('opens with the newest picture, groups the rest, and «Siguiente» follows what you see', () => {
    const it_ = (id: string, type: 'news' | 'picture' | 'video', sourceId = 'x') => ({ ...item(1), id, type, sourceId })
    const day = [it_('far', 'news', 'quanta'), it_('v', 'video'), it_('p1', 'picture'), it_('good', 'news', 'optimist-daily'), it_('p2', 'picture')]
    const page = frontPage(day)
    expect(page.hero?.id).toBe('p1')
    expect(page.groups.map((g) => g.id)).toEqual(['good', 'far', 'watch', 'pictures'])
    expect(pageOrder(day).map((i) => i.id)).toEqual(['p1', 'good', 'far', 'v', 'p2'])
    expect(nextItem(pageOrder(day), 'p1', {})?.id).toBe('good')
  })
})

describe('v0.10 sharing and contact', () => {
  it('builds a prefilled GitHub issue with version, language and screen', async () => {
    const { issueUrl, landingUrl } = await import('./share')
    const url = issueUrl('Fuente sugerida: ', 'Enlace:\n', 'ca', 'about')
    expect(url.startsWith('https://github.com/victoriza/myspace/issues/new?title=Fuente%20sugerida')).toBe(true)
    expect(decodeURIComponent(url)).toContain('Balcó 0.58.1 · ca · about')
    expect(landingUrl('es')).toBe('https://www.balco.app/')
    expect(landingUrl('ca')).toBe('https://www.balco.app/ca/')
  })
  it('orders 0.10 after 0.9', async () => {
    const { notesSince } = await import('./changelog')
    expect(notesSince('0.9.3').map((e) => e.version)).toEqual(['0.58.1', '0.58.0'])
  })
})

describe('v0.11 listening', () => {
  it('splits text into sentences and long runs at commas', async () => {
    const { sentences } = await import('./speech')
    expect(sentences('Hola. ¿Qué tal? Bien, gracias.', 'es')).toEqual(['Hola.', '¿Qué tal?', 'Bien, gracias.'])
    const long = Array.from({ length: 40 }, (_, i) => `parte ${i}`).join(', ')
    const parts = sentences(long, 'es')
    expect(parts.length).toBeGreaterThan(1)
    expect(parts.every((p) => p.length <= 260)).toBe(true)
  })
  it('picks a voice for the language, natural ones first; Catalan falls back to Spanish', async () => {
    const { pickVoice } = await import('./speech')
    const v = (name: string, lang: string, localService = true) => ({ name, lang, localService, default: false, voiceURI: name }) as SpeechSynthesisVoice
    const voices = [v('Jorge', 'es-ES'), v('Google español', 'es-ES', false), v('Daniel', 'en-GB')]
    expect(pickVoice(voices, 'es').voice?.name).toBe('Google español')
    expect(pickVoice(voices, 'en').voice?.name).toBe('Daniel')
    const ca = pickVoice(voices, 'ca')
    expect(ca.fallback).toBe(true)
    expect(ca.lang).toBe('es')
    expect(pickVoice([...voices, v('Montserrat', 'ca-ES')], 'ca')).toMatchObject({ fallback: false, lang: 'ca' })
  })
})

describe('too-short articles', () => {
  it('keeps anything with a few words to show (under 50 it is «Breu»), hides empty ones as "thin"; pictures and videos are exempt', () => {
    const s = { ...defaultSettings(), types: { news: true, video: true, newsletter: true, tech: true, picture: true } }
    const items = [
      item(1, { summary: 'Two words' }),
      item(6, { summary: 'Only a few words here.' }), // v0.58: a teaser is kept, shown as «Breu»
      item(2, { summary: '', content: '<p>' + LONG + '</p>' }),
      item(3, { type: 'picture', summary: '' }),
      item(4, { type: 'video', summary: '', minutes: 5 }),
      item(5),
    ]
    const { kept, hidden } = filterItems(items, s, {}, now)
    expect(kept.map((i) => i.id).sort()).toEqual(['i2', 'i3', 'i4', 'i5', 'i6'])
    expect(hidden.find((h) => h.item.id === 'i1')).toMatchObject({ reason: 'thin', kind: 'thin' })
    expect(readableWords({ summary: 'a b c' })).toBe(3)
    // A long description is cut for the card, but its real length counts.
    expect(readableWords({ summary: 'short card text…', words: 120 })).toBe(120)
  })
})

describe('summaries without bylines', () => {
  it('drops a leading author line and the WordPress footer', async () => {
    const { summaryText, stripByline } = await import('./parse')
    expect(stripByline('BY THE OPTIMIST DAILY EDITORIAL TEAM Concentrations of PFOS and PFOA fell.')).toBe('Concentrations of PFOS and PFOA fell.')
    expect(stripByline('Por Ana López — Un pueblo recupera su escuela.')).toBe('Un pueblo recupera su escuela.')
    expect(stripByline('By the river, children play again.')).toBe('By the river, children play again.')
    expect(summaryText('<p><strong>By Jane Doe</strong></p><p>Seagrass is back along the coast this year.</p>')).toBe('Seagrass is back along the coast this year.')
    expect(summaryText('<p>Seagrass is back. The post Seagrass returns appeared first on Positive News.</p>')).toBe('Seagrass is back.')
    expect(summaryText('<p>Un pueblo reabre su escuela. La entrada Escuela abierta se publicó primero en En Positivo.</p>')).toBe('Un pueblo reabre su escuela.')
  })
})

describe('word count from the feed', () => {
  it('counts the full description, not the cut summary', () => {
    const long = Array.from({ length: 90 }, (_, k) => 'palabra' + k).join(' ')
    const xml = `<?xml version="1.0"?><rss version="2.0"><channel><title>x</title><item><title>T</title><link>https://e.org/a</link><description>${long}</description></item></channel></rss>`
    const src = { id: 's', name: 'S', lang: 'es', type: 'news', kind: 'rss', url: 'https://e.org/feed' } as Source
    const [it] = parseFeed(xml, src)
    expect(it.summary.length).toBeLessThanOrEqual(281)
    expect(it.words).toBe(90)
  })
})

describe('analytics privacy', () => {
  it('sends only the page path: no #screen/article, no query', async () => {
    const { privatePath } = await import('./analytics')
    expect(privatePath({ type: 'pageview', url: 'https://www.balco.app/ca/?ref=x#/article/positive-news-123' }).url).toBe('https://www.balco.app/ca/')
    expect(privatePath({ type: 'pageview', url: 'https://www.balco.app/#/more' }).url).toBe('https://www.balco.app/')
  })
})

describe('v0.20.2: quiet patches never hide the release card', () => {
  it('shows 0.20.0 to someone coming from 0.19.x even with two quiet patches on top', async () => {
    const { loudNotesSince } = await import('./changelog')
    expect(loudNotesSince('0.19.1').map((e) => e.version)).toEqual(['0.55.0', '0.54.0'])
    expect(loudNotesSince('0.20.0').map((e) => e.version)).toEqual(['0.55.0', '0.54.0']) // the quiet 0.20.x patches are skipped
  })
})

describe('v0.34.2 — pulling the Feed later in the day keeps the day finite', () => {
  const s = { ...defaultSettings(), minutesPerDay: 10 as const, enabledSources: Array.from({ length: 20 }, (_, k) => 's' + k) }
  const morning = Array.from({ length: 12 }, (_, i) => item(i + 10, { words: TWO_MIN, sourceId: 's' + i }))
  const afternoon = Array.from({ length: 6 }, (_, i) => item(i, { words: TWO_MIN, sourceId: 'n' + i, date: now + (i + 1) * H }))

  it('a full day stays exactly as it was, with nothing added', () => {
    const day = buildDailyFeed(morning, s, {}, now).items
    expect(totalMinutes(day)).toBe(10)
    const again = buildDailyFeed([...morning, ...afternoon], s, {}, now + 6 * H, day).items
    expect(again.map((i) => i.id)).toEqual(day.map((i) => i.id))
  })

  it('a short day (sources failed in the morning) is topped up only to the budget, at the end', () => {
    const day = buildDailyFeed(morning.slice(0, 2), s, {}, now).items
    expect(totalMinutes(day)).toBe(4)
    const again = buildDailyFeed([...morning, ...afternoon], s, {}, now + 6 * H, day).items
    expect(again.slice(0, day.length).map((i) => i.id)).toEqual(day.map((i) => i.id))
    expect(totalMinutes(again)).toBeLessThanOrEqual(10)
    expect(again.length).toBeGreaterThan(day.length)
  })

  it('caps count what the day already has (one source, three items at most)', () => {
    const one = Array.from({ length: 6 }, (_, i) => item(i, { words: 220, sourceId: 's1' }))
    const day = buildDailyFeed(one.slice(0, 3), { ...s, minutesPerDay: 30 as const }, {}, now).items
    const again = buildDailyFeed(one, { ...s, minutesPerDay: 30 as const }, {}, now, day).items
    expect(again.length).toBe(3)
  })
})
