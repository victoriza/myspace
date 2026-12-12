import { useEffect, useState } from 'react'
import { fromLocation, toPath } from './lib/paths'
import type { FeedItem } from './lib/types'

/**
 * v0.40 — the router uses normal addresses (the History API): '/escena/' → ['city', 'escena'], '/leer/abc' →
 * ['article', 'abc']. Links inside the app are plain <a href="/…"> and are followed without reloading the page
 * (one click listener, as standard routers do).
 */
const NAVIGATE = 'sf:navigate'
const current = () => fromLocation(window.location.pathname)

export function useRoute(): string[] {
  const [route, setRoute] = useState(current)
  useEffect(() => {
    const on = () => setRoute(current())
    window.addEventListener('popstate', on)
    window.addEventListener(NAVIGATE, on)
    return () => {
      window.removeEventListener('popstate', on)
      window.removeEventListener(NAVIGATE, on)
    }
  }, [])
  return route
}

/** Goes to an address inside the app (a new history entry, or replacing this one). */
export function navigate(to: string, replace = false) {
  const here = window.location.pathname + window.location.search
  if (to === here) return
  if (replace) window.history.replaceState(null, '', to)
  else window.history.pushState(null, '', to)
  window.dispatchEvent(new Event(NAVIGATE))
}

export function go(...parts: string[]) {
  navigate(toPath(parts))
}

export function goReplace(...parts: string[]) {
  navigate(toPath(parts), true)
}

export function back() {
  if (window.history.length > 1) window.history.back()
  else go()
}

/** Opens an item in the reader or the player. With replace, Back still returns to the page underneath. */
export function openItem(item: FeedItem, replace = false) {
  navigate(toPath([item.type === 'video' && item.videoId ? 'video' : 'article', item.id]), replace)
}

/**
 * Plain links inside the app (<a href="/escena/">) are followed in place. Anything else — another site, a new tab,
 * a download, a modifier key, a file (sitemap.xml) — is left to the browser.
 */
export function followLinksInPlace() {
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const a = (e.target as Element | null)?.closest?.('a')
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download') || a.getAttribute('rel')?.includes('external')) return
    const href = a.getAttribute('href')
    if (!href || !href.startsWith('/') || href.startsWith('//')) return
    const url = new URL(href, window.location.href)
    if (url.origin !== window.location.origin || /\.[a-z0-9]+$/i.test(url.pathname) || url.pathname.startsWith('/api/')) return
    e.preventDefault()
    navigate(url.pathname + url.search)
  })
}
