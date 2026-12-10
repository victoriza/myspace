import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * v0.28.1 — the phone's voice can refuse to speak (Android). The player must never race to the end:
 * it retries with the phone's own voice, once more a moment later, then pauses with the reason.
 */
type Fake = { text: string; voice?: unknown; onstart?: () => void; onend?: () => void; onerror?: (e: { error: string }) => void }
let spoken: Fake[] = []
let mode: 'ok' | 'fail' | 'failWithVoice' = 'ok'

beforeEach(() => {
  vi.useFakeTimers()
  vi.resetModules()
  spoken = []
  mode = 'ok'
  class U { text: string; voice?: unknown; lang = ''; rate = 1; onstart?: () => void; onend?: () => void; onerror?: (e: { error: string }) => void; constructor(t: string) { this.text = t } }
  vi.stubGlobal('SpeechSynthesisUtterance', U)
  vi.stubGlobal('speechSynthesis', {
    getVoices: () => [],
    cancel: () => {},
    speak: (u: Fake) => {
      spoken.push(u)
      queueMicrotask(() => {
        if (mode === 'fail' || (mode === 'failWithVoice' && u.voice)) u.onerror?.({ error: 'synthesis-failed' })
        else { u.onstart?.(); u.onend?.() }
      })
    },
  })
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

const voice = { lang: 'ca' as const, fallback: false, voice: { name: 'Catalan Spain', lang: 'ca-ES' } as unknown as SpeechSynthesisVoice }

describe('Speaker when the phone refuses to speak', () => {
  it('pauses on the sentence with the reason instead of racing to the end', async () => {
    const { Speaker } = await import('./speech')
    mode = 'fail'
    const sp = new Speaker(['Primera frase.', 'Segona frase.', 'Tercera frase.'], voice)
    sp.play()
    await vi.runAllTimersAsync()
    expect(sp.state.status).toBe('paused')
    expect(sp.state.part).toBe(0)
    expect(sp.state.error).toBe('synthesis-failed')
    expect(spoken.length).toBe(3) // with the voice, the phone's own voice, once more
    expect(spoken.map((u) => u.text)).toEqual(['Primera frase.', 'Primera frase.', 'Primera frase.'])
  })

  it('goes on with the phone’s own voice when the chosen one is refused', async () => {
    const { Speaker } = await import('./speech')
    mode = 'failWithVoice'
    const sp = new Speaker(['Primera frase.', 'Segona frase.'], voice)
    sp.play()
    await vi.runAllTimersAsync()
    expect(sp.state.status).toBe('ended')
    expect(sp.state.error).toBeUndefined()
    expect(spoken.filter((u) => u.voice).length).toBe(1)
  })

  it('plays to the end normally', async () => {
    const { Speaker } = await import('./speech')
    const sp = new Speaker(['Una.', 'Dues.'], voice)
    sp.play()
    await vi.runAllTimersAsync()
    expect(sp.state.status).toBe('ended')
    expect(spoken.length).toBe(2)
  })
})

describe('the sea and the voice', () => {
  it('listening stops the sea and closes its channel; it comes back after', async () => {
    const closed: number[] = []
    let made = 0
    class AC {
      state = 'running'; currentTime = 0; sampleRate = 8000; destination = {}
      constructor() { made++ }
      createGain() { return { gain: { value: 0, linearRampToValueAtTime() {}, cancelScheduledValues() {}, setValueAtTime() {} }, connect: (x: unknown) => x, disconnect() {} } }
      createBiquadFilter() { return { type: '', Q: { value: 0 }, frequency: { value: 0, linearRampToValueAtTime() {}, cancelScheduledValues() {}, setValueAtTime() {} }, connect: (x: unknown) => x } }
      createBuffer(_c: number, len: number) { return { getChannelData: () => new Float32Array(len) } }
      createBufferSource() { return { buffer: null, loop: false, connect: (x: unknown) => x, start() {}, stop() {}, disconnect() {} } }
      resume() { return Promise.resolve() }
      close() { closed.push(made); this.state = 'closed'; return Promise.resolve() }
    }
    vi.stubGlobal('AudioContext', AC)
    const sea = await import('./sea')
    const { Speaker } = await import('./speech')
    expect(await sea.startSea()).toBe(true)
    const sp = new Speaker(['Una.'], voice)
    sp.play()
    expect(sea.seaPlaying()).toBe(false)
    expect(closed.length).toBe(1)
    await vi.advanceTimersByTimeAsync(3000)
    expect(sp.state.status).toBe('ended')
    expect(sea.seaPlaying()).toBe(true) // back softly
    sea.stopSea()
    await vi.advanceTimersByTimeAsync(3000)
    expect(closed.length).toBe(2) // muting closes the channel too
  })
})
