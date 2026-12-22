/**
 * Builds Balcó's library on Victor's PC (see project doc `proposal-library.md`).
 *
 *   npm run library                    reads the sources, writes ../myspace-library/library.json
 *   npm run library -- --push          … and commits + pushes it to victoriza/myspace-library
 *   npm run library -- --out <folder>  another clone of the library repository
 *
 * Reads every lasting source, the blocked ones too (a home connection gets past their anti-bot walls), keeps full,
 * calm articles, merges them with the library already there and writes one file.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { JSDOM } from 'jsdom'

const { window } = new JSDOM('')
Object.assign(globalThis, { DOMParser: window.DOMParser, Node: window.Node })

const { parseFeed } = await import('../src/lib/parse')
const { ALL_SOURCES } = await import('../src/lib/sources')
const { librarySources, mergeLibrary, worthKeeping } = await import('../src/lib/library')
type Library = import('../src/lib/library').Library

const args = process.argv.slice(2)
const outDir = resolve(args.includes('--out') ? args[args.indexOf('--out') + 1] : join(import.meta.dirname, '..', '..', 'myspace-library'))
const file = join(outDir, 'library.json')
const push = args.includes('--push')

const HEADERS = {
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  accept: 'application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5',
  'accept-language': 'es-ES,es;q=0.9,ca;q=0.8,en;q=0.7',
}

const sources = librarySources(ALL_SOURCES)
const topicOf = new Map(ALL_SOURCES.map((s) => [s.id, s.topic]))
const now = Date.now()
const fresh: import('../src/lib/types').FeedItem[] = []
const report: string[] = []

async function read(s: (typeof sources)[number]) {
  try {
    const res = await fetch(s.url!, { headers: HEADERS, redirect: 'follow', signal: AbortSignal.timeout(20_000) })
    if (!res.ok) return report.push(`✗ ${s.name}: ${res.status}`)
    const items = parseFeed(await res.text(), s)
    const good = items.filter(worthKeeping)
    fresh.push(...good)
    report.push(`${good.length ? '✓' : '·'} ${s.name}: ${good.length} of ${items.length}${s.blocked ? ' (blocked for servers)' : ''}`)
  } catch (e) {
    report.push(`✗ ${s.name}: ${(e as Error).message}`)
  }
}

// Four at a time: quick, and gentle with the sites.
for (let i = 0; i < sources.length; i += 4) await Promise.all(sources.slice(i, i + 4).map(read))

const old: Library | null = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
const items = mergeLibrary(old?.items ?? [], fresh, (id) => topicOf.get(id), now)
const library: Library = { version: 1, builtAt: now, items }
writeFileSync(file, JSON.stringify(library))

const added = items.filter((i) => !old?.items.some((o) => o.id === i.id)).length
console.log(report.sort().join('\n'))
console.log(`\n${items.length} articles in the library (${added} new), ${(JSON.stringify(library).length / 1e6).toFixed(1)} MB → ${file}`)

if (push) {
  const git = (...a: string[]) => execFileSync('git', ['-C', outDir, ...a], { stdio: 'inherit' })
  git('add', 'library.json')
  try {
    git('commit', '-m', `Library: ${items.length} articles, ${added} new`)
    git('push')
  } catch {
    console.log('Nothing new to push.')
  }
}
