import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { almanacFor, type AlmanacLine } from '../lib/almanac'
import { Glide } from '../components/Glide'
import { firstInVisit, reducedMotion } from '../lib/motion'
import { useDayState } from '../lib/remember'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { Icon, TypeTag } from '../components/ui'
import { Picture, SourceIcon, sourceSite, useOnline, videoLength } from '../components/bits'
import { useInstallOffer } from '../lib/install'
import { FeedListen } from '../components/Listen'
import { saveClosedDay } from '../lib/storage'
import { UpdateBar, WhatsNew } from '../components/Updates'
import { Greeting, LivingLogo, MiniLoader, Preparing, weatherIconFor, type PlaceIcon } from '../components/Cosy'
import { SkyBackdrop, pickSkyMoment, useSkyScene } from '../components/Sky'
import { TonightSheet, useTonightSky } from '../components/SkySheet'
import type { SkyEvent } from '../lib/skyevents'
import { festaAt, festaDay } from '../lib/festes'
import { useTidePull } from '../lib/tide'
import { scroller, useScrollRoot } from '../lib/scrollRoot'
import { skyColorAt, skyText } from '../lib/sky'
import { kindOf, type Weather } from '../lib/weather'
import { estimateMinutes, totalMinutes } from '../lib/feed'
import { cityById, clock, skyPlace, sunTimes } from '../lib/sun'
import { timeAgo } from '../lib/time'
import type { ContentType, FeedItem } from '../lib/types'
import { go } from '../router'
import { itemLang, sourceMeta } from '../lib/sources'
import { useApp } from '../state'
import { claimMoment, momentTakenBy } from '../lib/moments'

/** v0.27.2: how long the card you just read stays in place, and how long it takes to fold away. */
const FOLD_AFTER_MS = 2600
const FOLD_MS = 900

/** `covered` (v0.32): an item opened from the Feed is open in a layer on top; the Feed waits underneath, as it is. */
export const Feed = memo(function Feed({ openSky = false, covered = false }: { openSky?: boolean; covered?: boolean } = {}) {
  const { t, i18n } = useTranslation()
  const { today, seen, loading, feedChanged, clearFeedChanged, settings, weather, refresh } = useApp()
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
  // Back from Personalizar with changes: a calm "preparing your feed" moment, then the cards rise in.
  // It also takes this open's one moment, so the Novedades card waits (v0.17).
  const [preparing, setPreparing] = useState(() => feedChanged() && claimMoment('preparing'))
  const [revealed, setRevealed] = useState(false)
  useEffect(() => clearFeedChanged(), [clearFeedChanged])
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
      const el = document.querySelector<HTMLElement>(`.stack > [data-item="${CSS.escape(id)}"]`)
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
  // v0.23: cards rise in gently on the first open of the Feed in each visit (and after the "preparing" scene).
  const [arriveDay] = useState(() => !!today?.day && firstInVisit('feed'))

  const arrive = arriveDay || revealed
  const items = useMemo(() => today?.items ?? [], [today])
  const presentTypes = useMemo(() => [...new Set(items.map((i) => i.type))], [items])
  const inFilter = items.filter((i) => filter === 'all' || i.type === filter)
  const foldedAway = (id: string) => folded.has(id)
  const fresh = inFilter.filter((i) => !seenAtOpen[i.id] && !foldedAway(i.id))
  const old = inFilter.filter((i) => seenAtOpen[i.id] || foldedAway(i.id))
  const newCount = inFilter.filter((i) => !seen[i.id]).length
  const allFresh = items.filter((i) => !seen[i.id])
  const allDone = items.length > 0 && allFresh.length === 0

  const { heroRef, chipsRef, sentinelRef, horizon, stuck, chipsH } = useHorizon(`${presentTypes.length > 1}-${items.length > 0}`)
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
  const hasCity = !!cityById(settings.city)
  // v0.24.1: on a night with something in the sky, the city line says so (the sky's maths loads a moment after the Feed).
  const [skyReady, setSkyReady] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setSkyReady(true), 1200)
    return () => clearTimeout(id)
  }, [])
  const tonight = useTonightSky(hasCity && skyReady)
  const skyEvent = tonight?.tonight[0]
  // v0.24: pull the Feed down at the top and the sea rises; let go and it settles while the feed refreshes.
  const tide = useTidePull(() => refresh({ topUp: true }), !preparing)
  // Saved so the next visit paints this sky before the app's code runs (see index.html): no flash of a plain page.
  useEffect(() => {
    try {
      localStorage.setItem('sf.paint.v1', JSON.stringify({ at: Date.now(), sky: scene.look.sky, ground: scene.look.ground }))
    } catch {
      /* storage can be unavailable */
    }
  }, [scene.look])
  const L = scene.look
  // Text colours are picked for contrast at this exact time (tested every 15 min of the day).
  const ink = skyText(scene, horizon)
  const skyVars = {
    '--hero-ink': ink.heroInk,
    '--hero-sub': ink.heroSub,
    '--sea-ink': ink.seaInk,
    '--sea-strong': ink.seaStrong,
    '--stuck-bg': `linear-gradient(180deg, ${skyColorAt(L, 0, horizon + 20)}, ${skyColorAt(L, chipsH, horizon + 20)})`,
  } as CSSProperties

  return (
    <div className={`screen with-nav sky-home${ink.light ? ' sky-light' : ''}${scene.darkGround ? ' sky-dark' : ''}${tide.className}`} style={{ ...skyVars, ...tide.style }}>
      <SkyBackdrop scene={scene} horizon={horizon} moment={moment} festa={festa} />
      {hasCity ? <SunMoonButton scene={scene} onOpen={() => setSkyOpen(true)} maxBottom={horizon - (presentTypes.length > 1 ? chipsH : 0) - 6} /> : null}
      <TonightSheet open={skyOpen} onClose={() => setSkyOpen(false)} />
      <header ref={heroRef} className="sky-hero">
      <div className="feed-header">
        <div className="brand">
          <LivingLogo />
          <h1>{t('feed.home')}</h1>
        </div>
      </div>

      <Greeting
        place={placeLine(settings.city, now, t, weather, skyEvent)}
        almanac={almanacText(almanacFor(now, cityById(settings.city)), t, i18n.language)}
        icon={placeIcon(weather, !scene.sun)}
        festa={festaToday ? t(`festa.${festaToday}`) : undefined}
        rose={festaToday === 'santjordi'}
        onPlace={hasCity ? () => setSkyOpen(true) : undefined}
        placeLabel={t('tonight.open')}
      />
      <UpdateBar />
      </header>

      <main className="feed-main">
      <div ref={sentinelRef} className="chips-sentinel" aria-hidden="true" />
      {presentTypes.length > 1 ? (
        <div ref={chipsRef} className={`chips sky-chips has-glide${stuck ? ' stuck' : ''}`} role="radiogroup" aria-label={t('feed.show')}>
          <Glide active={filter} />
          {(['all', ...presentTypes] as const).map((type) => (
            <button key={type} data-chip={type} data-glide={type} role="radio" aria-checked={filter === type} className={`chip ${filter === type ? 'on' : ''}`} onClick={() => setFilter(type)}>
              {t(`types.${type}`)}
            </button>
          ))}
        </div>
      ) : null}

      {items.length ? (
        <div className="status-row">
          {/* v0.18: the "tide" — a thin gold line that rises with what you've read today. Decorative. */}
          <span className="tide" aria-hidden="true"><span style={{ transform: `scaleX(${items.length ? (items.length - allFresh.length) / items.length : 0})` }} /></span>
          <span className="muted small">
            <strong className="ink">{t('feed.todayTime', { count: totalMinutes(items) })}</strong> · <span key={newCount} className="count-roll">{t('feed.newCount', { count: newCount })}</span>
          </span>
          {/* v0.31.1: listening is a small headphones button at the end of the status line, not a row of its own. */}
          {fresh.length && !preparing ? <FeedListen items={fresh} appLang={i18n.language as 'es'} compact /> : null}
        </div>
      ) : null}

      {!online ? <p className="quiet-line small" role="status">{t('offline')}</p> : null}
      {loading && today && online ? <MiniLoader /> : null}

      {preparing ? <Preparing busy={loading} onDone={() => { setRevealed(true); setPreparing(false) }} /> : null}
      <div className="stack" key={preparing ? 'waiting' : 'shown'}>
        <WhatsNew />
        {fresh.map((item, i) => (
          <Card key={item.id} item={item} isSeen={!!seen[item.id]} arriveIndex={arrive ? i : undefined} justRead={item.id === justRead} onOpen={onOpen} />
        ))}
        {old.length ? (
          <>
            <button className="seen-toggle" aria-expanded={showOld} aria-controls="seen-earlier" onClick={() => setShowOld((v) => !v)}>
              <span className="seen-toggle-line" aria-hidden="true" />
              <span>{showOld ? t('feed.seenHide') : t('feed.seenToggle', { count: old.length })}</span>
              <span className={`seen-toggle-chev${showOld ? ' open' : ''}`} aria-hidden="true">{Icon.chevron}</span>
              <span className="seen-toggle-line" aria-hidden="true" />
            </button>
            {/* v0.28.6: already seen = a light list (title, source, small picture), not full cards: opening it no
                longer drops every big picture of the day onto the page at once. */}
            <ul id="seen-earlier" className="card seen-list" hidden={!showOld}>
              {showOld ? old.map((item) => <SeenRow key={item.id} item={item} onOpen={onOpen} />) : null}
            </ul>
          </>
        ) : null}

        {allDone ? (
          <section className="done-card">
            <svg aria-hidden="true" width="96" height="70" viewBox="0 0 96 70" className="done-card-sun">
              <circle cx="48" cy="40" r="20" fill="#E9B949" />
              <rect x="0" y="40" width="96" height="30" fill="#1E2952" />
              <path d="M8 44c10-6 20 6 30 0s20 6 30 0 20 6 22 2" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="3" fill="none" strokeLinecap="round" />
            </svg>
            <h2>{t('feed.doneTitle')}</h2>
            <p>{t('feed.doneText')}</p>
            <button className="btn-sun" onClick={() => go('done')}>{t('feed.closeForToday')}</button>
          </section>
        ) : null}
        {allDone ? <InstallCard day={today?.day} /> : items.length ? (
          <div className="feed-end">
            <p className="muted small center">{t('feed.left', { count: allFresh.length })}</p>
            <button className="btn-link finish-link" onClick={() => { if (today) saveClosedDay(today.day); go('done') }}>{t('feed.finishToday')}</button>
          </div>
        ) : !loading ? (
          <div className="card empty">
            <p>{t('feed.empty')}</p>
            <button className="btn-primary" onClick={() => go('sources')}>{t('feed.addSources')}</button>
          </div>
        ) : null}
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

/**
 * Where the horizon goes: just under the chips (or the greeting when there are no chips).
 * Also tells when the chips have stuck to the top, so they get a sky-coloured background.
 */
function useHorizon(layoutKey: string) {
  const heroRef = useRef<HTMLElement | null>(null)
  const chipsRef = useRef<HTMLDivElement | null>(null)
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const scrollRoot = useScrollRoot()
  const [horizon, setHorizon] = useState(200)
  const [chipsH, setChipsH] = useState(52)
  const [stuck, setStuck] = useState(false)

  useLayoutEffect(() => {
    const measure = () => {
      const hero = heroRef.current
      if (!hero) return
      const chips = chipsRef.current
      const box = (chips ?? hero).getBoundingClientRect()
      const bottom = box.bottom + scroller(scrollRoot).el.scrollTop
      setHorizon(Math.round(bottom + 4))
      if (chips) setChipsH(chips.offsetHeight)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    if (heroRef.current) ro.observe(heroRef.current)
    if (chipsRef.current) ro.observe(chipsRef.current)
    return () => ro.disconnect()
  }, [layoutKey, scrollRoot])

  useEffect(() => {
    const el = sentinelRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 0))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return { heroRef, chipsRef, sentinelRef, horizon, stuck, chipsH }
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

/** A card in the feed. Only opening it marks it as seen (scrolling past doesn't). */
/** v0.28.6 — one line of the "already seen" list: small picture (if any), title, source · when. Opens like a card. */
// v0.32: memoised, so the Feed re-rendering (an item opening or closing over it) doesn't redraw every card.
const SeenRow = memo(function SeenRow({ item, onOpen }: { item: FeedItem; onOpen: (id: string) => void }) {
  const { i18n } = useTranslation()
  const lang = i18n.language as 'es' | 'en' | 'ca'
  const open = () => {
    onOpen(item.id)
    go(item.type === 'video' && item.videoId ? 'video' : 'article', item.id)
  }
  return (
    <li>
      <button data-item={item.id} className="seen-row" onClick={open}>
        {/* v0.28.8: a plain lazy thumbnail, never for the full-size pictures of the day (NASA, ESO… would be
            decoded at full size for 44 px); those get the quiet check instead. */}
        {item.image && item.type !== 'picture' ? (
          <span className="seen-thumb frame ok"><img src={item.image} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" /></span>
        ) : (
          <span className="seen-thumb seen-thumb-none" aria-hidden="true">{Icon.check}</span>
        )}
        <span className="seen-row-text">
          <span className="seen-row-title" lang={itemLang(item.sourceId, lang)}>{item.title}</span>
          <span className="seen-row-by">{item.sourceName} · {timeAgo(item.date, lang)}</span>
        </span>
      </button>
    </li>
  )
})

const Card = memo(function Card({ item, isSeen, arriveIndex, seenBefore, justRead, onOpen }: { item: FeedItem; isSeen: boolean; arriveIndex?: number; seenBefore?: boolean; justRead?: boolean; onOpen: (id: string) => void }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as 'es' | 'en' | 'ca'
  // v0.33: the item opens as a layer that slides in over the Feed (one animation, no page snapshot).
  const open = () => {
    onOpen(item.id)
    go(item.type === 'video' && item.videoId ? 'video' : 'article', item.id)
  }
  const angle = sourceMeta(item.sourceId)?.angle
  const textLang = itemLang(item.sourceId, lang)
  const arriveCls = arriveIndex !== undefined ? ' arrive' : ''
  const arriveStyle = arriveIndex !== undefined ? { animationDelay: `${Math.min(arriveIndex, 7) * 70}ms` } : undefined
  const seenMark = isSeen ? (
    <span className={`seen-mark${seenBefore ? '' : ' just-seen'}`}>{Icon.check}{t('feed.seen')}</span>
  ) : (
    <span className="new-dot" role="img" aria-label={t('feed.new')} />
  )
  // One quiet label per card: the angle for news (good news · progress · solution), otherwise the type.
  const tag = angle && item.type !== 'video' && item.type !== 'picture' ? <span className={`angle angle-${angle}`}>{t(`angles.${angle}`)}</span> : <TypeTag type={item.type} />
  // Local sources (Tu ciudad) also carry the city's name.
  const city = cityById(sourceMeta(item.sourceId)?.city)
  const cityTag = city ? <span className="angle angle-city">{city.name}</span> : null
  // Reading time for text: "Breve" for a short preview, otherwise minutes (v0.14).
  const mins = item.type === 'video' || item.type === 'picture' ? null : estimateMinutes(item)
  const length = mins === null ? null : <span className="card-len">{mins < 1 ? t('feed.brief') : t('feed.minRead', { count: Math.round(mins) })}</span>
  const top = <span className="card-top">{cityTag}{tag}{length}{seenMark}</span>
  const byline = (
    <span className="byline">
      <SourceIcon name={item.sourceName} host={sourceSite(item)} />
      <span className="byline-text">{item.sourceName} · {timeAgo(item.date, lang)}</span>
    </span>
  )

  if (item.type === 'video') {
    const length = videoLength(item)
    return (
      <button data-item={item.id} className={`card video-card ${isSeen ? 'is-seen' : ''}${justRead ? ' just-read' : ''}${arriveCls}`} style={arriveStyle} onClick={open}>
        <Picture src={item.image} className="thumb">
          <span className="play">{Icon.play}</span>
          {length ? <span className="duration">{length}</span> : null}
        </Picture>
        <span className="video-text">
          {top}
          <span className="title" lang={textLang}>{item.title}</span>
          {byline}
        </span>
      </button>
    )
  }

  if (item.type === 'picture') {
    return (
      <button data-item={item.id} className={`card picture-card ${isSeen ? 'is-seen' : ''}${justRead ? ' just-read' : ''}${arriveCls}`} style={arriveStyle} onClick={open}>
        <Picture src={item.image} title={item.title} className="picture" />
        <span className="picture-text">
          {top}
          <span className="title" lang={textLang}>{item.title}</span>
          {byline}
        </span>
      </button>
    )
  }

  return (
    <button data-item={item.id} className={`card text-card ${isSeen ? 'is-seen' : ''}${justRead ? ' just-read' : ''}${arriveCls}`} style={arriveStyle} onClick={open}>
      {top}
      <span className="title" lang={textLang}>{item.title}</span>
      {item.summary ? <span className="summary" lang={textLang}>{item.summary}</span> : null}
      {byline}
    </button>
  )
})

/** "Barcelona · sol hasta las 17:25" under the greeting, when a city is picked and the sky follows it. */
/** The weather's icon for the city line (the pin when we don't know the weather). */
function placeIcon(weather: Weather | null, night: boolean): PlaceIcon {
  if (!weather) return 'pin'
  return weatherIconFor(kindOf(weather.code, weather.cloud), night)
}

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
function almanacText(line: AlmanacLine | null, t: TFunction, lang: string): string | undefined {
  if (!line) return undefined
  if (line.kind === 'season') {
    const names = line.items.map((id) => t(`almanac.produce.${id}`))
    const list = typeof Intl.ListFormat === 'function' ? new Intl.ListFormat(lang, { type: 'conjunction' }).format(names) : names.join(', ')
    return t('almanac.season', { list })
  }
  const light = t('almanac.light', { h: Math.floor(line.minutes / 60), m: line.minutes % 60 })
  const change = line.change > 0 ? t('almanac.more', { n: line.change }) : line.change < 0 ? t('almanac.less', { n: -line.change }) : t('almanac.same')
  return `${light} · ${change}`
}

function placeLine(cityId: string | undefined, now: Date, t: TFunction, weather: Weather | null, event?: SkyEvent): string | undefined {
  const c = cityById(cityId)
  if (!c) return undefined
  // With a real answer: "Barcelona · 15° · nublado · …". Without one the sky is clear, but the line says nothing about the weather.
  // v0.31.1: one short line. On event nights the event takes the weather's place; the sun's time lives in tonight's sky
  // (the pill opens it) and only shows here when there's no weather to say.
  if (event) return `${c.name} · ${eventLine(event, t)}`
  if (weather) return `${c.name} · ${t('weather.line', { temp: weather.temp, kind: t(`weather.kinds.${kindOf(weather.code, weather.cloud)}`) })}`
  const city = c
  const sun = skyPlace() ? sunTimes(now, city.lat, city.lon) : null
  if (!sun) return city.name
  const h = now.getHours() + now.getMinutes() / 60
  if (h < sun.rise) return t('city.lineRise', { city: city.name, time: clock(sun.rise) })
  if (h < sun.set) return t('city.lineSet', { city: city.name, time: clock(sun.set) })
  return t('city.lineNight', { city: city.name, time: clock(sun.set) })
}

