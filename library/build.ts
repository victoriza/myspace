/**
 * Builds Balcó's library on Victor's PC (see project doc `proposal-library.md`).
 *
 *   npm run library                    reads the sources, writes ../myspace-library/index.json and parts/
 *   npm run library -- --push          … and commits + pushes it to victoriza/myspace-library
 *   npm run library -- --out <folder>  another clone of the library repository
 *
 * Reads every lasting source, the blocked ones too (a home connection gets past their anti-bot walls), keeps full,
 * calm articles, merges them with the library already there and writes one file.
 * v0.61: also opens the article's own page when a feed only sends a teaser, adds a few of Wikipedia's best articles
 * in each language, and the hand-picked public-domain stories (library/more.ts).
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { JSDOM } from 'jsdom'

const { window } = new JSDOM('')
Object.assign(globalThis, { DOMParser: window.DOMParser, Node: window.Node })

const { parseFeed } = await import('../src/lib/parse')
const { ALL_SOURCES, anySource } = await import('../src/lib/sources')
const { readableWords, MIN_WORDS } = await import('../src/lib/feed')
const { librarySources, mergeLibrary, worthKeeping } = await import('../src/lib/library')
const more = await import('./more')
const fmt = await import('../src/lib/libraryFormat')
type FeedItem = import('../src/lib/types').FeedItem
type Lang = import('../src/lib/types').Lang

const args = process.argv.slice(2)
const outDir = resolve(args.includes('--out') ? args[args.indexOf('--out') + 1] : join(import.meta.dirname, '..', '..', 'myspace-library'))
const indexFile = join(outDir, 'index.json')
const partsDir = join(outDir, 'parts')
/** v0.60's single file: read once to keep what it gathered, then replaced by the index and parts. */
const oldFile = join(outDir, 'library.json')
const push = args.includes('--push')

// A browser's headers: some sites only answer what looks like a person's Chrome (v0.61).
const BROWSER = {
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'accept-language': 'es-ES,es;q=0.9,ca;q=0.8,en;q=0.7',
  'sec-ch-ua': '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
  'sec-ch-ua-mobile': '?0',
  'sec-ch-ua-platform': '"Windows"',
  'upgrade-insecure-requests': '1',
}
const FEED_HEADERS = { ...BROWSER, accept: 'application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5' }
const PAGE_HEADERS = {
  ...BROWSER,
  accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'sec-fetch-dest': 'document',
  'sec-fetch-mode': 'navigate',
  'sec-fetch-site': 'none',
  'sec-fetch-user': '?1',
}
// Wikimedia asks for an honest name with a way to reach us, and refuses made-up browsers.
const WIKI_HEADERS = { 'user-agent': more.WIKI_UA, 'accept-language': 'es-ES,es;q=0.9,ca;q=0.8,en;q=0.7' }

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const get = (url: string, headers: Record<string, string>) => fetch(url, { headers, redirect: 'follow', signal: AbortSignal.timeout(20_000) })

function readOld(): FeedItem[] {
  if (existsSync(indexFile)) {
    const index = fmt.cleanIndex(JSON.parse(readFileSync(indexFile, 'utf8')))
    return index.parts.flatMap((p) => fmt.cleanEntries(JSON.parse(readFileSync(join(partsDir, p.name), 'utf8')))).map(fmt.fromEntry)
  }
  if (existsSync(oldFile)) {
    const v1 = JSON.parse(readFileSync(oldFile, 'utf8')) as { builtAt: number; items: FeedItem[] }
    return v1.items.map((i) => ({ ...i, addedAt: i.addedAt ?? v1.builtAt }))
  }
  return []
}
// v0.64: older entries are checked again at today's (strictest) level, so the phone can trust every article.
const oldItems = readOld().filter((i) => i.story || i.sourceId.startsWith('wiki-best-') || worthKeeping(i))
const addedAt = new Map(oldItems.map((i) => [i.id, i.addedAt]))
const known = new Set(addedAt.keys())
const sources = librarySources(ALL_SOURCES)
const topicOf = new Map(ALL_SOURCES.map((s) => [s.id, s.topic]))
const now = Date.now()
const fresh: FeedItem[] = []
const report: string[] = []

/* ------------------------------------------------------------------ the sources' feeds */

async function read(s: (typeof sources)[number]) {
  try {
    const res = await get(s.url!, FEED_HEADERS)
    if (!res.ok) return report.push(`✗ ${s.name}: ${res.status}`)
    const items = parseFeed(await res.text(), s)
    const good: FeedItem[] = []
    let opened = 0
    let fromPages = 0
    for (const item of items) {
      if (worthKeeping(item)) {
        good.push(item)
        continue
      }
      // v0.61: a teaser — open the article's own page (once: what's already in the library isn't opened again).
      if (opened >= more.PAGES_PER_SOURCE || known.has(item.id) || !more.worthOpening(item, MIN_WORDS, readableWords(item))) continue
      opened++
      try {
        const page = await get(item.link, PAGE_HEADERS)
        if (!page.ok) continue
        const art = more.readArticle(await page.text(), page.url)
        if (!art) continue
        const full = { ...item, content: art.content, words: art.words, image: item.image ?? art.image }
        if (worthKeeping(full)) {
          good.push(full)
          fromPages++
        }
      } catch {
        /* that page didn't open: the next one may */
      }
    }
    fresh.push(...good)
    const pages = fromPages ? `, ${fromPages} from their pages` : opened ? `, none of ${opened} pages readable` : ''
    report.push(`${good.length ? '✓' : '·'} ${s.name}: ${good.length} of ${items.length}${pages}${s.blocked ? ' (blocked for servers)' : ''}`)
  } catch (e) {
    report.push(`✗ ${s.name}: ${(e as Error).message}`)
  }
}

// Four at a time: quick, and gentle with the sites.
for (let i = 0; i < sources.length; i += 4) await Promise.all(sources.slice(i, i + 4).map(read))

/* ------------------------------------------------------------------ Wikipedia's best articles */

async function wikiApi(lang: Lang, params: Record<string, string>) {
  await sleep(300)
  const url = `https://${lang}.wikipedia.org/w/api.php?` + new URLSearchParams({ format: 'json', formatversion: '2', ...params })
  const res = await get(url, WIKI_HEADERS)
  if (!res.ok) throw new Error(`Wikipedia ${res.status}`)
  return res.json()
}

const randomStart = () => new Date(Date.UTC(2008, 0, 1) + Math.random() * (now - Date.UTC(2008, 0, 1))).toISOString()

async function wiki(lang: Lang) {
  const name = `${anySource(`wiki-best-${lang}`)?.name} (${lang})`
  let added = 0
  let looked = 0
  try {
    for (let round = 0; round < 6 && added < more.WIKI_PER_RUN; round++) {
      const cats = more.WIKI_CATEGORIES[lang]
      const cat = cats[Math.floor(Math.random() * cats.length)]
      const list = await wikiApi(lang, { action: 'query', list: 'categorymembers', cmtitle: cat, cmnamespace: '0', cmlimit: '20', cmsort: 'timestamp', cmdir: 'newer', cmstart: randomStart() })
      const members = ((list.query?.categorymembers ?? []) as { pageid: number; title: string }[]).filter((m) => !known.has(`wiki:${lang}:${m.pageid}`))
      if (!members.length) continue
      const info = await wikiApi(lang, { action: 'query', prop: 'categories', clshow: '!hidden', cllimit: 'max', pageids: members.map((m) => m.pageid).join('|') })
      const catsOf = new Map<number, string[]>(((info.query?.pages ?? []) as { pageid: number; categories?: { title: string }[] }[]).map((p) => [p.pageid, (p.categories ?? []).map((c) => c.title)]))
      for (const m of members.sort(() => Math.random() - 0.5)) {
        if (added >= more.WIKI_PER_RUN) break
        looked++
        const q = await wikiApi(lang, { action: 'query', prop: 'extracts|pageimages|info', inprop: 'url', piprop: 'thumbnail', pithumbsize: '900', exlimit: '1', pageids: String(m.pageid) })
        const p = q.query?.pages?.[0] as { title: string; extract?: string; fullurl?: string; thumbnail?: { source: string } } | undefined
        if (!p?.extract || !p.fullurl) continue
        const lead = more.summaryOf(p.extract, 600)
        if (!more.wikiOk(lang, p.title, lead, catsOf.get(m.pageid) ?? [])) continue
        const { content, words } = more.trimWiki(p.extract)
        if (words < 300) continue
        fresh.push({
          id: `wiki:${lang}:${m.pageid}`, sourceId: `wiki-best-${lang}`, sourceName: anySource(`wiki-best-${lang}`)!.name, type: 'news',
          title: p.title, link: p.fullurl, date: now, summary: more.summaryOf(content), content, words, image: p.thumbnail?.source,
          credit: more.WIKI_CREDIT[lang],
        })
        known.add(`wiki:${lang}:${m.pageid}`)
        added++
      }
    }
    report.push(`${added ? '✓' : '·'} ${name}: ${added} new of ${looked} looked at`)
  } catch (e) {
    report.push(`✗ ${name}: ${(e as Error).message}`)
  }
}

for (const lang of ['ca', 'es', 'en'] as Lang[]) await wiki(lang)

/* ------------------------------------------------------------------ public-domain stories */

let newStories = 0
for (const pick of more.STORIES) {
  const id = more.storyId(pick)
  if (known.has(id)) continue
  const title = pick.page.split('/').pop()!.split(' - ').pop()!.trim()
  try {
    await sleep(300)
    const res = await get(more.storyUrl(pick), WIKI_HEADERS)
    if (!res.ok) {
      report.push(`✗ Story «${title}»: ${res.status}`)
      continue
    }
    const story = more.readStory(await res.text(), res.url)
    if (!story) {
      report.push(`· Story «${title}»: no readable text of the right length`)
      continue
    }
    fresh.push({
      id, sourceId: `story-${pick.lang}`, sourceName: pick.author, type: 'news', title, link: res.url, date: now,
      summary: more.summaryOf(story.content), content: story.content, words: story.words, author: pick.author, story: true,
    })
    newStories++
  } catch (e) {
    report.push(`✗ Story «${title}»: ${(e as Error).message}`)
  }
}
report.push(`${newStories ? '✓' : '·'} Stories: ${newStories} new (${more.STORIES.length} hand-picked)`)

/* ------------------------------------------------------------------ write it */

// An entry keeps the day it first came in (it decides the order of the parts, so old parts keep their names).
for (const i of fresh) i.addedAt = addedAt.get(i.id) ?? now
const items = mergeLibrary(oldItems, fresh, (id) => topicOf.get(id), now)
const entries = items.map((i) => fmt.toEntry(i, anySource(i.sourceId)?.lang ?? 'es', i.addedAt ?? now))
const parts = fmt.splitParts(entries, (json) => createHash('sha1').update(json).digest('hex'))
mkdirSync(partsDir, { recursive: true })
for (const p of parts) if (!existsSync(join(partsDir, p.ref.name))) writeFileSync(join(partsDir, p.ref.name), p.json)
const wanted = new Set(parts.map((p) => p.ref.name))
for (const f of readdirSync(partsDir)) if (f.endsWith('.json') && !wanted.has(f)) rmSync(join(partsDir, f))
writeFileSync(indexFile, JSON.stringify({ version: fmt.LIBRARY_VERSION, builtAt: now, parts: parts.map((p) => p.ref) }, null, 1))
if (existsSync(oldFile)) rmSync(oldFile)

const added = items.filter((i) => !known.has(i.id)).length
const bytes = parts.reduce((n, p) => n + p.ref.bytes, 0)
const stories = entries.filter((e) => e.kind === 'story').length
const wikis = entries.filter((e) => e.kind === 'wiki').length
console.log(report.sort().join('\n'))
console.log(`\n${items.length} in the library (${added} new): ${items.length - stories - wikis} articles, ${wikis} from Wikipedia, ${stories} stories — ${(bytes / 1e6).toFixed(1)} MB in ${parts.length} parts → ${outDir}`)

if (push) {
  const git = (...a: string[]) => execFileSync('git', ['-C', outDir, ...a], { stdio: 'inherit' })
  git('add', '-A')
  try {
    git('commit', '-m', `Library: ${items.length} entries, ${added} new`)
    git('push')
  } catch {
    console.log('Nothing new to push.')
  }
}
