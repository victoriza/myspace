import { useTranslation } from 'react-i18next'
import { clearClosedDay } from '../lib/storage'
import { Icon } from '../components/ui'
import { cityById, clock, sunTimes } from '../lib/sun'
import { kindOf } from '../lib/weather'
import { prunePlan, tonightPick } from '../lib/cityplan'
import { hasCityTab, ymd } from '../lib/cityweek'
import { loadCityPlan, loadCityWeek } from '../lib/storage'
import { go } from '../router'
import { useApp } from '../state'
import { festaDay } from '../lib/festes'
import { sayingFor } from '../lib/sayings'
import { Rose } from '../components/Cosy'
import { SeaSound } from '../components/Sea'
import { eventText, hhmm, useTonightSky } from '../components/SkySheet'

const STARS: [number, number][] = [[13, 70], [41, 44], [72, 96], [87, 150], [25, 138], [58, 22], [93, 84], [6, 190], [34, 210], [79, 230]]
const REFLECTION = [124, 96, 140, 72, 110, 58, 86, 44]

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
  const tomorrowLine = rise !== undefined
    ? t('done.tomorrowRise', { time: clock(rise) }) + (fc ? ` · ${t('done.tomorrowWeather', { kind: t(`weather.kinds.${kindOf(fc.code)}`), max: fc.max })}` : '')
    : null
  // v0.17: one quiet line from Ciudad — what's saved for tonight or tomorrow, else a film on this evening. No link.
  const tonight = (() => {
    if (!hasCityTab(settings.city) || settings.cityTab === false) return null
    const now = new Date()
    const week = loadCityWeek()
    const plan = prunePlan(loadCityPlan(), ymd(now))
    return tonightPick(plan && plan.city === settings.city ? plan : null, week && week.city === settings.city ? week : null, now)
  })()
  const ctx = settings.cityCompany && settings.cityCompany !== 'solo' ? 'group' : undefined
  return (
    <div className="done">
      <div className="done-sky" aria-hidden="true" />
      <div className="stars done-stars" aria-hidden="true">
        {STARS.map(([x, y], k) => (
          <span key={k} style={{ left: `${x}%`, top: y, animationDelay: `${3.5 + k * 0.45}s, ${4 + k * 0.6}s` }} />
        ))}
      </div>
      <div className="done-horizon" aria-hidden="true">
        <div className="done-glow" />
        <div className="done-sun" />
      </div>
      <div className="done-sea" aria-hidden="true">
        <svg className="wave w1" viewBox="0 0 780 60" preserveAspectRatio="none"><path d="M0 30 Q 48.75 14 97.5 30 T 195 30 T 292.5 30 T 390 30 T 487.5 30 T 585 30 T 682.5 30 T 780 30 V60 H0 Z" fill="#5A4F7E" /></svg>
        <svg className="wave w2" viewBox="0 0 780 60" preserveAspectRatio="none"><path d="M0 30 Q 65 16 130 30 T 260 30 T 390 30 T 520 30 T 650 30 T 780 30 V60 H0 Z" fill="#433F6E" /></svg>
        {/* v0.23: once the sun is down, a few city lights reflect in the sea. */}
        <div className="done-lights">{[18, 41, 63, 82].map((x, i) => <span key={x} style={{ left: `${x}%`, animationDelay: `${8.4 + i * 0.6}s` }} />)}</div>
        <div className="done-reflection">{REFLECTION.map((w, i) => <span key={i} style={{ width: w, animationDelay: `${4.2 + i * 0.3}s` }} />)}</div>
      </div>
      <SeaSound enabled={settings.seaDone === true} className="done-sea-btn" />
      <main className="done-text">
        <h1>{t('done.title')}</h1>
        <p>{t('done.text')}</p>
        {festa ? <p className="done-festa">{festa === 'santjordi' ? <Rose size={22} /> : null}{t(`festa.${festa}`)}</p> : null}
        {saying ? (
          <figure className="done-saying">
            <blockquote lang={saying.lang}>{saying.text}</blockquote>
            <figcaption>{saying.translated ? t(`done.sayingFrom.${saying.from}`) : saying.lang !== i18n.language ? t(`done.sayingFrom.${saying.lang}`) : t('done.saying')}</figcaption>
          </figure>
        ) : null}
      </main>
      <div className="done-bottom">
        {/* v0.24: tonight's plan and tonight's sky share one quiet card. */}
        {tonight || skyLine ? (
          <div className="done-lines">
            {tonight ? (
              <p className="done-tonight">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F3E6BE" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></svg>
                <span><strong>{t(`done.tonight.${tonight.kind}`, { context: ctx })}</strong> {[tonight.time, tonight.title].filter(Boolean).join(' · ')}{tonight.place ? ` — ${tonight.place}` : ''}</span>
              </p>
            ) : null}
            {skyLine ? (
              <p className="done-skyline">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F3E6BE" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l1.8 4.6L18.5 8l-3.6 3.1 1.1 4.8L12 13.4 8 15.9l1.1-4.8L5.5 8l4.7-.4z" /></svg>
                <span>{skyLine}</span>
              </p>
            ) : null}
          </div>
        ) : null}
        <section className="done-tomorrow" aria-labelledby="done-tomorrow">
          <h2 id="done-tomorrow" className="done-tomorrow-label">{t('done.tomorrow')}</h2>
          {tomorrowLine ? (
            <p className="done-tomorrow-line">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F6C35A" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></svg>
              {tomorrowLine}
            </p>
          ) : null}
          <p className="done-opens">{t('done.opens', { hour: settings.openHour })}</p>
        </section>
        <button className="btn-link light look-back" onClick={() => { clearClosedDay(); go() }}>
          {Icon.back}
          {t('done.lookBack')}
        </button>
      </div>
    </div>
  )
}
