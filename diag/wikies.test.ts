import { it } from 'vitest'
import { summaryOf, trimWiki, WIKI_CALM, WIKI_NEVER, WIKI_UA } from '../library/more'
import { politicalMatch, scoreText, threshold } from '../src/lib/filters'

const H = { 'user-agent': WIKI_UA }
const api = (lang: string, q: Record<string, string>) => fetch(`https://${lang}.wikipedia.org/w/api.php?` + new URLSearchParams({ format: 'json', formatversion: '2', ...q }), { headers: H }).then((r) => r.json())
const now = Date.now()
const start = (i: number) => new Date(Date.UTC(2008, 0, 1) + ((i + 0.5) / 6) * (now - Date.UTC(2008, 0, 1))).toISOString()

for (const lang of ['es', 'en'] as const) it('wiki ' + lang, { timeout: 600_000 }, async () => {
  const cat = lang === 'es' ? 'Categoría:Wikipedia:Artículos destacados' : 'Category:Featured articles'
  const tally: Record<string, number> = {}
  const out: string[] = []
  for (let r = 0; r < 6; r++) {
    const list = await api(lang, { action: 'query', list: 'categorymembers', cmtitle: cat, cmnamespace: '0', cmlimit: '20', cmsort: 'timestamp', cmdir: 'newer', cmstart: start(r) })
    const mem = (list.query?.categorymembers ?? []) as { pageid: number; title: string }[]
    out.push(`round ${r} from ${start(r).slice(0, 10)}: ${mem.length} members`)
    if (!mem.length) continue
    const info = await api(lang, { action: 'query', prop: 'categories', clshow: '!hidden', cllimit: 'max', pageids: mem.map((m) => m.pageid).join('|') })
    const cats = new Map<number, string[]>((info.query?.pages ?? []).map((p: { pageid: number; categories?: { title: string }[] }) => [p.pageid, (p.categories ?? []).map((c) => c.title)]))
    out.push(`  categories for ${[...cats.values()].filter((c) => c.length).length}/${mem.length}, more to fetch: ${!!info.continue}`)
    for (const m of mem) {
      const q = await api(lang, { action: 'query', prop: 'extracts|info', inprop: 'url', exlimit: '1', pageids: String(m.pageid) })
      const p = q.query?.pages?.[0]
      const c = cats.get(m.pageid) ?? []
      let why = 'OK'
      if (!p?.extract) why = 'no extract'
      else {
        const lead = summaryOf(p.extract, 600)
        const s = scoreText(p.title, lead)
        if (WIKI_NEVER.test(p.title) || WIKI_NEVER.test(lead) || c.some((x) => WIKI_NEVER.test(x))) why = 'never'
        else if (politicalMatch(p.title, lead)) why = 'political'
        else if (s.blocked || s.score >= threshold('strict')) why = 'calm score'
        else if (!c.length) why = 'no categories'
        else if (!c.some((x) => WIKI_CALM[lang]!.test(x))) why = 'not calm subject'
        else if (trimWiki(p.extract).words < 300) why = 'short'
      }
      tally[why] = (tally[why] ?? 0) + 1
      out.push(`  ${why.padEnd(16)} ${p?.title} (${p?.extract?.length ?? 0} chars, ${c.length} cats)`)
    }
  }
  console.log(`\nDIAG ${lang} ${JSON.stringify(tally)}\n` + out.join('\n'))
})
