import { useCallback, useMemo, useState } from 'react'
import { path } from '../../lib/paths'
import { Glide } from '../../components/Glide'
import { firstInVisit } from '../../lib/motion'
import { useDayState } from '../../lib/remember'
import { CAP_TONIGHT, pickCalm, rank } from '../../lib/calm'
import { useTranslation } from 'react-i18next'
import { Icon } from '../../components/ui'
import { isSaved, type SavedItem } from '../../lib/cityplan'
import { type CityWeek, type GigSource } from '../../lib/cityweek'
import type { Lang } from '../../lib/types'
import { forecastFor } from '../../lib/weather'
import { GENRES, matchVenue, MORE_MUSIC_LINKS, type MoreGroup, regularOn, VENUES, venueMap, venuesFor, type Genre, type Venue } from '../../lib/venues'
import { CalmDay, type CalmItem, type Data, EndMark, type Fmt, Row, gigItem, tomorrowOf, Gone } from './shared'
import { spotOf } from '../../lib/spots'
import { NearSpot } from './Food'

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

export function LiveRowView({ r, data, starred, toSource }: { r: LiveRow; data: Data; starred?: boolean; toSource?: boolean; compact?: boolean; longHint?: boolean }) {
  const { t } = useTranslation()
  // v0.23.1: two lines a row — the title, then "Soda Acústic · Gràcia · Habitual · 5 €". Genres and sources live in
  // the filters, the venue page and the sources line, not on every row.
  const where = [
    r.place,
    r.venue && !r.venue.pending ? r.venue.barrio : '',
    r.free ? t('cityTab.free') : r.price,
    r.regular ? t('cityTab.live.regularShort') : '',
  ].filter(Boolean).join(' · ')
  const extra = starred ? <span className="live-star" aria-label={t('cityTab.live.mine')}>★</span> : undefined
  // In the lists a row opens its room; on the room's own page it opens the source's page.
  const href = !toSource && r.venue ? path(`city/sala/${r.venue.id}`) : r.url
  return <Row kind="musica" when={r.time ?? ''} title={r.title} place={where} extra={extra} href={href} saved={isSaved(data.plan, r.item.id)} onSave={() => data.toggle(r.item)} />
}

export function MusicView({ week, data, f, days }: { week: CityWeek; data: Data; f: Fmt; days: string[] }) {
  const { t } = useTranslation()
  // v0.20: the chips stay as you left them until the end of the day; v0.43.1: every room by default, Sala pequeña is a choice.
  const [genre, setGenre] = useDayState<Genre | 'all'>('city.music.genre', 'all', (x) => x === 'all' || GENRES.includes(x as Genre))
  const [freeOnly, setFreeOnly] = useDayState('city.music.free', false, (x) => typeof x === 'boolean')
  const [smallOnly, setSmallOnly] = useDayState('city.music.small', false, (x) => typeof x === 'boolean')
  const { starred } = useStarred()
  const all = useMemo(() => liveRows(week, days, data.city!, f.lang), [week, days, data.city, f.lang])
  const rows = all
    .filter((r) => genre === 'all' || r.genres.includes(genre))
    .filter((r) => !freeOnly || r.free)
    .filter((r) => !smallOnly || r.venue?.small)
    .sort((a, b) => a.day.localeCompare(b.day) || Number(starred.includes(b.venue?.id ?? '')) - Number(starred.includes(a.venue?.id ?? '')) || (a.time ?? '99').localeCompare(b.time ?? '99'))
  const tonight = rows.filter((r) => r.day === data.today && (!r.time || r.time >= '18:00'))
  const rest = rows.filter((r) => !tonight.includes(r))
  const [openDay, setOpenDay] = useState<string | null>(null)
  const [tonightOpen, setTonightOpen] = useState(false)
  const liveItem = (r: LiveRow, compact = false): CalmItem => ({
    key: r.key,
    kind: r.genres[0] ?? 'other',
    at: r.time ?? '',
    rank: rank({ saved: isSaved(data.plan, r.item.id), starred: starred.includes(r.venue?.id ?? ''), once: !r.regular, small: r.venue?.small, free: r.free, regular: r.regular }),
    // v0.22: days open one at a time, so the full "Habitual · confírmalo…" goes on each day's first weekly night.
    node: <LiveRowView key={r.key} r={r} data={data} compact={compact} longHint={!compact && r === rest.find((x) => x.regular && x.day === r.day)} starred={starred.includes(r.venue?.id ?? '')} />,
  })
  const tonightItems = tonight.map((r) => liveItem(r, true))
  const genreVenues = genre === 'all' ? [] : venuesFor(data.city).filter((v) => v.genres.includes(genre) && !v.pending)
  // v0.28: changing a filter changes the lists calmly (the same rise as Cine's days); Tonight's moon glows in once a visit.
  const listKey = `${genre}|${freeOnly}|${smallOnly}`
  const [lastKey, setLastKey] = useState(listKey)
  const [changedOnce, setChangedOnce] = useState(false)
  if (listKey !== lastKey) {
    setLastKey(listKey)
    setChangedOnce(true)
  }
  const change = changedOnce ? ' list-change' : ''
  const [moonGlow] = useState(() => firstInVisit('city/musica/moon'))
  return (
    <div className="city-stack">
      {/* v0.23.1: one swipeable row: Gratis · Sala pequeña | the genres | Salas. */}
      <div className="live-filters">
        <button className={`chip${freeOnly ? ' on' : ''}`} aria-pressed={freeOnly} onClick={() => setFreeOnly((v) => !v)}>{t('cityTab.freeFilter')}</button>
        <button className={`chip${smallOnly ? ' on' : ''}`} aria-pressed={smallOnly} onClick={() => setSmallOnly((v) => !v)}>{t('cityTab.live.small')}</button>
        <span className="live-filters-sep" aria-hidden="true" />
        <div className="live-chips has-glide" role="radiogroup" aria-label={t('cityTab.live.genre')}>
          <Glide active={genre} />
          {(['all', ...GENRES] as const).map((g) => (
            <button key={g} data-glide={g} role="radio" aria-checked={genre === g} className={`chip${genre === g ? ' on' : ''}`} onClick={() => setGenre(g)}>
              {g === 'all' ? t('cityTab.chips.all') : t(`cityTab.live.genres.${g}`)}
            </button>
          ))}
        </div>
        <a className="chip live-venues-chip" href={path('city/salas')}>{t('cityTab.live.venuesLink')} {Icon.chevron}</a>
      </div>

      {/* v0.20: Tonight is always there, so today and the days after are easy to tell apart. */}
      <section key={`tonight-${listKey}`} className={`live-tonight${change}${moonGlow ? ' moon-glow' : ''}`} aria-labelledby="live-tonight">
        {new Date().getHours() >= 18 ? (
          <svg className="tonight-stars" width="80" height="30" viewBox="0 0 80 30" aria-hidden="true"><g fill="#F4C860"><circle cx="10" cy="20" r="1.8" /><circle cx="30" cy="8" r="1.4" /><circle cx="52" cy="18" r="2" /><circle cx="72" cy="6" r="1.4" /></g></svg>
        ) : null}
        <h2 id="live-tonight"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></svg>{t('cityTab.live.tonight')}</h2>
        <p className="live-tonight-sub">{tonight.length ? t('cityTab.live.tonightSub', { day: f.dayLong(data.today), count: tonight.length }) : t('cityTab.live.tonightNone', { day: f.dayLong(data.today) })}</p>
        {tonight.length ? <ul className="city-rows-list">{(tonightOpen ? pickCalm(tonightItems, tonightItems.length) : pickCalm(tonightItems, CAP_TONIGHT)).map((i) => tonightItems[i].node)}</ul> : null}
        {tonight.length > CAP_TONIGHT ? (
          <button className="calm-more on-dark" aria-expanded={tonightOpen} onClick={() => setTonightOpen((v) => !v)}>
            {tonightOpen ? t('cityTab.calm.less') : t('cityTab.calm.tonightMore', { count: tonight.length - CAP_TONIGHT })} {tonightOpen ? null : <span aria-hidden="true" className="calm-more-chev">{Icon.chevron}</span>}
          </button>
        ) : null}
      </section>

      <div key={`days-${listKey}`} className={`live-days${change}`}>
      {rest.length ? <h2 className="city-h3 live-week-title">{t('cityTab.live.weekTitle')}</h2> : null}
      {days.map((day) => {
        const list = rest.filter((r) => r.day === day)
        const label = day === data.today ? t('cityTab.live.todayDay', { day: f.day(day) }) : day === tomorrowOf(data.today) ? t('cityTab.live.tomorrowDay', { day: f.day(day) }) : f.day(day)
        // v0.22: today's daytime and tomorrow get 2; the other days one line.
        const cap = day === data.today || day === tomorrowOf(data.today) ? 2 : 0
        return <CalmDay key={day} label={label} fc={forecastFor(data.weather, day)} items={list.map((r) => liveItem(r))} cap={cap} unit="gigs" open={openDay === day} onToggle={() => setOpenDay((d) => (d === day ? null : day))} />
      })}

      {!rest.length ? (
        genre !== 'all' ? (
          <p className="city-empty">
            {t('cityTab.live.emptyGenre', { genre: t(`cityTab.live.genres.${genre}`) })}{' '}
            {genreVenues.map((v, i) => <span key={v.id}>{i ? ', ' : ''}<a href={path(`city/sala/${v.id}`)}>{v.name}</a></span>)}
          </p>
        ) : (
          <p className="city-empty">{t('cityTab.noGigs')}</p>
        )
      ) : null}
      </div>

      <EndMark title={t('cityTab.endTitle')} text={t('cityTab.live.updated', { time: new Date(week.at).toLocaleTimeString(f.lang === 'en' ? 'en-GB' : f.lang === 'ca' ? 'ca-ES' : 'es-ES', { hour: '2-digit', minute: '2-digit' }) })} />
      <MoreMusic genre={genre} />
      <p className="city-source">{t('cityTab.live.regularHint')}</p>
      <p className="city-source">{t('cityTab.live.sourcesLine')} <a href="https://beteve.cat/agenda/concerts-barcelona-setmana/" target="_blank" rel="noopener noreferrer">betevé</a> · <a href="https://opendata-ajuntament.barcelona.cat/" target="_blank" rel="noopener noreferrer">Open Data BCN</a> · <a href="https://www.lasgafasdemike.com/agenda" target="_blank" rel="noopener noreferrer">Las Gafas de Mike</a></p>
    </div>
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
  const groups: MoreGroup[] = ['all', 'rock', 'jazz', 'tickets']
  const link = (l: (typeof MORE_MUSIC_LINKS)[number]) => (
    <li key={l.id}>
      <a href={l.url} target="_blank" rel="noopener noreferrer">{t(`cityTab.live.more.${l.id}`)} <span className="city-outside-site">· {l.name}</span> {Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span></a>
    </li>
  )
  const few = (FEW_AGENDAS[genre] ?? FEW_AGENDAS.all).map((id) => MORE_MUSIC_LINKS.find((l) => l.id === id)!).filter(Boolean)
  return (
    <nav className="city-outside" aria-labelledby="live-more">
      <h2 id="live-more" className="city-h3">{t('cityTab.live.moreTitle')}</h2>
      {open ? (
        groups.map((g) => (
          <section key={g} className="live-more-group" aria-labelledby={`live-more-${g}`}>
            <h3 id={`live-more-${g}`} className="live-more-title">{t(`cityTab.live.moreGroups.${g}`)}</h3>
            <ul>{MORE_MUSIC_LINKS.filter((l) => l.group === g).map(link)}</ul>
          </section>
        ))
      ) : (
        <ul>{few.map(link)}</ul>
      )}
      <button className="calm-more" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {open ? t('cityTab.calm.less') : t('cityTab.calm.allAgendas', { count: MORE_MUSIC_LINKS.length })} {open ? null : <span aria-hidden="true" className="calm-more-chev">{Icon.chevron}</span>}
      </button>
    </nav>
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
    <button className={`live-star-btn${on ? ' on' : ''}`} aria-pressed={on} aria-label={t(on ? 'cityTab.live.unstar' : 'cityTab.live.star', { name: venue.name })} onClick={onToggle}>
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
  const card = (v: Venue) => {
    const n = next(v)
    const nights = (v.regular ?? []).map((r) => `${weekdayName(f.lang, r.weekday).slice(0, 3).toLowerCase()} ${r.time ?? ''} ${r.title}`.replace(/\s+/g, ' ').trim())
    return (
      <li key={v.id} className="card live-venue">
        <span className="live-venue-top">
          <a className="live-venue-name" href={path(`city/sala/${v.id}`)}>{v.name}</a>
          <StarButton venue={v} on={starred.includes(v.id)} onToggle={() => toggle(v.id)} />
        </span>
        <span className="live-venue-area">{v.pending ? t('cityTab.live.pending') : [v.barrio, v.address].filter(Boolean).join(' · ')}</span>
        <span className="live-meta">
          {v.genres.slice(0, 2).map((g) => <span key={g} className="live-tag">{t(`cityTab.live.genres.${g}`)}</span>)}
          {v.small ? <span className="live-tag small">{t('cityTab.live.small')}</span> : null}
        </span>
        <span className="live-venue-next">
          {n ? t('cityTab.live.next', { when: `${f.day(n.day)}${n.time ? ` · ${n.time}` : ''}`, title: n.title }) : nights.length ? t('cityTab.live.regularList', { list: nights.join(' · ') }) : v.pending ? '' : t('cityTab.live.none')}
        </span>
      </li>
    )
  }
  const mine = venues.filter((v) => starred.includes(v.id))
  const others = venues.filter((v) => !starred.includes(v.id))
  return (
    <div className="city-stack">
      <div className="live-chips" role="radiogroup" aria-label={t('cityTab.live.genre')}>
        {(['all', 'jazz', 'rock'] as const).map((g) => (
          <button key={g} role="radio" aria-checked={genre === g} className={`chip${genre === g ? ' on' : ''}`} onClick={() => setGenre(g)}>
            {g === 'all' ? t('cityTab.live.allVenues') : t(`cityTab.live.groups.${g}`)}
          </button>
        ))}
      </div>
      {mine.length ? (
        <section aria-labelledby="live-mine">
          <h2 id="live-mine" className="city-h3">{t('cityTab.live.mine')}</h2>
          <ul className="live-venues">{mine.map(card)}</ul>
        </section>
      ) : null}
      {(['jazz', 'rock'] as const).map((g) => {
        const list = others.filter((v) => v.group === g)
        return list.length ? (
          <section key={g} aria-labelledby={`live-g-${g}`}>
            <h2 id={`live-g-${g}`} className="city-h3">{t(`cityTab.live.groups.${g}`)}</h2>
            <ul className="live-venues">{list.map(card)}</ul>
          </section>
        ) : null
      })}
    </div>
  )
}

/** One room: what it is, how to get there, its weekly nights (as the room says) and the gigs our sources list. */
export function VenueView({ week, data, f, days, id }: { week: CityWeek; data: Data; f: Fmt; days: string[]; id: string }) {
  const { t } = useTranslation()
  const { starred, toggle } = useStarred()
  const v = venuesFor(data.city).find((x) => x.id === id)
  const rows = useMemo(() => liveRows(week, days, data.city!, f.lang), [week, days, data.city, f.lang])
  if (!v) return <Gone text={t('cityTab.live.gone')} view="musica" />
  const gigs = rows.filter((r) => r.venue?.id === v.id && !r.regular)
  const sourceNames = [...new Set(gigs.flatMap((g) => g.sources ?? []))].map((s) => t(`cityTab.live.sources.${s}`))
  return (
    <div className="city-stack">
      <div className="live-venue-head">
        <span className="live-meta">
          {v.genres.map((g) => <span key={g} className="live-tag">{t(`cityTab.live.genres.${g}`)}</span>)}
          {v.small ? <span className="live-tag small">{t('cityTab.live.small')}</span> : null}
        </span>
        <StarButton venue={v} on={starred.includes(v.id)} onToggle={() => toggle(v.id)} />
      </div>
      <p className="live-venue-text">{v.text[f.lang]}</p>
      <p className="city-note">{v.pending ? t('cityTab.live.pending') : [v.address, v.barrio].filter(Boolean).join(' · ')}</p>
      {!v.pending ? (
        <div className="grid-2">
          <a className="btn-primary city-btn" href={venueMap(v)} target="_blank" rel="noopener noreferrer">{t('cityTab.live.howTo')}<span className="sr-only"> {t('cityTab.opensSite')}</span></a>
          {v.agenda || v.website ? <a className="btn-secondary city-btn" href={v.agenda ?? v.website} target="_blank" rel="noopener noreferrer">{t('cityTab.live.agenda')} {Icon.external}<span className="sr-only"> {t('cityTab.opensSite')}</span></a> : null}
        </div>
      ) : null}
      {v.regular?.length ? (
        <section aria-labelledby="live-regular">
          <h2 id="live-regular" className="city-h3">{t('cityTab.live.regularTitle')}</h2>
          <ul className="card live-regular">
            {v.regular.map((n) => (
              <li key={`${n.weekday}-${n.time}`}>
                <strong>{weekdayName(f.lang, n.weekday)}{n.time ? ` ${n.time}` : ''}</strong>
                <span>{n.title}{n.free ? ` · ${t('cityTab.free')}` : n.price ? ` · ${n.price[f.lang]}` : ''}</span>
              </li>
            ))}
          </ul>
          <p className="city-note">{t('cityTab.live.regularHint')}</p>
        </section>
      ) : null}
      <section aria-labelledby="live-upcoming">
        <h2 id="live-upcoming" className="city-h3">{t('cityTab.live.upcoming')}</h2>
        {gigs.length ? (
          <ul className="card city-day city-rows-list">{gigs.map((r) => <LiveRowView key={r.key} r={{ ...r, place: f.day(r.day) }} data={data} toSource />)}</ul>
        ) : (
          <p className="city-note">{t('cityTab.live.none')}</p>
        )}
      </section>
      {sourceNames.length ? <p className="city-source">{t('cityTab.live.venueSources', { list: sourceNames.join(', ') })}</p> : null}
      {v.pending ? null : <NearSpot spot={spotOf('musica', v.id)} />}
    </div>
  )
}
