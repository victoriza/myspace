import type { Lang } from './types'

/**
 * Listening, with the phone's own voice (Web Speech API): no server, no cost, works offline.
 * Kept generic so "listen to today's feed" can reuse it: a list of parts (paragraphs),
 * each read sentence by sentence (long utterances get cut off in some browsers).
 *
 * Limits (shown to people where it matters): it stops when the screen locks or you switch apps,
 * there are no lock-screen controls, the voice depends on the phone, and it must start from a tap.
 */

export const speechSupported = () =>
  typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function'

const BCP47: Record<Lang, string> = { es: 'es-ES', en: 'en-GB', ca: 'ca-ES' }

/** Split a paragraph into sentences (Intl.Segmenter where the browser has it). */
export function sentences(text: string, lang: Lang): string[] {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return []
  const Seg = (Intl as unknown as { Segmenter?: new (l: string, o: { granularity: 'sentence' }) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter
  let parts: string[]
  if (Seg) parts = [...new Seg(BCP47[lang], { granularity: 'sentence' }).segment(clean)].map((s) => s.segment.trim())
  else parts = clean.match(/[^.!?…]+[.!?…]+["»”')\]]*|[^.!?…]+$/g)?.map((s) => s.trim()) ?? [clean]
  // Very long sentences (lists, no full stops) are split at commas/semicolons so nothing gets cut off.
  return parts.filter(Boolean).flatMap((s) => (s.length <= 260 ? [s] : s.split(/(?<=[,;:])\s+/).reduce<string[]>((acc, bit) => {
    const last = acc[acc.length - 1]
    if (last && last.length + bit.length < 220) acc[acc.length - 1] = `${last} ${bit}`
    else acc.push(bit)
    return acc
  }, [])))
}

export interface VoiceChoice {
  voice: SpeechSynthesisVoice | null
  /** The language actually spoken (Catalan falls back to Spanish when the phone has no Catalan voice). */
  lang: Lang
  fallback: boolean
}

/** The installed voices for a language, best first: on-device and "natural/enhanced" ones. */
function voicesOf(voices: SpeechSynthesisVoice[], lang: Lang): SpeechSynthesisVoice[] {
  const score = (v: SpeechSynthesisVoice) => {
    let s = 0
    const tag = v.lang.toLowerCase().replace('_', '-')
    if (tag === BCP47[lang].toLowerCase()) s += 4
    if (/natural|enhanced|premium|neural|google/i.test(v.name)) s += 3
    if (v.localService) s += 1
    if (v.default) s += 1
    return s
  }
  return voices.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(lang)).sort((a, b) => score(b) - score(a))
}

/** The best installed voice for a language (Catalan may fall back to Spanish). */
export function pickVoice(voices: SpeechSynthesisVoice[], lang: Lang): VoiceChoice {
  const own = voicesOf(voices, lang)
  if (own.length) return { voice: own[0], lang, fallback: false }
  if (lang === 'ca') {
    const es = voicesOf(voices, 'es')
    if (es.length) return { voice: es[0], lang: 'es', fallback: true }
  }
  return { voice: null, lang, fallback: false }
}

/** Voices arrive late on some phones: wait for them (briefly). */
export function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!speechSupported()) return Promise.resolve([])
  const now = speechSynthesis.getVoices()
  if (now.length) return Promise.resolve(now)
  return new Promise((resolve) => {
    const done = () => resolve(speechSynthesis.getVoices())
    speechSynthesis.addEventListener?.('voiceschanged', done, { once: true })
    setTimeout(done, 1500)
  })
}

export const RATES = [0.8, 0.9, 1, 1.2]
const RATE_KEY = 'sf.listen.v1'
export const loadRate = (): number => {
  try {
    const r = Number(localStorage.getItem(RATE_KEY))
    return RATES.includes(r) ? r : 0.9
  } catch {
    return 0.9
  }
}
export const saveRate = (r: number) => {
  try {
    localStorage.setItem(RATE_KEY, String(r))
  } catch {
    /* private mode */
  }
}

/** Keeps the screen on while speaking (speech stops when the phone locks). */
class ScreenAwake {
  private lock: { release: () => Promise<void> } | null = null
  async on() {
    try {
      const wl = (navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock
      if (wl && !this.lock) this.lock = await wl.request('screen')
    } catch {
      /* not allowed: fine */
    }
  }
  off() {
    void this.lock?.release().catch(() => {})
    this.lock = null
  }
}

/** A piece of text in one language (a part can mix: "Buena noticia, de Positive News." + an English title). */
export interface Segment {
  text: string
  lang: Lang
}
type Utter = { text: string; lang: Lang }

export interface SpeakerState {
  status: 'idle' | 'playing' | 'paused' | 'ended'
  part: number
  parts: number
  /** v0.28.1: the phone's voice refused to speak (its reason, e.g. "synthesis-failed"); playing stopped there. */
  error?: string
}

/**
 * Some Android phones list a voice and then refuse it. After a refusal we try the next one: the phone's own pick
 * (no `u.voice`, v0.28.1), then its other voices for the language (v0.56.1). The one that works is kept for the visit.
 */
const OTHER_VOICES = 4
const tryFrom = new Map<Lang, number>()

/**
 * Reads parts (paragraphs) in order, sentence by sentence.
 * "Pause" cancels and remembers the sentence (pause() is unreliable on Android), "play" starts that sentence again.
 */
export class Speaker {
  private sentencesOf: Utter[][]
  private voices: SpeechSynthesisVoice[]
  /** Called when a part has been read to the end (not skipped). */
  onPartDone?: (part: number) => void
  private part = 0
  private sentence = 0
  private status: SpeakerState['status'] = 'idle'
  private error: string | undefined
  private failures = 0
  private retry: ReturnType<typeof setTimeout> | undefined
  private token = 0
  private awake = new ScreenAwake()
  private listeners = new Set<(s: SpeakerState) => void>()
  rate: number
  voice: VoiceChoice

  constructor(parts: (string | Segment[])[], voice: VoiceChoice, rate = loadRate(), voices: SpeechSynthesisVoice[] = []) {
    this.voice = voice
    this.rate = rate
    this.voices = voices
    this.sentencesOf = parts.map((p) =>
      (typeof p === 'string' ? [{ text: p, lang: voice.lang }] : p).flatMap((seg) => sentences(seg.text, seg.lang).map((text) => ({ text, lang: seg.lang }))),
    )
  }

  private voiceFor(lang: Lang): VoiceChoice {
    if (lang === this.voice.lang || (this.voice.fallback && lang === 'ca')) return this.voice
    return pickVoice(this.installed(), lang)
  }

  private installed() {
    return this.voices.length ? this.voices : speechSynthesis.getVoices()
  }

  /** The voices to try for a language, in order; null = whatever the phone picks itself. */
  private voicesToTry(v: VoiceChoice): (SpeechSynthesisVoice | null)[] {
    if (!v.voice) return [null]
    const others = voicesOf(this.installed(), v.lang).filter((o) => o.voiceURI !== v.voice!.voiceURI)
    return [v.voice, null, ...others.slice(0, OTHER_VOICES)]
  }

  /** The voice reading the main language now (null = the phone's own pick). */
  get speakingVoice(): SpeechSynthesisVoice | null {
    return this.voicesToTry(this.voice)[tryFrom.get(this.voice.lang) ?? 0] ?? null
  }

  get state(): SpeakerState {
    return { status: this.status, part: this.part, parts: this.sentencesOf.length, error: this.error }
  }
  subscribe(fn: (s: SpeakerState) => void) {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }
  private emit() {
    const s = this.state
    this.listeners.forEach((l) => l(s))
  }

  play() {
    if (this.status === 'ended') {
      this.part = 0
      this.sentence = 0
    }
    this.status = 'playing'
    this.error = undefined
    this.failures = 0
    void this.awake.on()
    this.emit()
    this.speakCurrent()
  }

  pause() {
    if (this.status !== 'playing') return
    this.status = 'paused'
    this.token++
    clearTimeout(this.retry)
    speechSynthesis.cancel()
    this.awake.off()
    this.emit()
  }

  toggle() {
    if (this.status === 'playing') this.pause()
    else this.play()
  }

  /** Jump to a paragraph (keeps playing if it was playing). */
  goTo(part: number) {
    this.part = Math.max(0, Math.min(part, this.sentencesOf.length - 1))
    this.sentence = 0
    if (this.status === 'playing') {
      this.token++
      speechSynthesis.cancel()
      this.speakCurrent()
    } else {
      if (this.status === 'ended') this.status = 'paused'
      this.emit()
    }
    this.emit()
  }

  setRate(rate: number) {
    this.rate = rate
    saveRate(rate)
    if (this.status === 'playing') {
      this.token++
      speechSynthesis.cancel()
      this.speakCurrent()
    }
    this.emit()
  }

  stop() {
    this.token++
    clearTimeout(this.retry)
    this.status = 'idle'
    this.part = 0
    this.sentence = 0
    if (speechSupported()) speechSynthesis.cancel()
    this.awake.off()
    this.emit()
  }

  private speakCurrent() {
    // Skip empty paragraphs.
    while (this.part < this.sentencesOf.length && !this.sentencesOf[this.part][this.sentence]) {
      this.part++
      this.sentence = 0
    }
    if (this.part >= this.sentencesOf.length) {
      this.status = 'ended'
      this.part = this.sentencesOf.length - 1
      this.awake.off()
      this.emit()
      return
    }
    const token = ++this.token
    const bit = this.sentencesOf[this.part][this.sentence]
    const v = this.voiceFor(bit.lang)
    const u = new SpeechSynthesisUtterance(bit.text)
    const options = this.voicesToTry(v)
    const turn = Math.min(tryFrom.get(v.lang) ?? 0, options.length - 1)
    const voice = options[turn]
    if (voice) u.voice = voice
    // Chrome on Android chooses by language tag, so another voice needs its own (en-US, not our usual en-GB).
    u.lang = voice?.lang.replace('_', '-') || BCP47[v.lang]
    u.rate = this.rate
    const next = () => {
      if (token !== this.token || this.status !== 'playing') return
      this.sentence++
      if (this.sentence >= this.sentencesOf[this.part].length) {
        this.onPartDone?.(this.part)
        this.part++
        this.sentence = 0
        this.emit()
      }
      this.speakCurrent()
    }
    u.onstart = () => {
      if (token === this.token) this.failures = 0
    }
    u.onend = next
    u.onerror = (e) => {
      // "interrupted"/"canceled" come from our own cancel().
      const err = (e as SpeechSynthesisErrorEvent).error
      if (err === 'interrupted' || err === 'canceled' || token !== this.token || this.status !== 'playing') return
      // v0.28.1: never race to the end. The same sentence again with each of the phone's voices, then once more
      // a moment later; if it still won't speak, pause there and say so (play starts over from the first voice).
      if (turn < options.length - 1) {
        tryFrom.set(v.lang, turn + 1)
        this.emit()
        this.speakCurrent()
        return
      }
      if (this.failures < 1) {
        this.failures++
        this.retry = setTimeout(() => {
          if (token === this.token && this.status === 'playing') this.speakCurrent()
        }, 250)
        return
      }
      this.failures = 0
      tryFrom.delete(v.lang)
      this.status = 'paused'
      this.error = err || 'error'
      this.awake.off()
      this.emit()
    }
    speechSynthesis.speak(u)
  }
}
