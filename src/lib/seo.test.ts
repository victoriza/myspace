import { describe, expect, it } from 'vitest'
import { bodyFor, headFor, sitemap } from '../../seo/landing'

describe('v0.38.1 — easy to find', () => {
  it('titles carry what people search for, and Balco without the accent is the same app', () => {
    expect(headFor('es')).toContain('<title>Balcó · Buenas noticias y planes tranquilos en Barcelona</title>')
    expect(headFor('en')).toContain('<title>Balcó · Good news and calm plans in Barcelona</title>')
    expect(headFor('ca')).toContain('<title>Balcó · Bones notícies i plans tranquils a Barcelona</title>')
    const ld = JSON.parse(headFor('es').match(/<script type="application\/ld\+json">(.+)<\/script>/)![1])
    expect(ld.alternateName).toContain('Balco')
    expect(ld.areaServed.name).toBe('Barcelona')
  })

  it('the landing page says in plain words what each part has', () => {
    const body = bodyFor('es')
    expect(body).toContain('<h2>Ciudad: planes en Barcelona esta semana</h2>')
    expect(body).toContain('comedia, impro y teatro en salas pequeñas')
  })

  it('the sitemap is dated with the build and lists the three languages', () => {
    const xml = sitemap('2026-12-12')
    expect(xml.match(/<loc>/g)).toHaveLength(3)
    expect(xml).toContain('<lastmod>2026-12-12</lastmod>')
    expect(xml).toContain('hreflang="x-default" href="https://balco.app/"')
  })
})
