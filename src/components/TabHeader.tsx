import type { ReactNode } from 'react'
import { SkyStrip } from './Sky'

/** How tall the sky and its balcony are on the three tabs (Hoy measures its own: it can carry the new-version line). */
export const HEAD_H = 214

/**
 * v0.54 — the top of a tab: the balcony with the sea (Tú) or the city (Ciudad) behind it, the title and one line.
 * `heading`: on Ciudad's sections the page's real heading is the section («Cine») while the sky keeps saying the city.
 */
export function TabHeader({ title, heading, sub, view, windowsOn, bar, children }: { title: string; heading?: string; sub?: ReactNode; view: 'sea' | 'city'; windowsOn?: boolean; bar?: { title: string }; children?: ReactNode }) {
  return (
    <SkyStrip height={HEAD_H} balcony={view} windowsOn={windowsOn} bar={bar}>
      <header className="head">
        {heading ? <><h1 className="sr-only">{heading}</h1><p className="head-title" aria-hidden="true">{title}</p></> : <h1 className="head-title">{title}</h1>}
        {sub ? <p className="head-sub">{sub}</p> : null}
        {children}
      </header>
    </SkyStrip>
  )
}
