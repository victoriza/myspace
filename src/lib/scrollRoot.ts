import { createContext, useContext } from 'react'

/**
 * v0.32 — the element a screen scrolls in. Screens on the page scroll the window (null); an item opens as a layer
 * over the page it came from and scrolls inside that layer, so the page underneath keeps its place.
 */
export const ScrollRoot = createContext<HTMLElement | null>(null)
export const useScrollRoot = () => useContext(ScrollRoot)

/** v0.33: true while this page isn't what you see (its tab is in the background, or an item is open over it). */
export const PaneHidden = createContext(false)
export const usePaneHidden = () => useContext(PaneHidden)

/** The scrolling element and what to listen to for its scroll events. */
export function scroller(root: HTMLElement | null): { el: HTMLElement; target: HTMLElement | Window } {
  return root ? { el: root, target: root } : { el: document.documentElement, target: window }
}
