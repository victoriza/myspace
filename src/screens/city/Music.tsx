import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PlanArt } from '../../components/PlanArt'
import { BigCard, EndMark, Group, line, ListRow, Tile, TileIcon } from '../../components/Rows'
import { CAP_TODAY, CAP_TOMORROW, pickCalm, rank } from '../../lib/calm'
import { isSaved, type SavedItem } from '../../lib/cityplan'
import { type CityWeek, type GigSource } from '../../lib/cityweek'
import { path } from '../../lib/paths'
import { useDayState } from '../../lib/remember'
import { spotOf } from '../../lib/spots'
import type { Lang } from '../../lib/types'
import { GENRES, matchVenue, MORE_MUSIC_LINKS, regularOn, VENUES, venueMap, venuesFor, type Genre, type Venue } from '../../lib/venues'
import { NearSpot } from './Food'
import i18n from '../../i18n'
import { type CalmItem, calmTitle, type Data, type DayEntry, DayList, dayName, FadeList, type Fmt, gigItem, Gone, LinksGroup, MoreRow, nowHM, PlanCard, type PlanRow, Row, tomorrowOf, whenLine } from './shared'

export type LiveRow = {
  key: string
  day: string
  time?: string
  title: string
  place?: string
  venue?: Venue
  genres: Genre[]
  free?: boolean
  price?: string
  regular?: boolean
  sources?: GigSource[]
  url?: string
  item: SavedItem
}

export const STAR_KEY = 'sf.venues.v1'
export function useStarred() {
  const [starred, setStarred] = useState<string[]>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(STAR_KEY) ?? '[]')
      return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []
    } catch {
      return []
    }
  })
  const toggle = useCallback((id: string) => {
    setStarred((list) => {
      const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
      try {
        localStorage.setItem(STAR_KEY, JSON.stringify(next))
      } catch {
        /* private mode */
      }
      return next
    })
  }, [])
  return { starred, toggle }
}

/** Every gig and weekly night of the window, as rows (weekly nights only where no listed gig already covers them). */
export function liveRows(week: CityWeek, days: string[], city: string, lang: Lang): LiveRow[] {
  const rows: LiveRow[] = week.gigs.map((g) => {
    const venue = VENUES.find((v) => v.id === (g.venueId ?? matchVenue(g.venue, city)?.id))
    return {
      key: g.id,
      day: g.day,
      time: g.time,
      title: g.title,
      place: venue?.name ?? g.venue,
      venue,
      genres: venue?.genres ?? [],
      free: g.free || g.payWhatYouLike,
      sources: g.sources ?? ['beteve'],
      url: g.url,
      item: gigItem(g),
    }
  })
  for (const day of days) {
    for (const { venue, night } of regularOn(day, city)) {
      const covered = rows.some((r) => r.day === day && r.venue?.id === venue.id && (r.time === night.time || r.title.toLowerCase().includes(night.title.toLowerCase().split(' ')[0])))
      if (covered) continue
      rows.push({
        key: `reg-${venue.id}-${day}-${night.time ?? ''}`,
        day,
        time: night.time,
        title: night.title,
        place: venue.name,
        venue,
        genres: night.genres ?? venue.genres,
        free: night.free,
        price: night.price?.[lang],
        regular: true,
        item: { id: `reg-${venue.id}-${day}-${night.time ?? ''}`, kind: 'musica', title: night.title, place: venue.name, placeId: venue.id, day, time: night.time, url: venue.agenda ?? venue.website },
      })
    }
  }
  return rows
}

/** A gig as a row: its time, its title, then «Soda Acústic, Gràcia, 5 €, habitual». In the lists it opens its room. */
export function liveRow(r: LiveRow, data: Data, starred: boolean, toSource = false): PlanRow {
  const t = i18n.t.bind(i18n)
  return {
    kind: 'musica',
    time: r.time,
    title: r.title,
    meta: line(r.place, r.venue && !r.venue.pending && r.venue.barrio, r.free ? t('cityTab.free').toLowerCase() : r.price, r.regular && t('cityTab.live.regularShort').toLowerCase()),
    href: !toSource && r.venue ? path(`city/sala/${r.venue.id}`) : r.url,
    saved: isSaved(data.plan, r.item.id),
    onSave: () => data.toggle(r.item),
    star: starred,
  }
}

/**
 * Música: tonight's pick on the big card, the filters, the rest of tonight and the days ahead. Weekly nights are said
 * as «habitual», never as dated events.
 */
export function MusicView({ week, data, f, days }: { week: CityWeek; data: Data; f: Fmt; days: string[] }) {
  const { t } = useTranslation()
  // v0.20: the filters stay as you left them until the end of the day; v0.43.1: every room by default.
  const [genre, setGenre] = useDayState<Genre | 'all'>('city.music.genre', 'all', (x) => x === 'all' || GENRES.includes(x as Genre))
  const [freeOnly, setFreeOnly] = useDayState('city.music.free', false, (x) => typeof x === 'boolean')
  const [smallOnly, setSmallOnly] = useDayState('city.music.small', false, (x) => typeof x === 'boolean')
  const { starred } = useStarred()
  const now = nowHM()
  const all = useMemo(() => liveRows(week, days, data.city!, f.lang), [week, days, data.city, f.lang]).filter((r) => r.day !== data.today || !r.time || r.time >= now)
  const item = (r: LiveRow): CalmItem => {
    const mine = starred.includes(r.venue?.id ?? '')
    return { key: r.key, kind: r.genres[0] ?? 'other', at: r.time ?? '', rank: rank({ saved: isSaved(data.plan, r.item.id), starred: mine, once: !r.regular, small: r.venue?.small, free: r.free, regular: r.regular }), row: liveRow(r, data, mine) }
  }
  // The big card: today's best, else the first day with something. The filters don't change it.
  const heroDay = days.find((d) => all.some((r) => r.day === d))
  const firstDay = all.filter((r) => r.day === heroDay).map(item)
  const hero = firstDay[pickCalm(firstDay, 1)[0]]
  const rows = all
    .filter((r) => genre === 'all' || r.genres.includes(genre))
    .filter((r) => !freeOnly || r.free)
    .filter((r) => !smallOnly || r.venue?.small)
  const entries: DayEntry[] = days.map((day) => ({
    day,
    label: day === data.today && now >= '17:00' ? t(hero ? 'cityTab.alsoTonight' : 'cityTab.live.tonight') : dayName(day, data.today, f),
    items: rows.filter((r) => r.day === day && r.key !== hero?.key).map(item),
    // v0.22: today 3, tomorrow 2, the other days one line.
    cap: day === data.today ? CAP_TODAY : day === tomorrowOf(data.today) ? CAP_TOMORROW : 0,
  }))
  const genreVenues = genre === 'all' ? [] : venuesFor(data.city).filter((v) => v.genres.includes(genre) && !v.pending)
  const listKey = `${genre}|${freeOnly}|${smallOnly}`
  return (
    <>
      {hero ? <PlanCard plan={{ ...hero.row, meta: line(whenLine(hero.at, heroDay!, data, f, t), hero.row.meta) }} art="musica" /> : null}
      <div className="pills">
        <button className={`chip${freeOnly ? ' on' : ''}`} aria-pressed={freeOnly} onClick={() => setFreeOnly((v) => !v)}>{t('cityTab.freeFilter')}</button>
        <button className={`chip${smallOnly ? ' on' : ''}`} aria-pressed={smallOnly} onClick={() => setSmallOnly((v) => !v)}>{t('cityTab.live.small')}</button>
        <div className="pills-set" role="radiogroup" aria-label={t('cityTab.live.genre')}>
          {(['all', ...GENRES] as const).map((g) => (
            <button key={g} role="radio" aria-checked={genre === g} className={`chip${genre === g ? ' on' : ''}`} onClick={() => setGenre(g)}>
              {g === 'all' ? t('cityTab.chips.all') : t(`cityTab.live.genres.${g}`)}
            </button>
          ))}
        </div>
      </div>
      <FadeList k={listKey}>
        <DayList entries={entries} data={data} f={f} />
        {!rows.length ? (
          genre !== 'all' ? (
            <p className="page-empty">
              {t('cityTab.live.emptyGenre', { genre: t(`cityTab.live.genres.${genre}`) })}{' '}
              {genreVenues.map((v, i) => <span key={v.id}>{i ? ', ' : ''}<a href={path(`city/sala/${v.id}`)}>{v.name}</a></span>)}
            </p>
          ) : (
            <p className="page-empty">{t('cityTab.noGigs')}</p>
          )
        ) : null}
      </FadeList>
      <Group className="links-group">
        <ul><ListRow lead={<Tile tone="musica">{TileIcon.star}</Tile>} title={t('cityTab.live.venuesLink')} meta={t('cityTab.roomsRow')} href={path('city/salas')} /></ul>
      </Group>
      <EndMark title={t('cityTab.endTitle')} />
      <MoreMusic genre={genre} />
      <p className="page-note">{t('cityTab.live.regularHint')}</p>
      <p className="page-note">{t('cityTab.live.sourcesLine')} <a href="https://beteve.cat/agenda/concerts-barcelona-setmana/" target="_blank" rel="noopener noreferrer">betevé</a>, <a href="https://opendata-ajuntament.barcelona.cat/" target="_blank" rel="noopener noreferrer">Open Data BCN</a>, <a href="https://www.lasgafasdemike.com/agenda" target="_blank" rel="noopener noreferrer">Las Gafas de Mike</a></p>
    </>
  )
}

/** Agendas outside Balcó: links only (no feeds, keys or permission to copy their lists). */
/** v0.22: three agendas that fit the genre chip; the whole list only if you ask. */
export const FEW_AGENDAS: Record<string, string[]> = {
  all: ['gafas', 'gigguide', 'lavibra'],
  rock: ['gafas', 'rockeando', 'metalastra'],
  punk: ['gafas', 'rockeando', 'lavibra'],
  jazz: ['gafas', 'gre2', 'lavibra'],
  soul: ['gafas', 'gre2', 'gigguide'],
  indie: ['gafas', 'lavibra', 'gigguide'],
  other: ['gafas', 'gigguide', 'lavibra'],
}

export function MoreMusic({ genre }: { genre: Genre | 'all' }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const few = (FEW_AGENDAS[genre] ?? FEW_AGENDAS.all).map((id) => MORE_MUSIC_LINKS.find((l) => l.id === id)!).filter(Boolean)
  const rest = MORE_MUSIC_LINKS.filter((l) => !few.includes(l))
  return (
    <LinksGroup id="live-more" className="outside" title={t('cityTab.live.moreTitle')} links={[...few, ...(open ? rest : [])].map((l) => ({ key: l.id, name: t(`cityTab.live.more.${l.id}`), meta: l.name, href: l.url }))}>
      <MoreRow open={open} count={rest.length} label={open ? t('cityTab.calm.less') : t('cityTab.calm.allAgendas', { count: MORE_MUSIC_LINKS.length })} onToggle={() => setOpen((v) => !v)} />
    </LinksGroup>
  )
}

export const weekdayName = (lang: Lang, weekday: number) => {
  // 2026-12-06 is a Sunday: add the weekday to it.
  const s = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : lang === 'ca' ? 'ca-ES' : 'es-ES', { weekday: 'long' }).format(new Date(2026, 11, 6 + weekday))
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function StarButton({ venue, on, onToggle }: { venue: Venue; on: boolean; onToggle: () => void }) {
  const { t } = useTranslation()
  return (
    <button className={`star-btn${on ? ' on' : ''}`} aria-pressed={on} aria-label={t(on ? 'cityTab.live.unstar' : 'cityTab.live.star', { name: venue.name })} onClick={onToggle}>
      <svg width="22" height="22" viewBox="0 0 24 24" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8-4.2-4.1 5.9-.9z" /></svg>
    </button>
  )
}

/** Salas: the hand-picked rooms, your starred ones first, grouped by what they play. */
export function VenuesView({ week, data, f, days }: { week: CityWeek; data: Data; f: Fmt; days: string[] }) {
  const { t } = useTranslation()
  const { starred, toggle } = useStarred()
  const [genre, setGenre] = useDayState<'all' | 'jazz' | 'rock'>('city.salas.group', 'all', (x) => x === 'all' || x === 'jazz' || x === 'rock')
  const rows = useMemo(() => liveRows(week, days, data.city!, f.lang), [week, days, data.city, f.lang])
  const venues = venuesFor(data.city).filter((v) => genre === 'all' || v.group === genre)
  const next = (v: Venue) => rows.filter((r) => r.venue?.id === v.id && !r.regular).sort((a, b) => (a.day + (a.time ?? '99')).localeCompare(b.day + (b.time ?? '99')))[0]
  const room = (v: Venue) => {
    const n = next(v)
    const nights = (v.regular ?? []).map((r) => `${f.mid(weekdayName(f.lang, r.weekday).slice(0, 3))} ${r.time ?? ''} ${r.title}`.replace(/\s+/g, ' ').trim())
    return (
      <ListRow
        key={v.id}
        className="venue-row"
        lead={<Tile tone="musica">{TileIcon.musica}</Tile>}
        title={v.name}
        meta={<>
          <span className="block">{v.pending ? t('cityTab.live.pending') : v.barrio}</span>
          {n || nights.length ? <span className="block">{n ? t('cityTab.live.next', { when: line(f.mid(f.day(n.day)), n.time), title: calmTitle(n.title) }) : t('cityTab.live.regularList', { list: nights.join(', ') })}</span> : null}
        </>}
        href={path(`city/sala/${v.id}`)}
        end={<StarButton venue={v} on={starred.includes(v.id)} onToggle={() => toggle(v.id)} />}
      />
    )
  }
  const mine = venues.filter((v) => starred.includes(v.id))
  const others = venues.filter((v) => !starred.includes(v.id))
  return (
    <>
      <div className="pills" role="radiogroup" aria-label={t('cityTab.live.genre')}>
        {(['all', 'jazz', 'rock'] as const).map((g) => (
          <button key={g} role="radio" aria-checked={genre === g} className={`chip${genre === g ? ' on' : ''}`} onClick={() => setGenre(g)}>
            {g === 'all' ? t('cityTab.live.allVenues') : t(`cityTab.live.groups.${g}`)}
          </button>
        ))}
      </div>
      {mine.length ? <Group id="live-mine" title={t('cityTab.live.mine')}><ul>{mine.map(room)}</ul></Group> : null}
      {(['jazz', 'rock'] as const).map((g) => {
        const list = others.filter((v) => v.group === g)
        return list.length ? <Group key={g} id={`live-g-${g}`} title={t(`cityTab.live.groups.${g}`)}><ul>{list.map(room)}</ul></Group> : null
      })}
    </>
  )
}

/** One room: what it is, how to get there, its weekly nights (as the room says) and the gigs our sources list. */
export function VenueView({ week, data, f, days, id }: { week: CityWeek; data: Data; f: Fmt; days: string[]; id: string }) {
  const { t } = useTranslation()
  const { starred, toggle } = useStarred()
  const v = venuesFor(data.city).find((x) => x.id === id)
  const rows = useMemo(() => liveRows(week, days, data.city!, f.lang), [week, days, data.city, f.lang])
  if (!v) return <Gone text={t('cityTab.live.gone')} view="musica" />
  const gigs = rows.filter((r) => r.venue?.id === v.id && !r.regular).sort((a, b) => (a.day + (a.time ?? '99')).localeCompare(b.day + (b.time ?? '99')))
  const sourceNames = [...new Set(gigs.flatMap((g) => g.sources ?? []))].map((s) => t(`cityTab.live.sources.${s}`))
  return (
    <>
      <BigCard
        className="detail-card"
        art={<PlanArt kind="musica" />}
        title={v.genres.map((g, i) => (i ? t(`cityTab.live.genres.${g}`).toLowerCase() : t(`cityTab.live.genres.${g}`))).join(', ')}
        meta={line(v.small && t('cityTab.live.small'), v.pending ? t('cityTab.live.pending') : v.barrio)}
        end={<StarButton venue={v} on={starred.includes(v.id)} onToggle={() => toggle(v.id)} />}
      />
      <div className="prose"><p>{v.text[f.lang]}</p></div>
      {v.pending ? null : (
        <Group className="links-group">
          <ul>
            <ListRow lead={<Tile>{TileIcon.map}</Tile>} title={t('cityTab.live.howTo')} meta={line(v.address, v.barrio)} href={venueMap(v)} external />
            {v.agenda || v.website ? <ListRow lead={<Tile>{TileIcon.link}</Tile>} title={t('cityTab.live.agenda')} meta={v.name} href={v.agenda ?? v.website} external /> : null}
          </ul>
        </Group>
      )}
      <Group id="live-upcoming" title={t('cityTab.live.upcoming')}>
        <ul>{gigs.length ? gigs.map((r) => { const row = liveRow(r, data, false, true); return <Row key={r.key} {...row} meta={line(dayName(r.day, data.today, f), r.free ? t('cityTab.free').toLowerCase() : r.price)} /> }) : <ListRow lead={<Tile tone="musica">{TileIcon.musica}</Tile>} title={t('cityTab.live.none')} end={null} />}</ul>
      </Group>
      {v.regular?.length ? (
        <>
          <Group id="live-regular" className="regular" title={t('cityTab.live.regularTitle')}>
            <ul>
              {v.regular.map((n) => (
                <ListRow key={`${n.weekday}-${n.time}`} lead={<Tile tone="musica">{n.time ?? TileIcon.musica}</Tile>} title={n.title} meta={line(weekdayName(f.lang, n.weekday), n.free ? t('cityTab.free').toLowerCase() : n.price?.[f.lang])} />
              ))}
            </ul>
          </Group>
          <p className="page-note">{t('cityTab.live.regularHint')}</p>
        </>
      ) : null}
      {v.pending ? null : <NearSpot spot={spotOf('musica', v.id)} />}
      {sourceNames.length ? <p className="page-note">{t('cityTab.live.venueSources', { list: sourceNames.join(', ') })}</p> : null}
    </>
  )
}
