import { useTranslation } from 'react-i18next'
import { Header, Icon, Segmented, Switch } from '../components/ui'
import { foodFromIn, foodFromPatch, homeCity, kitFor, KITS, travelPatch } from '../lib/citykit'
import { useState } from 'react'
import { allSources, cityPatch, citySourceIds, interestPatch, NEWS_LANGS, newsLangs, readableIn, SUGGESTED_SOURCES } from '../lib/sources'
import { CITIES, cityById, clock, sunTimes } from '../lib/sun'
import { CONTENT_TYPES, INTEREST_GROUPS, type Lang, type Topic } from '../lib/types'
import { go } from '../router'
import { useApp } from '../state'
import { TonightSheet } from '../components/SkySheet'

/** The settings that shape the feed's change: rebuild today's feed with them (cached sources, no waiting). */
function useChange() {
  const { updateSettings, refresh } = useApp()
  return (patch: Parameters<typeof updateSettings>[0]) => {
    updateSettings(patch)
    setTimeout(() => void refresh({ force: true }), 0)
  }
}

/** Tú → Tu feed (v0.17; was the top of Personalizar): what's in it, interests, how much, filters and sources. */
export function YouFeed() {
  const { t } = useTranslation()
  const { settings } = useApp()
  const change = useChange()
  const topicsOff = settings.topicsOff ?? []
  // Switching an interest on/off switches its suggested sources together.
  const toggleInterest = (interest: Topic) => change(interestPatch(settings, interest))
  // How many suggested sources (that you can read) each interest brings.
  const available = (topic: Topic) => SUGGESTED_SOURCES.filter((s) => s.topic === topic && !s.city && readableIn(s.lang, settings.lang)).length
  // v0.48: news languages — at least one stays on; each row counts the news sources you follow in it.
  const langsOn = newsLangs(settings)
  const following = allSources(settings.customSources).filter((s) => s.type !== 'picture' && settings.enabledSources.includes(s.id))
  const toggleLang = (l: Lang, on: boolean) => {
    const next = NEWS_LANGS.filter((x) => (x === l ? on : langsOn.includes(x)))
    if (next.length) change({ newsLangs: next })
  }

  return (
    <div className="screen with-nav">
      <Header title={t('you.feed')} />
      <main className="stack">
        <h2 className="section-label">{t('customize.whatsIn')}</h2>
        <div className="card list">
          {CONTENT_TYPES.map((type) => (
            <div key={type} className="row">
              <span className="row-text">
                <span className="row-title">{t(`types.${type}`)}</span>
                <span className="muted small">{t(`typesDetail.${type}`)}</span>
              </span>
              <Switch
                label={t(`types.${type}`)}
                checked={settings.types[type]}
                onChange={(v) => change({ types: { ...settings.types, [type]: v } })}
              />
            </div>
          ))}
        </div>

        <h2 className="section-label" id="news-langs">{t('newsLangs.title')}</h2>
        <div className="card list" role="group" aria-labelledby="news-langs">
          {NEWS_LANGS.map((l) => {
            const on = langsOn.includes(l)
            const n = following.filter((s) => s.lang === l).length
            const detail = [n ? t('newsLangs.count', { count: n }) : '', l === 'en' && !on ? t('newsLangs.pictures') : ''].filter(Boolean).join(' · ')
            return (
              <div key={l} className="row news-lang">
                <span className="news-lang-name" lang={l}>{t(`langs.${l}`)}</span>
                <span className="muted small grow">{detail}</span>
                <Switch label={t(`langs.${l}`)} checked={on} onChange={(v) => toggleLang(l, v)} />
              </div>
            )
          })}
        </div>

        <h2 className="section-label">{t('interests.title')}</h2>
        <div className="card pad-card stack-tight">
          {INTEREST_GROUPS.map((group) => (
            <div key={group.id} className="interest-group" role="group" aria-labelledby={`ig-${group.id}`}>
              <h3 id={`ig-${group.id}`} className="group-label">{t(`interests.groups.${group.id}`)}</h3>
              <div className="interest-chips">
                {group.interests.map((topic) => {
                  const on = !topicsOff.includes(topic)
                  const n = available(topic)
                  return (
                    <button key={topic} className={`chip interest ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => toggleInterest(topic)}>
                      {on ? Icon.check : null}
                      {t(`interests.${topic}`)}
                      {n ? <span className="chip-count" aria-label={`, ${t('interests.count', { count: n })}`}>{n}</span> : null}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        <h2 className="section-label">{t('customize.howMuch')}</h2>
        <div className="card pad-card stack-tight">
          <Segmented
            label={t('customize.howMuch')}
            value={settings.minutesPerDay}
            onChange={(minutesPerDay) => change({ minutesPerDay })}
            options={[10, 20, 30].map((n) => ({ value: n as 10 | 20 | 30, label: t('customize.minutes', { count: n }) }))}
          />
        </div>

        <div className="card list">
          <button className="row link-row" onClick={() => go('filters')}>{t('customize.filters')}{Icon.chevron}</button>
          <button className="row link-row" onClick={() => go('sources')}>{t('customize.sources')}{Icon.chevron}</button>
          <button className="row link-row" onClick={() => go('add')}>{t('more.addSource')}{Icon.chevron}</button>
        </div>
      </main>
    </div>
  )
}

/** Tú → Tu ciudad. */
export function YouCity() {
  const { t } = useTranslation()
  const change = useChange()
  return (
    <div className="screen with-nav">
      <Header title={t('city.title')} />
      <main className="stack">
        <CitySection change={change} />
      </main>
    </div>
  )
}

/** Tú → Tu cielo: the sun that keeps you company and, with a city, its weather and its real sunrise and sunset. */
export function YouSky() {
  const { t } = useTranslation()
  const { settings, updateSettings } = useApp()
  const change = useChange()
  const city = cityById(settings.city)
  const sun = city ? sunTimes(new Date(), city.lat, city.lon) : null
  const [skyOpen, setSkyOpen] = useState(false)
  return (
    <div className="screen with-nav">
      <Header title={t('skySettings.title')} />
      <main className="stack">
        {/* v0.24.1: a second way into tonight's sky (the Feed's city line is the first). */}
        {city ? (
          <section className="card list">
            <button className="row link-row more-row" onClick={() => setSkyOpen(true)} aria-haspopup="dialog">
              <span className="row-text"><span className="more-title">{t('tonight.title')}</span></span>
              {Icon.chevron}
            </button>
            <TonightSheet open={skyOpen} onClose={() => setSkyOpen(false)} />
          </section>
        ) : null}
        <section className="card list" aria-label={t('skySettings.title')}>
          {/* v0.34: Aspecto — with the sky (default), always light, or always the evening theme. */}
          <div className="city-company-row">
            <span className="row-title">{t('skySettings.look')}</span>
            <Segmented
              label={t('skySettings.look')}
              value={settings.appearance ?? 'sky'}
              onChange={(a) => updateSettings({ appearance: a }, { silent: true })}
              options={(['sky', 'light', 'dark'] as const).map((a) => ({ value: a, label: t(`skySettings.looks.${a}`) }))}
            />
          </div>
          <div className="row">
            <span className="row-text">
              <span className="row-title">{t('skySettings.sun')}</span>
              <span className="muted small">{t('skySettings.sunHelp')}</span>
            </span>
            <Switch label={t('skySettings.sun')} checked={settings.sunCompanion !== false} onChange={(v) => updateSettings({ sunCompanion: v }, { silent: true })} />
          </div>
          {city ? (
            <>
              <div className="row">
                <span className="row-text">
                  <span className="row-title">{t('city.weather')}</span>
                  <span className="muted small">{t('city.weatherHelp')}</span>
                </span>
                <Switch label={t('city.weather')} checked={settings.cityWeather !== false} onChange={(v) => updateSettings({ cityWeather: v }, { silent: true })} />
              </div>
              <div className="row">
                <span className="row-text">
                  <span className="row-title">{t('city.sky')}</span>
                  <span className="muted small">{sun ? t('city.skyHelp', { city: city.name, rise: clock(sun.rise), set: clock(sun.set) }) : t('city.skyNone')}</span>
                </span>
                <Switch label={t('city.sky')} checked={settings.citySky !== false} onChange={(v) => change({ citySky: v })} />
              </div>
            </>
          ) : null}
        </section>
        {!city ? (
          <div className="card pad-card stack-tight">
            <p className="muted small">{t('skySettings.noCity')}</p>
            <button className="btn-link align-start" onClick={() => go('you', 'city')}>{t('skySettings.pickCity')}</button>
          </div>
        ) : null}
      </main>
    </div>
  )
}

/**
 * Tu ciudad: a little of what's near. Picked by hand (the phone's location is never used).
 * Local sources and the Ciudad tab exist for Barcelona; any city can set the real sky.
 */
/**
 * v0.37 — the city chips (Ninguna · Barcelona · Otra ciudad… + a list), shared by Tú → Tu ciudad and the first run
 * (where new people start with Barcelona and can change it in one tap).
 */
export function CityChoice({ labelledBy, pick }: { labelledBy: string; pick: (id: string | null) => void }) {
  const { t } = useTranslation()
  const { settings } = useApp()
  const city = cityById(homeCity(settings))
  const [other, setOther] = useState(() => !!city && city.id !== 'barcelona')
  const mode = !city ? 'none' : other || city.id !== 'barcelona' ? 'other' : 'barcelona'
  return (
    <>
      <div className="interest-chips" role="radiogroup" aria-labelledby={labelledBy}>
        <button role="radio" aria-checked={mode === 'barcelona'} className={`chip interest ${mode === 'barcelona' ? 'on' : ''}`} onClick={() => { setOther(false); pick('barcelona') }}>Barcelona</button>
        <button role="radio" aria-checked={mode === 'other'} className={`chip interest ${mode === 'other' ? 'on' : ''}`} onClick={() => setOther(true)}>{t('city.other')}</button>
        <button role="radio" aria-checked={mode === 'none'} className={`chip interest ${mode === 'none' ? 'on' : ''}`} onClick={() => { setOther(false); pick(null) }}>{t('city.none')}</button>
      </div>
        {mode === 'other' || other ? (
          <label className="city-select">
            <span className="small">{t('city.pick')}</span>
            <select value={city && city.id !== 'barcelona' ? city.id : ''} onChange={(e) => pick(e.target.value || null)}>
              <option value="">—</option>
              {CITIES.filter((c) => c.id !== 'barcelona').map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
        ) : null}
    </>
  )
}

function CitySection({ change }: { change: (patch: Parameters<ReturnType<typeof useApp>['updateSettings']>[0]) => void }) {
  const { t } = useTranslation()
  const { settings, updateSettings } = useApp()
  // v0.66: this page is home's (its local news); Ciudad's own settings (the tab, Comer's starting point) are for the
  // city you're in — the same one unless travelling.
  const city = cityById(homeCity(settings))
  const here = settings.city
  const kit = kitFor(here)
  const pick = (id: string | null) => change(cityPatch(settings, { city: id }))
  const hasLocal = !!city && citySourceIds(city.id).length > 0
  return (
    <>
      <h2 className="section-label" id="city-title">{t('city.title')}</h2>
      <section className="card pad-card stack-tight" aria-labelledby="city-title">
        <CityChoice labelledBy="city-title" pick={pick} />
        {/* v0.67: travelling — Ciudad, the sky and the weather move to where you are; Hoy and home stay. */}
        {city && Object.keys(KITS).some((id) => id !== city.id) ? (
          <label className="city-select">
            <span className="row-title">{t('city.here')}</span>
            <select value={here ?? city.id} onChange={(e) => updateSettings(travelPatch(settings, e.target.value === city.id ? null : e.target.value), { silent: true })}>
              <option value={city.id}>{t('city.atHome', { city: city.name })}</option>
              {Object.keys(KITS).filter((id) => id !== city.id).map((id) => (
                <option key={id} value={id}>{cityById(id)?.name ?? id}</option>
              ))}
            </select>
          </label>
        ) : null}
        {city ? (
          <div className="list city-rows">
            {hasLocal ? (
              <>
                <div className="row">
                  <span className="row-text">
                    <span className="row-title">{t('city.news', { city: city.name })}</span>
                    <span className="muted small">{t('city.newsHelp')}</span>
                  </span>
                  <Switch label={t('city.news', { city: city.name })} checked={settings.cityNews !== false} onChange={(v) => change(cityPatch(settings, { cityNews: v }))} />
                </div>
                {kit ? (
                  <>
                    <div className="row">
                      <span className="row-text">
                        <span className="row-title">{t('city.tab')}</span>
                        <span className="muted small">{t('city.tabHelp')}</span>
                      </span>
                      <Switch label={t('city.tab')} checked={settings.cityTab !== false} onChange={(v) => updateSettings({ cityTab: v }, { silent: true })} />
                    </div>
                    {settings.cityTab !== false ? (
                      <>
                      {/* v0.25: where Comer counts walks from (public places only; stays on the phone). */}
                      <label className="city-select">
                        <span className="row-title">{t('city.foodFrom')}</span>
                        <select value={foodFromIn(settings) ?? kit.defaultFoodFrom} onChange={(e) => updateSettings(foodFromPatch(settings, e.target.value), { silent: true })}>
                          {kit.foodFrom.map((p) => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                          ))}
                          <option value="all">{t('city.foodFromAll')}</option>
                        </select>
                        <span className="muted small">{t('city.onPhone')}</span>
                      </label>
                      <div className="row">
                        <span className="row-text"><span className="row-title">{t('city.foodFar')}</span></span>
                        <Switch label={t('city.foodFar')} checked={settings.foodFar !== false} onChange={(v) => updateSettings({ foodFar: v }, { silent: true })} />
                      </div>
                      </>
                    ) : null}
                    {settings.cityTab !== false ? (
                      <div className="city-company-row">
                        <span className="row-title" id="city-company">{t('city.company')}</span>
                        <Segmented
                          label={t('city.company')}
                          value={settings.cityCompany ?? 'solo'}
                          onChange={(c) => updateSettings({ cityCompany: c }, { silent: true })}
                          options={(['solo', 'pair', 'friends'] as const).map((c) => ({ value: c, label: t(`cityTab.company.${c}`) }))}
                        />
                      </div>
                    ) : null}
                  </>
                ) : null}
              </>
            ) : (
              <p className="muted small">{t('city.noLocal', { city: city.name })}</p>
            )}
          </div>
        ) : null}
      </section>
    </>
  )
}
