import { it } from 'vitest'
it('divulcat', { timeout: 120_000 }, async () => {
  const t = await (await fetch('https://www.enciclopedia.cat/divulcat/rss.xml', { headers: { 'user-agent': 'Mozilla/5.0 Chrome/131.0', accept: 'application/rss+xml' } })).text()
  const doc = new DOMParser().parseFromString(t, 'application/xml')
  const err = doc.getElementsByTagName('parsererror')[0]
  const out = [`len=${t.length} err=${err ? err.textContent?.slice(0, 400) : 'none'}`]
  const ctrl = [...t.matchAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g)].slice(0, 5).map((m) => `ctrl U+${m[0].charCodeAt(0).toString(16)} @${m.index}: ${JSON.stringify(t.slice(m.index! - 60, m.index! + 20))}`)
  const ents = [...t.matchAll(/&(?!amp;|lt;|gt;|quot;|apos;|#)[a-zA-Z]+;/g)].slice(0, 5).map((m) => `entity ${m[0]} @${m.index}`)
  const amp = [...t.matchAll(/&(?![a-zA-Z]+;|#\d+;|#x[0-9a-fA-F]+;)/g)].slice(0, 5).map((m) => `bare & @${m.index}: ${JSON.stringify(t.slice(m.index! - 40, m.index! + 30))}`)
  out.push(...ctrl, ...ents, ...amp)
  console.log('\nDIAG\n' + out.join('\n'))
})
