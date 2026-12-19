import { useSyncExternalStore } from 'react'
import { registerSW } from 'virtual:pwa-register'

/**
 * New-version notice. The service worker downloads a new version in the background but doesn't
 * switch to it on its own (registerType 'prompt'), so nobody gets reloaded mid-article.
 * The feed shows "New version · Update"; otherwise it switches the next time the app is fully reopened.
 * v0.17: or quietly, while the app is in the background (you leave it, it updates, you come back to the new one).
 */
const CHECK_EVERY_MS = 60 * 60 * 1000

let available = false
let dismissed = false
let updateSW: ((reload?: boolean) => Promise<void>) | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** v0.55.1: every hour, and each time you come back to the app (at most once a minute). Offline, it just waits. */
const CHECK_GAP_MS = 60 * 1000
let look: (() => Promise<unknown>) | null = null
let lastLook = 0
function check() {
  if (!look || !navigator.onLine || Date.now() - lastLook < CHECK_GAP_MS) return
  lastLook = Date.now()
  look().catch(() => {}) // no answer: the next return tries again
}

export function initUpdates() {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && available) void updateSW?.(true)
    if (document.visibilityState === 'visible') check()
  })
  updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      available = true
      emit()
    },
    onRegisteredSW(_url, registration) {
      if (!registration) return
      look = () => registration.update()
      lastLook = Date.now() // the browser has just looked, on opening
      setInterval(check, CHECK_EVERY_MS)
    },
  })
}

let snapshot = { available, dismissed }
function getSnapshot() {
  if (snapshot.available !== available || snapshot.dismissed !== dismissed) snapshot = { available, dismissed }
  return snapshot
}
function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useUpdate() {
  const s = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  return {
    available: s.available,
    showBar: s.available && !s.dismissed,
    apply: () => void updateSW?.(true),
    dismiss: () => {
      dismissed = true
      emit()
    },
  }
}
