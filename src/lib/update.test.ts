import { afterEach, describe, expect, it, vi } from 'vitest'

const update = vi.fn(() => Promise.resolve())
vi.mock('virtual:pwa-register', () => ({
  registerSW: (o: { onRegisteredSW?: (url: string, r: { update: () => Promise<void> }) => void }) => {
    o.onRegisteredSW?.('/sw.js', { update })
    return async () => {}
  },
}))

describe('v0.55.1 — looking for a new version when you come back', () => {
  afterEach(() => vi.useRealTimers())
  it('looks on return, at most once a minute, and not offline', async () => {
    vi.useFakeTimers()
    const { initUpdates } = await import('./update')
    initUpdates()
    const back = () => document.dispatchEvent(new Event('visibilitychange'))
    back()
    expect(update).not.toHaveBeenCalled() // just opened
    vi.advanceTimersByTime(61_000)
    back()
    back()
    expect(update).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(61_000)
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    back()
    expect(update).toHaveBeenCalledTimes(1)
    online.mockRestore()
    update.mockRejectedValueOnce(new Error('no network'))
    back()
    vi.advanceTimersByTime(61_000)
    back()
    expect(update).toHaveBeenCalledTimes(3)
  })
})
