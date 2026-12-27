/**
 * v0.39 — one real page per part of Ciudad (/escena/, /musica/, /cine/, /comer-y-beber/, /libros/, and the same under
 * /en/ and /ca/), written at build time like the landing pages. Each says in plain words what that part of Balcó has and
 * lists our own hand-picked places (rooms, venues, bars, restaurants, bookshops) with their barrio and a link — real
 * content that's ours, so search engines have something to find for "comedia impro Barcelona" and the like.
 * Nothing that changes by the week is here (no showtimes, no gigs): that lives in the app. "Abrir … en Balcó" opens the
 * section: v0.40 — each page is the app's own address, so a Balcó user gets the app there and everyone else the text.
 */
import { BARS, type BarKind } from '../src/lib/bars.ts'
import { moreLinks } from '../src/lib/plans.ts'
import { BOOK_FALLBACK, SHOPS } from '../src/lib/books.ts'
import { BARCELONA_CINEMAS } from '../src/lib/cityweek.ts'
import { FOOD, GUIDE_NAMES } from '../src/lib/food.ts'
import { STAGE_VENUES } from '../src/lib/stage.ts'
import { VENUES } from '../src/lib/venues.ts'

type Lang = 'es' | 'en' | 'ca'
export type SectionSlug = 'ciudad' | 'escena' | 'musica' | 'cine' | 'comer-y-beber' | 'libros' | 'expos'
export const SECTION_SLUGS: SectionSlug[] = ['ciudad', 'escena', 'musica', 'cine', 'comer-y-beber', 'libros', 'expos']

export interface Entry { name: string; meta: string; url?: string }
export interface SectionPage {
  title: string
  description: string
  h1: string
  intro: string
  open: string
  /** Short name for the links between pages. */
  short: string
  groups: { heading: string; entries: Entry[] }[]
}

const BAR_KIND: Record<Lang, Record<BarKind, string>> = {
  es: { bodega: 'bodega', taberna: 'taberna', vermuteria: 'vermutería', pub: 'pub' },
  en: { bodega: 'bodega', taberna: 'tavern', vermuteria: 'vermouth bar', pub: 'pub' },
  ca: { bodega: 'bodega', taberna: 'taverna', vermuteria: 'vermuteria', pub: 'pub' },
}

const stage = (small: boolean): Entry[] =>
  STAGE_VENUES.filter((v) => v.small === small).map((v) => ({ name: v.name, meta: `${v.barrio} · ${v.address}`, url: v.site }))
const music = (group: 'jazz' | 'rock'): Entry[] =>
  VENUES.filter((v) => v.city === 'barcelona' && v.group === group).map((v) => ({ name: v.name, meta: [v.barrio, v.address].filter(Boolean).join(' · '), url: v.website ?? v.agenda }))
const cinemas = (): Entry[] => BARCELONA_CINEMAS.map((c) => ({ name: c.name, meta: c.area, url: c.url }))
const bars = (lang: Lang): Entry[] => BARS.filter((b) => b.city === 'barcelona').map((b) => ({ name: b.name, meta: `${BAR_KIND[lang][b.kind]} · ${b.barrio}`, url: b.refs[0]?.url }))
const food = (): Entry[] =>
  FOOD.filter((f) => f.city === 'barcelona').map((f) => ({ name: f.name, meta: [f.barrio, [...new Set(f.refs.map((r) => GUIDE_NAMES[r.guide]))].join(', ')].join(' · '), url: f.refs[0]?.url }))
// The prize isn't a shop: it heads its own list below.
const shops = (): Entry[] => [SHOPS.gigamesh, SHOPS.lacentral].map((s) => ({ name: s.name, meta: 'Barcelona', url: s.url }))
const prizes = (): Entry[] => BOOK_FALLBACK.map((b) => ({ name: b.name, meta: `${b.author} · ${b.prize}`, url: typeof b.refs[0] === 'string' ? b.refs[0] : undefined }))

const pathIn = (lang: Lang, slug: SectionSlug) => `${lang === 'es' ? '/' : `/${lang}/`}${slug}/`

export function sectionPage(slug: SectionSlug, lang: Lang): SectionPage {
  const L = <T,>(es: T, en: T, ca: T): T => ({ es, en, ca })[lang]
  switch (slug) {
    case 'ciudad':
      return {
        short: L('Ciudad', 'City', 'Ciutat'),
        title: L('Planes tranquilos en Barcelona esta semana · Balcó', 'Calm plans in Barcelona this week · Balcó', 'Plans tranquils a Barcelona aquesta setmana · Balcó'),
        description: L(
          'La semana en Barcelona con calma: cine, comedia e impro, música en directo en salas pequeñas, dónde comer y tomar algo, un libro y exposiciones. Pocos planes al día, y tu plan del finde en el móvil.',
          'The week in Barcelona, calmly: cinema, stand-up and impro, live music in small venues, where to eat and drink, a book and exhibitions. A few plans a day, and your weekend plan on your phone.',
          'La setmana a Barcelona amb calma: cinema, comèdia i impro, música en directe a sales petites, on menjar i fer un got, un llibre i exposicions. Pocs plans al dia, i el teu pla del cap de setmana al mòbil.',
        ),
        h1: L('Barcelona, esta semana, con calma', 'Barcelona this week, calmly', 'Barcelona aquesta setmana, amb calma'),
        intro: L(
          'Ciudad, en Balcó, enseña hoy y los próximos siete días: unos pocos planes cada día, con el tiempo que hará. Lo que guardas forma tu plan del finde, que puedes pasar a alguien de casa.',
          'City, in Balcó, shows today and the next seven days: a few plans each day, with the weather. What you save becomes your weekend plan, which you can pass to someone at home.',
          'Ciutat, a Balcó, mostra avui i els propers set dies: uns quants plans cada dia, amb el temps que farà. El que deses forma el teu pla del cap de setmana, que pots passar a algú de casa.',
        ),
        open: L('Abrir Ciudad en Balcó', 'Open City in Balcó', 'Obre Ciutat a Balcó'),
        groups: [
          {
            heading: L('En Ciudad', 'In City', 'A Ciutat'),
            entries: SECTION_SLUGS.filter((s) => s !== 'ciudad').map((s) => {
              const p = sectionPage(s, lang)
              return { name: p.short, meta: p.h1, url: pathIn(lang, s) }
            }),
          },
        ],
      }
    case 'expos':
      return {
        short: L('Expos y ferias', 'Exhibitions and fairs', 'Expos i fires'),
        title: L('Exposiciones y ferias en Barcelona esta semana · Balcó', 'Exhibitions and fairs in Barcelona this week · Balcó', 'Exposicions i fires a Barcelona aquesta setmana · Balcó'),
        description: L(
          'Exposiciones que cierran pronto y ferias de la semana en Barcelona — de vinos y cava, de artesanía, de Navidad —, de la agenda abierta del Ayuntamiento.',
          'Exhibitions closing soon and this week’s fairs in Barcelona — wine and cava, crafts, Christmas — from the city council’s open agenda.',
          'Exposicions que tanquen aviat i fires de la setmana a Barcelona — de vins i cava, d’artesania, de Nadal —, de l’agenda oberta de l’Ajuntament.',
        ),
        h1: L('Exposiciones y ferias', 'Exhibitions and fairs', 'Exposicions i fires'),
        intro: L(
          'Expos, en Balcó, lee cada día la agenda abierta de Barcelona y deja unas pocas exposiciones y ferias de la semana: las que cierran pronto y las ferias con historia primero.',
          'Exhibitions, in Balcó, reads Barcelona’s open agenda every day and keeps a few of the week’s exhibitions and fairs: those closing soon and the long-running fairs first.',
          'Expos, a Balcó, llegeix cada dia l’agenda oberta de Barcelona i en deixa unes quantes exposicions i fires de la setmana: les que tanquen aviat i les fires amb història primer.',
        ),
        open: L('Abrir Expos en Balcó', 'Open Exhibitions in Balcó', 'Obre Expos a Balcó'),
        groups: [
          {
            heading: L('Más agendas de la ciudad', 'More city listings', 'Més agendes de la ciutat'),
            entries: moreLinks(lang)
              .filter((l) => l.id === 'fairs' || l.id === 'weekend')
              .map((l) => ({ name: l.name, meta: 'Barcelona', url: l.url })),
          },
        ],
      }
    case 'escena':
      return {
        short: L('Escena', 'Stage', 'Escena'),
        title: L('Comedia, impro y teatro en salas pequeñas de Barcelona · Balcó', 'Stand-up, impro and theatre in Barcelona’s small rooms · Balcó', 'Comèdia, impro i teatre a les sales petites de Barcelona · Balcó'),
        description: L(
          'Stand-up, impro y teatro esta noche y esta semana en las salas pequeñas de Barcelona — Teatreneu, El Llantiol, Sala Fènix, Tantarantana y más —, con horas y precios de la agenda abierta de la ciudad.',
          'Stand-up, impro and theatre tonight and this week in Barcelona’s small rooms — Teatreneu, El Llantiol, Sala Fènix, Tantarantana and more — with times and prices from the city’s open agenda.',
          'Stand-up, impro i teatre aquesta nit i aquesta setmana a les sales petites de Barcelona — Teatreneu, El Llantiol, Sala Fènix, Tantarantana i més —, amb hores i preus de l’agenda oberta de la ciutat.',
        ),
        h1: L('Comedia, impro y teatro en salas pequeñas', 'Stand-up, impro and theatre in small rooms', 'Comèdia, impro i teatre en sales petites'),
        intro: L(
          'Escena, en Balcó, reúne cada día las funciones de estas salas de Barcelona con sus horas y precios, sacadas de la agenda abierta del Ayuntamiento: primero lo de esta noche, luego los próximos días. Puedes guardar una sesión para el finde.',
          'Stage, in Balcó, gathers each day the shows in these Barcelona rooms with their times and prices, from the city council’s open agenda: tonight first, then the coming days. You can save a session for the weekend.',
          'Escena, a Balcó, recull cada dia les funcions d’aquestes sales de Barcelona amb les hores i els preus, de l’agenda oberta de l’Ajuntament: primer el d’aquesta nit, després els propers dies. Pots desar una sessió per al cap de setmana.',
        ),
        open: L('Abrir Escena en Balcó', 'Open Stage in Balcó', 'Obre Escena a Balcó'),
        groups: [
          { heading: L('Salas pequeñas', 'Small rooms', 'Sales petites'), entries: stage(true) },
          { heading: L('Y algunas salas más grandes', 'And a few bigger rooms', 'I algunes sales més grans'), entries: stage(false) },
        ],
      }
    case 'musica':
      return {
        short: L('Música', 'Music', 'Música'),
        title: L('Música en directo en salas pequeñas de Barcelona · Balcó', 'Live music in Barcelona’s small venues · Balcó', 'Música en directe a les sales petites de Barcelona · Balcó'),
        description: L(
          'Conciertos esta noche y esta semana en salas pequeñas de Barcelona: jazz, blues, jam sessions, rock, punk e indie en Soda Acústic, 23 Robadors, Harlem Jazz Club, Big Bang Bar y más.',
          'Gigs tonight and this week in Barcelona’s small venues: jazz, blues, jam sessions, rock, punk and indie at Soda Acústic, 23 Robadors, Harlem Jazz Club, Big Bang Bar and more.',
          'Concerts aquesta nit i aquesta setmana a sales petites de Barcelona: jazz, blues, jam sessions, rock, punk i indie al Soda Acústic, 23 Robadors, Harlem Jazz Club, Big Bang Bar i més.',
        ),
        h1: L('Música en directo en salas pequeñas', 'Live music in small venues', 'Música en directe en sales petites'),
        intro: L(
          'Música, en Balcó, junta cada día los conciertos de estas salas a partir de betevé, Las Gafas de Mike y la agenda abierta de la ciudad, con sus noches fijas de jam session. Primero esta noche; puedes filtrar por estilo, gratis o sala pequeña.',
          'Music, in Balcó, gathers each day the gigs at these venues from betevé, Las Gafas de Mike and the city’s open agenda, with their weekly jam nights. Tonight first; filter by style, free or small room.',
          'Música, a Balcó, aplega cada dia els concerts d’aquestes sales a partir de betevé, Las Gafas de Mike i l’agenda oberta de la ciutat, amb les seves nits fixes de jam session. Primer aquesta nit; pots filtrar per estil, gratis o sala petita.',
        ),
        open: L('Abrir Música en Balcó', 'Open Music in Balcó', 'Obre Música a Balcó'),
        groups: [
          { heading: L('Jazz, blues y jam sessions', 'Jazz, blues and jam sessions', 'Jazz, blues i jam sessions'), entries: music('jazz') },
          { heading: L('Rock, punk, indie y más', 'Rock, punk, indie and more', 'Rock, punk, indie i més'), entries: music('rock') },
        ],
      }
    case 'cine':
      return {
        short: L('Cine', 'Cinema', 'Cinema'),
        title: L('Cartelera del Phenomena y de los cines Glòries, día a día · Balcó', 'Phenomena and Glòries cinemas in Barcelona, day by day · Balcó', 'Cartellera del Phenomena i dels cinemes Glòries, dia a dia · Balcó'),
        description: L(
          'La cartelera de la semana del Phenomena (con sus sesiones especiales en 35 y 70 mm) y de los cines Glòries, día a día y con calma, en Balcó.',
          'This week’s showtimes at Phenomena (with its special 35 and 70 mm screenings) and the Glòries cinemas, day by day and calmly, in Balcó.',
          'La cartellera de la setmana del Phenomena (amb les sessions especials en 35 i 70 mm) i dels cinemes Glòries, dia a dia i amb calma, a Balcó.',
        ),
        h1: L('Cine en Barcelona, día a día', 'Cinema in Barcelona, day by day', 'Cinema a Barcelona, dia a dia'),
        intro: L(
          'Cine, en Balcó, muestra las sesiones de hoy y de los próximos siete días de estos cines, con las proyecciones especiales destacadas. Toca una hora para guardarla en tu plan del finde.',
          'Cinema, in Balcó, shows today’s and the next seven days’ sessions at these cinemas, with special screenings highlighted. Tap a time to save it to your weekend plan.',
          'Cinema, a Balcó, mostra les sessions d’avui i dels propers set dies d’aquests cinemes, amb les projeccions especials destacades. Toca una hora per desar-la al teu pla del cap de setmana.',
        ),
        open: L('Abrir Cine en Balcó', 'Open Cinema in Balcó', 'Obre Cinema a Balcó'),
        groups: [{ heading: L('Los cines', 'The cinemas', 'Els cinemes'), entries: cinemas() }],
      }
    case 'comer-y-beber':
      return {
        short: L('Comer y beber', 'Food and drink', 'Menjar i beure'),
        title: L('Bodegas, vermuterías y dónde comer en Barcelona · Balcó', 'Classic bodegas, vermouth bars and where to eat in Barcelona · Balcó', 'Bodegues, vermuteries i on menjar a Barcelona · Balcó'),
        description: L(
          'Bodegas, tabernas y vermuterías clásicas de Barcelona y restaurantes de las guías (Time Out, The Infatuation, Michelin, Repsol), con lo que tienes cerca a pie.',
          'Classic bodegas, taverns and vermouth bars in Barcelona and restaurants from the guides (Time Out, The Infatuation, Michelin, Repsol), with what’s near you on foot.',
          'Bodegues, tavernes i vermuteries clàssiques de Barcelona i restaurants de les guies (Time Out, The Infatuation, Michelin, Repsol), amb el que tens a prop a peu.',
        ),
        h1: L('Una caña cerca, y dónde comer', 'A drink nearby, and where to eat', 'Una canya a prop, i on menjar'),
        intro: L(
          'Comer y beber, en Balcó, te propone cada semana dos o tres sitios para comer a un paseo, y los tres bares clásicos más cerca de donde estás. Todos salen de guías conocidas, con el enlace a cada una.',
          'Food and drink, in Balcó, suggests two or three places to eat within a walk each week, and the three classic bars closest to you. All come from well-known guides, each with its link.',
          'Menjar i beure, a Balcó, et proposa cada setmana dos o tres llocs per menjar a una passejada, i els tres bars clàssics més a prop d’on ets. Tots surten de guies conegudes, amb l’enllaç a cadascuna.',
        ),
        open: L('Abrir Comer y beber en Balcó', 'Open Food and drink in Balcó', 'Obre Menjar i beure a Balcó'),
        groups: [
          { heading: L('Bodegas, tabernas y vermuterías clásicas', 'Classic bodegas, taverns and vermouth bars', 'Bodegues, tavernes i vermuteries clàssiques'), entries: bars(lang) },
          { heading: L('Para comer, de las guías', 'To eat, from the guides', 'Per menjar, de les guies'), entries: food() },
        ],
      }
    case 'libros':
      return {
        short: L('Libros', 'Books', 'Llibres'),
        title: L('Un libro a la semana de las librerías de Barcelona · Balcó', 'A book a week from Barcelona’s bookshops · Balcó', 'Un llibre a la setmana de les llibreries de Barcelona · Balcó'),
        description: L(
          'Cada semana, un libro recomendado por una librería de Barcelona (Gigamesh, La Central) o por el Premi Llibreter, y las presentaciones y lecturas de la semana.',
          'Each week, a book recommended by a Barcelona bookshop (Gigamesh, La Central) or by the Premi Llibreter, and the week’s book talks and readings.',
          'Cada setmana, un llibre recomanat per una llibreria de Barcelona (Gigamesh, La Central) o pel Premi Llibreter, i les presentacions i lectures de la setmana.',
        ),
        h1: L('Un libro a la semana', 'A book a week', 'Un llibre a la setmana'),
        intro: L(
          'Libros, en Balcó, elige cada semana un libro de una librería distinta, con enlace a la tienda y al catálogo de las bibliotecas, y hasta tres lecturas en voz alta de la semana.',
          'Books, in Balcó, picks a book each week from a different bookshop, with a link to the shop and to the libraries’ catalogue, and up to three readings that week.',
          'Llibres, a Balcó, tria cada setmana un llibre d’una llibreria diferent, amb enllaç a la botiga i al catàleg de les biblioteques, i fins a tres lectures en veu alta de la setmana.',
        ),
        open: L('Abrir Libros en Balcó', 'Open Books in Balcó', 'Obre Llibres a Balcó'),
        groups: [
          { heading: L('Las librerías', 'The bookshops', 'Les llibreries'), entries: shops() },
          { heading: L('Premios de este año', 'This year’s prizes', 'Premis d’aquest any'), entries: prizes() },
        ],
      }
  }
}
