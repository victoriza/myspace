import { it } from 'vitest'
import { STORIES, storyUrl, readStory, readArticle, wikiOk, WIKI_UA } from '../library/more'
import { parseFeed } from '../src/lib/parse'
import { readableWords } from '../src/lib/feed'

const W = { 'user-agent': WIKI_UA }
const B = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'accept-language': 'ca,es;q=0.9,en;q=0.8' }
const get = (u: string, h: Record<string, string> = W) => fetch(u, { headers: h, redirect: 'follow', signal: AbortSignal.timeout(20000) })

it('fixes 2', { timeout: 900_000 }, async () => {
  const out: string[] = []
  for (const p of STORIES) {
    const r = await get(storyUrl(p)); const s = readStory(await r.text(), r.url)
    out.push(`STORY ${r.status} ${s ? s.words + 'w' : 'NONE'} ${p.lang} ${p.page}`)
  }
  const api = (q: Record<string, string>) => get('https://es.wikipedia.org/w/api.php?' + new URLSearchParams({ format: 'json', formatversion: '2', ...q })).then((r) => r.json())
  let ok = 0, seen = 0, cont: string | undefined
  for (let i = 0; i < 4; i++) {
    const list = await api({ action: 'query', list: 'categorymembers', cmtitle: 'Categoría:Wikipedia:Artículos destacados', cmnamespace: '0', cmlimit: '50', ...(cont ? { cmcontinue: cont } : {}) })
    cont = list.continue?.cmcontinue
    const ids = list.query.categorymembers.map((m: { pageid: number }) => m.pageid)
    for (let k = 0; k < ids.length; k += 20) {
      const info = await api({ action: 'query', prop: 'categories|extracts', exintro: '1', explaintext: '1', exlimit: '20', clshow: '!hidden', cllimit: 'max', pageids: ids.slice(k, k + 20).join('|') })
      for (const p of info.query.pages) { seen++; if (wikiOk('es', p.title, p.extract ?? '', (p.categories ?? []).map((c: { title: string }) => c.title))) { ok++; out.push(`WIKI-ES OK ${p.title}`) } }
    }
  }
  out.push(`WIKI-ES ${ok} of ${seen}`)
  const d = await (await get('https://www.enciclopedia.cat/divulcat/rss.xml', B)).text()
  out.push('DIVULCAT HEAD ' + d.slice(0, 1500).replace(/\s+/g, ' '))
  out.push('DIVULCAT ITEM ' + (d.match(/<item[\s\S]{0,1500}/)?.[0] ?? 'no <item>').replace(/\s+/g, ' '))
  const sm = parseFeed(await (await get('https://www.smithsonianmag.com/rss/history/', B)).text(), { id: 's', name: 's', type: 'news', lang: 'en' } as never)
  for (const i of sm.slice(0, 4)) { const r = await get(i.link, B); const h = await r.text(); const a = readArticle(h, r.url); out.push(`SMITH feed=${readableWords(i)}w page=${r.status} ${h.length}b read=${a ? a.words : 'none'} ${/paywall|subscribe|cf-chl|captcha/i.test(h) ? 'wall?' : ''} ${i.title.slice(0, 60)}`) }
  const bc = parseFeed(await (await get('https://daily.bandcamp.com/feed/', B)).text(), { id: 'b', name: 'b', type: 'news', lang: 'en' } as never)
  out.push(`BANDCAMP items=${bc.length} words=${bc.slice(0, 8).map((i) => readableWords(i)).join(',')}`)
  console.log('\nDIAG\n' + out.join('\n'))
})
