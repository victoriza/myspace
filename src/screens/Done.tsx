import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Rose } from '../components/Cosy'
import { EndMark, Group, line, ListRow, Tile, TileIcon } from '../components/Rows'
import { SkyStrip } from '../components/Sky'
import { eventText, hhmm, TonightSheet, useTonightSky } from '../components/SkySheet'
import { hasCityTab } from '../lib/cityweek'
import { festaDay } from '../lib/festes'
import { sayingFor } from '../lib/sayings'
import { clearClosedDay } from '../lib/storage'
import { cityById, clock, duskOf, sunTimes } from '../lib/sun'
import { kindOf } from '../lib/weather'
import { go } from '../router'
import { useApp } from '../state'
import { isEvening, tonightFor, TonightRow, usePlanTitle } from './city/Tonight'

/** How tall the evening is: the words, the season's saying and the city under them. */
const EVENING_H = 336
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/**
 * "Hecho por hoy" (v0.55): the day ends on the balcony where it began. Whatever the hour, the sky slowly darkens and
 * the city lights up; then tonight's plan (if there is one), tomorrow's sun and tonight's sky, in the app's own rows.
 * Plays once; "reduce motion" shows the evening.
 */
export function Done() {
  const { t, i18n } = useTranslation()
  const { settings, weather } = useApp()
  const [now] = useState(() => new Date())
  const [skyOpen, setSkyOpen] = useState(false)
  const city = cityById(settings.city)
  const view = hasCityTab(settings.city) ? 'city' : 'sea'
  // Already dark → the sky as it is; by day → today's dusk comes over it.
  const dusk = duskOf(now, city)

  // v0.24: one line from tonight's sky (an event, else the moon), a saying for the season, the festa of the day.
  const sky = useTonightSky()
  const skyLine = (() => {
    if (!sky) return null
    if (sky.tonight.length) return eventText(sky.tonight[0], t)
    const moon = t(`tonight.moon.${sky.moon.name}`)
    const rise = sky.moon.rise && sky.moon.rise > now && sky.moon.rise.getDate() === now.getDate() ? sky.moon.rise : null
    return line(moon, rise ? t('tonight.moonRise', { time: hhmm(rise), context: rise.getHours() === 1 ? 'h1' : undefined }) : t('tonight.lit', { n: sky.moon.lit }))
  })()
  const saying = sayingFor(now, i18n.language as 'es')
  const festa = festaDay(now, settings.city)
  const rise = city ? sunTimes(new Date(now.getTime() + 86400000), city.lat, city.lon)?.rise : undefined
  const fc = weather?.tomorrow
  const plan = tonightFor(settings, now, true)
  const next = plan?.kind === 'planTomorrow' ? plan : null
  const tonight = next ? null : plan
  const evening = tonight && isEvening(tonight) ? tonight : null
  const planTitle = usePlanTitle(tonight, settings)

  return (
    <div className="screen day-done">
      <div className="done-evening">
        {dusk ? <div className="done-before" aria-hidden="true"><SkyStrip height={EVENING_H} balcony={view} at={now} /></div> : null}
        <SkyStrip height={EVENING_H} balcony={view} at={dusk ?? now} className={dusk ? 'done-dusk' : ''}>
          <header className="head done-words">
            <h1 className="head-title">{t('done.title')}</h1>
            <p className="head-sub">{t('done.text')}</p>
            {festa ? <p className="head-sub">{t(`festa.${festa}`)}{festa === 'santjordi' ? <Rose size={18} /> : null}</p> : null}
            {saying ? (
              <figure className="done-saying">
                <blockquote lang={saying.lang}>{saying.text}</blockquote>
                <figcaption className="sr-only">{saying.translated ? t(`done.sayingFrom.${saying.from}`) : saying.lang !== i18n.language ? t(`done.sayingFrom.${saying.lang}`) : t('done.saying')}</figcaption>
              </figure>
            ) : null}
          </header>
        </SkyStrip>
      </div>
      <main className="page-main">
        {tonight && !evening ? <Group id="done-plan" title={planTitle}><TonightRow plan={tonight} /></Group> : null}
        {evening || skyLine ? (
          <Group id="done-tonight" title={t('cityTab.live.tonight')}>
            {evening ? <TonightRow plan={evening} /> : null}
            {skyLine ? <ListRow as="div" className="sky-row" lead={<Tile tone="cine">{TileIcon.moon}</Tile>} title={t('tonight.title')} meta={skyLine} onClick={() => setSkyOpen(true)} /> : null}
          </Group>
        ) : null}
        {next || rise !== undefined ? (
          <Group id="done-tomorrow" title={t('done.tomorrow')}>
            {next ? <TonightRow plan={next} /> : null}
            {rise !== undefined ? <ListRow as="div" lead={<Tile tone="feria">{TileIcon.sun}</Tile>} title={t('done.tomorrowRise', { time: clock(rise) })} meta={fc ? t('done.tomorrowWeather', { kind: cap(t(`weather.kinds.${kindOf(fc.code)}`)), max: fc.max }) : undefined} /> : null}
          </Group>
        ) : null}
        <EndMark title={t('done.opens', { hour: settings.openHour })}>
          <button className="btn-link finish-link" onClick={() => { clearClosedDay(); go() }}>{t('done.lookBack')}</button>
        </EndMark>
      </main>
      <TonightSheet open={skyOpen} onClose={() => setSkyOpen(false)} />
    </div>
  )
}
