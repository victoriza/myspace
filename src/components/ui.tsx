import { openMakeYours } from './MakeYours'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Tab } from '../lib/remember'
import { useTranslation } from 'react-i18next'
import { back, go } from '../router'
import { hasCityTab } from '../lib/cityweek'
import { useApp } from '../state'
import { SkyStrip } from './Sky'
import type { ContentType, Lang } from '../lib/types'

export const Icon = {
  back: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>,
  chevron: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>,
  feed: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M5 6h14M5 12h9M5 18h14" /></svg>,
  customize: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></svg>,
  city: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20V9l6-4v15M10 20V9h9v11M2 20h20M13.5 13H16M13.5 16H16" /></svg>,
  you: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6" /><path d="M5 20c0-4 3-6 7-6s7 2 7 6" /></svg>,
  check: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>,
  play: <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>,
  external: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17L17 7" /><path d="M8 7h9v9" /></svg>,
  close: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>,
  arrow: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="M13 6l6 6-6 6" /></svg>,
  logo: (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      <rect width="28" height="28" rx="7" fill="#1E2952" />
      <circle cx="14" cy="11" r="5" fill="#E9B949" />
      <path d="M6 18c2.7-2 5.3 2 8 0s5.3 2 8 0M6 22c2.7-2 5.3 2 8 0s5.3 2 8 0" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  ),
}

export function TypeTag({ type }: { type: ContentType }) {
  const { t } = useTranslation()
  return <span className="tag">{t(`types.${type}`)}</span>
}

/** v0.20.2: on Tú's pages, Back always goes up to Tú (not to whatever screen came before, e.g. Música). */
function backUp() {
  if (window.location.pathname.startsWith('/tu/')) go('you')
  else back()
}

export function Header({ title, onBack = backUp, right }: { title: string; onBack?: () => void; right?: ReactNode }) {
  const { t } = useTranslation()
  return (
    <SkyStrip height={100} bar={{ title, onBack, backLabel: t('nav.back') }}>
      <header className="sub-header on-strip">
        <button className="icon-btn" aria-label={t('nav.back')} onClick={onBack}>
          {Icon.back}
        </button>
        <h1 className="vt-title">{title}</h1>
        {right ? <div className="sub-header-right">{right}</div> : null}
      </header>
    </SkyStrip>
  )
}

/** v0.17: three tabs — Feed (news) · Ciudad (plans, with a city that has it) · Tú (settings and the app). */
/**
 * The tab bar (v0.33: one for the whole app, under the tab panes). A small sun dot sits under the active tab and
 * glides to the next one (a CSS transition). `onTab` decides where a tap goes (App: the tab as you left it, or its
 * first page when it's the tab you're on).
 */
export function BottomNav({ active, onTab }: { active: Tab; onTab: (tab: Tab) => void }) {
  const { t } = useTranslation()
  const { settings } = useApp()
  const tabs: { id: Tab; icon: ReactNode }[] = [
    { id: 'feed', icon: Icon.feed },
    ...(hasCityTab(settings.city) && settings.cityTab !== false ? [{ id: 'city' as Tab, icon: Icon.city }] : []),
    { id: 'you', icon: Icon.you },
  ]
  const index = Math.max(0, tabs.findIndex((tab) => tab.id === active))
  const at = (i: number) => `${((i + 0.5) / tabs.length) * 100}%`
  return (
    <nav className={`bottom-nav${tabs.length > 2 ? ' three' : ''}`} aria-label="Main">
      <span className="tab-dot" aria-hidden="true" style={{ left: at(index) }} />
      {tabs.map((tab) => (
        <button key={tab.id} className={tab.id === active ? 'active' : ''} aria-current={tab.id === active ? 'page' : undefined} onClick={() => onTab(tab.id)}>
          {tab.icon}
          {t(`nav.${tab.id}`)}
        </button>
      ))}
    </nav>
  )
}

/**
 * v0.40.1/v0.41 — for someone who hasn't made Balcó theirs yet: in place of the tab bar, the name and one quiet
 * way in ("Hazlo tuyo", a sheet over the page). No pitch here.
 */
export function VisitorBar() {
  const { t } = useTranslation()
  return (
    <nav className="bottom-nav visitor-nav" aria-label="Balcó">
      <span className="visitor-brand">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <circle cx="12" cy="11" r="5" fill="#f2b441" />
          <path d="M2 17c3 0 3-1.6 5-1.6s2 1.6 5 1.6 3-1.6 5-1.6 2 1.6 5 1.6" fill="none" stroke="#5b86b8" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        Balcó
      </span>
      <button className="visitor-start" onClick={openMakeYours}>
        {t('makeYours.open')}
      </button>
    </nav>
  )
}

/** v0.18: the thumb carries a small sun when on (the moon in the evening theme); a short glow only when tapped. */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  const [tapped, setTapped] = useState(false)
  return (
    <button role="switch" aria-checked={checked} aria-label={label} className={`switch ${checked ? 'on' : ''}${tapped ? ' tapped' : ''}`} onClick={() => { setTapped(true); onChange(!checked) }}>
      <span />
    </button>
  )
}

/** v0.18: the selected part's background glides to the one you tap (it doesn't move when the page opens). */
export function Segmented<T extends string | number>({ options, value, onChange, label, dark }: { options: { value: T; label: string; lang?: string }[]; value: T; onChange: (v: T) => void; label: string; dark?: boolean }) {
  const box = useRef<HTMLDivElement | null>(null)
  const glide = useRef<HTMLSpanElement | null>(null)
  const placed = useRef(false)
  const index = options.findIndex((o) => o.value === value)
  useLayoutEffect(() => {
    const place = () => {
      const el = box.current?.querySelectorAll<HTMLElement>('button')[index]
      const g = glide.current
      if (!g) return
      if (!el) {
        g.style.opacity = '0'
        return
      }
      g.style.opacity = '1'
      g.style.width = `${el.offsetWidth}px`
      g.style.height = `${el.offsetHeight}px`
      g.style.transform = `translate(${el.offsetLeft}px, ${el.offsetTop}px)`
    }
    const g = glide.current
    if (g && !placed.current) g.style.transition = 'none'
    place()
    if (g && !placed.current) {
      void g.offsetWidth
      g.style.transition = ''
      placed.current = true
    }
    if (typeof ResizeObserver === 'undefined' || !box.current) return
    const ro = new ResizeObserver(place)
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [index, options.length])
  return (
    <div ref={box} role="radiogroup" aria-label={label} className={`segmented has-glide ${dark ? 'dark' : ''}`}>
      <span ref={glide} className="seg-glide" aria-hidden="true" />
      {options.map((o) => (
        <button key={String(o.value)} lang={o.lang} role="radio" aria-checked={o.value === value} className={o.value === value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function LangSwitch({ value, onChange, dark }: { value: Lang; onChange: (l: Lang) => void; dark?: boolean }) {
  return (
    <Segmented
      label="Idioma · Language · Idioma"
      dark={dark}
      value={value}
      onChange={onChange}
      options={[
        { value: 'es', label: 'ES' },
        { value: 'en', label: 'EN' },
        { value: 'ca', label: 'CA' },
      ]}
    />
  )
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}
