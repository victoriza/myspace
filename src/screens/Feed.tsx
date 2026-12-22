import { usePaneHidden } from '../lib/scrollRoot'
import { LaterButton } from '../components/LaterButton'
import { useLater } from '../lib/later'
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { almanacFor, type AlmanacLine } from '../lib/almanac'
import { firstInVisit, reducedMotion } from '../lib/motion'
import { useDayState } from '../lib/remember'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import i18n from '../i18n'
import { Icon } from '../components/ui'
import { BigCard, EndMark, Group, line, ListRow, Tile, TileIcon } from '../components/Rows'
import { Tabs } from '../components/Tabs'
import { HEAD_H } from '../components/TabHeader'
import { Picture, SourceIcon, sourceSite, useOnline, videoLength } from '../components/bits'
import { useInstallOffer } from '../lib/install'
import { FeedListen } from '../components/Listen'
import { saveClosedDay } from '../lib/storage'
import { UpdateBar, WhatsNew } from '../components/Updates'
import { Greeting, MiniLoader } from '../components/Cosy'
import { SkyBackdrop, pickSkyMoment, useSkyScene } from '../components/Sky'
import { SEA_H } from '../lib/balcony'
import { TonightSheet, useTonightSky } from '../components/SkySheet'
import type { SkyEvent } from '../lib/skyevents'
import { festaAt, festaDay } from '../lib/festes'
import { useTidePull } from '../lib/tide'
import { skyText } from '../lib/sky'
import { kindOf, type Weather } from '../lib/weather'
import { estimateMinutes, frontPage, pageOrder, totalMinutes } from '../lib/feed'
import { cityById, clock, skyPlace, sunTimes } from '../lib/sun'
import type { ContentType, FeedItem, Lang } from '../lib/types'
import { go } from '../router'
import { itemLang } from '../lib/sources'
import { useApp } from '../state'
import { tonightFor, TonightRow, usePlanTitle } from './city/Tonight'
import { claimMoment, momentTakenBy } from '../lib/moments'

/** v0.27.2: how long the card you just read stays in place, and how long it takes to fold away. */
const FOLD_AFTER_MS = 2600
const FOLD_MS = 900

/** `covered` (v0.32): an item opened from the Feed is open in a layer on top; the Feed waits underneath, as it is. */
export const Feed = memo(function Feed({ openSky = false, covered = false }: { openSky?: boolean; covered?: boolean } = {}) {
  const { t, i18n } = useTranslation()
  const { today, seen, loading, settings, weather, refresh } = useApp()
  // v0.24: tonight's sky (the city line, or the sun/moon on the sky, opens it).
  const [skyOpen, setSkyOpen] = useState(false)
  // v0.29: arriving from the home-screen shortcut, tonight's sky opens over the Feed (once there's a city), and the
  // address becomes the Feed's own so Back and reopening behave as usual.
  useEffect(() => {
    if (!openSky) return
    // The address becomes the Feed's own, quietly (same page, nothing to redraw).
    window.history.replaceState(null, '', '/')
    if (cityById(settings.city)) setSkyOpen(true)
  }, [openSky, settings.city])
  const [filter, setFilter] = useDayState<ContentType | 'all'>('feed.filter', 'all', (v) => typeof v === 'string') // v0.20: kept until the end of the day
  // "Already seen" starts folded into one quiet line.
  const [showOld, setShowOld] = useState(false)
  const online = useOnline()
  // Grouping (new vs "seen earlier") uses what was seen when the feed opened,
  // so cards don't jump around while you come back from reading (only opening an item marks it seen).
  // v0.18: the card you just read stays in place as you come back and softens;
  // v0.27.2: after a moment it folds gently into "already seen" (at once with reduce motion).
  const [justRead, setJustRead] = useState<string | null>(null)
  // v0.33: the Feed stays alive under the item you open, so it simply remembers which one it was.
  const opened = useRef<string | null>(null)
  const onOpen = useCallback((id: string) => {
    opened.current = id
  }, [])
  // v0.32: cards opened during this visit move to "ya vistos" once you're back and they've folded.
  const [folded, setFolded] = useState<ReadonlySet<string>>(() => new Set())
  const fold = useCallback((id: string) => setFolded((s) => new Set(s).add(id)), [])
  // Back from an item opened from here: that card is the one just read (with reduce motion it goes straight down).
  useEffect(() => {
    if (covered) return
    const id = opened.current
    opened.current = null
    if (!id) return
    if (reducedMotion()) fold(id)
    else setJustRead(id)
  }, [covered, fold])
  useEffect(() => {
    if (!justRead || covered) return
    const id = justRead
    let end: ReturnType<typeof setTimeout> | undefined
    const done = () => {
      fold(id)
      setJustRead(null)
    }
    const start = setTimeout(() => {
      const el = document.querySelector<HTMLElement>(`.feed-list [data-item="${CSS.escape(id)}"]`)
      if (!el) return done()
      // Fix the height first, so it can ease down to nothing.
      el.style.height = `${el.offsetHeight}px`
      void el.offsetHeight
      el.classList.add('folding')
      end = setTimeout(done, FOLD_MS)
    }, FOLD_AFTER_MS)
    return () => { clearTimeout(start); clearTimeout(end) }
  }, [justRead, covered, fold])
  const [seenAtOpen] = useState(() => {
    const s = { ...seen }
    if (justRead) delete s[justRead]
    return s
  })
  // v0.23: cards rise in gently on the first open of the Feed in each visit.
  const [arriveDay] = useState(() => !!today?.day && firstInVisit('feed'))

  const arrive = arriveDay
  const items = useMemo(() => today?.items ?? [], [today])
  const presentTypes = useMemo(() => [...new Set(items.map((i) => i.type))], [items])
  const inFilter = items.filter((i) => filter === 'all' || i.type === filter)
  const foldedAway = (id: string) => folded.has(id)
  const fresh = inFilter.filter((i) => !seenAtOpen[i.id] && !foldedAway(i.id))
  const old = inFilter.filter((i) => seenAtOpen[i.id] || foldedAway(i.id))
  // The page keeps its shape all visit: what you read leaves its place, nothing moves up to the big picture.
  const open = frontPage(inFilter.filter((i) => !seenAtOpen[i.id]))
  const page = { hero: open.hero && !foldedAway(open.hero.id) ? open.hero : null, groups: open.groups.map((g) => ({ ...g, items: g.items.filter((i) => !foldedAway(i.id)) })).filter((g) => g.items.length) }
  const allFresh = items.filter((i) => !seen[i.id])
  const allDone = items.length > 0 && allFresh.length === 0

  const { heroRef, horizon } = useHorizon()
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 5 * 60 * 1000)
    return () => clearInterval(id)
  }, [])
  const scene = useSkyScene(horizon, now)
  // v0.23: birds at dawn or a shooting star at night, at most once a day each.
  const [moment] = useState(() => pickSkyMoment(scene, new Date(), reducedMotion(), settings.city))
  const festa = festaAt(now, settings.city)
  const festaToday = festaDay(now, settings.city)
  // Read again when you come back to this tab (you may have just saved it).
  const away = usePaneHidden()
  const plan = useMemo(() => { const p = away ? null : tonightFor(settings, now); return p?.kind === 'plan' ? p : null }, [away, settings, now])
  const planTitle = usePlanTitle(plan, settings)
  const hasCity = !!cityById(settings.city)
  // v0.24.1: on a night with something in the sky, the city line says so (the sky's maths loads a moment after the Feed).
  const [skyReady, setSkyReady] = useState(false)
  useEffect(() => {
    if (away) return // not under the opening, nor while the balcony glides up (1.1 s)
    const id = setTimeout(() => setSkyReady(true), 2000)
    return () => clearTimeout(id)
  }, [away])
  const tonight = useTonightSky(hasCity && skyReady)
  const skyEvent = tonight?.tonight[0]
  // v0.24: pull the Feed down at the top and the sea rises; let go and it settles while the feed refreshes.
  const tide = useTidePull(() => refresh({ topUp: true }))
  // Saved so the next visit paints this sky before the app's code runs (see index.html): no flash of a plain page.
  useEffect(() => {
    try {
      localStorage.setItem('sf.paint.v1', JSON.stringify({ at: Date.now(), sky: scene.look.sky }))
    } catch {
      /* storage can be unavailable */
    }
  }, [scene.look])
  // Text colours are picked for contrast at this exact time (tested every 15 min of the day).
  const ink = skyText(scene, horizon)
  const skyVars = {
    '--hero-ink': ink.heroInk,
    '--hero-sub': ink.heroSub,
  } as CSSProperties

  const later = useLater().filter((l) => l.item.type !== 'picture')
  const story = (item: FeedItem, i?: number) => ({ item, isSeen: !!seen[item.id], justRead: item.id === justRead, onOpen, arriveIndex: arrive ? i : undefined })

  return (
    <div className={`screen with-nav sky-home${ink.light ? ' sky-light' : ''}${tide.className}`} style={{ ...skyVars, ...tide.style }}>
      <SkyBackdrop scene={scene} horizon={horizon} now={now} moment={moment} festa={festa} />
      {hasCity ? <SunMoonButton scene={scene} onOpen={() => setSkyOpen(true)} maxBottom={horizon - 6} /> : null}
      <TonightSheet open={skyOpen} onClose={() => setSkyOpen(false)} />
      <header ref={heroRef} className="sky-hero">
      {/* v0.50: the greeting is the page's big title; the name stays as the heading screen readers get. */}
      <h1 className="sr-only">{t('feed.home')}</h1>
      <Greeting
        place={placeLine(settings.city, now, t, weather, skyEvent)}
        festa={festaToday ? t(`festa.${festaToday}`) : undefined}
        rose={festaToday === 'santjordi'}
        onPlace={hasCity ? () => setSkyOpen(true) : undefined}
        placeLabel={t('tonight.open')}
      />
      <UpdateBar />
      </header>

      <main className="feed-main">
      {presentTypes.length > 1 ? (
        <Tabs
          label={t('feed.show')}
          active={filter}
          items={(['all', ...presentTypes] as const).map((type) => ({ id: type, label: t(`types.${type}`) }))}
          onPick={(id) => setFilter(id as ContentType | 'all')}
          end={fresh.length ? <FeedListen items={pageOrder(fresh)} appLang={i18n.language as 'es'} /> : null}
        />
      ) : null}

      {!online ? <p className="quiet-line small" role="status">{t('offline')}</p> : null}
      {loading && today && online ? <MiniLoader /> : null}

      <div className="page-main feed-list">
        <WhatsNew />
        {filter === 'picture' ? (
          fresh.map((item, i) => <StoryCard key={item.id} {...story(item, i)} />)
        ) : (
          <>
            {page.hero ? <StoryCard {...story(page.hero, 0)} /> : null}
            {page.groups.map((g, i) => (
              <Group key={g.id} id={`feed-${g.id}`} title={t(`feed.${g.id}`)} side={t('feed.minutes', { count: totalMinutes(g.items) })} className={arrive ? 'arrive' : ''} style={arrive ? { animationDelay: `${(i + 1) * 110}ms` } : undefined}>
                <ul>{g.items.map((item) => <StoryRow key={item.id} {...story(item)} />)}</ul>
              </Group>
            ))}
          </>
        )}
        {old.length ? (
          /* v0.28.6: already seen = the same rows, folded into one line until you ask. */
          <Group className={`seen${showOld ? ' day-open' : ''}`}>
            <ul>
              <ListRow className="seen-toggle" lead={<Tile>{TileIcon.check}</Tile>} title={t('feed.seenToggle', { count: old.length })} onClick={() => setShowOld((v) => !v)} expanded={showOld} end={<span className={`row-turn down${showOld ? ' open' : ''}`}>{Icon.chevron}</span>} />
              {showOld ? old.map((item) => <StoryRow key={item.id} {...story(item)} light />) : null}
            </ul>
          </Group>
        ) : null}

        {/* v0.59: what you saved to read another time. Nothing saved, nothing here. */}
        {later.length && filter !== 'picture' ? (
          <Group id="feed-later" title={t('later.title')} side={String(later.length)}>
            <ul>{later.map((l) => <StoryRow key={l.item.id} item={l.item} isSeen={!!l.readAt || !!seen[l.item.id]} justRead={false} onOpen={onOpen} />)}</ul>
          </Group>
        ) : null}

        {/* v0.61: today's story from the library, in its own place; the same one all day. */}
        {today?.story && filter !== 'picture' ? (
          <Group id="feed-story" title={t('feed.story')} side={t('feed.minutes', { count: totalMinutes([today.story]) })}>
            <ul><StoryRow {...story(today.story)} /></ul>
          </Group>
        ) : null}

        {!items.length ? (
          !loading ? (
            <div className="page-empty">
              <p>{t('feed.empty')}</p>
              <button className="btn-primary" onClick={() => go('sources')}>{t('feed.addSources')}</button>
            </div>
          ) : null
        ) : (
          <>
          {/* v0.55: what you saved for today in Ciudad, as you leave. Nothing saved, nothing here. */}
          {plan ? <Group id="feed-plan" title={planTitle}><TonightRow plan={plan} /></Group> : null}
          {/* The day ends here: the sun on the water, today's almanac and a way to close it. */}
          <EndMark title={allDone ? t('feed.doneTitle') : t('feed.end')} text={allDone ? t('feed.doneText') : almanacText(almanacFor(now, cityById(settings.city)), t, i18n.language)}>
            <button className="btn-link finish-link" onClick={() => { if (today && !allDone) saveClosedDay(today.day); go('done') }}>{allDone ? t('feed.closeForToday') : t('feed.finishToday')}</button>
          </EndMark>
          </>
        )}
        {allDone ? <InstallCard day={today?.day} /> : null}
      </div>
      </main>
    </div>
  )
})

/**
 * v0.24 — a quiet tap target over the sun or the moon on the home sky (the city line does the same and is the
 * one screen readers get, so this one stays out of the tab order).
 */
function SunMoonButton({ scene, onOpen, maxBottom }: { scene: ReturnType<typeof useSkyScene>; onOpen: () => void; maxBottom: number }) {
  const box = scene.sun
    ? { top: scene.sun.y - Math.max(22, scene.sun.r), right: 78 - Math.max(22, scene.sun.r), size: Math.max(44, scene.sun.r * 2) }
    : scene.moon
      ? { top: 33, right: 49, size: 44 }
      : null
  // Never over the chips (a low sun sits on the horizon, behind them).
  if (!box || box.top + box.size > maxBottom) return null
  return <button className="sky-tap" tabIndex={-1} aria-hidden="true" onClick={onOpen} style={{ top: box.top, right: box.right, width: box.size, height: box.size }} />
}

/** Where the sea meets the sky: the balcony stands at the foot of the header (v0.50), the horizon a little above it. */
function useHorizon() {
  const heroRef = useRef<HTMLElement | null>(null)
  const [horizon, setHorizon] = useState(HEAD_H - SEA_H)
  useLayoutEffect(() => {
    const hero = heroRef.current
    if (!hero) return
    const measure = () => setHorizon(hero.offsetTop + hero.offsetHeight - SEA_H)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(hero)
    return () => ro.disconnect()
  }, [])
  return { heroRef, horizon }
}

/** "Put it on your home screen?" — once, at the end of the first day. */
function InstallCard({ day }: { day?: string }) {
  const { t } = useTranslation()
  // One moment per open: if Buenos días or the Novedades card had this one, the offer waits (still that day).
  const taken = momentTakenBy()
  const offer = useInstallOffer(taken === null || taken === 'install' ? day : undefined)
  if (!offer.show || !claimMoment('install')) return null
  return (
    <section className="card install-card" aria-labelledby="install-title">
      <h2 id="install-title" className="card-title">{t('install.title')}</h2>
      <p className="muted small">{offer.canPrompt ? t('install.text') : t('install.ios')}</p>
      <div className="row-start">
        {offer.canPrompt ? <button className="btn-primary small" onClick={offer.install}>{t('install.yes')}</button> : null}
        <button className="btn-link" onClick={offer.dismiss}>{t('install.no')}</button>
      </div>
    </section>
  )
}

interface StoryProps {
  item: FeedItem
  isSeen: boolean
  justRead?: boolean
  onOpen: (id: string) => void
  arriveIndex?: number
  /** Already seen: a plain small picture, no dot. */
  light?: boolean
}

/** Opens as a layer that slides in over Hoy (v0.33). Only opening a story marks it as seen. */
const openStory = (item: FeedItem, onOpen: (id: string) => void) => {
  onOpen(item.id)
  go(item.type === 'video' && item.videoId ? 'video' : 'article', item.id)
}
/** «Positive News, 3 min»: who, and how long it takes. */
function storyLine(item: FeedItem, t: TFunction): string {
  const source = item.sourceName.replace(' · ', ', ')
  if (item.type === 'picture') return source
  if (item.type === 'video') return line(source, videoLength(item))
  const mins = estimateMinutes(item)
  // v0.60: a library article from another month says which.
  const month = item.library && !item.timeless && Date.now() - item.date > 7 * 24 * 3600e3 ? new Intl.DateTimeFormat(i18n.language, { month: 'long' }).format(item.date) : undefined
  return line(source, month, mins < 1 ? t('feed.brief').toLowerCase() : t('feed.minRead', { count: Math.round(mins) }))
}

// v0.32: memoised, so Hoy re-rendering (an item opening or closing over it) doesn't redraw every row.
const StoryRow = memo(function StoryRow({ item, isSeen, justRead, onOpen, light }: StoryProps) {
  const { t, i18n } = useTranslation()
  // v0.28.8: in «ya vistos» the full-size pictures of the day (NASA, ESO…) aren't decoded again for 60 px.
  const photo = item.image && !(light && item.type === 'picture')
  return (
    <ListRow
      dataItem={item.id}
      className={`story${isSeen && !light ? ' is-seen' : ''}${justRead ? ' just-read' : ''}`}
      lead={photo ? (
        <Picture src={item.image} className="tile tile-photo">
          {item.type === 'video' ? <span className="play">{Icon.play}</span> : null}
        </Picture>
      ) : (
        <Tile className="tile-source"><SourceIcon name={item.sourceName} host={sourceSite(item)} size={26} /></Tile>
      )}
      title={item.title}
      lang={itemLang(item.sourceId, i18n.language as Lang)}
      meta={storyLine(item, t)}
      dot={isSeen || light ? undefined : t('feed.new')}
      onClick={() => openStory(item, onOpen)}
      end={item.type === 'picture' ? null : <LaterButton item={item} />}
    />
  )
})

const StoryCard = memo(function StoryCard({ item, isSeen, justRead, onOpen, arriveIndex }: StoryProps) {
  const { t, i18n } = useTranslation()
  return (
    <BigCard
      dataItem={item.id}
      className={`story-card${isSeen ? ' is-seen' : ''}${justRead ? ' just-read' : ''}${arriveIndex !== undefined ? ' arrive' : ''}`}
      art={<Picture src={item.image} title={item.title} className="photo" />}
      title={item.title}
      lang={itemLang(item.sourceId, i18n.language as Lang)}
      meta={storyLine(item, t)}
      dot={isSeen ? undefined : t('feed.new')}
      onClick={() => openStory(item, onOpen)}
    />
  )
})

/** v0.24.1: tonight's event, said short ("Gemínidas esta noche"); it takes the place of the sun's time in the city line. */
function eventLine(e: SkyEvent, t: TFunction): string {
  switch (e.kind) {
    case 'meteors':
      return t('tonight.line.meteors', { name: t(`tonight.showers.${e.id}`) })
    case 'fullMoon':
      return t('tonight.line.fullMoon')
    case 'season':
      return t(`tonight.ev.seasonShort.${e.id}`)
    case 'solarEclipse':
      return t(`tonight.ev.solarShort.${e.eclipse}`, { percent: e.percent })
    case 'lunarEclipse':
      return t(`tonight.ev.lunarShort.${e.eclipse}`)
  }
}

/** v0.29: the almanac line in words ("9 h 18 min de llum · 1 min menys que ahir", "De temporada: cols, taronges i bròquil"). */
function almanacText(today: AlmanacLine | null, t: TFunction, lang: string): string | undefined {
  if (!today) return undefined
  if (today.kind === 'season') {
    const names = today.items.map((id) => t(`almanac.produce.${id}`))
    const list = typeof Intl.ListFormat === 'function' ? new Intl.ListFormat(lang, { type: 'conjunction' }).format(names) : names.join(', ')
    return t('almanac.season', { list })
  }
  const light = t('almanac.light', { h: Math.floor(today.minutes / 60), m: today.minutes % 60 })
  const change = today.change > 0 ? t('almanac.more', { n: today.change }) : today.change < 0 ? t('almanac.less', { n: -today.change }) : t('almanac.same')
  return line(light, change)
}

export function placeLine(cityId: string | undefined, now: Date, t: TFunction, weather: Weather | null, event?: SkyEvent): string | undefined {
  const c = cityById(cityId)
  if (!c) return undefined
  // With a real answer: "Barcelona, 15° y nublado". Without one the sky is clear, but the line says nothing about the weather.
  // v0.31.1: one short line. On event nights the event takes the weather's place; the sun's time lives in tonight's sky
  // (the pill opens it) and only shows here when there's no weather to say.
  if (event) return line(c.name, eventLine(event, t))
  if (weather) return `${c.name}, ${t('weather.line', { temp: weather.temp, kind: t(`weather.kinds.${kindOf(weather.code, weather.cloud)}`) })}`
  const city = c
  const sun = skyPlace() ? sunTimes(now, city.lat, city.lon) : null
  if (!sun) return city.name
  const h = now.getHours() + now.getMinutes() / 60
  if (h < sun.rise) return t('city.lineRise', { city: city.name, time: clock(sun.rise) })
  if (h < sun.set) return t('city.lineSet', { city: city.name, time: clock(sun.set) })
  return t('city.lineNight', { city: city.name, time: clock(sun.set) })
}

