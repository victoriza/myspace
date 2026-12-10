/**
 * v0.24 — the sound of the sea, made on the phone (Web Audio, no files): soft brown noise through a low-pass
 * filter, swelling and settling like waves every 7–11 seconds. Fades in over 3 s and out over 2 s. Off by default
 * (Tú → Tu cielo). Stops when the app goes to the background.
 *
 * Browsers only let sound start after a tap: `start()` resolves false when it couldn't (then show a play button).
 */
type Ctx = AudioContext
let ctx: Ctx | null = null
let master: GainNode | null = null
let src: AudioBufferSourceNode | null = null
let timer: ReturnType<typeof setTimeout> | null = null
let playing = false
const listeners = new Set<(on: boolean) => void>()

const LEVEL = 0.22

function notify() {
  listeners.forEach((f) => f(playing))
}
export function onSeaChange(f: (on: boolean) => void): () => void {
  listeners.add(f)
  return () => listeners.delete(f)
}
export const seaPlaying = () => playing

function noiseBuffer(c: Ctx): AudioBuffer {
  const len = c.sampleRate * 6
  const buf = c.createBuffer(2, len, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch)
    let last = 0
    for (let i = 0; i < len; i++) {
      // Brown noise: a random walk, deep and soft.
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
      d[i] = last * 3.2
    }
    // Cross-fade the loop's ends so it never clicks.
    const fade = c.sampleRate * 0.5
    for (let i = 0; i < fade; i++) {
      const t = i / fade
      d[len - fade + i] = d[len - fade + i] * (1 - t) + d[i] * t
    }
  }
  return buf
}

/** One wave: the swell rises for 3–4 s and falls for 4–7 s, a little brighter at its top. */
function scheduleWaves(c: Ctx, swell: GainNode, filter: BiquadFilterNode) {
  const next = () => {
    if (!playing) return
    const now = c.currentTime
    const up = 3 + Math.random()
    const down = 4 + Math.random() * 3
    const peak = 0.75 + Math.random() * 0.25
    swell.gain.cancelScheduledValues(now)
    swell.gain.setValueAtTime(swell.gain.value, now)
    swell.gain.linearRampToValueAtTime(peak, now + up)
    swell.gain.linearRampToValueAtTime(0.28, now + up + down)
    filter.frequency.cancelScheduledValues(now)
    filter.frequency.setValueAtTime(filter.frequency.value, now)
    filter.frequency.linearRampToValueAtTime(900 + Math.random() * 300, now + up)
    filter.frequency.linearRampToValueAtTime(420, now + up + down)
    timer = setTimeout(next, (up + down) * 1000)
  }
  next()
}

export async function startSea(): Promise<boolean> {
  if (playing) return true
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return false
    ctx = ctx ?? new AC()
    if (ctx.state === 'suspended') await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 300))])
    if (ctx.state !== 'running') return false
    const c = ctx
    master = c.createGain()
    master.gain.value = 0
    const swell = c.createGain()
    swell.gain.value = 0.3
    const filter = c.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 420
    filter.Q.value = 0.4
    src = c.createBufferSource()
    src.buffer = noiseBuffer(c)
    src.loop = true
    src.connect(filter).connect(swell).connect(master).connect(c.destination)
    src.start()
    playing = true
    master.gain.linearRampToValueAtTime(LEVEL, c.currentTime + 3)
    scheduleWaves(c, swell, filter)
    notify()
    return true
  } catch {
    return false
  }
}

/**
 * v0.28.1: close the phone's audio channel once the sea is quiet. A running AudioContext (even silent) can keep
 * Android from letting the phone's voice speak, so it is never left open.
 */
function closeChannel() {
  if (playing || !ctx) return
  const c = ctx
  ctx = null
  void c.close().catch(() => {})
}

/**
 * v0.28.1: the sea and the phone's voice never play together. Listening stops the sea at once (and closes the
 * channel); when listening pauses or ends, the sea comes back softly if it was playing (when the phone allows it).
 */
let heldForVoice = false
export function quietSeaForVoice() {
  if (!playing) return
  heldForVoice = true
  stopSea(0)
}
export function seaAfterVoice() {
  if (!heldForVoice) return
  heldForVoice = false
  void startSea()
}

export function stopSea(fadeS = 2) {
  if (!playing || !ctx || !master) {
    closeChannel()
    return
  }
  playing = false
  if (timer) clearTimeout(timer)
  const c = ctx
  const m = master
  const s = src
  m.gain.cancelScheduledValues(c.currentTime)
  m.gain.setValueAtTime(m.gain.value, c.currentTime)
  m.gain.linearRampToValueAtTime(0, c.currentTime + fadeS)
  const end = () => {
    try {
      s?.stop()
      s?.disconnect()
      m.disconnect()
    } catch {
      /* already stopped */
    }
    closeChannel()
  }
  if (fadeS <= 0) end()
  else setTimeout(end, fadeS * 1000 + 100)
  master = null
  src = null
  notify()
}

if (typeof document !== 'undefined')
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      heldForVoice = false
      stopSea(0.3)
    }
  })
