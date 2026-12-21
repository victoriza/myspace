import { it } from 'vitest'
import { parseFeed } from '../src/lib/parse'
import { readableWords } from '../src/lib/feed'
import { SUGGESTED_SOURCES } from '../src/lib/sources'

const WEEK = 7 * 24 * 3600e3
it('real feeds: words per item, direct and through balco.app relay', { timeout: 600_000 }, async () => {
  const rows: string[] = []
  for (const s of SUGGESTED_SOURCES.filter((s) => s.kind === 'rss' && s.type !== 'picture' && s.type !== 'video')) {
    const line = [s.id.padEnd(22)]
    for (const how of ['direct', 'relay'] as const) {
      try {
        const url = how === 'direct' ? s.url! : `https://www.balco.app/api/relay?url=${encodeURIComponent(s.url!)}`
        const res = await fetch(url, { headers: how === 'relay' ? { 'sec-fetch-site': 'same-origin' } : { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(15000) })
        const text = await res.text()
        const items = parseFeed(text, s).filter((i) => Date.now() - i.date < WEEK)
        const w = items.map((i) => readableWords(i)).sort((a, b) => a - b)
        line.push(`${how} ${res.status} ${text.length}b week=${items.length} thin=${w.filter((x) => x < 50).length} words=${w.join(',')}`)
      } catch (e) {
        line.push(`${how} ERR ${(e as Error).message.slice(0, 60)}`)
      }
    }
    rows.push(line.join(' | '))
  }
  console.log('\nDIAG\n' + rows.join('\n'))
})
