import DOMPurify from 'dompurify'
import { LaterButton } from '../components/LaterButton'
import { markLaterRead } from '../lib/later'
import { scroller, useScrollRoot } from '../lib/scrollRoot'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SkyStrip } from '../components/Sky'
import { hostOf, Icon, TypeTag } from '../components/ui'
import { ShareButton, SourceIcon, sourceSite } from '../components/bits'
import { firstSentence } from '../lib/parse'
import { readingMinutes, timeAgo } from '../lib/time'
import { NextBar } from '../components/NextBar'
import { Listen } from '../components/Listen'
import { RemoveSource } from '../components/RemoveSource'
import { back, go } from '../router'
import { useApp } from '../state'
import { itemLang } from '../lib/sources'
import { withPullQuote } from '../lib/pullquote'

const SIZES = [16, 18, 21]

export function Article({ id }: { id: string }) {
  const { t, i18n } = useTranslation()
  const { itemById, markSeen, settings, today } = useApp()
  const pillRef = useRef<HTMLSpanElement | null>(null)
  const item = itemById(id)
  const [size, setSize] = useState(1)
  const contentRef = useRef<HTMLDivElement | null>(null)
  const titleRef = useRef<HTMLHeadingElement | null>(null)
  // v0.18: at the end of the article the little sun sets into its waves, once, when it comes into view.
  const endRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const el = endRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        el.classList.add('is-in')
        io.disconnect()
      }
    }, { threshold: 1 })
    io.observe(el)
    return () => io.disconnect()
  }, [id])

  useEffect(() => {
    if (item) markSeen(item.id)
    if (item) markLaterRead(item.id)
  }, [item, markSeen])

  const html = useMemo(() => {
    if (!item?.content) return ''
    const clean = DOMPurify.sanitize(item.content, {
      ALLOWED_TAGS: ['p', 'br', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'strong', 'em', 'b', 'i', 'a', 'img', 'figure', 'figcaption'],
      ALLOWED_ATTR: ['href', 'src', 'alt'],
    })
    // Open links outside the app.
    return clean.replace(/<a /g, '<a target="_blank" rel="noopener noreferrer" ')
  }, [item])

  if (!item) {
    return (
      <div className="screen center-screen">
        <button className="btn-primary" onClick={() => go()}>{t('nav.feed')}</button>
      </div>
    )
  }

  const site = hostOf(item.link)
  const text = html ? html.replace(/<[^>]+>/g, ' ') : ''
  const words = text.trim() ? text.trim().split(/\s+/).length : 0
  const minutes = readingMinutes(html ? text : item.summary)
  const paper = withPullQuote(html, words)
  // The sun crosses its arc on anything long enough to scroll (and not when it's switched off in Personalizar).
  const showSun = settings.sunCompanion !== false && words >= 180
  // "In short" only helps on longer articles; on short ones (or summary-only feeds) it would repeat the text.
  const showInShort = !!item.summary && item.type !== 'picture' && words >= 250

  const inToday = !!today?.items.some((i) => i.id === item.id)
  const textLang = itemLang(item.sourceId, i18n.language as 'es')
  return (
    <div className="screen reader">
      {showSun ? <ReadProgress pillRef={pillRef} minutes={minutes} /> : null}
      <SkyStrip height={86} className="reader-strip">
        <header className="reader-header on-strip">
          <button className="icon-btn" aria-label={t('nav.back')} onClick={back}>{Icon.back}</button>
          {showSun ? <span ref={pillRef} className="read-pill" aria-hidden="true" /> : null}
          {item.type !== 'picture' ? <LaterButton item={item} /> : null}
          <button className="icon-btn aa" aria-label={t('article.textSize')} onClick={() => setSize((s) => (s + 1) % SIZES.length)}>Aa</button>
        </header>
      </SkyStrip>

      <main className="reader-body">
        {item.image && item.type === 'picture' ? <img className="reader-picture" src={item.image} alt="" /> : null}
        <span className="meta reader-meta">
          <TypeTag type={item.type} />
          <SourceIcon name={item.sourceName} host={sourceSite(item)} />
          <span className="muted">
            {item.sourceName} · {timeAgo(item.date, i18n.language as 'es')}
            {html ? ` · ${t('article.minRead', { count: minutes })}` : ''}
          </span>
        </span>
        <h1 className="reader-title" lang={textLang} ref={titleRef}>{item.title}</h1>
        {item.type !== 'picture' && (html || item.summary) ? (
          <Listen contentRef={contentRef} titleRef={titleRef} lang={textLang ?? (i18n.language as 'es')} words={(html ? words : item.summary.split(/\s+/).length) + item.title.split(/\s+/).length} />
        ) : null}
        {item.author ? <p className="muted small">{item.author}</p> : null}

        {showInShort ? (
          <div className="in-short">
            <span className="in-short-label">{t('article.inShort')}</span>
            <span lang={textLang}>{firstSentence(item.summary)}</span>
          </div>
        ) : null}

        {html ? (
          <div className="reader-content" lang={textLang} ref={contentRef} style={{ fontSize: SIZES[size] }} dangerouslySetInnerHTML={{ __html: paper }} />
        ) : (
          <div className="stack-tight">
            {item.summary ? <p className="reader-content" lang={textLang} ref={contentRef} style={{ fontSize: SIZES[size] }}>{item.summary}</p> : null}
            {item.type !== 'picture' ? <p className="muted small">{t('article.summaryOnly')}</p> : null}
          </div>
        )}

        {/* v0.62: where it comes from and its licence (Wikipedia's CC BY-SA). */}
        {item.credit ? <p className="muted small">{item.credit}</p> : null}

        <div className="reader-end" aria-hidden="true" ref={endRef}>
          <svg width="56" height="22" viewBox="0 0 56 22"><circle className="end-sun" cx="28" cy="12" r="6" fill="#E9B949" /><rect x="0" y="12" width="56" height="10" fill="var(--paper)" /><path d="M6 15c4-3 8 3 12 0s8 3 12 0 8 3 12 0 8 3 8 1" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" /></svg>
        </div>

        <a className="btn-outline wide" href={item.link} target="_blank" rel="noopener noreferrer">
          {t('article.readOn', { site })} {Icon.external}
        </a>
        <ShareButton title={item.title} text={`${item.title} · ${t('share.via')}`} url={item.link} />

        <RemoveSource item={item} />
      </main>

      {/* A story saved for later from another day isn't in today's order: Back closes it. */}
      {inToday ? <NextBar currentId={item.id} /> : null}
    </div>
  )
}

/** A thin sun-coloured line at the top that fills as you read. Decorative (screen readers have their own position). */
/**
 * v0.16 — reading progress as the sun crossing its arc: it rises as you start and sets into the line at the end.
 * Fixed at the top, drawn with transforms only (smooth on the phone); decorative for screen readers.
 */
function ReadProgress({ pillRef, minutes }: { pillRef: React.RefObject<HTMLSpanElement | null>; minutes: number }) {
  const { t } = useTranslation()
  const sunRef = useRef<HTMLSpanElement | null>(null)
  const trail = useRef<SVGPathElement | null>(null)
  const root = useScrollRoot()
  useEffect(() => {
    const { el, target } = scroller(root)
    let frame = 0
    const update = () => {
      frame = 0
      const max = el.scrollHeight - el.clientHeight
      const p = max > 0 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 0
      // Quadratic arc M2 22 Q 50 -8 98 22 → point at t.
      const x = (1 - p) * (1 - p) * 2 + 2 * (1 - p) * p * 50 + p * p * 98
      const y = (1 - p) * (1 - p) * 22 + 2 * (1 - p) * p * -8 + p * p * 22
      if (sunRef.current) {
        sunRef.current.style.left = `${x}%`
        // The arc is 26 px tall for a 0…26 box (y from -8 to 22 in its own units: about 1 px each). At the end it sinks.
        sunRef.current.style.transform = `translateY(${y + (p > 0.97 ? (p - 0.97) * 260 : 0)}px)`
        sunRef.current.style.opacity = p > 0.995 ? '0' : '1'
      }
      if (trail.current) trail.current.style.strokeDashoffset = String(1 - p)
      // "Read until midday · 2 min left": where the sun is on its day, and what's left.
      if (pillRef.current) {
        const phase = p < 0.06 ? 'dawn' : p < 0.4 ? 'morning' : p < 0.62 ? 'noon' : p < 0.9 ? 'afternoon' : p < 0.985 ? 'sunset' : 'done'
        const left = Math.max(0, Math.ceil(minutes * (1 - p)))
        pillRef.current.textContent = phase === 'done' ? t('reader.sun.done') : `${t(`reader.sun.${phase}`)} · ${t('reader.left', { count: left || 1 })}`
      }
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    target.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      target.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [pillRef, minutes, t])
  return (
    <div className="read-progress sun-progress" aria-hidden="true">
      <svg viewBox="0 0 100 26" preserveAspectRatio="none">
        <path className="arc-line" d="M2 22 Q 50 -8 98 22" vectorEffect="non-scaling-stroke" />
        <path ref={trail} className="arc-trail" d="M2 22 Q 50 -8 98 22" pathLength={1} vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="sun-progress-track">
        <span ref={sunRef} className="sun-progress-sun" />
      </span>
    </div>
  )
}
