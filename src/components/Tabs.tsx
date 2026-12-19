import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { reducedMotion } from '../lib/motion'
import { Glide } from './Glide'

/**
 * v0.54 — the plain words under the balcony (Hoy's kinds, Ciudad's sections): one row that stays at the top as you
 * scroll, with a short line under the one you're on (it glides). With `href` they're links, without it a choice.
 */
export interface TabItem {
  id: string
  label: string
  href?: string
}
export function Tabs({ label, active, items, onPick, end }: { label: string; active: string; items: TabItem[]; onPick?: (id: string) => void; end?: ReactNode }) {
  const sentinel = useRef<HTMLDivElement | null>(null)
  const row = useRef<HTMLDivElement | null>(null)
  const [stuck, setStuck] = useState(false)
  useEffect(() => {
    const el = sentinel.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 0))
    io.observe(el)
    return () => io.disconnect()
  }, [])
  // The one you're on is always in view, with its neighbours showing.
  const first = useRef(true)
  useEffect(() => {
    const box = row.current
    const on = box?.querySelector<HTMLElement>(`[data-glide="${CSS.escape(active)}"]`)
    if (box && on) box.scrollTo({ left: on.offsetLeft - (box.clientWidth - on.offsetWidth) / 2, behavior: first.current || reducedMotion() ? 'auto' : 'smooth' })
    first.current = false
  }, [active])
  const links = items.some((i) => i.href)
  const inner = (
    <>
      <Glide active={active} className="tab-line" />
      {items.map((i) =>
        i.href ? (
          <a key={i.id} data-glide={i.id} data-tab={i.id} href={i.href} className={`tab${i.id === active ? ' on' : ''}`} aria-current={i.id === active ? 'page' : undefined} onClick={(e: MouseEvent) => onPick && !e.metaKey && !e.ctrlKey && onPick(i.id)}>{i.label}</a>
        ) : (
          <button key={i.id} data-glide={i.id} data-tab={i.id} role="radio" aria-checked={i.id === active} className={`tab${i.id === active ? ' on' : ''}`} onClick={() => onPick?.(i.id)}>{i.label}</button>
        ),
      )}
    </>
  )
  return (
    <>
      <div ref={sentinel} className="tabs-sentinel" aria-hidden="true" />
      <div className={`tabs${stuck ? ' stuck' : ''}`}>
        {links ? <nav ref={row as never} className="tabs-row" aria-label={label}>{inner}</nav> : <div ref={row} className="tabs-row" role="radiogroup" aria-label={label}>{inner}</div>}
        {end}
      </div>
    </>
  )
}
