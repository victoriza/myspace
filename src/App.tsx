import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { fromLocation, toPath } from './lib/paths'
import { cityPatch } from './lib/sources'
import { go, goReplace, useRoute } from './router'
import { loadClosedDay, loadToday } from './lib/storage'
import { dayKey } from './lib/feed'
import { About } from './screens/About'
import { AddSource } from './screens/AddSource'
import { Changelog } from './screens/Changelog'
import { City } from './screens/City'
import { sectionOf } from './screens/city/sections'
import { HowItWorks } from './screens/HowItWorks'
import { Article } from './screens/Article'
import { Done } from './screens/Done'
import { Feed } from './screens/Feed'
import { Filters } from './screens/Filters'
import { GLIDE_MS, Opening, type Leaving } from './screens/Opening'
import { markMorningShown, Morning, morningDue } from './screens/Morning'
import { trackDayPart } from './lib/daytime'
import { DEFAULT_CITY, hasCityTab } from './lib/citykit'
import { newVisit, reducedMotion } from './lib/motion'
import { PaneHidden, ScrollRoot } from './lib/scrollRoot'
import { lastPage, remember, saveScroll, tabOf, type Tab } from './lib/remember'
import { Pane } from './components/Pane'
import { BottomNav, VisitorBar } from './components/ui'
import { MakeYoursSheet } from './components/MakeYours'
import { You } from './screens/You'
import { YouCity, YouFeed, YouSky } from './screens/YouSettings'
import { Join } from './screens/Join'
import { ToastHost } from './components/Toast'
import { claimMoment, resetMoments } from './lib/moments'
import { Sources } from './screens/Sources'
import { Suggested } from './screens/Suggested'
import { Video } from './screens/Video'
import { Why } from './screens/Why'
import { useApp } from './state'

const SPLASH_MIN_MS = 1800
/** Today made again (your interests changed, or a new afternoon): never just a flash. */
const PREPARE_MIN_MS = 2400
/** Long enough for the sun to clear the waves; a tap skips it. */
const MORNING_MIN_MS = 4400

export default function App() {
  const route = useRoute()
  const { settings, refresh, loading, today, seen, feedChanged, clearFeedChanged, markFeedChanged, updateSettings } = useApp()
  useEffect(() => trackDayPart(), [])
  const [splash, setSplash] = useState(true)
  /** Today has been read (or was already here): its page can be built, even if the opening stays a little longer. */
  const [fetched, setFetched] = useState(false)
  // v0.16: the first morning open of the day shows a short sunrise instead of the plain loading screen.
  const [morning] = useState(() => settings.onboarded && route[0] !== 'join' && morningDue())
  useEffect(() => {
    if (morning) {
      markMorningShown()
      claimMoment('morning')
    }
  }, [morning])
  // The morning stays until the feed is ready and the sun is up; then "Empezar" (or a moment later, by itself).
  const [morningHold, setMorningHold] = useState(morning)
  const endMorning = useCallback(() => setMorningHold(false), [])
  // v0.26: coming back to an app left open since yesterday is a new open: today's feed, from the top.
  // `renewing` holds the morning until today's feed is built and the sun has had time to rise.
  const [renewing, setRenewing] = useState(false)
  const [dayEpoch, setDayEpoch] = useState(0)

  // v0.32 — master/detail. An item (article or video) opens as a layer over the page it was opened from; that page
  // stays mounted underneath, untouched, so closing the item shows it exactly as it was. `base` is the last route
  // that isn't an item (adjusted during render, React's pattern for state that follows a prop).
  const [base, setBase] = useState(() => (isItem(route) ? [] : route))
  if (!isItem(route) && route.join('/') !== base.join('/')) setBase(route)
  // The item stays a moment after it's closed, to ease out; then it's dropped.
  const [shownItem, setShownItem] = useState(() => (isItem(route) ? route : null))
  if (isItem(route) && route.join('/') !== shownItem?.join('/')) setShownItem(route)
  if (!isItem(route) && shownItem && reducedMotion()) setShownItem(null)
  const closing = !isItem(route) && !!shownItem
  const baseKey = base.join('/')
  const covered = !!shownItem && !closing
  // The layer scrolls on its own; the reader's scroll-linked parts follow it (ScrollRoot).
  const [layer, setLayer] = useState<HTMLDivElement | null>(null)

  // v0.33 — tabs. Feed, Ciudad and Tú are standard tab panes: each stays alive (mounted the first time you visit
  // it) and scrolls on its own, so switching tabs shows it exactly as you left it. Each tab remembers its own page;
  // full pages (Why, Done, Join, first run) replace the tabs while they're open.
  // v0.41 — open by design: someone new gets the Feed and Ciudad as they are, before any setup; in place of the tab
  // bar a quiet bar offers "Hazlo tuyo" (MakeYoursSheet). Tú and the rest wait until it's theirs.
  const baseTab = tabOf(base)
  const visitor = !settings.onboarded && (baseTab === 'feed' || baseTab === 'city')
  const tab = settings.onboarded || visitor ? baseTab : null
  const [tabRoutes, setTabRoutes] = useState<Record<Tab, string[]>>(() => ({ feed: [], city: initialPage('city') ?? ['city'], you: ['you'] }))
  if (tab && tabRoutes[tab].join('/') !== baseKey) setTabRoutes({ ...tabRoutes, [tab]: base })
  const [visited, setVisited] = useState<ReadonlySet<Tab>>(() => new Set(tab ? [tab] : []))
  if (tab && !visited.has(tab)) setVisited(new Set(visited).add(tab))
  useEffect(() => {
    if (tab) remember(`page.${tab}`, toPath(baseKey.split('/').filter(Boolean)))
  }, [tab, baseKey])
  const paneEls = useRef<Partial<Record<Tab, HTMLDivElement | null>>>({})
  // A full page (not a tab) scrolls the window and starts at the top.
  useLayoutEffect(() => {
    if (!tab) window.scrollTo(0, 0)
  }, [tab, baseKey])
  // The tab bar: another tab → that tab as you left it (Tú always on its own page); the tab you're on → its first
  // page, at the top.
  const onTab = useCallback(
    (to: Tab) => {
      const root = TAB_ROOTS[to]
      if (to !== tab) return go(...(to === 'you' ? root : tabRoutes[to]))
      if (baseKey === root.join('/')) {
        paneEls.current[to]?.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' })
        return
      }
      saveScroll(root.join('/'), 0)
      go(...root)
    },
    [tab, tabRoutes, baseKey],
  )
  // When the screen changes, its name and heading are announced (the item, else the page underneath).
  const screenKey = shownItem && !closing ? shownItem.join('/') : `${tab ?? ''}:${baseKey}`
  useEffect(() => {
    const el = shownItem && !closing ? layer : tab ? paneEls.current[tab] : document.querySelector<HTMLElement>('.page-full')
    announceScreen(el ?? null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screenKey, layer])

  // v0.55: once today is ready the opening stays a moment longer, over the page: the balcony glides up to its place
  // and the page comes with it. Then it's gone (`opened`) until the next new day.
  // v0.57: the page is built and painted under the opening first (`built`, `drawn`), so the glide has the phone to
  // itself: building it in the glide's first frame was a visible stop.
  const built = fetched && !renewing && !(loading && !today)
  const [drawn, setDrawn] = useState(false)
  useEffect(() => {
    if (!built) return setDrawn(false)
    let id = requestAnimationFrame(() => (id = requestAnimationFrame(() => setDrawn(true))))
    return () => cancelAnimationFrame(id)
  }, [built])
  const waiting = morningHold || splash || !built || !drawn
  // v0.56: back on Hoy after changing what shapes it, or on a new afternoon: the same balcony («Preparando lo de
  // hoy…») over the tabs, which stay alive under it, until today is made again. It takes this open's one moment.
  const [preparing, setPreparing] = useState(false)
  const [prepared, setPrepared] = useState(false)
  const onHoy = tab === 'feed' && !shownItem && !waiting
  if (onHoy && !preparing && feedChanged() && claimMoment('preparing')) {
    setPreparing(true)
    setPrepared(false)
  }
  useEffect(() => {
    if (onHoy) clearFeedChanged() // whether it had its scene or not
  })
  useEffect(() => {
    if (!preparing) return
    paneEls.current.feed?.scrollTo(0, 0)
    const id = setTimeout(() => setPrepared(true), reducedMotion() ? 700 : PREPARE_MIN_MS)
    return () => clearTimeout(id)
  }, [preparing])
  if (preparing && ((prepared && !loading) || !onHoy)) setPreparing(false)
  const held = waiting || preparing
  const [opened, setOpened] = useState(false)
  const [morningScene, setMorningScene] = useState(morning)
  if (held && opened) setOpened(false)
  if (!held && !opened && reducedMotion()) setOpened(true) // nothing glides: straight to the page
  if (held && morningScene !== morningHold) setMorningScene(morningHold)
  const leaving: Leaving = tab && !shownItem && (tab !== 'city' || pageKey(base) === 'city') && (tab !== 'you' || base.length === 1) ? 'glide' : 'fade'
  useEffect(() => {
    if (held || opened) return
    const id = setTimeout(() => setOpened(true), GLIDE_MS)
    return () => clearTimeout(id)
  }, [held, opened])

  // First load: show the calm splash, fetch today's feed, then route.
  useEffect(() => {
    const started = Date.now()
    const done = () => {
      setFetched(true)
      setTimeout(() => setSplash(false), Math.max(0, (morning ? MORNING_MIN_MS : SPLASH_MIN_MS) - (Date.now() - started)))
    }
    if (!settings.onboarded) {
      // The Feed and Ciudad open as they are; a link from home and Why have their own screens; anything else
      // (Tú, an article from yesterday…) opens on the Feed.
      const t = tabOf(route)
      if (route[0] !== 'join' && route[0] !== 'why' && t !== 'feed' && t !== 'city') goReplace()
      if (route[0] === 'join') {
        done()
        return
      }
      // A visitor starts in Barcelona (the sheet lets them pick another city, or none), set quietly.
      if (settings.city === undefined) updateSettings(cityPatch(settings, { city: DEFAULT_CITY }), { silent: true })
    }
    void refresh().then(done)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // If everything is already seen today, open on the "closed until tomorrow" screen.
  useEffect(() => {
    if (!fetched || !today || route.length) return
    if (loadClosedDay() === today.day || (today.items.length && today.items.every((i) => seen[i.id]))) go('done')
    // only once, when the app opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetched])

  // Back to the app: the same day just refreshes; a new day (the app was left open since yesterday) starts like a
  // fresh open — Buenos días in the morning, else the balcony preparing today (v0.56) — on today's Feed, at the top.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible' || !settings.onboarded) return
      const shown = loadToday()
      if (!shown || shown.day === dayKey(Date.now(), settings.openHour)) {
        void refresh()
        return
      }
      resetMoments()
      newVisit()
      const started = Date.now()
      if (morningDue()) {
        markMorningShown()
        claimMoment('morning')
        setRenewing(true)
        setMorningHold(true)
      } else markFeedChanged()
      if (fromLocation(window.location.pathname).length) go()
      setDayEpoch((n) => n + 1)
      void refresh().then(() => setTimeout(() => setRenewing(false), Math.max(0, MORNING_MIN_MS - (Date.now() - started))))
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refresh, settings.onboarded, settings.openHour, markFeedChanged])

  // One scene from the first moment to its last (the key keeps it), so nothing on it starts again as it leaves.
  const keepWords = tab === 'feed'
  const opening = opened && !held ? null : (held ? morningHold : morningScene)
    ? <Morning key="opening" ready={!splash && built} leaving={held ? undefined : leaving} keepWords={keepWords} onContinue={endMorning} />
    : <Opening key="opening" view={tab === 'city' && hasCityTab(settings.city) ? 'city' : 'sea'} leaving={held ? undefined : leaving} keepWords={keepWords} className={preparing ? 'preparing' : ''} />
  if (!built) return <>{opening}</>

  // v0.18: sub-pages (a Header with Back) come in 12 px from the right; tab pages only cross-fade their content.
  const isSub = ([name, arg]: string[]) => (name === 'you' && !!arg) || (name === 'city' && !!arg && arg !== 'finde') || ['filters', 'sources', 'add', 'about', 'how', 'changelog', 'join'].includes(name)
  return (
    <>
      {TABS.filter((t) => visited.has(t)).map((t) => {
        const r = tabRoutes[t]
        const active = t === tab
        return (
          <Pane key={`${dayEpoch}:${t}`} routeKey={r.join('/')} active={active} covered={active && (covered || held)} onElement={(el) => (paneEls.current[t] = el)}>
            <div key={pageKey(r)} className={`page${isSub(r) ? ' page-sub' : ''}`}>
              <Page routeKey={r.join('/')} feedCovered={t === 'feed' && active && covered} />
            </div>
          </Pane>
        )
      })}
      {!tab ? (
        <div key={`${dayEpoch}:${baseKey}`} className={`page page-full${isSub(base) ? ' page-sub' : ''}${covered || held ? ' page-covered' : ''}`} inert={covered || held} aria-hidden={covered || held || undefined}>
          <PaneHidden.Provider value={covered || held}>
            <Page routeKey={baseKey} feedCovered={covered} />
          </PaneHidden.Provider>
        </div>
      ) : null}
      {tab ? settings.onboarded ? <BottomNav active={tab} onTab={onTab} /> : <VisitorBar /> : null}
      <MakeYoursSheet />
      {shownItem ? (
        <div
          key={`${dayEpoch}:${shownItem.join('/')}`}
          ref={setLayer}
          className={`item-layer${closing ? ' closing' : ''}`}
          onAnimationEnd={(e) => {
            if (closing && e.target === e.currentTarget) setShownItem(null)
          }}
        >
          <ScrollRoot.Provider value={layer}>{shownItem[0] === 'video' ? <Video id={shownItem[1]} /> : <Article id={shownItem[1]} />}</ScrollRoot.Provider>
        </div>
      ) : null}
      {opening}
      <ToastHost />
    </>
  )
}

/** One page of the app. Memoised: a tab you're not on isn't redrawn when the route changes elsewhere. */
const Page = memo(function Page({ routeKey, feedCovered }: { routeKey: string; feedCovered: boolean }) {
  const r = routeKey ? routeKey.split('/') : []
  const [name, arg] = r
  switch (name) {
    case 'why':
      return <Why />
    case 'about':
      return <About />
    case 'suggested':
      return <Suggested />
    case 'done':
      return <Done />
    // v0.29: the home-screen shortcut "El cielo de esta noche" opens the Feed with tonight's sky.
    case 'sky':
      return <Feed openSky covered={feedCovered} />
    case 'you':
      return arg === 'feed' ? <YouFeed /> : arg === 'city' ? <YouCity /> : arg === 'sky' ? <YouSky /> : <You />
    case 'join':
      return <Join kind={arg} code={r[2]} />
    case 'filters':
      return <Filters />
    case 'sources':
      return <Sources />
    case 'add':
      return <AddSource />
    case 'city':
      return <City view={arg} arg={r[2]} />
    case 'changelog':
      return <Changelog />
    case 'how':
      return <HowItWorks />
    default:
      return <Feed covered={feedCovered} />
  }
})

const TABS: Tab[] = ['feed', 'city', 'you']
const TAB_ROOTS: Record<Tab, string[]> = { feed: [], city: ['city'], you: ['you'] }
/** The page a tab was on earlier today (Ciudad: Cine, a film…), as a route. */
const initialPage = (t: Tab) => {
  const p = lastPage(t)
  return p ? fromLocation(p) : null
}
/** v0.54: Ciudad's week and its sections (Cine, Escena…) are one screen: the balcony and its words stay, the rest changes. */
const pageKey = (r: string[]) => (r[0] === 'city' && (!r[1] || (!r[2] && sectionOf(r[1])?.tab)) ? 'city' : r.join('/'))
const isItem = (r: string[]) => r[0] === 'article' || r[0] === 'video'

/**
 * When the screen changes: name the browser tab after it and move focus to its heading,
 * so screen readers say where you are. (Not on the very first screen: it keeps the page's own title and the normal start.)
 */
let firstScreen = true
function announceScreen(el: HTMLElement | null) {
  if (!el) return
  const heading = el.querySelector('h1')
  const name = heading?.textContent?.trim()
  // v0.38.1: the first screen keeps the landing page's own title (what Google shows); later screens name the tab.
  if (firstScreen) {
    firstScreen = false
    return
  }
  document.title = name && name !== 'Balcó' ? `${name} · Balcó` : 'Balcó'
  if (heading instanceof HTMLElement) {
    heading.setAttribute('tabindex', '-1')
    heading.focus({ preventScroll: true })
  }
}
