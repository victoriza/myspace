/**
 * v0.40 — normal page addresses. The app keeps its routes as lists (['city', 'escena'], ['article', id]…); this file
 * turns them into the addresses people see (`/escena/`, `/leer/<id>`) and back. One set of Spanish slugs for every
 * language; `/en/` and `/ca/` only prefix the public pages (they set a new visitor's language, nothing more).
 *
 * Public pages (the landing and Ciudad's parts) end with `/`, like their built files; app pages don't.
 * Family links are ordinary addresses too: `/unirse/plan/<code>`.
 */

/** Ciudad's public parts: app view → address. */
const SECTION_PATH: Record<string, string> = { cine: 'cine', escena: 'escena', musica: 'musica', comer: 'comer-y-beber', libros: 'libros', expos: 'expos', viaje: 'viaje' }
const SECTION_VIEW: Record<string, string> = Object.fromEntries(Object.entries(SECTION_PATH).map(([v, p]) => [p, v]))
/** One-word app pages: route name ↔ address. */
const PAGE_PATH: Record<string, string> = {
  why: 'por-que',
  about: 'quien',
  suggested: 'empezar',
  done: 'hecho',
  sky: 'cielo',
  changelog: 'novedades',
  how: 'como-funciona',
}
const PAGE_ROUTE: Record<string, string> = Object.fromEntries(Object.entries(PAGE_PATH).map(([r, p]) => [p, r]))
/** Tú's pages: route → address under /tu/. */
const YOU_PATH: Record<string, string> = { feed: 'feed', city: 'ciudad', sky: 'cielo' }
const YOU_ROUTE: Record<string, string> = Object.fromEntries(Object.entries(YOU_PATH).map(([r, p]) => [p, r]))
/** Feed settings pages that live at the top level of the app's routes. */
const FEED_PAGE_PATH: Record<string, string> = { filters: 'filtros', sources: 'fuentes', add: 'anadir' }
const FEED_PAGE_ROUTE: Record<string, string> = Object.fromEntries(Object.entries(FEED_PAGE_PATH).map(([r, p]) => [p, r]))

const enc = (s: string) => encodeURIComponent(s)

/** A route → its address. */
export function toPath(route: string[]): string {
  const [name, a, b] = route
  if (!name || name === 'feed') return '/'
  if (name === 'join') return `/unirse/${route.slice(1).map(enc).join('/')}`
  if (name === 'article') return `/leer/${enc(a ?? '')}`
  if (name === 'video') return `/video/${enc(a ?? '')}`
  if (name === 'city') {
    if (!a) return '/ciudad/'
    if (a === 'finde') return '/ciudad/tu-plan'
    if (a === 'film') return `/cine/${enc(b ?? '')}`
    if (a === 'funcion') return `/escena/${enc(b ?? '')}`
    if (a === 'salas') return '/musica/salas'
    if (a === 'sala') return `/musica/sala/${enc(b ?? '')}`
    if (a === 'bar') return `/comer-y-beber/bar/${enc(b ?? '')}`
    if (SECTION_PATH[a]) return b ? `/${SECTION_PATH[a]}/${enc(b)}` : `/${SECTION_PATH[a]}/`
    return `/ciudad/${route.slice(1).map(enc).join('/')}`
  }
  if (name === 'you') return a ? `/tu/${YOU_PATH[a] ?? enc(a)}` : '/tu'
  if (FEED_PAGE_PATH[name]) return `/tu/${FEED_PAGE_PATH[name]}`
  if (PAGE_PATH[name]) return `/${PAGE_PATH[name]}`
  return '/' + route.map(enc).join('/')
}

/** Shorthand for links: href={path('city/escena')}. */
export const path = (route: string) => toPath(route.split('/').filter(Boolean))

/** An address → its route. */
export function fromLocation(pathname: string): string[] {
  const parts = pathname.split('/').filter(Boolean).map(safeDecode)
  if (parts[0] === 'en' || parts[0] === 'ca') parts.shift()
  const [p, a, b] = parts
  if (!p) return []
  if (p === 'unirse') return ['join', ...parts.slice(1)]
  if (p === 'leer') return ['article', a ?? '']
  if (p === 'video') return ['video', a ?? '']
  if (p === 'ciudad') return a === 'tu-plan' ? ['city', 'finde'] : a ? ['city', ...parts.slice(1)] : ['city']
  if (p === 'musica' && a === 'salas') return ['city', 'salas']
  if (p === 'musica' && a === 'sala') return ['city', 'sala', b ?? '']
  if (p === 'comer-y-beber' && a === 'bar') return ['city', 'bar', b ?? '']
  if (p === 'cine') return a ? ['city', 'film', a] : ['city', 'cine']
  if (p === 'escena') return a ? ['city', 'funcion', a] : ['city', 'escena']
  if (SECTION_VIEW[p]) return a ? ['city', SECTION_VIEW[p], a] : ['city', SECTION_VIEW[p]]
  if (p === 'tu') {
    if (!a) return ['you']
    if (FEED_PAGE_ROUTE[a]) return [FEED_PAGE_ROUTE[a]]
    return ['you', YOU_ROUTE[a] ?? a]
  }
  if (PAGE_ROUTE[p]) return [PAGE_ROUTE[p]]
  return parts
}

function safeDecode(s: string) {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

/** The pages built for everyone and search engines (the landing and Ciudad's parts, in each language). */
export function isPublicPath(pathname: string): boolean {
  // v0.46: a fixed place's own page (a music room, a restaurant, a bar, a book) is public too.
  return /^\/(?:(?:en|ca)\/)?(?:(?:ciudad|cine|escena|musica|comer-y-beber|libros|expos)\/?)?$/.test(pathname) || /^\/(?:musica\/sala|comer-y-beber(?:\/bar)?|libros)\/[^/]+\/?$/.test(pathname)
}
