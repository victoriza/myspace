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

function fakeAudio(opts: { slowResume?: boolean } = {}) {
  const made: { closed: boolean; playing: Set<object> }[] = []
  class AC {
    state = 'suspended'; currentTime = 0; sampleRate = 8000; destination = {}
    me = { closed: false, playing: new Set<object>() }
    constructor() { made.push(this.me) }
    createGain() { return { gain: { value: 0, linearRampToValueAtTime() {}, cancelScheduledValues() {}, setValueAtTime() {} }, connect: (x: unknown) => x, disconnect() {} } }
    createBiquadFilter() { return { type: '', Q: { value: 0 }, frequency: { value: 0, linearRampToValueAtTime() {}, cancelScheduledValues() {}, setValueAtTime() {} }, connect: (x: unknown) => x } }
    createBuffer(_c: number, len: number) { return { getChannelData: () => new Float32Array(len) } }
    createBufferSource() {
      const me = this.me
      const node = { buffer: null, loop: false, connect: (x: unknown) => x, start() { me.playing.add(node) }, stop() { me.playing.delete(node) }, disconnect() {} }
      return node
    }
    resume() {
      return new Promise<void>((r) => setTimeout(() => { this.state = 'running'; r() }, opts.slowResume ? 200 : 0))
    }
    close() { this.me.closed = true; this.me.playing.clear(); this.state = 'closed'; return Promise.resolve() }
  }
  vi.stubGlobal('AudioContext', AC)
  /** Is any sea sound audible anywhere? */
  const audible = () => made.some((m) => !m.closed && m.playing.size > 0)
  return { made, audible }
}

describe('the sea and the voice', () => {
  it('listening stops the sea and closes its channel; it comes back after; muting closes it too', async () => {
    const audio = fakeAudio()
    const sea = await import('./sea')
    const { Speaker } = await import('./speech')
    const started = sea.playSeaByYou()
    await vi.advanceTimersByTimeAsync(10)
    expect(await started).toBe(true)
    const sp = new Speaker(['Una.'], voice)
    sp.play()
    expect(sea.seaPlaying()).toBe(false)
    expect(audio.audible()).toBe(false)
    await vi.advanceTimersByTimeAsync(3000)
    expect(sp.state.status).toBe('ended')
    expect(sea.seaPlaying()).toBe(true) // back softly
    sea.muteSea()
    await vi.advanceTimersByTimeAsync(3000)
    expect(audio.audible()).toBe(false)
    expect(audio.made.every((m) => m.closed)).toBe(true)
  })

  it('muting always wins: a failed voice does not bring the sea back, nor does a start still waiting', async () => {
    const audio = fakeAudio({ slowResume: true })
    const sea = await import('./sea')
    const { Speaker } = await import('./speech')
    void sea.playSeaByYou()
    await vi.advanceTimersByTimeAsync(300)
    mode = 'fail'
    const sp = new Speaker(['Una.'], voice)
    sp.play()
    sea.muteSea() // muted while the voice is still trying
    await vi.advanceTimersByTimeAsync(3000)
    expect(sp.state.error).toBe('synthesis-failed')
    expect(sea.seaPlaying()).toBe(false)
    expect(audio.audible()).toBe(false)
    // A screen opening with the sea switched on doesn't override the mute either.
    sea.autoStartSea()
    await vi.advanceTimersByTimeAsync(3000)
    expect(audio.audible()).toBe(false)
  })

  it('a start still waiting for the phone gives up when listening begins', async () => {
    const audio = fakeAudio({ slowResume: true })
    const sea = await import('./sea')
    const { Speaker } = await import('./speech')
    sea.autoStartSea() // the reader opens with the sea on…
    const sp = new Speaker(['Una.'], voice)
    sp.play() // …and Escoltar is tapped before it's ready
    await vi.advanceTimersByTimeAsync(150)
    expect(audio.audible()).toBe(false)
    expect(sea.seaPlaying()).toBe(false)
  })
})
