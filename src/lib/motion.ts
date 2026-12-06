/**
 * v0.18 — small motion helpers. Three speeds (tap 160 ms · interface 420 ms · sky 2.6 s), one soft curve,
 * everything plays once, and "reduce motion" turns all of it off.
 */
export const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

type VTDocument = Document & { startViewTransition?: (cb: () => Promise<void> | void) => { finished: Promise<void> } }

/**
 * Opens a page with the browser's View Transitions when it has them: the element given (a card's picture
 * or title) turns into the element on the new page named `sf-hero`. Without them, or with reduce motion,
 * it just navigates (the page's own soft fade stays).
 */
export function navigateWithTransition(update: () => void, from?: HTMLElement | null) {
  const d = document as VTDocument
  if (!d.startViewTransition || reducedMotion()) {
    update()
    return
  }
  if (from) from.style.setProperty('view-transition-name', 'sf-hero')
  const vt = d.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        let done = false
        const finish = () => {
          if (done) return
          done = true
          resolve()
        }
        // The hash changes, React draws the new page; two frames later it's on screen.
        window.addEventListener('hashchange', () => requestAnimationFrame(() => requestAnimationFrame(finish)), { once: true })
        update()
        setTimeout(finish, 350)
      }),
  )
  vt.finished.finally(() => from?.style.removeProperty('view-transition-name')).catch(() => {})
}

/* ------------------------------------------------------------------ the card you just read */

let justOpened: string | null = null

/** Remembered when a card is opened, so the feed can soften that card when you come back. */
export const markOpened = (id: string) => {
  justOpened = id
}

/** The card opened just before coming back to the feed (once). */
export function takeJustOpened(): string | null {
  const id = justOpened
  justOpened = null
  return id
}

/* ------------------------------------------------------------------ the active tab's sun dot */

let lastTab: number | null = null

/** Where the sun dot was last (so it can travel to the new tab), then remembers the new one. */
export function tabFrom(current: number): number | null {
  const from = lastTab
  lastTab = current
  return from === current ? null : from
}
