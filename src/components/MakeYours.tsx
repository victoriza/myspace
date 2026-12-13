import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from './ui'
import { CityChoice } from '../screens/YouSettings'
import { cityPatch, interestPatch } from '../lib/sources'
import { INTERESTS } from '../lib/types'
import { go } from '../router'
import { useApp } from '../state'

/**
 * v0.41 — "Hazlo tuyo". Balcó is open by design: someone new sees the Feed and Ciudad as they are, and makes it
 * theirs only if they want — here, in one sheet over the page: the city (Barcelona already picked) and what they
 * like (the starting interests already on). "Listo" keeps it, and the Feed prepares itself. Sources aren't picked
 * here: the interests bring them (Tú → Tu feed changes them later).
 */
const OPEN = 'sf:make-yours'
export const openMakeYours = () => window.dispatchEvent(new Event(OPEN))

export function MakeYoursSheet() {
  const { t } = useTranslation()
  const { settings, updateSettings, refresh, markFeedChanged } = useApp()
  const ref = useRef<HTMLDialogElement | null>(null)
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  useEffect(() => {
    const on = () => setOpen(true)
    window.addEventListener(OPEN, on)
    return () => window.removeEventListener(OPEN, on)
  }, [])
  useEffect(() => {
    const d = ref.current
    if (open && d && !d.open) {
      setClosing(false)
      d.showModal?.()
    }
  }, [open])
  const close = (then?: () => void) => {
    if (closing) return
    const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
    setClosing(true)
    setTimeout(() => {
      ref.current?.close()
      setClosing(false)
      setOpen(false)
      then?.()
    }, reduce ? 0 : 380)
  }
  const topicsOff = settings.topicsOff ?? []
  const count = INTERESTS.filter((x) => !topicsOff.includes(x)).length
  const done = () =>
    close(() => {
      updateSettings({ onboarded: true })
      markFeedChanged()
      void refresh({ force: true })
    })

  return (
    <dialog
      ref={ref}
      className={`make-sheet${closing ? ' closing' : ''}`}
      aria-labelledby="make-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      {open ? (
        <div className="make-inner">
          <span className="make-grip" aria-hidden="true" />
          <h2 id="make-title">{t('makeYours.title')}</h2>
          <h3 className="section-label" id="make-city">{t('makeYours.city')}</h3>
          <CityChoice labelledBy="make-city" pick={(id) => updateSettings(cityPatch(settings, { city: id }), { silent: true })} />
          <h3 className="section-label" id="make-likes">{t('makeYours.likes')}</h3>
          <div className="interest-chips" role="group" aria-labelledby="make-likes">
            {INTERESTS.map((topic) => {
              const on = !topicsOff.includes(topic)
              return (
                <button key={topic} className={`chip interest ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => updateSettings(interestPatch(settings, topic), { silent: true })}>
                  {on ? Icon.check : null}
                  {t(`interests.${topic}`)}
                </button>
              )
            })}
          </div>
          <div className="make-foot">
            <button className="btn-primary" disabled={!count} onClick={done}>{count ? t('makeYours.done') : t('onboard.pickOne')}</button>
            <button className="btn-link" onClick={() => close(() => go('why'))}>{t('why.title')}</button>
          </div>
        </div>
      ) : null}
    </dialog>
  )
}
