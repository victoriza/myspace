import { describe, expect, it } from 'vitest'
import { wikiStart, WIKI_LETTERS, readArticle, readStory, STORIES, storyUrl, STORY_WORDS, summaryOf, trimWiki, WIKI_CREDIT, wikiOk, worthOpening } from './more'
import type { FeedItem } from '../src/lib/types'

const para = (n: number, word = 'calm') => `<p>${Array.from({ length: n }, (_, i) => `${word}${i}`).join(' ')}.</p>`
const page = (body: string) => `<!doctype html><html><head><title>A walk in the hills</title><meta property="og:image" content="https://x.test/hills.jpg"></head><body><nav><a href="/">Home</a> <a href="/about">About</a></nav><article><h1>A walk in the hills</h1>${body}</article><footer>© Site</footer></body></html>`
const teaser = (extra: Partial<FeedItem> = {}): FeedItem => ({ id: 't', sourceId: 'aeon', sourceName: 'Aeon', type: 'news', title: 'How forests remember', link: 'https://aeon.co/essays/forests', date: 0, summary: 'A short teaser.', words: 3, ...extra })

describe('full text from the article’s page', () => {
  it('keeps the main text and the page’s picture', () => {
    const r = readArticle(page(para(200) + para(200) + para(100)), 'https://aeon.co/essays/forests')!
    expect(r.words).toBeGreaterThan(450)
    expect(r.image).toBe('https://x.test/hills.jpg')
    expect(r.content).not.toContain('About')
  })
  it('a short page (a paywall or another teaser) gives nothing', () => {
    expect(readArticle(page(para(60)), 'https://x.test/a')).toBeNull()
  })
  it('opens only calm teasers with a web link', () => {
    expect(worthOpening(teaser(), 50, 3)).toBe(true)
    expect(worthOpening(teaser(), 50, 400)).toBe(false)
    expect(worthOpening(teaser({ link: 'mailto:x' }), 50, 3)).toBe(false)
    expect(worthOpening(teaser({ title: 'Parliament votes on the election budget' }), 50, 3)).toBe(false)
  })
})

describe('Wikipedia’s best articles', () => {
  it('calm subjects only; never wars, crimes or politics', () => {
    expect(wikiOk('en', 'Bee hummingbird', 'The smallest bird in the world.', ['Category:Birds of Cuba'])).toBe(true)
    expect(wikiOk('en', 'Taxi Driver (collection)', 'A comics collection.', ['Category:Comics'])).toBe(false)
    expect(wikiOk('en', 'Battle of the Somme', 'A battle of the First World War.', ['Category:Battles of World War I'])).toBe(false)
    expect(wikiOk('es', 'Logística británica en la campaña de Normandía', 'Durante la guerra…', ['Categoría:Batallas de la Segunda Guerra Mundial'])).toBe(false)
    expect(wikiOk('es', 'Colibrí zunzuncito', 'Un ave de Cuba.', ['Categoría:Aves de Cuba'])).toBe(true)
    expect(wikiOk('es', 'Ácido desoxirribonucleico', 'Una molécula.', ['Categoría:Genética'])).toBe(true)
    expect(wikiOk('es', 'Acrópolis de Atenas', 'Una ciudadela.', ['Categoría:Arquitectura de Grecia del siglo V a. C.'])).toBe(true)
    expect(wikiOk('es', '7 World Trade Center', 'Un rascacielos.', ['Categoría:Rascacielos de Manhattan', 'Categoría:Atentados del 11 de septiembre de 2001'])).toBe(false)
    expect(wikiOk('es', 'Blade Runner', 'Una película.', ['Categoría:Películas de ciencia ficción'])).toBe(false)
    // Catalan's categories are already calm subjects: only the words decide.
    expect(wikiOk('ca', 'Pa', 'El pa és un aliment.', [])).toBe(true)
    expect(wikiOk('ca', 'Setge de Barcelona', 'Un episodi de la guerra.', [])).toBe(false)
    // "warm" is not "war".
    expect(wikiOk('en', 'Gulf Stream', 'A warm ocean current.', ['Category:Ocean currents', 'Category:Rivers'])).toBe(true)
  })
  it('keeps the reading part: up to the references, cut at a paragraph', () => {
    const html = `<p>Lead.</p><h2 data-mw-anchor="x">Description</h2>${para(900)}${para(900)}<h2>History</h2>${para(300)}<h2>Referències</h2><ul><li>Ref</li></ul>`
    const r = trimWiki(html, 1400)
    expect(r.content).toContain('Description')
    expect(r.content).not.toContain('History')
    expect(r.content).not.toContain('Ref</li>')
    expect(r.content).not.toContain('data-mw')
    expect(r.content).not.toContain(WIKI_CREDIT.ca) // v0.62: the credit is its own field, shown under the text
    expect(r.words).toBeGreaterThanOrEqual(1400)
  })
  it('a short article keeps everything but its references', () => {
    const r = trimWiki(`<p>Lead.</p>${para(300)}<h2>See also</h2><ul><li>Other</li></ul>`)
    expect(r.content).not.toContain('Other')
    expect(r.words).toBeGreaterThan(300)
  })
})

describe('public-domain stories', () => {
  it('a hand-picked list in the three languages, each with its author', () => {
    for (const l of ['ca', 'es', 'en'] as const) expect(STORIES.filter((s) => s.lang === l).length).toBeGreaterThanOrEqual(6)
    expect(STORIES.every((s) => s.author && s.page)).toBe(true)
    expect(new Set(STORIES.map((s) => s.lang + s.page)).size).toBe(STORIES.length)
    expect(storyUrl({ lang: 'ca', page: "D'aquí i d'allà/El pati blau", author: 'Santiago Rusiñol' })).toBe("https://ca.wikisource.org/wiki/D'aqu%C3%AD_i_d'all%C3%A0%2FEl_pati_blau")
  })
  it('takes the text out of a Wikisource page, without its header and page numbers', () => {
    const html = `<html><body><div class="ws-noexport">Edition notes</div><div id="headertemplate">Header</div><div class="mw-parser-output"><h1>El pati blau</h1>${para(500, 'blau')}<span class="pagenum">12</span>${para(400, 'pati')}</div></body></html>`
    const r = readStory(html, 'https://ca.wikisource.org/wiki/X')!
    expect(r.words).toBeGreaterThan(STORY_WORDS.min)
    expect(r.content).not.toContain('Edition notes')
    expect(r.content).not.toContain('>12<')
  })
  it('too short or too long is not an evening’s story', () => {
    expect(readStory(`<html><body><article>${para(100)}</article></body></html>`, 'https://x.test/')).toBeNull()
  })
  it('summaries are the first words', () => {
    expect(summaryOf('<p>One two three.</p>')).toBe('One two three.')
    expect(summaryOf(para(200)).length).toBeLessThanOrEqual(281)
  })
  it('starts each look in a category at a random letter', () => {
    expect(wikiStart(() => 0)).toBe('A')
    expect(wikiStart(() => 0.9999)).toBe('Z')
    expect(new Set(Array.from({ length: 400 }, () => wikiStart())).size).toBe(WIKI_LETTERS.length)
  })
})
