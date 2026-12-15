import { useEffect, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from './Toast'
import { shareLink } from '../lib/share'
import { sourceMeta } from '../lib/sources'
import type { FeedItem } from '../lib/types'
import { hostOf } from './ui'

/** Same name → same soft colour, for the letter shown when a site has no icon. */
function hue(name: string): number {
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360
  return h
}

/** Website of the source behind an item (for its icon). */
export function sourceSite(item: Pick<FeedItem, 'sourceId' | 'link'>): string | undefined {
  const s = sourceMeta(item.sourceId)
  if (s?.kind === 'youtube') return 'youtube.com'
  if (s?.kind === 'hn') return 'news.ycombinator.com'
  if (s?.kind === 'wikipedia') return 'wikipedia.org'
  const url = s?.site || s?.url || item.link
  return url ? hostOf(url) : undefined
}

/** The site's own small icon (16 px), or a soft letter if it has none. Decorative: the name is always next to it. */
export function SourceIcon({ name, host, size = 16 }: { name: string; host?: string; size?: number }) {
  const [failed, setFailed] = useState(false)
  const letter = name.replace(/^(the|la|el|les|els)\s+/i, '').charAt(0).toUpperCase() || '·'
  const style = { '--h': hue(name), width: size, height: size } as CSSProperties
  if (!host || failed) {
    return (
      <span className="src-icon letter" style={style} aria-hidden="true">
        {letter}
      </span>
    )
  }
  return (
    <img
      className="src-icon"
      src={`https://${host}/favicon.ico`}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      onLoad={(e) => {
        // Some sites answer with a 1×1 pixel: treat it as "no icon".
        if ((e.currentTarget as HTMLImageElement).naturalWidth < 8) setFailed(true)
      }}
    />
  )
}

/**
 * A picture that never shows a grey block: a soft sun-coloured frame while it loads,
 * a gentle fade-in when it arrives, and a small sun over the waves if it can't load.
 */
/** Pictures already shown in this visit: they appear at once when a page is drawn again (v0.33: tabs stay alive, so
 *  that's now a new day's fresh screens, "ya vistos" rows and the reader — never a fade-in replay). */
const shown = new Set<string>()

/**
 * v0.28.7 — big pictures (NASA, ESO, Wikipedia arrive at full size) are decoded about a screen before they scroll
 * in, so the phone isn't doing it while your finger moves. One shared observer; each image is prepared once.
 */
let ahead: IntersectionObserver | null = null
const prepared = new WeakSet<HTMLImageElement>()
function prepareAhead(img: HTMLImageElement) {
  if (prepared.has(img) || typeof IntersectionObserver === 'undefined') return
  prepared.add(img)
  ahead ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue
        const el = e.target as HTMLImageElement
        ahead?.unobserve(el)
        el.loading = 'eager' // fetch now if it hasn't started
        void el.decode?.().catch(() => {})
      }
    },
    { rootMargin: '100% 0px' },
  )
  ahead.observe(img)
}

export function Picture({ src, title, className = '', children }: { src?: string; title?: string; className?: string; children?: React.ReactNode }) {
  const [state, setState] = useState<'loading' | 'ok' | 'fail'>(src ? (shown.has(src) ? 'ok' : 'loading') : 'fail')
  // v0.20.3: if the phone already has the image (memory or the day's image cache), show it without the fade.
  const [instant, setInstant] = useState(() => !!src && shown.has(src))
  const ready = (img: HTMLImageElement | null) => {
    if (img && src && img.complete && img.naturalWidth > 0 && state === 'loading') {
      shown.add(src)
      setInstant(true)
      setState('ok')
    }
    if (img) prepareAhead(img)
  }
  return (
    <span className={`frame ${state} ${instant ? 'instant' : ''} ${className}`}>
      {src && state !== 'fail' ? (
        <img ref={ready} src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onLoad={() => { shown.add(src); setState('ok') }} onError={() => setState('fail')} />
      ) : null}
      {state === 'fail' && title ? (
        <span className="frame-mark" aria-hidden="true">
          <svg width="64" height="30" viewBox="0 0 64 30"><circle cx="32" cy="16" r="9" fill="#fff" fillOpacity=".75" /><rect x="0" y="17" width="64" height="13" fill="transparent" /><path d="M4 20c4.7-3.5 9.3 3.5 14 0s9.3 3.5 14 0 9.3 3.5 14 0 9.3 3.5 14 0" stroke="#fff" strokeOpacity=".8" strokeWidth="2.2" fill="none" strokeLinecap="round" /></svg>
        </span>
      ) : null}
      {children}
    </span>
  )
}

/** "13:02" (or "1:02:05"); falls back to "12 min" when only the minutes are known. */
export function videoLength(item: Pick<FeedItem, 'seconds' | 'minutes'>): string | null {
  const s = item.seconds
  if (s) {
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = String(s % 60).padStart(2, '0')
    return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
  }
  return item.minutes ? `${item.minutes} min` : null
}

/** Whether the phone has a connection right now. */
export function useOnline(): boolean {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false))
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  return online
}

const shareIcon = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" />
    <path d="M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12" />
  </svg>
)

/**
 * v0.46 — the share icon of a Ciudad detail page (film, show, room, restaurant, bar, book), in the page header opposite
 * Back. The message carries what, where and when, plus the link; "copied" is a toast where there's no share sheet.
 */
export function ShareIcon({ title, text, url }: { title: string; text: string; url: string }) {
  const { t } = useTranslation()
  const share = async () => {
    const r = await shareLink({ title, text, url })
    if (r === 'copied') toast(t('share.copied'))
    else if (r === 'failed') toast(t('share.failed'))
  }
  return (
    <button className="icon-btn share-icon" aria-label={t('share.button')} onClick={share}>
      {shareIcon}
    </button>
  )
}

/** A quiet "Compartir" button: the phone's share sheet, or "Link copied" where there isn't one. */
export function ShareButton({ title, text, url, label, className = 'btn-quiet' }: { title: string; text?: string; url: string; label?: string; className?: string }) {
  const { t } = useTranslation()
  const [note, setNote] = useState('')
  const share = async () => {
    const r = await shareLink({ title, text, url })
    if (r === 'shared') return
    setNote(r === 'copied' ? t('share.copied') : t('share.failed'))
    setTimeout(() => setNote(''), 3000)
  }
  return (
    <span className="share-wrap">
      <button className={className} onClick={share}>{shareIcon}{label ?? t('share.button')}</button>
      <span className="share-note small muted" role="status">{note}</span>
    </span>
  )
}
