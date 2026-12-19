import { useTranslation } from 'react-i18next'
import { clearClosedDay } from '../lib/storage'
import { EndMark, Group, line, ListRow, Tile, TileIcon } from '../components/Rows'
import { path } from '../lib/paths'
import { BalconyScene } from './Scene'
import { cityById, clock, sunTimes } from '../lib/sun'
import { kindOf } from '../lib/weather'
import { prunePlan, tonightPick } from '../lib/cityplan'
import { hasCityTab, ymd } from '../lib/cityweek'
import { loadCityPlan, loadCityWeek } from '../lib/storage'
import { go } from '../router'
import { useApp } from '../state'
import { festaDay } from '../lib/festes'
import { sayingFor } from '../lib/sayings'
import { eventText, hhmm, useTonightSky } from '../components/SkySheet'


/**
 * v0.16.1 — "Hecho por hoy": the sun goes down slowly into the sea and leaves its reflection on the water;
 * the stars come out; a frosted card says when the sun rises tomorrow, the forecast (if we know it) and when
 * the feed opens again. Play-once; "reduce motion" shows the finished scene.
 */
export function Done() {
  const { t, i18n } = useTranslation()
  const { settings, weather } = useApp()
  // v0.24: one line from tonight's sky (an event, else the moon), a saying for the season, the festa of the day.
  const sky = useTonightSky()
  const skyLine = (() => {
    if (!sky) return null
    if (sky.tonight.length) return eventText(sky.tonight[0], t)
    const moon = t(`tonight.moon.${sky.moon.name}`)
    const now = new Date()
    const rise = sky.moon.rise && sky.moon.rise > now && sky.moon.rise.getDate() === now.getDate() ? sky.moon.rise : null
    return rise ? `${moon} · ${t('tonight.moonRise', { time: hhmm(rise), context: rise.getHours() === 1 ? 'h1' : undefined })}` : `${moon} · ${t('tonight.lit', { n: sky.moon.lit })}`
  })()
  const saying = sayingFor(new Date(), i18n.language as 'es')
  const festa = festaDay(new Date(), settings.city)
  const city = cityById(settings.city)
  const tomorrow = new Date(Date.now() + 86400000)
  const rise = city ? sunTimes(tomorrow, city.lat, city.lon)?.rise : undefined
  const fc = weather?.tomorrow
  // v0.17: one quiet line from Ciudad — what's saved for tonight or tomorrow, else a film on this evening. No link.
  const tonight = (() => {
    if (!hasCityTab(settings.city) || settings.cityTab === false) return null
    const now = new Date()
    const week = loadCityWeek()
    const plan = prunePlan(loadCityPlan(), ymd(now))
    return tonightPick(plan && plan.city === settings.city ? plan : null, week && week.city === settings.city ? week : null, now)
  })()
  return (
    <div className="screen done2">
      <BalconyScene view={city ? 'city' : 'sea'} height={336}>
        <h1 className="head-title">{t('done.title')}</h1>
        <p className="head-sub scene-line">{t('done.text').split('\n').pop()}</p>
        {festa ? <p className="head-sub scene-line">{t(`festa.${festa}`)}</p> : null}
        {saying ? <blockquote className="scene-saying" lang={saying.lang}>{saying.text}</blockquote> : null}
      </BalconyScene>
      <main className="page-main">
        {tonight ? (
          <Group id="done-tonight" title={tonight.kind === 'planTomorrow' ? t('done.tomorrow') : 'Esta noche'}>
            <ListRow as="div" lead={<Tile tone="musica">{tonight.time ?? TileIcon.sky}</Tile>} title={tonight.title} meta={tonight.place} href={path('city/finde')} />
          </Group>
        ) : null}
        <Group id="done-tomorrow" title={t('done.tomorrow')}>
          <ListRow as="div" lead={<Tile tone="feria">{TileIcon.sun}</Tile>} title={rise !== undefined ? t('done.tomorrowRise', { time: clock(rise) }) : t('done.tomorrow')} meta={line(fc && t('done.tomorrowWeather', { kind: cap(t(`weather.kinds.${kindOf(fc.code)}`)), max: fc.max }))} />
          {skyLine ? <ListRow as="div" lead={<Tile tone="cine">{TileIcon.sky}</Tile>} title="El cielo de esta noche" meta={skyLine.replace(' · ', ', ')} onClick={() => go('sky')} /> : null}
        </Group>
        <EndMark title={t('done.opens', { hour: settings.openHour })}>
          <button className="btn-link finish-link" onClick={() => { clearClosedDay(); go() }}>{t('done.lookBack')}</button>
        </EndMark>
      </main>
    </div>
  )
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
