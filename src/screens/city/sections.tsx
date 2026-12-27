import type { ComponentType } from 'react'
import type { TFunction } from 'i18next'
import type { CityWeek } from '../../lib/cityweek'
import { FOOD } from '../../lib/food'
import { venuesFor } from '../../lib/venues'
import { AgendaView } from './Agenda'
import { CinemaView, FilmView } from './Cinema'
import { BookPageView, BooksView, findBook } from './Books'
import { BarPageView, FoodPlaceView, FoodView } from './Food'
import { MusicView, VenueView, VenuesView } from './Music'
import { ShowPageView, StageView } from './Stage'
import { TripView } from './Trip'
import { tripFor } from '../../lib/citykit'
import { type Data, type Fmt, type Shared, type View, cinemaName, nextSession, shareLine } from './shared'
import { stageVenue } from '../../lib/stage'
import { findBar, findBar as barOf } from '../../lib/bars'

/**
 * v0.27 — Ciudad's sections in one place. A section is a page under `/<view>/` (paths.ts) (and maybe `/<arg>`), maybe one
 * of the words under the balcony. A new kind of plan
 * (books, more culture…) is one entry here plus its page — and, for a hand-picked list, curated.ts + rotation.ts.
 */
export interface PageProps {
  week: CityWeek
  data: Data
  f: Fmt
  days: string[]
  arg: string
}
export interface CitySection {
  view: Exclude<View, '' | 'finde'>
  /** One of the words under the balcony (label `cityTab.chips.<view>`), in this order. The rest are detail pages. */
  tab?: boolean
  /** v0.69: a word shown only sometimes (a trip while it lasts). */
  shown?: (city: string | undefined, today: string) => boolean
  /** The header's title (default `cityTab.views.<view>`). */
  title?: (arg: string, data: Data, t: TFunction) => string
  /** Where Back goes (default the week). */
  back?: (arg: string) => string[]
  Page: ComponentType<PageProps>
  /** v0.46: what a detail page shares (the header's share icon): its title and the message's one line. */
  share?: (arg: string, data: Data, f: Fmt) => Shared | null
}

export const SECTIONS: CitySection[] = [
  { view: 'cine', tab: true, Page: ({ week, data, f, days }) => <CinemaView week={week} data={data} f={f} days={days} /> },
  {
    view: 'film',
    title: (arg, data, t) => data.week?.films.find((x) => x.id === arg)?.title ?? t('cityTab.views.cine'),
    back: () => ['city', 'cine'],
    Page: ({ week, data, f, arg }) => <FilmView week={week} data={data} f={f} id={arg} />,
    share: (arg, data, f) => {
      const film = data.week?.films.find((x) => x.id === arg)
      return film ? { title: film.title, text: shareLine([`«${film.title}»`, cinemaName(data.city!, film.cinema), nextSession(film.sessions, data.today, f)]) } : null
    },
  },
  // v0.37 — Escena: stand-up, impro and theatre in small rooms; a show's page under /funcion/<id>.
  { view: 'escena', tab: true, Page: ({ week, data, f, days }) => <StageView week={week} data={data} f={f} days={days} /> },
  {
    view: 'funcion',
    title: (arg, data, t) => data.week?.shows?.find((x) => x.id === arg)?.title ?? t('cityTab.views.escena'),
    back: () => ['city', 'escena'],
    Page: ({ week, data, f, arg }) => <ShowPageView week={week} data={data} f={f} id={arg} />,
    share: (arg, data, f) => {
      const s = data.week?.shows?.find((x) => x.id === arg)
      return s ? { title: s.title, text: shareLine([`«${s.title}»`, stageVenue(s.venueId)?.name, nextSession(s.sessions, data.today, f)]) } : null
    },
  },
  { view: 'musica', tab: true, Page: ({ week, data, f, days }) => <MusicView week={week} data={data} f={f} days={days} /> },
  { view: 'salas', back: () => ['city', 'musica'], Page: ({ week, data, f, days }) => <VenuesView week={week} data={data} f={f} days={days} /> },
  {
    view: 'sala',
    back: () => ['city', 'salas'],
    title: (arg, data, t) => venuesFor(data.city).find((x) => x.id === arg)?.name ?? t('cityTab.views.salas'),
    Page: ({ week, data, f, days, arg }) => <VenueView week={week} data={data} f={f} days={days} id={arg} />,
    share: (arg, data) => {
      const v = venuesFor(data.city).find((x) => x.id === arg)
      return v ? { title: v.name, text: shareLine([v.name, v.barrio]) } : null
    },
  },
  {
    view: 'comer',
    tab: true,
    title: (arg, _data, t) => (arg ? FOOD.find((x) => x.id === arg)?.name ?? t('cityTab.views.comer') : t('cityTab.views.comer')),
    back: (arg) => (arg ? ['city', 'comer'] : ['city']),
    Page: ({ data, f, arg }) => (arg ? <FoodPlaceView data={data} id={arg} /> : <FoodView data={data} f={f} />),
    share: (arg) => {
      const p = arg ? FOOD.find((x) => x.id === arg) : undefined
      return p ? { title: p.name, text: shareLine([p.name, p.barrio]) } : null
    },
  },
  {
    // v0.30 — Libros: one book a week from a different bookshop, and a few readings.
    view: 'libros',
    tab: true,
    title: (arg, _data, t) => (arg ? findBook(arg)?.title ?? t('cityTab.views.libros') : t('cityTab.views.libros')),
    back: (arg) => (arg ? ['city', 'libros'] : ['city']),
    Page: ({ data, f, arg }) => (arg ? <BookPageView data={data} id={arg} /> : <BooksView data={data} f={f} />),
    share: (arg) => {
      const b = arg ? findBook(arg) : undefined
      return b ? { title: b.title, text: shareLine([`«${b.title}»`, b.author]) } : null
    },
  },
  { view: 'expos', tab: true, Page: ({ week, data, f, days }) => <AgendaView week={week} data={data} f={f} days={days} /> },
  { view: 'viaje', tab: true, shown: (city, today) => !!tripFor(city, today), Page: ({ data, f }) => <TripView data={data} f={f} /> },
  {
    // v0.36 — a bar from "Una caña cerca" (Comer y beber).
    view: 'bar',
    title: (arg, _data, t) => findBar(arg)?.name ?? t('cityTab.views.comer'),
    back: () => ['city', 'comer'],
    Page: ({ data, arg }) => <BarPageView data={data} id={arg} />,
    share: (arg) => {
      const b = barOf(arg)
      return b ? { title: b.name, text: shareLine([b.name, b.barrio]) } : null
    },
  },
]

export const sectionOf = (view: string) => SECTIONS.find((s) => s.view === view)
