import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import i18n from './i18n'
import { buildDailyFeed, dayKey } from './lib/feed'
import { fetchSource } from './lib/fetchers'
import { fetchPlans, halfWeekKey, PLANS_MINUTES, type PlansCard } from './lib/plans'
import { cityById, setSkyPlace } from './lib/sun'
import { applyDayPart } from './lib/daytime'
import { allSources } from './lib/sources'
import {
  clearAll,
  clearToday,
  defaultSettings,
  loadCache,
  loadSeen,
  loadSettings,
  loadPlans,
  loadToday,
  saveCache,
  savePlans,
  saveSeen,
  saveSettings,
  saveToday,
  type TodayFeed,
} from './lib/storage'
import type { FeedItem, Settings, Source } from './lib/types'

const CACHE_FRESH_MS = 30 * 60 * 1000
/** Settings that change what's in the feed. */
const FEED_KEYS: (keyof Settings)[] = ['types', 'topicsOff', 'enabledSources', 'customSources', 'minutesPerDay', 'strictness', 'hidePolitics', 'skipShorts', 'blockWords', 'city', 'cityPlans']

/** The sky follows the city's real sun when Tu ciudad → "Tu cielo de verdad" is on. */
function applySky(s: Settings) {
  setSkyPlace(s.city && s.citySky !== false ? cityById(s.city) ?? null : null)
}

/** Fetches and saves the half-week's plans card; null when there's none or it can't be fetched (then there's simply no card). */
async function plansFor(s: Settings): Promise<PlansCard | null> {
  if (!s.city) return null
  try {
    const card = await fetchPlans(s.city, s.lang)
    if (card) savePlans(card)
    return card
  } catch {
    return null
  }
}

/** This half-week's plans card, if the person's city has one and it's switched on. */
function currentPlans(s: Settings, now = new Date()): PlansCard | null {
  if (!s.city || s.cityPlans === false) return null
  const p = loadPlans()
  return p && p.city === s.city && p.key === halfWeekKey(now) ? p : null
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
  markSeen: (id: string) => void
  refresh: (opts?: { force?: boolean }) => Promise<void>
  itemById: (id: string) => FeedItem | undefined
  /** Turns a source off and drops its other items from today's feed. Returns an undo function. */
  removeSource: (sourceId: string, keepItemId?: string) => () => void
  /** Lets one filtered-out item into today's feed. */
  showFiltered: (itemId: string) => void
  resetAll: () => void
  /** "Esta semana en <city>" (Tu ciudad), or null. */
  plans: PlansCard | null
  markPlansSeen: () => void
}

/** Settings as saved (for initial state that's computed before the settings state exists). */
const settings0 = () => loadSettings()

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
  const [settings, setSettings] = useState<Settings>(() => {
    const s = loadSettings()
    applySky(s)
    return s
  })
  const [plans, setPlans] = useState<PlansCard | null>(() => currentPlans(settings0()))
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

  const updateSettings = useCallback((patch: Partial<Settings>, opts: { silent?: boolean } = {}) => {
    const prev = settingsRef.current
    if (prev.onboarded && !opts.silent && FEED_KEYS.some((k) => k in patch && JSON.stringify(patch[k]) !== JSON.stringify(prev[k]))) changedRef.current = true
    const next = { ...settingsRef.current, ...patch }
    settingsRef.current = next
    saveSettings(next)
    setSettings(next)
    if ('city' in patch || 'citySky' in patch) {
      applySky(next)
      applyDayPart()
    }
    if ('city' in patch || 'cityPlans' in patch) setPlans(currentPlans(next))
  }, [])

  const markPlansSeen = useCallback(() => {
    const p = loadPlans()
    if (!p || p.seen) return
    const next = { ...p, seen: true }
    savePlans(next)
    setPlans((cur) => (cur && cur.key === next.key ? next : cur))
  }, [])

  const markSeen = useCallback((id: string) => {
    if (seenRef.current[id]) return
    const next = { ...seenRef.current, [id]: Date.now() }
    seenRef.current = next
    saveSeen(next)
    setSeen(next)
  }, [])

  const refresh = useCallback(async (opts: { force?: boolean } = {}) => {
    if (running.current) return running.current
    const job = (async () => {
      const s = settingsRef.current
      const now = Date.now()
      const day = dayKey(now, s.openHour)
      const current = loadToday()
      if (!opts.force && current && current.day === day) {
        setToday(current)
        // The day is built already; still make sure the half-week's plans card is here (it renews on Mon/Thu).
        if (!currentPlans(s) && s.city && s.cityPlans !== false && navigator.onLine !== false) setPlans(await plansFor(s))
        return
      }
      setLoading(true)
      const cache = loadCache()
      const enabled = allSources(s.customSources).filter((src) => s.enabledSources.includes(src.id))
      const failed: string[] = []
      // Offline: build the day from what's saved instead of reporting every source as failed.
      const offline = typeof navigator !== 'undefined' && navigator.onLine === false
      const results = await Promise.all(
        enabled.map(async (src) => {
          const cached = cache[src.id]
          if (cached && (offline || (!cached.error && now - cached.at < CACHE_FRESH_MS))) return cached.items
          if (offline) return []
          try {
            const items = await fetchSource(src, s.lang)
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
      // Tu ciudad → "Qué hacer esta semana": renewed on Mondays and Thursdays. If it can't be fetched, there's simply no card.
      const card = currentPlans(s) ?? (s.city && s.cityPlans !== false && !offline ? await plansFor(s) : null)
      setPlans(card)
      // Items already seen *today* stay in today's feed (under "Seen earlier").
      const start = dayStart(now, s.openHour)
      const seenBefore = Object.fromEntries(Object.entries(seenRef.current).filter(([, t]) => t < start))
      const { items, filtered } = buildDailyFeed(results.flat(), s, seenBefore, now, card && !card.seen ? PLANS_MINUTES : 0)
      const next = { day, items, filtered }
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

  const itemById = useCallback((id: string) => today?.items.find((i) => i.id === id), [today])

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
    setPlans(null)
    applySky(d)
    applyDayPart()
  }, [])

  const value = useMemo<AppState>(
    () => ({ settings, seen, today, loading, failedSources, sources, updateSettings, feedChanged, clearFeedChanged, markSeen, refresh, itemById, removeSource, showFiltered, resetAll, plans, markPlansSeen }),
    [settings, seen, today, loading, failedSources, sources, updateSettings, feedChanged, clearFeedChanged, markSeen, refresh, itemById, removeSource, showFiltered, resetAll, plans, markPlansSeen],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
