import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { savedScroll, saveScroll } from '../lib/remember'
import { PaneHidden, ScrollRoot } from '../lib/scrollRoot'

/**
 * v0.33 — one tab (Feed, Ciudad, Tú) as a standard tab pane: it stays alive while you're in another tab and scrolls
 * on its own, so switching tabs shows it exactly as you left it. Within the tab, each page keeps its own place
 * (`routeKey`), for the day; a page whose content is still arriving gets its place back as soon as it's tall enough.
 */
export function Pane({ routeKey, active, covered, onElement, children }: { routeKey: string; active: boolean; covered: boolean; onElement?: (el: HTMLDivElement | null) => void; children: ReactNode }) {
  const [el, setEl] = useState<HTMLDivElement | null>(null)
  const shown = useRef(routeKey)

  // A page change within the tab: the page you leave keeps its place; the page you reach gets its own back.
  useLayoutEffect(() => {
    if (!el) return
    if (shown.current !== routeKey) {
      saveScroll(shown.current, el.scrollTop)
      shown.current = routeKey
    }
    return restore(el, savedScroll(routeKey))
  }, [el, routeKey])

  // The app going to the background: remember the place (the same day it opens here again).
  useEffect(() => {
    if (!el) return
    const onHide = () => {
      if (document.visibilityState === 'hidden') saveScroll(shown.current, el.scrollTop)
    }
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [el])

  return (
    <div
      ref={(n) => {
        setEl(n)
        onElement?.(n)
      }}
      className={`pane${active ? '' : ' pane-away'}${covered ? ' pane-covered' : ''}`}
      inert={!active || covered}
      aria-hidden={!active || covered || undefined}
    >
      <ScrollRoot.Provider value={el}>
        <PaneHidden.Provider value={!active || covered}>{children}</PaneHidden.Provider>
      </ScrollRoot.Provider>
    </div>
  )
}

/** Scroll to `y`; if the page isn't tall enough yet, try again as it grows (up to 3 s, or until you scroll). */
function restore(el: HTMLElement, y: number): (() => void) | undefined {
  el.scrollTop = y
  if (y <= 0 || el.scrollTop >= y - 2) return
  const stop = () => {
    ro.disconnect()
    clearTimeout(timer)
    el.removeEventListener('wheel', stop)
    el.removeEventListener('touchstart', stop)
  }
  const ro = new ResizeObserver(() => {
    el.scrollTop = y
    if (el.scrollTop >= y - 2) stop()
  })
  if (el.firstElementChild) ro.observe(el.firstElementChild)
  const timer = setTimeout(stop, 3000)
  el.addEventListener('wheel', stop, { passive: true })
  el.addEventListener('touchstart', stop, { passive: true })
  return stop
}
