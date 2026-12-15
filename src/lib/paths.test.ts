import { describe, expect, it } from 'vitest'
import { fromLocation, isPublicPath, toPath } from './paths'

describe('v0.40 — normal addresses', () => {
  const pairs: [string[], string][] = [
    [[], '/'],
    [['city'], '/ciudad/'],
    [['city', 'finde'], '/ciudad/tu-plan'],
    [['city', 'escena'], '/escena/'],
    [['city', 'funcion', 'abc'], '/escena/abc'],
    [['city', 'cine'], '/cine/'],
    [['city', 'film', 'alien'], '/cine/alien'],
    [['city', 'musica'], '/musica/'],
    [['city', 'salas'], '/musica/salas'],
    [['city', 'sala', 'harlem'], '/musica/sala/harlem'],
    [['city', 'comer'], '/comer-y-beber/'],
    [['city', 'comer', 'alkimia'], '/comer-y-beber/alkimia'],
    [['city', 'bar', 'quimet'], '/comer-y-beber/bar/quimet'],
    [['city', 'libros', 'b1'], '/libros/b1'],
    [['city', 'expos'], '/expos/'],
    [['article', 'x1'], '/leer/x1'],
    [['video', 'v1'], '/video/v1'],
    [['you'], '/tu'],
    [['you', 'feed'], '/tu/feed'],
    [['you', 'city'], '/tu/ciudad'],
    [['you', 'sky'], '/tu/cielo'],
    [['filters'], '/tu/filtros'],
    [['sources'], '/tu/fuentes'],
    [['add'], '/tu/anadir'],
    [['why'], '/por-que'],
    [['about'], '/quien'],
    [['done'], '/hecho'],
    [['sky'], '/cielo'],
    [['changelog'], '/novedades'],
    [['how'], '/como-funciona'],
    [['suggested'], '/empezar'],
    [['join', 'plan', 'zAbC'], '/unirse/plan/zAbC'],
  ]
  it.each(pairs)('%j ↔ %s', (route, path) => {
    expect(toPath(route)).toBe(path)
    expect(fromLocation(path)).toEqual(route)
  })
  it('the language prefix only sets the language', () => {
    expect(fromLocation('/ca/escena/')).toEqual(['city', 'escena'])
    expect(fromLocation('/en/')).toEqual([])
  })
  it('public pages are the landing and Ciudad’s parts', () => {
    for (const p of ['/', '/en/', '/ca/', '/escena/', '/ca/comer-y-beber/', '/ciudad/', '/en/expos/']) expect(isPublicPath(p)).toBe(true)
    for (const p of ['/leer/x', '/tu', '/escena/abc', '/unirse/plan/z', '/hecho', '/cine/alien', '/musica/salas']) expect(isPublicPath(p)).toBe(false)
    // v0.46: the fixed places' own pages.
    for (const p of ['/musica/sala/harlem', '/comer-y-beber/gresca', '/comer-y-beber/bar/bodega-jane', '/libros/gr-yesteryear']) expect(isPublicPath(p)).toBe(true)
  })
})
