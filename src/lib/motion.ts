/**
 * v0.18 — small motion helpers. Three speeds (tap 160 ms · interface 420 ms · sky 2.6 s), one soft curve,
 * everything plays once, and "reduce motion" turns all of it off.
 */
export const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

type VTDocument = Document & { startViewTransition?: (cb: () => Promise<void> | void) => { finished: Promise<void> } }



/* ------------------------------------------------------------------ v0.23: screens settle in, once per visit */

const settled = new Set<string>()

/** True the first time a screen is shown in this visit (the app being opened); later visits to it show it at once. */
export function firstInVisit(screen: string): boolean {
  if (settled.has(screen)) return false
  settled.add(screen)
  return true
}
/** v0.26: a new day after coming back counts as a new visit (screens settle in again). */
export const newVisit = () => settled.clear()

/**
 * v0.23: a chip that opens a page grows into that page's title (View Transitions, where the browser has them).
 * The chip gets `sf-title`, the new page's h1 `.vt-title`.
 */
export function navigateToTitle(href: string, chip: HTMLElement | null) {
  const d = document as VTDocument
  if (!d.startViewTransition || reducedMotion() || !chip) {
    window.location.hash = href.replace(/^#/, '')
    return
  }
  chip.style.setProperty('view-transition-name', 'sf-title')
  const vt = d.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        let done = false
        const finish = () => {
          if (done) return
          done = true
          resolve()
        }
        window.addEventListener('hashchange', () => requestAnimationFrame(() => requestAnimationFrame(finish)), { once: true })
        window.location.hash = href.replace(/^#/, '')
        setTimeout(finish, 350)
      }),
  )
  vt.finished.finally(() => chip.style.removeProperty('view-transition-name')).catch(() => {})
}

/**
 * v0.28.5 — while you scroll, the sky's endless slow animations (drifting clouds, twinkling stars, the sun's glow,
 * the waves) hold still, so the phone spends every frame on the page moving under your finger. They move a few
 * pixels a minute, so the pause can't be seen. `html.is-scrolling` is on from the first scroll event until 200 ms
 * after the last one.
 */
export function holdSkyWhileScrolling() {
  if (typeof window === 'undefined') return
  const root = document.documentElement
  let timer: ReturnType<typeof setTimeout> | undefined
  // Capture: also the scrolls inside an item's layer (v0.32), which don't reach the window.
  document.addEventListener(
    'scroll',
    () => {
      if (!timer) root.classList.add('is-scrolling')
      else clearTimeout(timer)
      timer = setTimeout(() => {
        root.classList.remove('is-scrolling')
        timer = undefined
      }, 200)
    },
    { passive: true, capture: true },
  )
}
