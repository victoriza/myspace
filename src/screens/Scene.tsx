import { useEffect, useState, type ReactNode } from 'react'
import { SkyStrip } from '../components/Sky'

/** The balcony, filling the phone: the opening, Buenos días and (shorter) Hecho por hoy share it with the tabs. */
/** The opening stands closer to the railing than the tabs do. */
export const CLOSE = 1.3
export function useTall() {
  const [h, setH] = useState(() => window.innerHeight)
  useEffect(() => {
    const on = () => setH(window.innerHeight)
    addEventListener('resize', on)
    return () => removeEventListener('resize', on)
  }, [])
  return h
}
export function BalconyScene({ view, height, children, className = '', windowsOn }: { view: 'sea' | 'city'; height: number; children: ReactNode; className?: string; windowsOn?: boolean }) {
  return <SkyStrip height={height} balcony={view} className={`scene ${className}`} windowsOn={windowsOn}><div className="head scene-head">{children}</div></SkyStrip>
}
