import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { autoStartSea, muteSea, onSeaChange, playSeaByYou, seaPlaying, stopSea } from '../lib/sea'

/**
 * v0.24 — the sound of the sea while this screen is open (only when its switch is on in Tú → Tu cielo).
 * It tries to start on its own (the screen was opened with a tap); if the browser says no, the small button starts it.
 * The button also mutes it for this visit.
 */
export function SeaSound({ enabled, className = '' }: { enabled: boolean; className?: string }) {
  const { t } = useTranslation()
  const [on, setOn] = useState(seaPlaying())
  useEffect(() => onSeaChange(setOn), [])
  useEffect(() => {
    if (!enabled) return
    autoStartSea()
    return () => stopSea()
  }, [enabled])
  if (!enabled) return null
  return (
    <button className={`icon-btn sea-btn${on ? ' on' : ''} ${className}`} aria-pressed={on} aria-label={on ? t('done.seaOff') : t('done.seaOn')} onClick={() => (on ? muteSea() : void playSeaByYou())}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path className="sea-w1" d="M2 10c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5-1" />
        <path className="sea-w2" d="M2 15c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5-1" />
        {on ? null : <path d="M4 4l16 16" />}
      </svg>
    </button>
  )
}
