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
  // v0.60: no library unless a test gives one (a library that can't be read is a source that failed).
  await page.route('**/api/library', (route) => route.fulfill({ status: 503, body: '{}' }))
  await page.route('**/api/relay**', (route) => {
    const target = new URL(route.request().url()).searchParams.get('url') ?? ''
    if (/youtube\.com/.test(target)) return route.fulfill({ status: 404, body: '' })
    const name = new URL(target).hostname
    // v0.63: the stories' own pages (opened for teasers) don't answer unless a test gives one.
    if (name === 'example.org' || name === 'pages.test') return route.fulfill({ status: 404, body: '' })
    // v0.37: Escena asks for the rows at its rooms, with their timetables.
    if (name === 'opendata-ajuntament.barcelona.cat' && decodeURIComponent(target).includes('"timetable"')) return route.fulfill({ status: 200, contentType: 'text/plain', body: stageRows(now) })
    if (name === 'opendata-ajuntament.barcelona.cat') return route.fulfill({ status: 200, contentType: 'text/plain', body: agenda(now) })
    if (name === 'phenomena-experience.com') return route.fulfill({ status: 200, contentType: 'text/plain', body: phenomena(now) })
    if (name === 'www.sensacine.com') return route.fulfill({ status: 200, contentType: 'text/plain', body: sensacine(target) })
    if (name === 'beteve.cat') return route.fulfill({ status: 200, contentType: 'text/plain', body: beteve(now) })
    if (name === 'www.lasgafasdemike.com') return route.fulfill({ status: 200, contentType: 'text/plain', body: gafas(now) })
    // v0.31: Barcelona Secreta's feed (free, dated plans for Ciudad).
    if (name === 'barcelonasecreta.com') return route.fulfill({ status: 200, contentType: 'text/plain', body: secretaFeed(now) })
    // v0.30: Libros — the bookshops' pages and agendas.
    if (name === 'gigamesh.com') return route.fulfill({ status: 200, contentType: 'text/plain', body: GIGAMESH_HOME })
    if (name === 'www.lacentral.com') return route.fulfill({ status: 200, contentType: 'text/plain', body: /\/agenda\//.test(target) ? lacentralAgenda(now) : LACENTRAL_HOME })
    if (name === 'calendar.google.com') return route.fulfill({ status: 200, contentType: 'text/plain', body: gigameshIcs(now) })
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

/** v0.37 — Escena: shows at our stage rooms with the agenda's timetable tables (Catalan, as published). */
export function stageRows(now: number): string {
  const MONTHS = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre']
  const at = (d: number) => new Date(now + d * 86_400_000)
  const iso = (d: number) => at(d).toISOString().slice(0, 10) + 'T12:00:00'
  const ca = (d: number) => `${at(d).getDate()} ${MONTHS[at(d).getMonth()]}`
  const table = (day: string, hour: string, price: string, minutes = 75) =>
    `<table class="timetable-table"><tr class="timetable-header"><th class="weekdays">Dies</th><th class="hours">Hores</th><th class="prices">Preus</th><th class="description">Observacions</th></tr><tr><td class="timetable-day" rowspan=1><div>${day}</div></td><td class="timetable-hour" rowspan=1><div>${hour}</div></td><td class="timetable-price" rowspan=1><div>${price}</div></td><td class="timetable-description" rowspan=1><div><p style="margin:0">Durada: ${minutes} minuts</p></div></td></tr></table>`
  const every = 'Dilluns, dimarts, dimecres, dijous, divendres, dissabte i diumenge'
  const records = [
    { register_id: '\ufeff201', name: 'Espectacle "Impro Show"', start_date: iso(-3), end_date: iso(60), addresses_road_name: 'C Terol', addresses_start_street_number: '26', timetable: table(every, 'a les 20.30&nbsp;h i <br>a les 22.30&nbsp;h', 'Entrada general: 26 € <p>Entrada anticipada: 14-19 €</p>') },
    { register_id: '\ufeff202', name: 'Espectacle "Monólogos & vermut"', start_date: iso(1), end_date: iso(1), addresses_road_name: 'C Riereta', addresses_start_street_number: '7', timetable: table(ca(1), 'a les 12.30&nbsp;h', 'Entrada general: 18 € <p>Anticipades: 12-14 €</p>', 70) },
    { register_id: '\ufeff203', name: 'Espectacle "Quería ser maricón pero nací sudaca"', start_date: iso(-2), end_date: iso(8), addresses_road_name: 'Carrer de les Flors', addresses_start_street_number: '22', timetable: table(every, 'a les 20.00&nbsp;h', 'Entrada general: 23 €', 80) },
    { register_id: '\ufeff204', name: 'Espectacle "Corta el cable rojo"', start_date: iso(-5), end_date: iso(40), addresses_road_name: 'Carrer de Muntaner', addresses_start_street_number: '4', timetable: table(every, 'a les 21.00&nbsp;h', 'Entrada general: 19,80 €') },
    { register_id: '\ufeff205', name: 'Espectacle familiar "La Bella i la Bèstia"', start_date: iso(-1), end_date: iso(30), addresses_road_name: 'C Jonqueres', addresses_start_street_number: '15', timetable: table(every, 'a les 12.00&nbsp;h', 'Entrada general: 15 €', 55) },
  ]
  return JSON.stringify({ success: true, result: { records } })
}

/**
 * The opening scene stays at least 1.8 s (App's SPLASH_MIN_MS), on every load: hundreds of times in one run. Here it
 * leaves as soon as the day is ready. First-run tests (no seeded person) still see it at its real length.
 */
const shortSplash = (page: Page, glide: boolean) =>
  page.addInitScript((keep) => {
    const real = window.setTimeout.bind(window)
    window.setTimeout = ((fn: TimerHandler, ms?: number, ...args: unknown[]) => real(fn, ms === 1800 || (ms === 1100 && !keep) ? 0 : ms, ...args)) as typeof window.setTimeout
  }, glide)

/** Buenos días has already played today (call it after the clock is set): the app opens straight on its page. */
export const morningSeen = (page: Page) => page.addInitScript(() => localStorage.setItem('sf.morning.v1', new Date().toDateString()))

/** Skip onboarding: an existing person, in English, who has already seen what's new. */
export async function seedReturningUser(page: Page, version: string, extra: Record<string, unknown> = {}, /** Keep the opening's 1.1 s glide (v0.55, `GLIDE_MS`): only for tests about it. */ { glide = false } = {}) {
  await shortSplash(page, glide)
  // v0.57: the page is built under the opening. Unless the test is about the opening, the page counts as visible only
  // once the opening is gone, so "wait for a card" means what it always did.
  if (!glide) await page.addInitScript(() => {
    const css = new CSSStyleSheet()
    css.replaceSync(':root:has(.opening) :is(.pane, .page-full, .item-layer) { visibility: hidden }')
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, css]
  })
  await page.addInitScript(([v, more]) => {
    if (localStorage.getItem('sf.e2e.seeded')) return
    localStorage.setItem('sf.e2e.seeded', '1')
    // v0.34: the phone's dark mode no longer turns the app dark; tests that emulate it mean Aspecto "Oscura".
    const dark = matchMedia('(prefers-color-scheme: dark)').matches ? { appearance: 'dark' } : {}
    localStorage.setItem('sf.settings.v1', JSON.stringify({ onboarded: true, lang: 'en', ...dark, ...(more as object) }))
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
  const row = page.locator('.plan-row').filter({ hasText: text })
  // Wait for the week itself (the heading shows while it's still loading).
  await page.locator('.day-line, .plan-row').first().waitFor({ timeout: 20_000 })
  if (await row.count()) return row
  // «Ver N más» on the days that show a few, then each day that's one line (one day opens at a time).
  for (const sel of ['.day .more-row-line button[aria-expanded="false"]', '.day-line button']) {
    const names = await page.locator(sel).evaluateAll((els) => els.map((el) => el.textContent))
    for (let i = 0; i < names.length; i++) {
      const target = sel.startsWith('.day-line') ? page.locator(sel).filter({ hasText: names[i]!.split(':')[0] + ':' }) : page.locator(sel).nth(i)
      if (!(await target.count())) continue
      await target.first().click()
      if (await row.count()) return row
      if (!sel.startsWith('.day-line')) await page.locator('.day .more-row-line button[aria-expanded="true"]').first().click().catch(() => undefined)
    }
  }
  return row
}

/** v0.30 — Libros: Gigamesh's home page (its "Recomendaciones" list), La Central's home page and agenda, Gigamesh's calendar. */
const GIGAMESH_HOME = `<html><body>
<h2>Los más vendidos</h2><ul><li class="product"><a href="https://gigamesh.com/dune/"><h2>Dune</h2></a><span>Frank Herbert</span></li></ul>
<h2>Recomendaciones</h2>
<ul class="products">
  <li class="product"><a href="https://gigamesh.com/el-zoo-de-papel/"><h2 class="woocommerce-loop-product__title">El zoo de papel</h2></a><span>Ken Liu</span><span>22,90 €</span></li>
  <li class="product"><a href="https://gigamesh.com/como-vender-una-casa-encantada/"><h2 class="woocommerce-loop-product__title">Cómo vender una casa encantada – Firmado</h2></a><span>Grady Hendrix</span><span>23,90 €</span></li>
  <li class="product"><a href="https://gigamesh.com/gideon-la-novena/"><h2 class="woocommerce-loop-product__title">Gideon la Novena</h2></a><span>Tamsyn Muir</span><span>21,00 €</span></li>
</ul>
<h2>Visto recientemente</h2>
</body></html>`

const LACENTRAL_HOME = `<html><body>
<h1>La Central, llibreria online</h1><h2>Novetats destacades</h2>
<div class="item"><a href="/garces-marina/la-passio-dels-estranys/9788419738110">La passió dels estranys</a><span>Garcés, Marina</span></div>
<div class="item"><a href="/bullwinkel-rita/cop-de-llum/9788419059550">Cop de llum</a><span>Bullwinkel, Rita</span></div>
<h2>Temàtiques i Ressenyes</h2>
</body></html>`

const ddmmyyyy = (t: number) => {
  const [y, m, d] = new Date(t).toISOString().slice(0, 10).split('-')
  return `${d}.${m}.${y}`
}
/** Readings: one tomorrow at La Central del Raval, one on the coming Saturday. */
function lacentralAgenda(now: number): string {
  const sat = now + ((6 - new Date(now).getUTCDay() + 7) % 7 || 7) * 86_400_000
  const ev = (id: string, t: number, shop: string, title: string) =>
    `<div class="evento"><a class="evento__enlace" href="/agenda/barcelona/evento/${id}"><div class="evento__caption"><div class="evento__fecha">${ddmmyyyy(t)}</div><div class="evento__ubicacion">${shop}</div></div></a><div class="evento__descripcion"><div class="evento__titulo">${title}</div></div></div>`
  return [
    ev('conversa-amb-marina-garces-501', now + 86_400_000, 'La Central del Raval', '<strong>Conversa amb Marina Garcés</strong>'),
    ev('horaris-especials-de-nadal-502', now + 86_400_000, 'La Central del Raval', 'Horaris especials de Nadal'),
    ev('club-de-lectura-503', sat, 'La Central (c/ Mallorca)', '<strong>Club de lectura de dissabte</strong>'),
  ].join('')
}
/** A signing at Gigamesh in two days, 18:00 Madrid. */
function gigameshIcs(now: number): string {
  const d = new Date(now + 2 * 86_400_000).toISOString().slice(0, 10).replace(/-/g, '')
  return ['BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'UID:firma-1@google.com', `DTSTART:${d}T170000Z`, 'SUMMARY:Firma de Grady Hendrix', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
}

/** v0.31 — Barcelona Secreta: one free plan tomorrow, one free plan with booking on the coming Saturday, one paid show. */
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const enPalabras = (t: number) => {
  const d = new Date(t + 3_600_000)
  return `${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`
}
function secretaFeed(now: number): string {
  const sat = now + ((6 - new Date(now).getUTCDay() + 7) % 7 || 7) * 86_400_000
  const it = (slug: string, title: string, cats: string[], body: string) =>
    `<item><title>${title}</title><link>https://barcelonasecreta.com/${slug}/</link><pubDate>${new Date(now - 86_400_000).toUTCString()}</pubDate>${cats.map((c) => `<category><![CDATA[${c}]]></category>`).join('')}<content:encoded><![CDATA[<p>${body}</p>]]></content:encoded></item>`
  return `<?xml version="1.0"?><rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel>
${it('mercat-de-llum', 'El mercado de las luces llega a Plaça de Catalunya', ['Qué hacer'], `Gratis, el ${enPalabras(now + 86_400_000)}, con música y talleres.`)}
${it('fabrica-reyes', 'La fábrica de juguetes de los Reyes abre sus puertas', ['Navidad'], `Visitas gratuitas el ${enPalabras(sat)}, con reserva previa.`)}
${it('drones', 'Espectáculo de drones en Montjuïc', ['Qué hacer'], `El ${enPalabras(now + 2 * 86_400_000)}. Preventa: entradas desde 25 €.`)}
</channel></rss>`
}

/** v0.33: Feed, Ciudad and Tú each scroll inside their own tab pane; this is the visible tab's scroll position. */
export const paneScroll = (page: Page) => page.evaluate(() => document.querySelector('.pane:not(.pane-away)')?.scrollTop ?? window.scrollY)
/**
 * v0.33: axe can't see behind a selected Segmented option once the tab pane has scrolled it out of view (its dark
 * background is a gliding sibling); bring the pane back to the top before checking.
 */
export const axeReady = (page: Page) => page.evaluate(() => document.querySelector('.pane:not(.pane-away)')?.scrollTo(0, 0))

/** v0.40: moves inside the app as a link would (no reload). */
export async function goInApp(page: Page, path: string) {
  await page.evaluate((p) => {
    history.pushState(null, '', p)
    dispatchEvent(new PopStateEvent('popstate'))
  }, path)
}

/**
 * Waits for the page to be still: every play-once animation and fade has finished (the sky's endless loops and the
 * scroll-driven ones don't count). Use it instead of a fixed wait before axe or a contrast check: it takes only as long as needed.
 */
export async function settled(page: Page) {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))) // let what just changed start moving
  await page
    .waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity || !(a.timeline instanceof DocumentTimeline)), undefined, { timeout: 6000 })
    .catch(() => {})
}

/**
 * "Reduce motion" from the start: the same final colours and places, with no fades to sit through. For tests that
 * check what a screen looks like at rest. Tests about the motion itself must not use it.
 */
export const still = (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' })

/** The sky has its weather: the (mocked) answer is in, so the colours are the final ones. */
export async function weatherIn(page: Page) {
  await page.waitForFunction(() => !!localStorage.getItem('sf.weather.v1'), undefined, { timeout: 10_000 })
  await settled(page)
}
