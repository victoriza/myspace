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
    if (name === 'phenomena-experience.com') return route.fulfill({ status: 200, contentType: 'text/plain', body: phenomena(now) })
    if (name === 'www.sensacine.com') return route.fulfill({ status: 200, contentType: 'text/plain', body: sensacine(target) })
    if (name === 'beteve.cat') return route.fulfill({ status: 200, contentType: 'text/plain', body: beteve(now) })
    if (name === 'www.lasgafasdemike.com') return route.fulfill({ status: 200, contentType: 'text/plain', body: gafas(now) })
    return route.fulfill({ status: 200, contentType: 'text/plain', body: rss(name, now) })
  })
  await page.route(/wikipedia\.org|wikimedia\.org|firebaseio\.com|favicon\.ico/, (route) => route.fulfill({ status: 404, body: '' }))
  // The sky's weather (v0.16): overcast by default, like Barcelona on 6 Dec 2026. Tests can call mockWeather to change it.
  await mockWeather(page, 'overcast')
}

/** Barcelona's open agenda (Tu ciudad → "Esta semana"): a few plans around `now`. */
function agenda(now: number): string {
  const day = (d: number, h = 18) => new Date(now + d * 86_400_000).toISOString().slice(0, 11) + String(h).padStart(2, '0') + ':00:00'
  const records = [
    { register_id: '101', name: 'Fira de Santa Llúcia', institution_name: 'Pla de la Seu', secondary_filters_name: 'Fires', start_date: day(-8, 10), end_date: day(12, 20) },
    { register_id: '102', name: 'Concert de Nadal a la Sagrada Família', institution_name: 'Sagrada Família', secondary_filters_name: 'Música', start_date: day(3), end_date: day(3, 20) },
    { register_id: '103', name: 'Taller de ciència per a famílies', institution_name: 'CosmoCaixa', secondary_filters_name: 'Ciència', start_date: day(1, 11), end_date: day(1, 13) },
    // v0.19: concerts at our small rooms (Música en directo).
    { register_id: '104', name: 'Concert "Trío Nocturno"', institution_name: 'Harlem Jazz Club', secondary_filters_name: 'Música', start_date: day(0, 21), end_date: day(0, 23) },
    { register_id: '105', name: 'Concert "Doom de barrio"', institution_name: 'Bar Ceferino', secondary_filters_name: 'Música', start_date: day(4, 21), end_date: day(4, 23) },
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

/* Ciudad (v0.15): Phenomena's day-by-day page, SensaCine's showtimes for Glòries, betevé's concerts. */
const dmy = (now: number, d: number) => {
  const x = new Date(now + d * 86_400_000)
  return { dmy: `${String(x.getDate()).padStart(2, '0')}/${String(x.getMonth() + 1).padStart(2, '0')}/${x.getFullYear()}`, ymd: x.toISOString().slice(0, 10), day: x.getDate() }
}
const b64 = (s: string) => Buffer.from(s, 'latin1').toString('base64')

function phenomena(now: number): string {
  const block = (d: number, time: string, ses: number, ficha: number, title: string, original: string, director: string, minutes: number, synopsis: string, cycle = '') =>
    `<div class="cartelera-dias evento" data-dia="${dmy(now, d).dmy}" data-hora="${time}" id-ses="${ses}"><div class="cartelera-informacion"><div class="cartelera-titulo-ciclo">${cycle ? `<span>${cycle}</span>` : ''}</div><div class="cartelera-titulo"><div class="ver-ficha" id-ficha="${ficha}">${title}</div><div class="ver-ficha" id-ficha="${ficha}">${original}</div></div><div><b>${minutes}'</b></div>${director}<br>Int:Someone<div><script>addToJSON('f', {"${ficha}":{"sinopsis":"${b64(synopsis)}"}})</script></div></div><div class="cartelera-imagen"><a href='https://phenomena-experience.com/index?pag=ficha&evento=${ficha}'><img src="x.jpg"></a></div></div>`
  return `<html><body>${[
    block(0, '18:00', 1, 10, 'DUNE: PARTE DOS (Proyección en Dolby Atmos, 4K y VOSE)', 'Dune: Part Two', 'Denis Villeneuve', 175, 'Paul se une a los Fremen para vengar a su familia. Proyección en VOSE'),
    block(0, '21:30', 2, 11, 'LA VIDA DE BRIAN (Proyección en 35 mm y VOSE)', "Monty Python's The Life of Brian", 'Terry Jones', 94, 'Brian nace en el establo de al lado y lo confunden con el Mesías. Desde entonces, una multitud le sigue a todas partes, convencida de que cada cosa que dice es una señal, mientras él solo intenta vivir tranquilo en la Judea ocupada por los romanos.'),
    block(3, '18:00', 3, 12, 'LA ODISEA (Proyección en 70 mm, DTS y VOSE)', 'The Odyssey', 'Christopher Nolan', 173, 'Ulises vuelve a casa tras la guerra.'),
    block(6, '19:00', 4, 13, 'PHANTASMA 2026: SCREAM 2 (Proyección en 4K y VOSE)', 'Scream 2', 'Wes Craven', 120, 'Una secuela con mucho humor.', 'PHANTASMA: X WEEKEND OF HORROR'),
  ].join('')}</body></html>`
}

function sensacine(url: string): string {
  const day = url.match(/d-(\d{4}-\d{2}-\d{2})/)?.[1] ?? '2026-12-06'
  const movie = (id: number, title: string, synopsis: string) => ({ internalId: id, title, originalTitle: title, runtime: '1h 50min', synopsis, credits: [] })
  return JSON.stringify({
    results: [
      { movie: movie(1, 'Club Kid', 'Un promotor de la noche descubre que tiene un hijo.'), showtimes: { local: [{ startsAt: `${day}T18:40:00`, diffusionVersion: 'LOCAL' }, { startsAt: `${day}T21:20:00`, diffusionVersion: 'LOCAL' }] } },
      { movie: movie(2, 'La bola negra', 'Tres hombres de épocas distintas.'), showtimes: { local: [{ startsAt: `${day}T17:10:00`, diffusionVersion: 'LOCAL' }] } },
    ],
    pagination: { totalPages: 1 },
  })
}

function beteve(now: number): string {
  const months = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre']
  const li = (d: number, text: string) => {
    const x = new Date(now + d * 86_400_000)
    return `<li><strong>${x.getDate()} de ${months[x.getMonth()]}</strong>: ${text}</li>`
  }
  return `<html><body><ul>${[
    li(0, 'Orquestra Simfònica del Vallès. Palau de la Música'),
    li(5, 'Las cuatro estaciones con DJ Délica. Palau de la Música'),
    li(6, 'Love of Lesbian. Sala Salamandra | Xiula. 11.30 h. CC Matas i Ramis <strong>(gratuït)</strong>'),
    li(7, 'Andrea Motis (60 anys del Festival de Jazz de Barcelona). Palau de la Música'),
  ].join('')}</ul></body></html>`
}

/** Open-Meteo answers (v0.16 sky weather). 'fail' = an error, 'hang' = never answers. */
export type WeatherMock = 'clear' | 'overcast' | 'rain' | 'fog' | 'fail' | 'hang' | 'sunny'
const WMO: Record<string, [number, number, number]> = { clear: [0, 5, 6], overcast: [3, 93, 11], rain: [63, 100, 28], fog: [45, 70, 3] }
/** 'sunny' (v0.24): a clear sky and eight dry, mild days from `now` (Ciudad's sunset spot and weekend walk). */
export async function mockWeather(page: Page, kind: WeatherMock, now = Date.now()) {
  await page.unroute(/api\.open-meteo\.com/).catch(() => {})
  await page.route(/api\.open-meteo\.com/, async (route) => {
    if (kind === 'fail') return route.fulfill({ status: 500, body: 'error' })
    if (kind === 'hang') return // never answers: the app gives up after 3 s
    if (kind === 'sunny') {
      const time = Array.from({ length: 8 }, (_, i) => {
        const x = new Date(now + i * 86_400_000)
        return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
      })
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({ current: { temperature_2m: 17, weather_code: 0, cloud_cover: 4, wind_speed_10m: 5 }, daily: { time, weather_code: time.map(() => 0), temperature_2m_max: time.map(() => 18), precipitation_probability_max: time.map(() => 0) } }),
      })
    }
    const [code, cloud, wind] = WMO[kind]
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ current: { temperature_2m: 15.1, weather_code: code, cloud_cover: cloud, wind_speed_10m: wind }, daily: { weather_code: [code, 0], temperature_2m_max: [15.2, 15.1] } }),
    })
  })
}

/**
 * v0.21 — Las Gafas de Mike's calendar: one gig at Sinestesia (+2 days), the same Harlem gig as the city agenda
 * (merged into one row with both sources), a cancelled one, and one at a big room we don't follow.
 */
function gafas(now: number) {
  const d = (n: number, hm = '') => {
    const x = new Date(now + n * 86_400_000)
    const ymd = `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}${String(x.getDate()).padStart(2, '0')}`
    return hm ? `${ymd}T${hm.replace(':', '')}00` : ymd
  }
  const ev = (uid: string, start: string, summary: string, location: string, extra = '') =>
    `BEGIN:VEVENT\r\nUID:${uid}\r\nDTSTAMP:20261201T000000Z\r\nDTSTART;TZID=Europe/Madrid:${start}\r\nSUMMARY:${summary}\r\nLOCATION:${location}\r\nURL:https://www.lasgafasdemike.com/concierto/${uid}\r\n${extra}END:VEVENT\r\n`
  return (
    'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nX-WR-CALNAME:Conciertos en Barcelona | Las Gafas de Mike\r\n' +
    ev('g1', d(2, '21:30'), 'Las Olas del Barrio', 'Sinestesia\\, Carrer de Santa Caterina 52\\, Barcelona') +
    ev('g2', d(0, '21:00'), 'Trío Nocturno en directo', 'Harlem Jazz Club\\, Barcelona') +
    ev('g3', d(3, '22:00'), 'Concierto cancelado', 'Bar Ceferino\\, Barcelona', 'STATUS:CANCELLED\r\n') +
    ev('g4', d(1, '20:00'), 'Estrella de estadio', 'Palau Sant Jordi\\, Barcelona') +
    'END:VCALENDAR\r\n'
  )
}


/**
 * v0.22 — Ciudad shows a few plans a day; the rest is behind "Ver más" or a folded day's line. This opens days
 * one by one until a row with `text` is on screen, and returns it.
 */
export async function revealRow(page: Page, text: string) {
  const row = page.locator('.city-row').filter({ hasText: text })
  // Wait for the week itself (the heading shows while it's still loading).
  await page.locator('.calm-line, .city-row').first().waitFor({ timeout: 20_000 })
  if (await row.count()) return row
  const more = page.locator('.city-day .calm-more[aria-expanded="false"]')
  for (let i = 0; i < (await more.count()); i++) {
    await more.nth(i).click()
    if (await row.count()) return row
  }
  const labels = await page.locator('.calm-line .calm-line-day').allInnerTexts()
  for (const label of labels) {
    await page.locator('.calm-line').filter({ hasText: label }).first().click()
    if (await row.count()) return row
  }
  return row
}
