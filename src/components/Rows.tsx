import type { CSSProperties, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

/**
 * v0.54 — the pieces every screen is made of (Victor: "super unified and consistent"). One card, one row, one big
 * card, one heading; the distances live in 00-base.css (--edge, --in, --text, --gap, --under, --tile) and the look in
 * 21-pieces.css. A new screen is built from these, never from a box of its own.
 */

/** What a row is about: it picks the tile's colour and, when there's no time to show, its icon. */
export type Tone = 'cine' | 'escena' | 'musica' | 'comer' | 'libro' | 'expo' | 'feria' | 'plan' | 'neutral'

const draw = (d: ReactNode) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
)
/** One family of line icons for the tiles. */
export const TileIcon = {
  cine: draw(<><rect x="3" y="5" width="18" height="12" rx="1.5" /><path d="M8 21h8M10 8.6v4.8l4-2.4z" /></>),
  escena: draw(<><path d="M9 4h6v7a3 3 0 0 1-6 0z" /><path d="M6 10.5a6 6 0 0 0 12 0M12 16.5V21M8.5 21h7" /></>),
  musica: draw(<><path d="M9 18V6l10-2v12" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="16.5" cy="16" r="2.5" /></>),
  comer: draw(<path d="M7 3v7a2.5 2.5 0 0 0 5 0V3M9.5 3v18M17 3c-2 1-3 4-3 7s1 3 3 3v8" />),
  bar: draw(<path d="M7 4h10l-1.5 16h-7zM7.6 10h8.8" />),
  libro: draw(<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14" />),
  expo: draw(<><rect x="4" y="4" width="16" height="13" rx="1" /><path d="m4 14 5-4 4 3 3-2 4 3M8 21l4-4 4 4" /></>),
  feria: draw(<path d="M4 11v9h16v-9M3 10l2-6h14l2 6c0 2.7-4 2.7-4.5 0 0 2.7-4.5 2.7-4.5 0 0 2.7-4.5 2.7-4.5 0C7 12.7 3 12.7 3 10z" />),
  plan: draw(<><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></>),
  walk: draw(<><path d="M3 20l6-10 4 6 3-4 5 8z" /><circle cx="17" cy="6" r="2" /></>),
  sunset: draw(<path d="M3 18h18M7.5 18a4.5 4.5 0 0 1 9 0M12 8v2M5.6 11.6 7 13M18.4 11.6 17 13M8 21.5h8" />),
  sun: draw(<><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></>),
  city: draw(<path d="M4 20V9l6-4v15M10 20V9h9v11M2 20h20M13.5 13H16M13.5 16H16" />),
  moon: draw(<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />),
  sky: draw(<path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.3 1.5A3.3 3.3 0 0 0 7 18z" />),
  lang: draw(<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>),
  heart: draw(<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z" />),
  share: draw(<path d="M12 15V4M8 7.5 12 3.5l4 4M6 12v8h12v-8" />),
  phone: draw(<><rect x="6.5" y="3" width="11" height="18" rx="2.5" /><path d="M12 7.5v6M9.5 11l2.5 2.5 2.5-2.5" /></>),
  info: draw(<><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>),
  why: draw(<path d="M3 18c2-1.3 4 1.3 6 0s4 1.3 6 0 4 1.3 6 0M7.5 14.5a4.5 4.5 0 0 1 9 0M12 5.5v2M5.6 8.6 7 10M18.4 8.6 17 10" />),
  news: draw(<path d="M12 3.5c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7zM18.5 17v4M16.5 19h4" />),
  person: draw(<><circle cx="12" cy="8" r="3.6" /><path d="M5 20c0-4 3-6 7-6s7 2 7 6" /></>),
  map: draw(<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6zM9 4v14M15 6v14" />),
  ticket: draw(<path d="M3.5 7h17v3.2a2 2 0 0 0 0 3.6V17h-17v-3.2a2 2 0 0 0 0-3.6zM14.5 7v10" />),
  link: draw(<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7L12 7M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7L12 17" />),
  star: draw(<path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8-4.2-4.1 5.9-.9z" />),
  past: draw(<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>),
  lock: draw(<><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>),
  check: draw(<path d="M5 12.5 10 17l9-10" />),
}
export type TileIconName = keyof typeof TileIcon

/** The square on the left of every row: a time, a day, an icon or a photo. */
export function Tile({ tone = 'neutral', children, className = '' }: { tone?: Tone; children?: ReactNode; className?: string }) {
  return <span className={`tile k-${tone} ${className}`}>{children}</span>
}

/** A day as a tile: the number and the short weekday. */
export function DayTile({ n, weekday, tone = 'neutral' }: { n: number; weekday: string; tone?: Tone }) {
  return <Tile tone={tone} className="tile-day"><strong>{n}</strong><span>{weekday}</span></Tile>
}

/** Parts of a row's quiet line, as a plain sentence: «Harlem Jazz Club, el Gòtic, gratis». */
export const line = (...parts: (string | number | null | undefined | false)[]) => parts.filter(Boolean).join(', ')

/** A heading on the page and, under it, one card that holds its rows. */
export function Group({ id, title, side, level = 2, children, className = '', nav, lang, style }: { id?: string; title?: ReactNode; side?: ReactNode; level?: 2 | 3; children?: ReactNode; className?: string; /** Links out of the page: a landmark of their own. */ nav?: boolean; lang?: string; style?: CSSProperties }) {
  const H = level === 2 ? 'h2' : 'h3'
  const Box = nav ? 'nav' : 'section'
  return (
    <Box className={`group ${className}`} aria-labelledby={title && id ? id : undefined} style={style}>
      {title ? <div className="group-head"><H id={id} lang={lang}>{title}</H>{side ? <span className="group-side">{side}</span> : null}</div> : null}
      <div className="card group-card">{children}</div>
    </Box>
  )
}

const chevron = <svg className="row-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
const outward = <svg className="row-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>
export const RowEnd = { chevron, outward }

/**
 * One row: the tile, a title, one quiet line and, at the end, what you can do (save, go). The whole row is the target:
 * the link or the button stretches over it, and `end` sits above.
 */
export function ListRow({ lead, title, meta, end, href, external, onClick, expanded, lang, dot, className = '', as: As = 'li', dataItem, below }: {
  lead: ReactNode
  title: ReactNode
  meta?: ReactNode
  end?: ReactNode
  href?: string
  external?: boolean
  onClick?: () => void
  expanded?: boolean
  lang?: string
  /** The gold dot of something not read yet, with its name for screen readers. */
  dot?: string
  className?: string
  as?: 'li' | 'div'
  dataItem?: string
  /** Something that belongs to this row and to nothing else (a bar near the concert): under its words. */
  below?: ReactNode
}) {
  const { t } = useTranslation()
  const text = (
    <>
      <span className="row-name" lang={lang}>{title}</span>
      {meta || dot ? <span className="row-meta">{dot ? <span className="row-dot" role="img" aria-label={dot} /> : null}{meta}</span> : null}
    </>
  )
  return (
    <As className={`list-row ${className}`} data-item={dataItem}>
      {lead}
      {href ? (
        external ? <a className="row-main" href={href} target="_blank" rel="noopener noreferrer">{text}<span className="sr-only"> {t('cityTab.opensSite')}</span></a> : <a className="row-main" href={href}>{text}</a>
      ) : onClick ? (
        <button className="row-main" onClick={onClick} aria-expanded={expanded}>{text}</button>
      ) : (
        <span className="row-main">{text}</span>
      )}
      {end === undefined ? (href ? (external ? outward : chevron) : onClick ? chevron : null) : end}
      {below ? <div className="row-below">{below}</div> : null}
    </As>
  )
}

/** The first card of a film, a show, a room, a place or a book: what it is, in one row, and its bookmark. */
export function DetailHead({ icon, tone, title, meta, end = null }: { icon: TileIconName; tone: Tone; title: ReactNode; meta?: ReactNode; end?: ReactNode }) {
  return <div className="card group-card detail-head"><ListRow as="div" lead={<Tile tone={tone}>{TileIcon[icon]}</Tile>} title={title} meta={meta} end={end} /></div>
}

/** The one big picture of a screen: framed like everything else, its words underneath. */
export function BigCard({ art, title, meta, end, href, external, onClick, lang, dot, level = 2, className = '', dataItem, below }: {
  art: ReactNode
  title: ReactNode
  meta?: ReactNode
  end?: ReactNode
  href?: string
  external?: boolean
  onClick?: () => void
  lang?: string
  dot?: string
  level?: 2 | 3
  className?: string
  dataItem?: string
  below?: ReactNode
}) {
  const { t } = useTranslation()
  const H = level === 2 ? 'h2' : 'h3'
  return (
    <section className={`card big-card ${className}`} data-item={dataItem}>
      <div className="big-art">{art}</div>
      <div className="big-text">
        <div className="big-words">
          <H className="big-title" lang={lang}>
            {href ? (
              external ? <a className="big-link" href={href} target="_blank" rel="noopener noreferrer">{title}<span className="sr-only"> {t('cityTab.opensSite')}</span></a> : <a className="big-link" href={href}>{title}</a>
            ) : onClick ? <button className="big-link" onClick={onClick}>{title}</button> : title}
          </H>
          {meta || dot ? <p className="row-meta">{dot ? <span className="row-dot" role="img" aria-label={dot} /> : null}{meta}</p> : null}
        </div>
        {end}
      </div>
      {below ? <div className="row-below">{below}</div> : null}
    </section>
  )
}

/** The end of a page: the sun on the water and one line. */
export function EndMark({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="end-mark">
      <svg width="70" height="34" viewBox="0 0 70 34" aria-hidden="true"><path className="end-mark-sun" d="M21 22a14 14 0 0 1 28 0Z" /><path d="M4 25q8-5 16 0t16 0 16 0 14 0" fill="none" stroke="#7DADC6" strokeWidth="2" strokeLinecap="round" /></svg>
      <strong>{title}</strong>
      {text ? <span>{text}</span> : null}
      {children}
    </div>
  )
}
