import { test } from 'vitest'

const UA = 'Balco/1.0 (personal family app; https://www.balco.app; contact via github.com/victoriza)'
const Q: [string, string][] = [
  ['cine:cameo', 'Cameo, 38 Home Street, Edinburgh'],
  ['escena:lyceum', 'Royal Lyceum Theatre, Grindlay Street, Edinburgh'],
  ['escena:the-stand', '5 York Place, Edinburgh'],
  ['sala:jazz-bar', '1A Chambers Street, Edinburgh'],
  ['sala:royal-oak', '1 Infirmary Street, Edinburgh'],
  ['sala:sandy-bells', '25 Forrest Road, Edinburgh'],
  ['mcewan', 'McEwan Hall, Edinburgh'],
  ['stgiles', "St Giles' Cathedral, Edinburgh"],
  ['ross', 'Ross Bandstand, Edinburgh'],
  ['gallery', 'Scottish National Gallery, Edinburgh'],
  ['museum', 'National Museum of Scotland, Chambers Street, Edinburgh'],
  ['market', 'East Princes Street Gardens, Edinburgh'],
]
test('DIAG coordinates', async () => {
  for (const [k, q] of Q) {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`, { headers: { 'User-Agent': UA } })
    const j = (await r.json()) as { lat: string; lon: string; display_name: string }[]
    console.log(`DIAG ${k} | ${j[0] ? `${(+j[0].lat).toFixed(5)},${(+j[0].lon).toFixed(5)} | ${j[0].display_name.slice(0, 90)}` : 'NOT FOUND'}`)
    await new Promise((res) => setTimeout(res, 1200))
  }
}, 60000)
