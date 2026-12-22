/**
 * Google-friendly landing pages, written at build time.
 *
 * The app itself is personal (feed, settings, articles live behind hash routes and are never indexed).
 * What search engines and link previews see is the first screen — why Balcó exists — as real HTML,
 * in Spanish (/), English (/en/) and Catalan (/ca/), with titles, descriptions, language alternates,
 * a sharing image and structured data. React replaces it as soon as the app starts.
 */
import type { Plugin } from 'vite'
import { ca } from '../src/i18n/ca.ts'
import { en } from '../src/i18n/en.ts'
import { es } from '../src/i18n/es.ts'
import { SECTION_SLUGS, sectionPage, type SectionSlug } from './sections.ts'
import { placePages, type PlacePage } from './places.ts'

export const SITE = 'https://www.balco.app'
const LINKEDIN = 'https://www.linkedin.com/in/victoriza/'
type Lang = 'es' | 'en' | 'ca'
const T = { es, en, ca }
const PATH: Record<Lang, string> = { es: '/', en: '/en/', ca: '/ca/' }
const LOCALE: Record<Lang, string> = { es: 'es_ES', en: 'en_GB', ca: 'ca_ES' }

/** v0.38.1: titles carry the words people search for; `about` = one short paragraph per part of the app, for Google. */
const META: Record<Lang, { title: string; tagline: string; description: string; open: string; whatYouGet: string; items: string[]; about: [string, string][] }> = {
  es: {
    title: 'Balcó · Buenas noticias y planes tranquilos en Barcelona',
    tagline: 'Tu balcón al mundo y a tu ciudad',
    description: 'Empieza el día con buenas noticias, ciencia e imágenes en un feed que se acaba, y encuentra planes en Barcelona para salir. Sin política, sin salseo, sin clickbait ni anuncios. Gratis, en español, catalán e inglés.',
    open: 'Abrir Balcó',
    whatYouGet: 'Qué encontrarás',
    items: ['Buenas noticias, progreso y soluciones', 'Ciencia, imágenes del día y vídeos tranquilos', 'Un rato por la mañana: 10, 20 o 30 minutos, y se acaba', 'En Barcelona: cine, comedia e impro, música, exposiciones y dónde comer'],
    about: [
      ['Hoy: noticias positivas, ciencia e imágenes', 'Buenas noticias con datos, progreso y soluciones, ciencia, espacio y naturaleza, e imágenes del día, de fuentes como The Optimist Daily, Reasons to be Cheerful, Agencia SINC, la NASA o la ESA. Tú eliges los temas y las fuentes; el feed de cada día dura unos minutos y se acaba.'],
      ['Ciudad: planes en Barcelona esta semana', 'Cine, comedia, impro y teatro en salas pequeñas, conciertos y jam sessions en salas pequeñas, exposiciones y ferias, un libro de una librería de la ciudad, y dónde comer o tomar un vermut. Pocos planes al día, con sus horas y precios, y un plan para el finde que puedes compartir.'],
      ['Sin cuenta y sin anuncios', 'No hace falta registrarse: todo se guarda en tu móvil. Se instala como app en Android y en iPhone, y está en español, catalán e inglés.'],
    ],
  },
  en: {
    title: 'Balcó · Good news and calm plans in Barcelona',
    tagline: 'Your balcony on the world and your city',
    description: 'Start the day with good news, science and pictures in a feed that ends, then find plans in Barcelona to go out. No politics, no gossip, no clickbait, no ads. Free, in English, Spanish and Catalan.',
    open: 'Open Balcó',
    whatYouGet: 'What you’ll find',
    items: ['Good news, progress and solutions', 'Science, pictures of the day and calm videos', 'A moment in the morning: 10, 20 or 30 minutes, then it ends', 'In Barcelona: films, comedy and impro, music, exhibitions and where to eat'],
    about: [
      ['Today: positive news, science and pictures', 'Good news with evidence, progress and solutions, science, space and nature, and pictures of the day, from sources like The Optimist Daily, Reasons to be Cheerful, Our World in Data, NASA and ESA. You choose the topics and the sources; each day’s feed takes a few minutes, then it ends.'],
      ['City: things to do in Barcelona this week', 'Films, stand-up comedy, impro and theatre in small rooms, gigs and jam sessions in small venues, exhibitions and fairs, a book from a local bookshop, and where to eat or have a vermouth. A few plans a day, with their times and prices, and a weekend plan you can share.'],
      ['No account, no ads', 'No sign-up: everything stays on your phone. It installs as an app on Android and iPhone, in English, Spanish and Catalan.'],
    ],
  },
  ca: {
    title: 'Balcó · Bones notícies i plans tranquils a Barcelona',
    tagline: 'El teu balcó al món i a la ciutat',
    description: 'Comença el dia amb bones notícies, ciència i imatges en un feed que s’acaba, i troba plans a Barcelona per sortir. Sense política, sense xafarderies, sense clickbait ni anuncis. Gratis, en català, castellà i anglès.',
    open: 'Obre Balcó',
    whatYouGet: 'Què hi trobaràs',
    items: ['Bones notícies, progrés i solucions', 'Ciència, imatges del dia i vídeos tranquils', 'Una estona al matí: 10, 20 o 30 minuts, i s’acaba', 'A Barcelona: cinema, comèdia i impro, música, exposicions i on menjar'],
    about: [
      ['Avui: notícies positives, ciència i imatges', 'Bones notícies amb dades, progrés i solucions, ciència, espai i natura, i imatges del dia, de fonts com The Optimist Daily, Reasons to be Cheerful, Revista Mètode, la NASA o l’ESA. Tu tries els temes i les fonts; el feed de cada dia dura uns minuts i s’acaba.'],
      ['Ciutat: plans a Barcelona aquesta setmana', 'Cinema, comèdia, impro i teatre en sales petites, concerts i jam sessions en sales petites, exposicions i fires, un llibre d’una llibreria de la ciutat, i on menjar o fer un vermut. Pocs plans al dia, amb les hores i els preus, i un pla per al cap de setmana que pots compartir.'],
      ['Sense compte i sense anuncis', 'No cal registrar-se: tot es guarda al mòbil. S’instal·la com una app a Android i a iPhone, i és en català, castellà i anglès.'],
    ],
  },
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** The page's address in each language: the landing (`/`, `/en/`, `/ca/`) or a section page (`/escena/`, `/en/escena/`…). */
const pathOf = (lang: Lang, slug?: SectionSlug) => PATH[lang] + (slug ? `${slug}/` : '')

export function headFor(lang: Lang, slug?: SectionSlug): string {
  const m = META[lang]
  const page = slug ? sectionPage(slug, lang) : null
  const title = page?.title ?? m.title
  const description = page?.description ?? m.description
  const url = SITE + pathOf(lang, slug)
  const alternates = (Object.keys(PATH) as Lang[])
    .map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE}${pathOf(l, slug)}" />`)
    .concat(`<link rel="alternate" hreflang="x-default" href="${SITE}${pathOf('es', slug)}" />`)
    .join('\n    ')
  const app = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Balcó',
    // People type it without the accent.
    alternateName: ['Balco', 'Balcó app', 'balco.app'],
    url: SITE + PATH[lang],
    description: m.description,
    applicationCategory: 'NewsApplication',
    operatingSystem: 'Any (web, Android, iPhone)',
    inLanguage: ['es', 'ca', 'en'],
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    image: `${SITE}/og/balco.png`,
    author: { '@type': 'Person', name: 'Victor Suárez', url: LINKEDIN },
    areaServed: { '@type': 'City', name: 'Barcelona' },
    keywords: m.about.map(([h]) => h).join(', '),
  }
  // v0.39: a section page describes itself as a page of the app, with its places as a list.
  const ld = page
    ? {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: title,
        url,
        description,
        inLanguage: lang,
        isPartOf: { '@type': 'WebSite', name: 'Balcó', url: SITE + PATH[lang] },
        about: { '@type': 'City', name: 'Barcelona' },
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: page.groups.flatMap((g) => g.entries).map((e, i) => ({ '@type': 'ListItem', position: i + 1, name: e.name, ...(e.url ? { url: e.url } : {}) })),
        },
      }
    : app
  return `<title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <link rel="canonical" href="${url}" />
    ${alternates}
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Balcó" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:locale" content="${LOCALE[lang]}" />
    <meta property="og:image" content="${SITE}/og/balco.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="Balcó · ${esc(m.tagline)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${SITE}/og/balco.png" />
    <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`
}

/** Links to the Ciudad pages (on every page, so search engines find them all). */
function sectionNav(lang: Lang, current?: SectionSlug): string {
  const label = { es: 'En Balcó', en: 'In Balcó', ca: 'A Balcó' }[lang]
  const home = { es: 'Inicio', en: 'Home', ca: 'Inici' }[lang]
  const links = [`<a href="${PATH[lang]}"${current ? '' : ' aria-current="page"'}>${home}</a>`]
    .concat(SECTION_SLUGS.map((s) => `<a href="${pathOf(lang, s)}"${s === current ? ' aria-current="page"' : ''}>${esc(sectionPage(s, lang).short)}</a>`))
    .join(' · ')
  return `<nav class="pre-nav" aria-label="${label}">${links}</nav>`
}

/** The first screen as plain HTML: what Google reads and what shows before the app starts. */
export function bodyFor(lang: Lang): string {
  const t = T[lang]
  const m = META[lang]
  const langs = (Object.keys(PATH) as Lang[])
    .map((l) => `<a href="${PATH[l]}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="page"' : ''}>${{ es: 'Español', ca: 'Català', en: 'English' }[l]}</a>`)
    .join(' · ')
  return `<div id="prerender" class="pre">
      <header class="pre-hero">
        <p class="pre-brand">Balcó</p>
        <p class="pre-tagline">${esc(m.tagline)}</p>
        <h1>${esc(t.why.title)}</h1>
        <p class="pre-intro">${esc(t.why.intro)}</p>
        <p><a class="pre-cta" href="${PATH[lang]}">${esc(m.open)}</a></p>
      </header>
      <main class="pre-main">
        <ul class="pre-list">
          ${t.why.principles.map(([title, body]) => `<li><strong>${esc(title)}</strong> ${esc(body)}</li>`).join('\n          ')}
        </ul>
        <h2>${esc(m.whatYouGet)}</h2>
        <ul class="pre-list">
          ${m.items.map((i) => `<li>${esc(i)}</li>`).join('\n          ')}
        </ul>
        ${m.about.map(([h, p]) => `<section class="pre-about"><h2>${esc(h)}</h2><p>${esc(p)}</p></section>`).join('\n        ')}
      </main>
      ${sectionNav(lang)}
      <footer class="pre-foot">
        <p>${esc(t.why.madeBy)} · <a href="${LINKEDIN}" rel="author">LinkedIn</a></p>
        <p>${langs}</p>
      </footer>
    </div>`
}

/** v0.39: a Ciudad section as plain HTML: what it has, our places, a button that opens it in the app. */
export function sectionBodyFor(slug: SectionSlug, lang: Lang): string {
  const t = T[lang]
  const m = META[lang]
  const p = sectionPage(slug, lang)
  const open = pathOf(lang, slug)
  const langs = (Object.keys(PATH) as Lang[])
    .map((l) => `<a href="${pathOf(l, slug)}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="page"' : ''}>${{ es: 'Español', ca: 'Català', en: 'English' }[l]}</a>`)
    .join(' · ')
  const groups = p.groups
    .filter((g) => g.entries.length)
    .map(
      (g) => `<section class="pre-about"><h2>${esc(g.heading)}</h2><ul class="pre-places">
          ${g.entries.map((e) => `<li>${e.url ? `<a href="${esc(e.url)}" rel="noopener">${esc(e.name)}</a>` : esc(e.name)} <span>${esc(e.meta)}</span></li>`).join('\n          ')}
        </ul></section>`,
    )
    .join('\n        ')
  return `<div id="prerender" class="pre">
      <header class="pre-hero">
        <p class="pre-brand"><a href="${PATH[lang]}">Balcó</a></p>
        <p class="pre-tagline">${esc(m.tagline)}</p>
        <h1>${esc(p.h1)}</h1>
        <p class="pre-intro">${esc(p.intro)}</p>
        <p><a class="pre-cta" href="${open}">${esc(p.open)}</a></p>
      </header>
      <main class="pre-main">
        ${groups}
      </main>
      ${sectionNav(lang, slug)}
      <footer class="pre-foot">
        <p>${esc(t.why.madeBy)} · <a href="${LINKEDIN}" rel="author">LinkedIn</a></p>
        <p>${langs}</p>
      </footer>
    </div>`
}

/** v0.38.1: the sitemap is written at build time, dated with the build (it used to be a fixed file). */
/** v0.46: a fixed place's own page — its head (preview with the section's picture) and a short text. */
export function placeHead(p: PlacePage): string {
  const url = SITE + p.path
  const ld = { '@context': 'https://schema.org', '@type': 'WebPage', name: p.title, url, description: p.description, inLanguage: 'es', isPartOf: { '@type': 'WebSite', name: 'Balcó', url: SITE + '/' }, about: { '@type': 'City', name: 'Barcelona' } }
  const image = `${SITE}/og/${p.image}.png`
  return `<title>${esc(p.title)}</title>
    <meta name="description" content="${esc(p.description)}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Balcó" />
    <meta property="og:title" content="${esc(p.h1)}" />
    <meta property="og:description" content="${esc(p.description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:locale" content="es_ES" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(p.h1)} · Balcó" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(p.h1)}" />
    <meta name="twitter:description" content="${esc(p.description)}" />
    <meta name="twitter:image" content="${image}" />
    <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`
}

export function placeBody(p: PlacePage): string {
  const section = sectionPage(p.section, 'es')
  return `<div id="prerender" class="pre">
      <header class="pre-hero">
        <p class="pre-brand"><a href="/">Balcó</a></p>
        <h1>${esc(p.h1)}</h1>
        ${p.lines.map((l) => `<p class="pre-intro">${esc(l)}</p>`).join('\n        ')}
        <p><a class="pre-cta" href="/${p.section}/">${esc(section.short)}</a></p>
      </header>
    </div>`
}

export function sitemap(day: string): string {
  const pages: (SectionSlug | undefined)[] = [undefined, ...SECTION_SLUGS]
  const urls = pages
    .flatMap((slug) =>
      (Object.keys(PATH) as Lang[]).map((l) => {
        const alt = (Object.keys(PATH) as Lang[])
          .map((a) => `    <xhtml:link rel="alternate" hreflang="${a}" href="${SITE}${pathOf(a, slug)}" />`)
          .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${pathOf('es', slug)}" />`)
          .join('\n')
        return `  <url>\n    <loc>${SITE}${pathOf(l, slug)}</loc>\n    <lastmod>${day}</lastmod>\n${alt}\n  </url>`
      }),
    )
    .concat(placePages().map((p) => `  <url>\n    <loc>${SITE}${p.path}</loc>\n    <lastmod>${day}</lastmod>\n  </url>`))
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`
}

/** Fills the Spanish page, then writes /en/ and /ca/ copies of the built page (and the sitemap). */
export function seoLanding(): Plugin {
  // v0.40: every public page is the app with its own head and text: Google reads the text, people get the app there.
  const fill = (html: string, lang: Lang, slug?: SectionSlug) =>
    html
      .replace(/<html lang="[a-z]+">/, `<html lang="${lang}">`)
      .replace(/<!--seo-head-->[\s\S]*?<!--\/seo-head-->/, `<!--seo-head-->\n    ${headFor(lang, slug)}\n    <!--/seo-head-->`)
      .replace(/<!--seo-body-->[\s\S]*?<!--\/seo-body-->/, `<!--seo-body-->${slug ? sectionBodyFor(slug, lang) : bodyFor(lang)}<!--/seo-body-->`)
  return {
    name: 'space-feed-seo',
    enforce: 'post',
    transformIndexHtml(html) {
      return fill(html, 'es')
    },
    generateBundle(_options, bundle) {
      const index = bundle['index.html']
      if (!index || index.type !== 'asset') return
      const html = String(index.source)
      for (const lang of ['en', 'ca'] as const) {
        this.emitFile({ type: 'asset', fileName: `${lang}/index.html`, source: fill(html, lang) })
      }
      // The Ciudad pages, in each language.
      for (const lang of ['es', 'en', 'ca'] as const) {
        for (const slug of SECTION_SLUGS) {
          this.emitFile({ type: 'asset', fileName: `${lang === 'es' ? '' : `${lang}/`}${slug}/index.html`, source: fill(html, lang, slug) })
        }
      }
      // v0.46: the fixed places' own pages.
      for (const p of placePages()) {
        const page = html
          .replace(/<!--seo-head-->[\s\S]*?<!--\/seo-head-->/, `<!--seo-head-->\n    ${placeHead(p)}\n    <!--/seo-head-->`)
          .replace(/<!--seo-body-->[\s\S]*?<!--\/seo-body-->/, `<!--seo-body-->${placeBody(p)}<!--/seo-body-->`)
        this.emitFile({ type: 'asset', fileName: `${p.path.slice(1)}/index.html`, source: page })
      }
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap(new Date().toISOString().slice(0, 10)) })
    },
  }
}
