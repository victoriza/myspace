import { scroller, useScrollRoot } from './scrollRoot'
import { useEffect, useRef, useState, type CSSProperties } from 'react'

/**
 * v0.24 — pull to refresh as the tide. At the top of the Feed, pulling down moves the content a little (with
 * resistance) and the sea's waves rise to meet it; past `THRESHOLD` the release refreshes the feed and the sea
 * settles slowly (1.2 s) while it prepares. Touch only; nothing happens with "reduce motion" except the refresh.
 *
 * The browser's own pull-to-reload is turned off on the Feed (`overscroll-behavior-y: contain` on <html> while
 * it's shown), so only one thing happens.
 */
const THRESHOLD = 72
const MAX = 120

export function useTidePull(onRefresh: () => Promise<void> | void, enabled = true) {
  const scrollRoot = useScrollRoot()
  const [pull, setPull] = useState(0)
  const [state, setState] = useState<'idle' | 'pulling' | 'settling'>('idle')
  const start = useRef<{ y: number; x: number } | null>(null)
  const pullRef = useRef(0)
  const cb = useRef(onRefresh)
  useEffect(() => {
    cb.current = onRefresh
  }, [onRefresh])

  useEffect(() => {
    if (!enabled) return
    const root = document.documentElement
    root.classList.add('tide-page')
    // v0.33: the Feed scrolls inside its tab.
    const top = () => scroller(scrollRoot).el.scrollTop
    const down = (e: TouchEvent) => {
      if (top() > 0 || e.touches.length !== 1) return
      // Not from inside a dialog or a horizontally scrolling row.
      if ((e.target as HTMLElement)?.closest?.('dialog, .chips, .live-filters')) return
      start.current = { y: e.touches[0].clientY, x: e.touches[0].clientX }
    }
    const move = (e: TouchEvent) => {
      if (!start.current) return
      const dy = e.touches[0].clientY - start.current.y
      const dx = Math.abs(e.touches[0].clientX - start.current.x)
      if (dy <= 0 || dx > dy || top() > 0) {
        if (pullRef.current) {
          pullRef.current = 0
          setPull(0)
          setState('idle')
        }
        if (dy < 0 || dx > dy) start.current = null
        return
      }
      // Resistance: the further you pull, the slower it follows.
      const p = Math.min(MAX, dy * 0.45)
      pullRef.current = p
      setPull(p)
      setState('pulling')
    }
    const up = () => {
      if (!start.current) return
      start.current = null
      const p = pullRef.current
      pullRef.current = 0
      setPull(0)
      if (p >= THRESHOLD) {
        setState('settling')
        void Promise.resolve(cb.current()).finally(() => setTimeout(() => setState('idle'), 1200))
      } else setState(p ? 'settling' : 'idle')
      if (p && p < THRESHOLD) setTimeout(() => setState('idle'), 700)
    }
    window.addEventListener('touchstart', down, { passive: true })
    window.addEventListener('touchmove', move, { passive: true })
    window.addEventListener('touchend', up)
    window.addEventListener('touchcancel', up)
    return () => {
      root.classList.remove('tide-page')
      window.removeEventListener('touchstart', down)
      window.removeEventListener('touchmove', move)
      window.removeEventListener('touchend', up)
      window.removeEventListener('touchcancel', up)
    }
  }, [enabled, scrollRoot])

  const ready = pull >= THRESHOLD
  return {
    pull,
    ready,
    className: state === 'idle' ? '' : ` tide-${state}${ready ? ' tide-ready' : ''}`,
    style: { '--tide': `${pull}px`, '--tide-k': String(Math.min(1, pull / THRESHOLD)) } as CSSProperties,
  }
}
