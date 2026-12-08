import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import type { SkyEvent, TonightSky } from '../lib/skyevents'
import { cityById } from '../lib/sun'
import { moonPath, moonPhase } from '../lib/weather'
import { useApp } from '../state'

/** "21:05" from a Date (the phone's clock). */
export const hhmm = (d: Date) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
/** Spanish and Catalan say "a la 1:00" but "a las 2:00": the 1 o'clock hour gets its own wording. */
const one = (d: Date) => (d.getHours() === 1 ? 'h1' : undefined)

/** Tonight's sky, computed on the phone (loaded on demand). */
export function useTonightSky(open = true): TonightSky | null {
  const { settings } = useApp()
  const city = cityById(settings.city)
  const [sky, setSky] = useState<TonightSky | null>(null)
  useEffect(() => {
    if (!open || !city) return
    let alive = true
    void import('../lib/skyevents').then((m) => alive && setSky(m.tonightSky(new Date(), city.lat, city.lon)))
    return () => {
      alive = false
    }
  }, [open, city])
  return sky
}

/** The line that tells one event (tonight, or in the "next" list with `short`). */
export function eventText(e: SkyEvent, t: TFunction, short = false): string {
  switch (e.kind) {
    case 'meteors': {
      const name = t(`tonight.showers.${e.id}`)
      if (short) return t('tonight.ev.meteorsShort', { name })
      const at = new Date(e.date)
      at.setHours(e.from, 0, 0, 0)
      return t('tonight.ev.meteors', { name, dir: t(`tonight.at.${e.dir}`), time: hhmm(at), context: one(at) })
    }
    case 'fullMoon':
      return short ? t('tonight.ev.fullMoonShort') : t('tonight.ev.fullMoon')
    case 'season':
      return short ? t(`tonight.ev.seasonShort.${e.id}`) : t(`tonight.ev.season.${e.id}`)
    case 'solarEclipse':
      return short ? t(`tonight.ev.solarShort.${e.eclipse}`, { percent: e.percent }) : t(`tonight.ev.solar.${e.eclipse}`, { percent: e.percent, time: hhmm(e.date) })
    case 'lunarEclipse':
      return short ? t(`tonight.ev.lunarShort.${e.eclipse}`) : t(`tonight.ev.lunar.${e.eclipse}`, { time: hhmm(e.date), context: one(e.date) })
  }
}

/**
 * v0.24 — "El cielo de esta noche": a sheet over the Feed with tonight's sky over your city — sunset and sunrise,
 * the moon (phase, when it rises or sets), the planets you can see and where, tonight's event and the next ones.
 * A native <dialog> (focus stays inside, Escape closes); it rises slowly and fades out.
 */
export function TonightSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, i18n } = useTranslation()
  const { weather } = useApp()
  const ref = useRef<HTMLDialogElement | null>(null)
  const sky = useTonightSky(open)
  const [closing, setClosing] = useState(false)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      setClosing(false)
      d.showModal?.()
    }
  }, [open])
  const close = () => {
    if (closing) return
    const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
    setClosing(true)
    setTimeout(() => {
      ref.current?.close()
      setClosing(false)
      onClose()
    }, reduce ? 0 : 380)
  }
  const day = new Intl.DateTimeFormat(i18n.language, { weekday: 'short', day: 'numeric', month: 'short' })
  const now = new Date()
  const cloudy = !!weather && weather.cloud >= 70
  return (
    <dialog
      ref={ref}
      className={`tonight-sheet${closing ? ' closing' : ''}`}
      aria-labelledby="tonight-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      {open ? (
        <div className="tonight-inner">
          <div className="tonight-head">
            <h2 id="tonight-title">{t('tonight.title')}</h2>
            <button className="icon-btn tonight-close" aria-label={t('tonight.close')} onClick={close}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </div>
          {!sky ? (
            <p className="tonight-wait" role="status">{t('tonight.wait')}</p>
          ) : (
            <>
              {sky.tonight.length ? (
                <section className="tonight-event" aria-label={t('tonight.tonightLabel')}>
                  {sky.tonight.map((e, i) => (
                    <p key={i}>{eventText(e, t)}</p>
                  ))}
                </section>
              ) : null}
              <ul className="tonight-list">
                <li>
                  <span className="tonight-icon" aria-hidden="true">
                    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#F6C35A" strokeWidth="1.8" strokeLinecap="round"><path d="M3 17h18" /><path d="M7.5 17a4.5 4.5 0 0 1 9 0" /><path d="M12 7v2M5.6 10.6l1.4 1.4M18.4 10.6 17 12" /></svg>
                  </span>
                  <span className="tonight-text">
                    <strong>{t('tonight.sun')}</strong>
                    <span>
                      {[sky.sunset && sky.sunset > now ? t('tonight.sunset', { time: hhmm(sky.sunset) }) : null, sky.sunrise ? t('tonight.sunrise', { time: hhmm(sky.sunrise) }) : null].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                </li>
                <li>
                  <span className="tonight-icon" aria-hidden="true">
                    <svg width="34" height="34" viewBox="0 0 30 30"><circle cx="15" cy="15" r="15" fill="rgba(243,230,190,0.14)" /><path d={moonPath(moonPhase(now), 15)} fill="#F3E6BE" /></svg>
                  </span>
                  <span className="tonight-text">
                    <strong>{t(`tonight.moon.${sky.moon.name}`)}</strong>
                    <span>
                      {[t('tonight.lit', { n: sky.moon.lit }), moonTimes(sky, now, t)].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                </li>
              </ul>
              <h3 className="tonight-h3">{t('tonight.planets')}</h3>
              {sky.planets.length ? (
                <ul className="tonight-list tonight-planets">
                  {sky.planets.map((p) => (
                    <li key={p.id}>
                      <span className={`tonight-dot p-${p.id}`} aria-hidden="true" />
                      <span className="tonight-text">
                        <strong>{t(`tonight.planet.${p.id}`)}{p.bright ? <span className="tonight-bright"> · {t('tonight.bright')}</span> : null}</strong>
                        <span>
                          {p.when === 'rises'
                            ? `${t(`tonight.by.${p.dir}`)} · ${t('tonight.rises', { time: hhmm(p.from), context: one(p.from) })}`
                            : `${t(`tonight.at.${p.dir}`)} · ${p.allNight ? t('tonight.allNight') : t('tonight.until', { time: hhmm(p.until), context: one(p.until) })}`}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="tonight-none">{t('tonight.noPlanets')}</p>
              )}
              {cloudy ? <p className="tonight-cloudy">{t('tonight.cloudy')}</p> : null}
              {sky.next.length ? (
                <>
                  <h3 className="tonight-h3">{t('tonight.next')}</h3>
                  <ul className="tonight-next">
                    {sky.next.map((e, i) => (
                      <li key={i}>
                        <span className="tonight-date">{day.format(e.date)}</span>
                        <span>{eventText(e, t, true)}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </dialog>
  )
}

function moonTimes(sky: TonightSky, now: Date, t: TFunction): string | null {
  const { rise, set } = sky.moon
  // Whichever comes next tonight (before 6:00 tomorrow).
  const limit = new Date(now)
  limit.setHours(now.getHours() < 6 ? 6 : 30, 0, 0, 0)
  const soon = [rise && rise > now && rise < limit ? { k: 'moonRise', d: rise } : null, set && set > now && set < limit ? { k: 'moonSet', d: set } : null]
    .filter((x): x is { k: string; d: Date } => !!x)
    .sort((a, b) => a.d.getTime() - b.d.getTime())
  return soon.length ? t(`tonight.${soon[0].k}`, { time: hhmm(soon[0].d), context: one(soon[0].d) }) : null
}
