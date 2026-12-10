import { useCallback, useEffect, useState } from 'react'
import { go, useRoute } from './router'
import { loadClosedDay, loadToday } from './lib/storage'
import { dayKey } from './lib/feed'
import { About } from './screens/About'
import { AddSource } from './screens/AddSource'
import { Changelog } from './screens/Changelog'
import { City } from './screens/City'
import { Rules } from './screens/Rules'
import { Article } from './screens/Article'
import { Done } from './screens/Done'
import { Feed } from './screens/Feed'
import { Filters } from './screens/Filters'
import { Loading } from './screens/Loading'
import { markMorningShown, Morning, morningDue } from './screens/Morning'
import { trackDayPart } from './lib/daytime'
import { newVisit } from './lib/motion'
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
/** Long enough for the sun to clear the waves; a tap skips it. */
const MORNING_MIN_MS = 4400

export default function App() {
  const route = useRoute()
  const { settings, refresh, loading, today, seen, markFeedChanged } = useApp()
  useEffect(() => trackDayPart(), [])
  const [splash, setSplash] = useState(true)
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

  // First load: show the calm splash, fetch today's feed, then route.
  useEffect(() => {
    const started = Date.now()
    const done = () => setTimeout(() => setSplash(false), Math.max(0, (morning ? MORNING_MIN_MS : SPLASH_MIN_MS) - (Date.now() - started)))
    if (!settings.onboarded) {
      // A link from someone at home opens on its own screen, even before the first run.
      if (route[0] !== 'join') go('why')
      done()
      return
    }
    void refresh().then(done)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // If everything is already seen today, open on the "closed until tomorrow" screen.
  useEffect(() => {
    if (splash || !today || route.length) return
    if (loadClosedDay() === today.day || (today.items.length && today.items.every((i) => seen[i.id]))) go('done')
    // only right after the splash
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [splash])

  // Back to the app: the same day just refreshes; a new day (the app was left open since yesterday) starts like a
  // fresh open — Buenos días in the morning, else the Feed's "preparing" scene — on today's Feed, at the top.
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
      if (window.location.hash !== '#/' && window.location.hash !== '') go()
      setDayEpoch((n) => n + 1)
      void refresh().then(() => setTimeout(() => setRenewing(false), Math.max(0, MORNING_MIN_MS - (Date.now() - started))))
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refresh, settings.onboarded, settings.openHour, markFeedChanged])

  if (morningHold) return <Morning ready={!splash && !renewing && !(loading && !today)} onContinue={endMorning} />
  if (splash || (loading && !today)) return <Loading />

  const [page, arg] = route
  const content = (() => {
  switch (page) {
    case 'why':
      return <Why />
    case 'about':
      return <About />
    case 'suggested':
      return <Suggested />
    case 'article':
      return <Article id={arg} />
    case 'video':
      return <Video id={arg} />
    case 'done':
      return <Done />
    // v0.29: the home-screen shortcut "El cielo de esta noche" opens the Feed with tonight's sky.
    case 'sky':
      return <Feed openSky />
    case 'you':
      return arg === 'feed' ? <YouFeed /> : arg === 'city' ? <YouCity /> : arg === 'sky' ? <YouSky /> : <You />
    // Before v0.17: Personalizar and Más (old links and bookmarks keep working).
    case 'customize':
      return <YouFeed />
    case 'more':
      return <You />
    case 'join':
      return <Join kind={arg} code={route[2]} />
    case 'filters':
      return <Filters />
    case 'sources':
      return <Sources />
    case 'add':
      return <AddSource />
    case 'city':
      return <City view={arg} arg={route[2]} />
    case 'changelog':
      return <Changelog />
    case 'rules':
      return <Rules />
    default:
      return settings.onboarded ? <Feed /> : <Why />
  }
  })()
  // Soft page change: opening an item cross-fades with a small slide; other screens just fade.
  // (No transform on screens with the fixed bottom bar, so it doesn't jump.)
  const slide = page === 'article' || page === 'video'
  // v0.18: sub-pages (a Header with Back) come in 12 px from the right; tabs only cross-fade their content.
  const sub = !slide && ((page === 'you' && !!arg) || (page === 'city' && !!arg && arg !== 'finde') || ['filters', 'sources', 'add', 'about', 'rules', 'changelog', 'join'].includes(page))
  return (
    <>
      <div key={`${dayEpoch}:${route.join('/') || 'feed'}`} ref={announceScreen} className={`page${slide ? ' page-slide' : ''}${sub ? ' page-sub' : ''}`}>
        {content}
      </div>
      <ToastHost />
    </>
  )
}

/**
 * When the screen changes: name the browser tab after it and move focus to its heading,
 * so screen readers say where you are. (Not on the very first screen, to keep the normal start.)
 */
let firstScreen = true
function announceScreen(el: HTMLDivElement | null) {
  if (!el) return
  const heading = el.querySelector('h1')
  const name = heading?.textContent?.trim()
  document.title = name && name !== 'Space Feed' ? `${name} · Space Feed` : 'Space Feed'
  if (firstScreen) {
    firstScreen = false
    return
  }
  if (heading instanceof HTMLElement) {
    heading.setAttribute('tabindex', '-1')
    heading.focus({ preventScroll: true })
  }
}
