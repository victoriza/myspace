import { describe, expect, it } from 'vitest'
import { beforeEach } from 'vitest'
import { datesIn, inWindow, parseSecreta, readSecreta, remember, withoutDuplicates } from './secreta'

const item = (slug: string, title: string, cats: string[], body: string) => `<item><title>${title}</title><link>https://barcelonasecreta.com/${slug}/</link><pubDate>Wed, 09 Dec 2026 10:00:00 +0000</pubDate>${cats.map((c) => `<category><![CDATA[${c}]]></category>`).join('')}<content:encoded><![CDATA[<p>${body}</p><p>The post ${title} appeared first on Barcelona Secreta.</p>]]></content:encoded></item>`
// Shaped like the real feed (10 Dec 2026).
const FEED = `<?xml version="1.0"?><rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel>
${item('festival-nadal', 'Vuelve el Festival de Nadal a Plaça de Catalunya', ['Navidad'], 'Circo, música y teatro del 19 al 30 de diciembre, con entrada libre para todos.')}
${item('fabrica-reyes', 'La fábrica de juguetes de los Reyes abre sus puertas', ['Navidad', 'Qué hacer'], 'Las reservas se abren el 10 de diciembre. Las visitas son gratuitas del 27 al 30 de diciembre y del 2 al 4 de enero, con reserva previa.')}
${item('drones-harry-potter', 'Espectáculo de drones mágico vuelve a Barcelona', ['Qué hacer'], 'Los días 2 y 3 de abril. Preventa con un 15 % de descuento; entradas desde 25 €.')}
${item('rodalies', 'Corte de Rodalies entre Gavà y Vilanova', ['Noticias'], 'Del 15 al 21 de diciembre, gratis el bus alternativo.')}
${item('planes-finde', 'Planes gratis para este fin de semana en Barcelona', ['Qué hacer', 'Visita Barcelona'], 'Este fin de semana hay mucho que hacer gratis.')}
${item('cocteleria', 'Abre una coctelería con cine secreto', ['Gastronomía'], 'Abre el 11 de diciembre, entrada gratis al cine.')}
${item('escudellada', 'La Gran Escudellada vuelve a Montjuïc', ['Qué hacer', 'Navidad'], 'El sábado 20 de diciembre, 1.000 raciones gratis de escudella.')}
</channel></rss>`

describe('Barcelona Secreta in Ciudad', () => {
  it('keeps only free, dated plans in "Qué hacer" or "Navidad", in the window, soonest first', () => {
    const plans = parseSecreta(FEED, '2026-12-17', '2026-12-31')
    expect(plans.map((p) => p.id)).toEqual(['secreta-festival-nadal', 'secreta-escudellada', 'secreta-fabrica-reyes'])
    expect(plans[0].days[0]).toBe('2026-12-19')
    expect(plans[0].days.at(-1)).toBe('2026-12-30')
    expect(plans[0].booking).toBe(false)
  })

  it("a booking date isn't an event day, and the booking is noted", () => {
    const [p] = parseSecreta(FEED, '2026-12-01', '2027-01-10').filter((x) => x.id === 'secreta-fabrica-reyes')
    expect(p.days).not.toContain('2026-12-10')
    expect(p.days).toEqual(['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2027-01-02', '2027-01-03', '2027-01-04'])
    expect(p.booking).toBe(true)
  })

  it('reads dates in words, across the new year', () => {
    const pub = new Date('2026-12-09T10:00:00Z')
    expect(datesIn('del 27 de diciembre al 2 de enero', pub)).toEqual(['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'])
    expect(datesIn('los días 5, 6 y 8 de enero', pub)).toEqual(['2027-01-05', '2027-01-06', '2027-01-08'])
    expect(datesIn('este fin de semana', pub)).toEqual([])
  })

  it('never more than three a week', () => {
    const many = `<rss xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel>${[20, 21, 22, 23, 24].map((d) => item(`p${d}`, `Plan ${d}`, ['Qué hacer'], `Gratis, el ${d} de diciembre.`)).join('')}</channel></rss>`
    expect(parseSecreta(many, '2026-12-17', '2026-12-31')).toHaveLength(3)
  })

  it('a plan the city agenda already lists is left to the agenda', () => {
    const plans = parseSecreta(FEED, '2026-12-17', '2026-12-31')
    expect(withoutDuplicates(plans, [{ title: 'Festival de Nadal' }]).map((p) => p.id)).not.toContain('secreta-festival-nadal')
  })

  describe('kept on the phone', () => {
    beforeEach(() => localStorage.clear())
    it('a plan stays after it drops out of the feed, until its last day has passed', () => {
      remember(readSecreta(FEED, '2026-12-10'), '2026-12-10')
      const later = remember([], '2026-12-26') // the feed moved on
      expect(inWindow(later, '2026-12-26', '2027-01-02').map((p) => p.id)).toEqual(['secreta-festival-nadal', 'secreta-fabrica-reyes'])
      expect(remember([], '2027-01-05')).toEqual([])
    })
  })
})
