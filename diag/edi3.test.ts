import { test } from 'vitest'
const UA = 'Balco/1.0 (personal family app; https://www.balco.app; contact via github.com/victoriza)'
const Q: [string, string][] = [
  ['modern-two', 'Modern Two, 73 Belford Road, Edinburgh'],
  ['modern-one', 'Modern One, 75 Belford Road, Edinburgh'],
  ['portrait', 'Scottish National Portrait Gallery, 1 Queen Street, Edinburgh'],
  ['city-art-centre', 'City Art Centre, 2 Market Street, Edinburgh'],
  ['fruitmarket', 'Fruitmarket, 45 Market Street, Edinburgh'],
  ['talbot-rice', 'Talbot Rice Gallery, South Bridge, Edinburgh'],
  ['dovecot', 'Dovecot Studios, 10 Infirmary Street, Edinburgh'],
  ['botanics', 'Royal Botanic Garden Edinburgh, Arboretum Place'],
]
test('DIAG coordinates', async () => {
  for (const [k, q] of Q) {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`, { headers: { 'User-Agent': UA } })
    const j = (await r.json()) as { lat: string; lon: string; display_name: string }[]
    console.log(`DIAG ${k} | ${j[0] ? `${(+j[0].lat).toFixed(5)},${(+j[0].lon).toFixed(5)} | ${j[0].display_name.slice(0, 80)}` : 'NOT FOUND'}`)
    await new Promise((res) => setTimeout(res, 1200))
  }
}, 60000)
