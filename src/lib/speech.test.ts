import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * v0.28.1 — the phone's voice can refuse to speak (Android). The player must never race to the end:
 * it retries with the phone's own voice, once more a moment later, then pauses with the reason.
 */
type Fake = { text: string; lang?: string; voice?: unknown; onstart?: () => void; onend?: () => void; onerror?: (e: { error: string }) => void }
let spoken: Fake[] = []
let mode: 'ok' | 'fail' | 'failWithVoice' | 'onlyUS' = 'ok'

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
        if (mode === 'fail' || (mode === 'failWithVoice' && u.voice) || (mode === 'onlyUS' && u.lang !== 'en-US')) u.onerror?.({ error: 'synthesis-failed' })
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

  it('tries the phone’s other voices, with their own language tag, and keeps the one that works', async () => {
    const { Speaker, pickVoice } = await import('./speech')
    mode = 'onlyUS'
    const voices = [['English United Kingdom', 'en_GB'], ['English Australia', 'en_AU'], ['English United States', 'en_US'], ['Spanish Spain', 'es_ES']]
      .map(([name, lang]) => ({ name, lang, voiceURI: name })) as unknown as SpeechSynthesisVoice[]
    const sp = new Speaker(['One.', 'Two.'], pickVoice(voices, 'en'), 1, voices)
    sp.play()
    await vi.runAllTimersAsync()
    expect(sp.state.status).toBe('ended')
    expect(sp.state.error).toBeUndefined()
    expect(spoken.map((u) => u.lang)).toEqual(['en-GB', 'en-GB', 'en-AU', 'en-US', 'en-US'])
    expect(sp.speakingVoice?.name).toBe('English United States')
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
