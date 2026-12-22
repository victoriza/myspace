import { it } from 'vitest'
import { parseFeed } from '../src/lib/parse'
import { readableWords } from '../src/lib/feed'

const C: Record<string, string[]> = {
  'positive-news': ['https://www.positive.news/feed/', 'https://positive.news/feed/', 'https://www.positive.news/feed/atom/', 'https://www.positive.news/?feed=rss2', 'https://feeds.feedburner.com/positivenews'],
  'optimist-daily': ['https://www.optimistdaily.com/feed/', 'https://optimistdaily.com/feed/', 'https://www.optimistdaily.com/?feed=rss2'],
  'hay-luz': ['https://www.hayluzalfinaldeltunel.com/feed/', 'https://hayluzalfinaldeltunel.com/feed/', 'https://www.hayluzalfinaldeltunel.com/'],
  'jane-goodall': ['https://news.janegoodall.org/feed/', 'https://janegoodall.org/feed/', 'https://www.janegoodall.org/feed/', 'https://news.janegoodall.org/?feed=rss2'],
  'sapiens': ['https://www.sapiens.cat/rss', 'https://www.sapiens.cat/feed/', 'https://www.sapiens.cat/rss/', 'https://sapiens.cat/rss'],
  'nuvol': ['https://www.nuvol.com/feed', 'https://www.nuvol.com/feed/', 'https://nuvol.com/feed', 'https://www.nuvol.com/rss'],
}
const UA = { 'user-agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36', accept: 'application/rss+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5', 'accept-language': 'es-ES,es;q=0.9,en;q=0.8' }
const FEED = { 'user-agent': 'Feedly/1.0 (+http://www.feedly.com/fetcher.html; like FeedFetcher-Google)', accept: 'application/rss+xml, application/xml' }
it('blocked sources: other addresses and headers', { timeout: 600_000 }, async () => {
  const rows: string[] = []
  for (const [id, urls] of Object.entries(C)) for (const url of urls) for (const [how, h] of [['browser', UA], ['reader', FEED], ['relay', null]] as const) {
    try {
      const u = how === 'relay' ? `https://www.balco.app/api/relay?url=${encodeURIComponent(url)}` : url
      const res = await fetch(u, { headers: how === 'relay' ? { 'sec-fetch-site': 'same-origin' } : h!, redirect: 'follow', signal: AbortSignal.timeout(15000) })
      const text = await res.text()
      let n = 0, w = ''
      try { const items = parseFeed(text, { id, name: id, type: 'news', lang: 'en' } as never); n = items.length; w = items.slice(0, 3).map((i) => readableWords(i) + '@' + new Date(i.date).toISOString().slice(0, 10)).join(',') } catch {}
      rows.push(`${id.padEnd(15)} ${how.padEnd(7)} ${res.status} ${(res.headers.get('content-type') || '').slice(0, 25).padEnd(25)} ${String(text.length).padStart(7)}b items=${n} ${w} ${res.url !== u ? '→ ' + res.url : ''} ${url}`)
    } catch (e) { rows.push(`${id.padEnd(15)} ${how.padEnd(7)} ERR ${(e as Error).message.slice(0, 50)} ${url}`) }
  }
  console.log('\nDIAG\n' + rows.join('\n'))
})
