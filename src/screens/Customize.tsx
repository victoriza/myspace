import { useTranslation } from 'react-i18next'
import { SkyStrip } from '../components/Sky'
import { BottomNav, Icon, Segmented, Switch } from '../components/ui'
import { hasCityTab } from '../lib/cityweek'
import { useState } from 'react'
import { cityPatch, citySourceIds, interestPatch, readableIn, SUGGESTED_SOURCES } from '../lib/sources'
import { CITIES, cityById, clock, sunTimes } from '../lib/sun'
import { CONTENT_TYPES, INTEREST_GROUPS, type Lang, type Topic } from '../lib/types'
import { go } from '../router'
import { useApp } from '../state'

export function Customize() {
  const { t } = useTranslation()
  const { settings, updateSettings, refresh } = useApp()
  const change = (patch: Parameters<typeof updateSettings>[0]) => {
    updateSettings(patch)
    // Rebuild today's feed with the new choices (uses cached sources, no extra waiting).
    setTimeout(() => void refresh({ force: true }), 0)
  }
  const topicsOff = settings.topicsOff ?? []
  // Switching an interest on/off switches its suggested sources together.
  const toggleInterest = (interest: Topic) => change(interestPatch(settings, interest))
  // How many suggested sources (that you can read) each interest brings.
  const available = (topic: Topic) => SUGGESTED_SOURCES.filter((s) => s.topic === topic && !s.city && readableIn(s.lang, settings.lang)).length

  return (
    <div className="screen with-nav">
      <SkyStrip height={136}>
        <header className="top-header on-strip">
          <h1>{t('customize.title')}</h1>
          <p className="small strip-sub">{t('customize.subtitle')}</p>
        </header>
      </SkyStrip>

      <main className="stack">
        <h2 className="section-label">{t('customize.whatsIn')}</h2>
        <div className="card list">
          {CONTENT_TYPES.map((type) => (
            <div key={type} className="row">
              <span className={`tag tag-${type} tag-wide`}>{t(`types.${type}`)}</span>
              <span className="muted small grow">{t(`typesDetail.${type}`)}</span>
              <Switch
                label={t(`types.${type}`)}
                checked={settings.types[type]}
                onChange={(v) => change({ types: { ...settings.types, [type]: v } })}
              />
            </div>
          ))}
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
          <p className="muted small">{t('interests.help')}</p>
        </div>

        <CitySection change={change} />

        <h2 className="section-label" id="sky-title">{t('skySettings.title')}</h2>
        <section className="card pad-card" aria-labelledby="sky-title">
          <div className="row">
            <span className="row-text">
              <span className="row-title">{t('skySettings.sun')}</span>
              <span className="muted small">{t('skySettings.sunHelp')}</span>
            </span>
            <Switch label={t('skySettings.sun')} checked={settings.sunCompanion !== false} onChange={(v) => updateSettings({ sunCompanion: v }, { silent: true })} />
          </div>
        </section>

        <h2 className="section-label">{t('customize.language')}</h2>
        <div className="card pad-card">
          <Segmented<Lang>
            label={t('customize.language')}
            value={settings.lang}
            onChange={(lang) => updateSettings({ lang })}
            options={(['es', 'ca', 'en'] as const).map((l) => ({ value: l, label: t(`langs.${l}`), lang: l }))}
          />
        </div>

        <h2 className="section-label">{t('customize.howMuch')}</h2>
        <div className="card pad-card stack-tight">
          <Segmented
            label={t('customize.howMuch')}
            value={settings.minutesPerDay}
            onChange={(minutesPerDay) => change({ minutesPerDay })}
            options={[10, 20, 30].map((n) => ({ value: n as 10 | 20 | 30, label: t('customize.minutes', { count: n }) }))}
          />
          <p className="muted small">{t('customize.timeHelp')}</p>
        </div>

        <div className="card list">
          <button className="row link-row" onClick={() => go('filters')}>{t('customize.filters')}{Icon.chevron}</button>
          <button className="row link-row" onClick={() => go('sources')}>{t('customize.sources')}{Icon.chevron}</button>
          <button className="row link-row" onClick={() => go('add')}>{t('more.addSource')}{Icon.chevron}</button>
        </div>
      </main>
      <BottomNav active="customize" />
    </div>
  )
}

/**
 * Tu ciudad: a little of what's near. Picked by hand (the phone's location is never used).
 * Local sources and the Ciudad tab exist for Barcelona; any city can set the real sky.
 */
function CitySection({ change }: { change: (patch: Parameters<ReturnType<typeof useApp>['updateSettings']>[0]) => void }) {
  const { t } = useTranslation()
  const { settings, updateSettings } = useApp()
  const city = cityById(settings.city)
  const [other, setOther] = useState(() => !!city && city.id !== 'barcelona')
  const pick = (id: string | null) => change(cityPatch(settings, { city: id }))
  const hasLocal = !!city && citySourceIds(city.id).length > 0
  const sun = city ? sunTimes(new Date(), city.lat, city.lon) : null
  const mode = !city ? 'none' : other || city.id !== 'barcelona' ? 'other' : 'barcelona'
  return (
    <>
      <h2 className="section-label" id="city-title">{t('city.title')}</h2>
      <section className="card pad-card stack-tight" aria-labelledby="city-title">
        <p className="muted small">{t('city.intro')}</p>
        <div className="interest-chips" role="radiogroup" aria-labelledby="city-title">
          <button role="radio" aria-checked={mode === 'none'} className={`chip interest ${mode === 'none' ? 'on' : ''}`} onClick={() => { setOther(false); pick(null) }}>{t('city.none')}</button>
          <button role="radio" aria-checked={mode === 'barcelona'} className={`chip interest ${mode === 'barcelona' ? 'on' : ''}`} onClick={() => { setOther(false); pick('barcelona') }}>Barcelona</button>
          <button role="radio" aria-checked={mode === 'other'} className={`chip interest ${mode === 'other' ? 'on' : ''}`} onClick={() => setOther(true)}>{t('city.other')}</button>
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
                {hasCityTab(city.id) ? (
                  <>
                    <div className="row">
                      <span className="row-text">
                        <span className="row-title">{t('city.tab')}</span>
                        <span className="muted small">{t('city.tabHelp')}</span>
                      </span>
                      <Switch label={t('city.tab')} checked={settings.cityTab !== false} onChange={(v) => updateSettings({ cityTab: v }, { silent: true })} />
                    </div>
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
          </div>
        ) : null}
      </section>
    </>
  )
}
