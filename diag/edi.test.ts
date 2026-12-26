import { it } from 'vitest'
const UA = { 'user-agent': 'BalcoCityKit/1.0 (https://www.balco.app; family app, one-off lookup)' }
const Q: [string, string][] = [
  ['castle', 'Edinburgh Castle, Edinburgh'],
  ['calton-hill', 'Calton Hill, Edinburgh'],
  ['arthurs-seat', "Arthur's Seat, Edinburgh"],
  ['moss', '112 Saint Stephen Street, Edinburgh EH3 5AD'],
  ['timberyard', '10 Lady Lawson Street, Edinburgh EH3 9DS'],
  ['outsider', '15 George IV Bridge, Edinburgh EH1 1EE'],
  ['civerinos', '5 Hunter Square, Edinburgh EH1 1QW'],
  ['mother-india', '3 Infirmary Street, Edinburgh EH1 1LT'],
  ['noto', '47 Thistle Street, Edinburgh EH2 1DY'],
  ['st-honore', 'Café St Honoré, Edinburgh'],
  ['lucky-yu', '53 Broughton Street, Edinburgh EH1 3RJ'],
  ['vinette', '36 Broughton Street, Edinburgh EH1 3SB'],
  ['nadair', '15 Roseneath Street, Edinburgh EH9 1JH'],
  ['margot', '7 Barclay Terrace, Edinburgh EH10 4HP'],
  ['hendersons', '7 Barclay Place, Edinburgh EH10 4HW'],
  ['sandy-bells', "Sandy Bell's, Forrest Road, Edinburgh"],
  ['royal-oak', 'Royal Oak, Infirmary Street, Edinburgh'],
  ['bow-bar', 'Bow Bar, West Bow, Edinburgh'],
  ['jolly-judge', 'Jolly Judge, Edinburgh'],
  ['bennets', 'Bennets Bar, Leven Street, Edinburgh'],
  ['cloisters', 'Cloisters Bar, Edinburgh'],
  ['blue-blazer', 'Blue Blazer, Spittal Street, Edinburgh'],
  ['cafe-royal', 'Cafe Royal, West Register Street, Edinburgh'],
  ['sheep-heid', 'Sheep Heid Inn, Duddingston, Edinburgh'],
  ['cumberland', 'Cumberland Bar, Edinburgh'],
]
it('geocode', { timeout: 300_000 }, async () => {
  const out: string[] = []
  for (const [id, q] of Q) {
    try {
      const r = await fetch('https://nominatim.openstreetmap.org/search?' + new URLSearchParams({ q, format: 'jsonv2', limit: '1', addressdetails: '1' }), { headers: UA })
      const j = (await r.json()) as { lat: string; lon: string; display_name: string; address?: Record<string, string> }[]
      const a = j[0]
      out.push(a ? `${id}\t${(+a.lat).toFixed(5)}\t${(+a.lon).toFixed(5)}\t${[a.address?.house_number, a.address?.road].filter(Boolean).join(' ')}\t${a.address?.suburb ?? a.address?.neighbourhood ?? a.address?.quarter ?? ''}\t${a.address?.postcode ?? ''}\t${a.display_name.slice(0, 90)}` : `${id}\tNOT FOUND\t${q}`)
    } catch (e) { out.push(`${id}\tERR ${(e as Error).message}`) }
    await new Promise((r) => setTimeout(r, 1200))
  }
  for (const u of ['https://www.filmhousecinema.com/', 'https://www.filmhousecinema.com/whats-on', 'https://www.picturehouses.com/cinema/the-cameo', 'https://edwinterfest.com/hogmanay']) {
    const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 Chrome/131.0' } }).catch(() => null)
    out.push(`URL ${r?.status ?? 'ERR'} ${u} ${r ? r.url : ''}`)
  }
  console.log('\nDIAG\n' + out.join('\n'))
})
