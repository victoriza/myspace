import { it } from 'vitest'
import { JSDOM } from 'jsdom'
import { Readability } from '@mozilla/readability'
import { STORIES, storyUrl, readStory, wikiOk, WIKI_UA } from '../library/more'
import { parseFeed } from '../src/lib/parse'

const W = { 'user-agent': WIKI_UA }
const B = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', accept: 'application/rss+xml, application/xml;q=0.9, text/html;q=0.8, */*;q=0.5', 'accept-language': 'ca,es;q=0.9,en;q=0.8' }
const get = (u: string, h: Record<string, string> = W) => fetch(u, { headers: h, redirect: 'follow', signal: AbortSignal.timeout(20000) })
const BAD = ['El soldadet de plom', 'Contes. Segona serie/El tzar i la camisa', 'Contes (Andersen) - La princesa i el pesol', 'Qüento de Nadal', 'The Last Leaf', 'The Ugly Duckling']
const wc = (t: string) => t.split(/\s+/).filter(Boolean).length

it('fixes', { timeout: 900_000 }, async () => {
  const out: string[] = []
  // 1. stories
  for (const p of STORIES.filter((s) => BAD.includes(s.page))) {
    const url = storyUrl(p)
    const res = await get(url)
    const html = await res.text()
    const doc = new JSDOM(html, { url: res.url }).window.document
    const body = doc.querySelector('#mw-content-text')?.textContent ?? ''
    const art = new Readability(new JSDOM(html, { url: res.url }).window.document).parse()
    const links = [...doc.querySelectorAll('#mw-content-text a[href^="/wiki/"]')].map((a) => decodeURIComponent(a.getAttribute('href')!.slice(6))).filter((h) => !h.includes(':')).slice(0, 25)
    out.push(`== STORY ${p.lang} «${p.page}» ${res.status} → ${decodeURIComponent(res.url)}`)
    out.push(`   body=${wc(body)}w readability=${art ? wc(art.textContent ?? '') : 'null'}w readStory=${readStory(html, res.url)?.words ?? 'null'}`)
    out.push(`   start: ${body.replace(/\s+/g, ' ').trim().slice(0, 300)}`)
    out.push(`   links: ${links.join(' | ')}`)
    const s = await get(`https://${p.lang}.wikisource.org/w/api.php?` + new URLSearchParams({ action: 'query', list: 'search', srsearch: p.page.split('/').pop()!.replace(/^Contes \(Andersen\) - /, ''), srlimit: '8', format: 'json' })).then((r) => r.json()).catch(() => null)
    out.push(`   search: ${(s?.query?.search ?? []).map((x: { title: string; wordcount: number }) => `${x.title} (${x.wordcount}w)`).join(' | ')}`)
  }
  // 2. Spanish Wikipedia
  const api = (q: Record<string, string>) => get('https://es.wikipedia.org/w/api.php?' + new URLSearchParams({ format: 'json', formatversion: '2', ...q })).then((r) => r.json())
  const list = await api({ action: 'query', list: 'categorymembers', cmtitle: 'Categoría:Wikipedia:Artículos destacados', cmnamespace: '0', cmlimit: '40' })
  const mem = list.query?.categorymembers ?? []
  out.push(`== WIKI es members=${mem.length} raw=${JSON.stringify(list).slice(0, 300)}`)
  const talk = await api({ action: 'query', list: 'categorymembers', cmtitle: 'Categoría:Wikipedia:Artículos destacados', cmlimit: '10' })
  out.push(`   any namespace: ${(talk.query?.categorymembers ?? []).map((m: { title: string; ns: number }) => `${m.ns}:${m.title}`).join(' | ')}`)
  for (const alt of ['Categoría:Wikipedia:Artículos destacados', 'Categoría:Artículos destacados', 'Categoría:Wikipedia:Artículos buenos']) {
    const info = await api({ action: 'query', prop: 'categoryinfo', titles: alt })
    out.push(`   ${alt}: ${JSON.stringify(info.query?.pages?.[0]?.categoryinfo ?? info.query?.pages?.[0]?.missing ?? null)}`)
  }
  if (mem.length) {
    const info = await api({ action: 'query', prop: 'categories|extracts', exintro: '1', explaintext: '1', exlimit: '20', clshow: '!hidden', cllimit: 'max', pageids: mem.slice(0, 20).map((m: { pageid: number }) => m.pageid).join('|') })
    for (const p of info.query.pages) out.push(`   ${wikiOk('es', p.title, p.extract ?? '', (p.categories ?? []).map((c: { title: string }) => c.title)) ? 'OK ' : 'no '} ${p.title}: ${(p.categories ?? []).map((c: { title: string }) => c.title.replace('Categoría:', '')).slice(0, 8).join('; ')}`)
  }
  // 3. feeds
  const feeds: Record<string, string[]> = {
    sapiens: ['https://www.sapiens.cat/rss', 'https://www.sapiens.cat/feed/', 'https://www.sapiens.cat/rss.xml', 'https://www.sapiens.cat/feed', 'https://www.sapiens.cat/'],
    bandcamp: ['https://daily.bandcamp.com/feed', 'https://daily.bandcamp.com/feed/'],
    divulcat: ['https://www.enciclopedia.cat/divulcat/rss.xml', 'https://www.enciclopedia.cat/divulcat'],
    smithsonian: ['https://www.smithsonianmag.com/rss/history/'],
    ecoinventos: ['https://ecoinventos.com/feed/'],
  }
  for (const [id, urls] of Object.entries(feeds)) for (const u of urls) {
    try {
      const r = await get(u, B); const t = await r.text()
      let n = 0; try { n = parseFeed(t, { id, name: id, type: 'news', lang: 'en' } as never).length } catch {}
      const alt = [...t.matchAll(/<link[^>]+type="application\/(?:rss|atom)\+xml"[^>]*>/g)].map((m) => m[0].match(/href="([^"]+)"/)?.[1]).join(' ')
      out.push(`== FEED ${id} ${r.status} ${t.length}b items=${n} ${u} ${r.url !== u ? '→ ' + r.url : ''} ${alt ? 'alt: ' + alt : ''} ${n === 0 ? t.slice(0, 120).replace(/\s+/g, ' ') : ''}`)
      if (n && id !== 'sapiens') { const first = parseFeed(t, { id, name: id, type: 'news', lang: 'en' } as never)[0]; const p = await get(first.link, B); out.push(`   page ${p.status} ${(await p.text()).length}b ${first.link}`) }
    } catch (e) { out.push(`== FEED ${id} ERR ${(e as Error).message} ${u}`) }
  }
  console.log('\nDIAG\n' + out.join('\n'))
})
