import type { BeforeSendEvent } from '@vercel/analytics/react'

import { isPublicPath } from './paths'

/**
 * Vercel Web Analytics: an anonymous, cookie-free visit count.
 * v0.40: only the public pages are counted by their path (/, /escena/, /ca/musica/…); every page inside the app
 * (an article, a film, Tú…) is counted as /app. The part after # and any query string are always dropped.
 */
export const privatePath = (event: BeforeSendEvent): BeforeSendEvent => {
  const url = new URL(event.url)
  return { ...event, url: url.origin + (isPublicPath(url.pathname) ? url.pathname : '/app') }
}
