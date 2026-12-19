import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { dayPart } from '../lib/daytime'
import { cityById } from '../lib/sun'
import { kindOf } from '../lib/weather'
import { useApp } from '../state'
import { useNow, useSkyScene } from '../components/Sky'
import { SEA_H } from '../lib/balcony'
import { skyText } from '../lib/sky'
import { BalconyScene, CLOSE, useTall } from './Scene'

/** Opening the app: the balcony at this hour. Then it goes up to its place and the page comes with it (`leaving`). */
export function Loading({ leaving = false, onGone }: { leaving?: boolean; onGone?: () => void }) {
  const { t } = useTranslation()
  const { settings, weather } = useApp()
  const tall = useTall()
  const messages = t('loading.messages', { returnObjects: true }) as string[]
  const [i, setI] = useState(-1)
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % messages.length), 2600)
    return () => clearInterval(id)
  }, [messages.length])
  const ink = skyText(useSkyScene(tall / CLOSE - SEA_H, useNow()), tall / CLOSE - SEA_H).heroInk
  const city = cityById(settings.city)
  const place = city ? [city.name, weather ? t('weather.line', { temp: weather.temp, kind: t(`weather.kinds.${kindOf(weather.code, weather.cloud)}`) }) : null].filter(Boolean).join(', ') : ''
  return (
    <div className={`opening${leaving ? ' leaving' : ''}`} role="status" aria-live="polite" style={{ '--up': `${tall - 214}px`, color: ink } as never} onAnimationEnd={(e) => { if (e.animationName === 'sf-open-up') onGone?.() }}>
      <div className="opening-move"><BalconyScene view="sea" height={tall / CLOSE}>{null}</BalconyScene></div>
      <OpeningWords title={t(`greeting.${dayPart()}`)} sub={i >= 0 && !leaving ? messages[i] : place} k={i} />
    </div>
  )
}
function OpeningWords({ title, sub, k }: { title: string; sub: string; k: number }) {
  return <div className="opening-words"><h1 className="head-title">{title}</h1><p key={k} className="head-sub">{sub}</p></div>
}
