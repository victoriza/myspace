import type { Page } from '@playwright/test'

/** Long enough to pass the 50-word rule. */
const BODY =
  'Volunteers and local researchers measured what changed over three years and shared the results openly, so other towns could copy the method. ' +
  'The project grew step by step, with neighbours, schools and gardeners working together on every street. ' +
  'Two years later the results held, and a short public guide explains which steps mattered most and how long they took.'

const ITEMS = [
  'Seagrass meadows are returning to the coast',
  'A village reopens its school thanks to new families',
  'Child mortality keeps falling, new data show',
  'Cities cool their streets by planting trees',
  'A library that lends tools now has 3,000 members',
  'Solar panels on reservoirs save water and power homes',
]

function rss(title: string, now: number): string {
  const items = ITEMS.map(
    (t, i) => `<item><title>${t} · ${title.replace(/^www\./, '').split('.')[0]}</title><link>https://example.org/${encodeURIComponent(title)}/${i}</link>
<guid>${title}-${i}</guid><pubDate>${new Date(now - (i + 1) * 3_600_000).toUTCString()}</pubDate>
<description>${t}. ${BODY}</description></item>`,
  ).join('')
  return `<?xml version="1.0"?><rss version="2.0"><channel><title>${title}</title><language>en</language>${items}</channel></rss>`
}

/** Every feed answers with the same calm stories (titles made unique per source — the app merges duplicates); YouTube, Wikipedia and Hacker News stay empty. */
export async function mockNetwork(page: Page, now: number) {
  await page.route('**/api/relay**', (route) => {
    const target = new URL(route.request().url()).searchParams.get('url') ?? ''
    if (/youtube\.com/.test(target)) return route.fulfill({ status: 404, body: '' })
    const name = new URL(target).hostname
    if (name === 'opendata-ajuntament.barcelona.cat') return route.fulfill({ status: 200, contentType: 'text/plain', body: agenda(now) })
    return route.fulfill({ status: 200, contentType: 'text/plain', body: rss(name, now) })
  })
  await page.route(/wikipedia\.org|wikimedia\.org|firebaseio\.com|favicon\.ico/, (route) => route.fulfill({ status: 404, body: '' }))
}

/** Barcelona's open agenda (Tu ciudad → "Esta semana"): a few plans around `now`. */
function agenda(now: number): string {
  const day = (d: number, h = 18) => new Date(now + d * 86_400_000).toISOString().slice(0, 11) + String(h).padStart(2, '0') + ':00:00'
  const records = [
    { register_id: '101', name: 'Fira de Santa Llúcia', institution_name: 'Pla de la Seu', secondary_filters_name: 'Fires', start_date: day(-8, 10), end_date: day(12, 20) },
    { register_id: '102', name: 'Concert de Nadal a la Sagrada Família', institution_name: 'Sagrada Família', secondary_filters_name: 'Música', start_date: day(3), end_date: day(3, 20) },
    { register_id: '103', name: 'Taller de ciència per a famílies', institution_name: 'CosmoCaixa', secondary_filters_name: 'Ciència', start_date: day(1, 11), end_date: day(1, 13) },
  ]
  return JSON.stringify({ success: true, result: { records } })
}

/** Skip onboarding: an existing person, in English, who has already seen what's new. */
export async function seedReturningUser(page: Page, version: string, extra: Record<string, unknown> = {}) {
  await page.addInitScript(([v, more]) => {
    if (localStorage.getItem('sf.e2e.seeded')) return
    localStorage.setItem('sf.e2e.seeded', '1')
    localStorage.setItem('sf.settings.v1', JSON.stringify({ onboarded: true, lang: 'en', ...(more as object) }))
    localStorage.setItem('sf.version.v1', JSON.stringify(v))
    localStorage.setItem('sf.install.v1', JSON.stringify({ state: 'done' }))
  }, [version, extra] as const)
}
