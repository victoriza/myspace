import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { laterItem } from './lib/later'
import i18n from './i18n'
import { buildDailyFeed, dayKey } from './lib/feed'
import { keepFirstSeen } from './lib/parse'
import { fetchSource } from './lib/fetchers'
import { cityById, setSkyPlace } from './lib/sun'
import { applyDayPart } from './lib/daytime'
import { getWeather, loadWeather, usable, type Weather } from './lib/weather'
import { allSources, anySource, inNewsLangs, sourceMeta } from './lib/sources'
import { librarySlice, storyOfDay } from './lib/library'
import { readTeasers } from './lib/teasers'
import { familyKey } from './lib/familyKey'
import { libraryItems } from './lib/libraryStore'
import {
  clearAll,
  dropOldPlansCard,
  clearToday,
  defaultSettings,
  loadCache,
  loadSeen,
  loadSettings,
  loadToday,
  saveCache,
  rememberLong,
  saveSeen,
  saveSettings,
  saveToday,
  type TodayFeed,
} from './lib/storage'
import type { FeedItem, Settings, Source } from './lib/types'

const CACHE_FRESH_MS = 30 * 60 * 1000
/** Settings that change what's in the feed. */
const FEED_KEYS: (keyof Settings)[] = ['types', 'topicsOff', 'enabledSources', 'customSources', 'minutesPerDay', 'strictness', 'hidePolitics', 'skipShorts', 'blockWords', 'homeCity', 'newsLangs']

/** The sky follows the city's real sun when Tu ciudad → "Tu cielo de verdad" is on. */
function applySky(s: Settings) {
  setSkyPlace(s.city && s.citySky !== false ? cityById(s.city) ?? null : null)
}

interface AppState {
  settings: Settings
  seen: Record<string, number>
  today: TodayFeed | null
  loading: boolean
  failedSources: string[]
  sources: Source[]
  /** `silent`: not a choice made in Personalizar (e.g. removing a source from an article), so no "preparing" scene. */
  updateSettings: (patch: Partial<Settings>, opts?: { silent?: boolean }) => void
  /** Something that shapes the feed changed since the feed was last on screen (→ the calm "preparing your feed" scene). */
  feedChanged: () => boolean
  clearFeedChanged: () => void
  markFeedChanged: () => void
  markSeen: (id: string) => void
  /** force: build today again (settings changed). topUp (the Feed's pull): keep today's list, only fill its unused time. */
  refresh: (opts?: { force?: boolean; topUp?: boolean }) => Promise<void>
  itemById: (id: string) => FeedItem | undefined
  /** Turns a source off and drops its other items from today's feed. Returns an undo function. */
  removeSource: (sourceId: string, keepItemId?: string) => () => void
  /** Lets one filtered-out item into today's feed. */
  showFiltered: (itemId: string) => void
  resetAll: () => void
  /** The city's weather for the sky (v0.16), or null: no city, switched off, or no answer (then the sky is clear). */
  weather: Weather | null
}

const Ctx = createContext<AppState | null>(null)

export function useApp(): AppState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp outside provider')
  return v
}

/** Start of the current feed day (ms). */
function dayStart(now: number, openHour: number): number {
  const d = new Date(now - openHour * 3600_000)
  d.setHours(openHour, 0, 0, 0)
  return d.getTime()
}

export function AppProvider({ children }: { children: ReactNode }) {
  useEffect(() => dropOldPlansCard(), [])
  const [settings, setSettings] = useState<Settings>(() => {
    const s = loadSettings()
    applySky(s)
    return s
  })
  const weatherCity = settings.city && settings.cityWeather !== false ? settings.city : undefined
  // What's saved is shown at once (no jump); a new answer, if any, fades in when it arrives.
  const [weather, setWeather] = useState<Weather | null>(() => usable(loadWeather(), weatherCity))
  useEffect(() => {
    if (!weatherCity) {
      setWeather(null)
      return
    }
    let alive = true
    const update = () => void getWeather(cityById(weatherCity)).then((w) => alive && setWeather(w))
    update()
    const id = setInterval(update, 15 * 60 * 1000)
    const onVisible = () => document.visibilityState === 'visible' && update()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      alive = false
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [weatherCity])
  const [seen, setSeen] = useState<Record<string, number>>(() => loadSeen())
  const [today, setToday] = useState<TodayFeed | null>(() => loadToday())
  const [loading, setLoading] = useState(false)
  const [failedSources, setFailed] = useState<string[]>([])
  const running = useRef<Promise<void> | null>(null)
  // Refs mirror the latest values for async work (refresh); they're only written outside render.
  const settingsRef = useRef(settings)
  const seenRef = useRef(seen)

  const sources = useMemo(() => allSources(settings.customSources), [settings.customSources])

  useEffect(() => {
    void i18n.changeLanguage(settings.lang)
    document.documentElement.lang = settings.lang
  }, [settings.lang])

  const changedRef = useRef(false)
  const feedChanged = useCallback(() => changedRef.current, [])
  const clearFeedChanged = useCallback(() => {
    changedRef.current = false
  }, [])
  /** v0.26: a new day after coming back: the balcony «Preparando lo de hoy…» shows while today's feed builds. */
  const markFeedChanged = useCallback(() => {
    changedRef.current = true
  }, [])

  const updateSettings = useCallback((patch: Partial<Settings>, opts: { silent?: boolean } = {}) => {
    const prev = settingsRef.current
    if (prev.onboarded && !opts.silent && FEED_KEYS.some((k) => k in patch && JSON.stringify(patch[k]) !== JSON.stringify(prev[k]))) changedRef.current = true
    const next = { ...settingsRef.current, ...patch }
    settingsRef.current = next
    saveSettings(next)
    setSettings(next)
    if ('city' in patch || 'citySky' in patch || 'appearance' in patch) {
      applySky(next)
      applyDayPart()
    }
  }, [])

  const markSeen = useCallback((id: string) => {
    if (seenRef.current[id]) return
    const next = { ...seenRef.current, [id]: Date.now() }
    seenRef.current = next
    saveSeen(next)
    setSeen(next)
    // v0.64.1: a library article is remembered for a year (it may stay in the library that long).
    const saved = loadToday()
    if (saved?.items.find((i) => i.id === id)?.library || saved?.story?.id === id || laterItem(id)?.library) rememberLong(id)
  }, [])

  const refresh = useCallback(async (opts: { force?: boolean; topUp?: boolean } = {}) => {
    if (running.current) return running.current
    const job = (async () => {
      const s = settingsRef.current
      const now = Date.now()
      const day = dayKey(now, s.openHour)
      const current = loadToday()
      const keep = opts.topUp && current && current.day === day ? current.items : undefined
      if (!opts.force && !keep && current && current.day === day) {
        setToday(current)
        return
      }
      setLoading(true)
      const cache = loadCache()
      // Sources in a news language that's off aren't fetched (v0.48); they come back when it's on again.
      // The library is only for phones with the family key (v0.60.1).
      const enabled = allSources(s.customSources).filter((src) => s.enabledSources.includes(src.id) && inNewsLangs(src, s) && (src.kind !== 'library' || !!familyKey()))
      const failed: string[] = []
      // Offline: build the day from what's saved instead of reporting every source as failed.
      const offline = typeof navigator !== 'undefined' && navigator.onLine === false
      const results = await Promise.all(
        enabled.map(async (src) => {
          // v0.60: the library keeps its own copy on the phone; a library that can't be read is just a source that failed.
          if (src.kind === 'library') {
            try {
              const { items, fetched } = await libraryItems(now, offline)
              if (fetched) cache[src.id] = { at: now, items: [...items].sort((a, b) => b.date - a.date).slice(0, 15), okAt: now }
              const known = new Set(s.enabledSources)
              // An article from a source you switched off stays out; blocked sources only live here.
              // v0.64: only today's slice of the library (a quarter, turning by the date); stories all, for the day's pick.
              return librarySlice(items, day).filter((i) => !sourceMeta(i.sourceId) || known.has(i.sourceId))
            } catch {
              if (!offline) cache[src.id] = { at: now, items: [], error: true, okAt: cache[src.id]?.okAt }
              return []
            }
          }
          const cached = cache[src.id]
          if (cached && (offline || (!cached.error && now - cached.at < CACHE_FRESH_MS))) return cached.items
          if (offline) return []
          try {
            const items = keepFirstSeen(await fetchSource(src, s.lang), cached?.items)
            cache[src.id] = { at: now, items, okAt: now }
            return items
          } catch {
            // YouTube's feeds fail now and then: keep showing the last good list and only report sources with nothing to show.
            if (!cached?.items.length) failed.push(src.name)
            cache[src.id] = { at: now, items: cached?.items || [], error: true, okAt: cached?.okAt ?? (cached && !cached.error ? cached.at : undefined) }
            return cached?.items || []
          }
        }),
      )
      saveCache(cache)
      // Items already seen *today* stay in today's feed (under "Seen earlier").
      const start = dayStart(now, s.openHour)
      const seenBefore = Object.fromEntries(Object.entries(seenRef.current).filter(([, t]) => t < start))
      // The library goes last, so a story that's also new from its own source counts as new.
      // v0.63: teasers and link-only stories get their article's own text when its page can be read.
      const flat = await readTeasers(results.flat(), { seen: seenBefore, now, offline })
      const all = flat.filter((i) => !i.story).sort((a, b) => Number(!!a.library) - Number(!!b.library))
      const { items, filtered } = buildDailyFeed(all, s, seenBefore, now, keep)
      // v0.61: one story a day, in a language the person reads; the same one all day.
      const stories = flat.filter((i) => i.story && s.types.news && inNewsLangs(anySource(i.sourceId), s))
      const story = (keep && current?.story) || storyOfDay(stories, day, seenBefore)
      const next = { day, items, filtered, story }
      saveToday(next)
      setToday(next)
      setFailed(failed)
      setLoading(false)
    })()
    running.current = job
    try {
      await job
    } finally {
      running.current = null
      setLoading(false)
    }
  }, [])

  // v0.59: a story saved «para más tarde» opens after its day too.
  const itemById = useCallback((id: string) => today?.items.find((i) => i.id === id) ?? (today?.story?.id === id ? today.story : undefined) ?? laterItem(id), [today])

  const removeSource = useCallback((sourceId: string, keepItemId?: string) => {
    const prevEnabled = settingsRef.current.enabledSources
    const prevToday = loadToday()
    updateSettings({ enabledSources: prevEnabled.filter((id) => id !== sourceId) }, { silent: true })
    if (prevToday) {
      const next = { ...prevToday, items: prevToday.items.filter((i) => i.sourceId !== sourceId || i.id === keepItemId) }
      saveToday(next)
      setToday(next)
    }
    return () => {
      updateSettings({ enabledSources: [...new Set([...settingsRef.current.enabledSources, sourceId])] }, { silent: true })
      if (prevToday) {
        saveToday(prevToday)
        setToday(prevToday)
      }
    }
  }, [updateSettings])

  const showFiltered = useCallback((itemId: string) => {
    const current = loadToday()
    const hit = current?.filtered?.find((h) => h.item.id === itemId)
    if (!current || !hit) return
    const next = { ...current, items: [...current.items, hit.item], filtered: current.filtered!.filter((h) => h.item.id !== itemId) }
    saveToday(next)
    setToday(next)
  }, [])

  const resetAll = useCallback(() => {
    clearAll()
    clearToday()
    changedRef.current = false
    const d = defaultSettings()
    settingsRef.current = d
    seenRef.current = {}
    setSettings(d)
    setSeen({})
    setToday(null)
    applySky(d)
    applyDayPart()
  }, [])

  const value = useMemo<AppState>(
    () => ({ settings, seen, today, loading, failedSources, sources, updateSettings, feedChanged, clearFeedChanged, markFeedChanged, markSeen, refresh, itemById, removeSource, showFiltered, resetAll, weather }),
    [settings, seen, today, loading, failedSources, sources, updateSettings, feedChanged, clearFeedChanged, markFeedChanged, markSeen, refresh, itemById, removeSource, showFiltered, resetAll, weather],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
