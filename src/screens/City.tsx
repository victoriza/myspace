import { useState } from 'react'
import { firstInVisit, navigateToTitle } from '../lib/motion'
import { useRestoreScroll } from '../lib/remember'
import { useTranslation } from 'react-i18next'
import { MiniLoader, WaitCards } from '../components/Cosy'
import { SkyStrip } from '../components/Sky'
import { BottomNav, Header, Segmented } from '../components/ui'
import { hasCityTab, weekendOf, windowDays } from '../lib/cityweek'
import { cityById } from '../lib/sun'
import { go } from '../router'
import { useApp } from '../state'
import { CityIcon, type View, useCity, useFormats } from './city/shared'
import { WeekView, WeekendView } from './city/Week'
import { SECTIONS, sectionOf } from './city/sections'

function Chips({ view, onPage }: { view: View; onPage?: boolean }) {
  const { t } = useTranslation()
  const chips: { id: View; label: string }[] = [{ id: '', label: t('cityTab.chips.all') }, ...SECTIONS.filter((x) => x.chip).map((x) => ({ id: x.view, label: t(`cityTab.chips.${x.view}`) }))]
  return (
    <nav className={`chips city-chips${onPage ? ' on-page' : ''}`} aria-label={t('cityTab.chips.label')}>
      {chips.map((c) => (
        <a key={c.id} href={c.id ? `#/city/${c.id}` : '#/city'} className={`chip${view === c.id ? ' on' : ''}`} aria-current={view === c.id ? 'page' : undefined}
          onClick={(e) => {
            // v0.23: the chip grows into the page's title.
            if (!c.id || view === c.id || e.metaKey || e.ctrlKey) return
            e.preventDefault()
            navigateToTitle(`#/city/${c.id}`, e.currentTarget)
          }}>{c.label}</a>
      ))}
    </nav>
  )
}

export function City({ view = '', arg }: { view?: string; arg?: string }) {
  const { t } = useTranslation()
  const { settings } = useApp()
  const data = useCity()
  const f = useFormats()
  const cityName = cityById(data.city)?.name ?? ''
  const section = sectionOf(view)
  const v = (section ? section.view : view === 'finde' ? 'finde' : '') as View
  const ctx = settings.cityCompany && settings.cityCompany !== 'solo' ? 'group' : undefined
  // v0.23: each Ciudad page settles in once per visit.
  const [firstOpen] = useState(() => !!data.week && firstInVisit(`city/${v}`))
  const [barSub, setBarSub] = useState<string | null>(null) // v0.28

  useRestoreScroll(!!data.week, `${v}/${arg ?? ''}`) // v0.20: back where you were on this page today

  if (!hasCityTab(data.city)) {
    return (
      <div className="screen with-nav">
        <SkyStrip height={150}><header className="city-hero on-strip"><h1 className="city-h1">{t('cityTab.title')}</h1></header></SkyStrip>
        <main className="stack pad">
          <p className="muted">{t('cityTab.noCity')}</p>
          <button className="btn-primary" onClick={() => go('you', 'city')}>{t('cityTab.pickCity')}</button>
        </main>
        <BottomNav active="city" />
      </div>
    )
  }

  const week = data.week
  const days = windowDays(week?.from ?? data.today)
  const body = (() => {
    if (!week) return data.loading || !data.failed ? <WaitCards text={t('cityTab.waiting')} /> : <p className="muted city-empty">{t('cityTab.failed')}</p>
    if (section) return <section.Page week={week} data={data} f={f} days={days} arg={arg ?? ''} onBarSub={setBarSub} />
    return v === 'finde' ? <WeekendView week={week} data={data} f={f} ctx={ctx} /> : <WeekView week={week} data={data} f={f} days={days} ctx={ctx} />
  })()

  // Sub-pages have a back header; the week and the weekend have the tab's own header.
  if (section?.bare) return <div className="screen with-nav city">{body}<BottomNav active="city" /></div>
  if (section) {
    return (
      <div className="screen with-nav city">
        <Header title={section.title ? section.title(arg ?? '', data, t) : t(`cityTab.views.${section.view}`)} onBack={() => go(...(section.back ? section.back(arg ?? '') : ['city']))} barSub={section.view === 'cine' ? barSub : null} />
        {section.chipsOnPage ? <Chips view={v} onPage /> : null}
        <main className={`city-main${firstOpen ? ' first-open' : ''}`}>{body}</main>
        <BottomNav active="city" />
      </div>
    )
  }
  const r = f.range(days[0], days[days.length - 1])
  return (
    <div className="screen with-nav city">
      <SkyStrip height={236} skyline windowsOn={!data.week} className="with-skyline" bar={{ title: t('cityTab.title') }}>
      <header className="city-hero on-strip">
        <button className="city-place" onClick={() => go('you', 'city')}>{CityIcon.pin}{cityName}<span className="sr-only"> · {t('cityTab.changeCity')}</span></button>
        <h1 className="city-h1">{v === 'finde' ? t('cityTab.weekendTitle', { context: ctx }) : t('cityTab.title')}</h1>
        <p className="city-sub-hero">{v === 'finde' ? weekendOf(data.today).map((d) => f.dayLong(d)).join(' · ') : r.month ? t('cityTab.weekRange', { from: r.from, to: r.to, month: r.month }) : t('cityTab.weekRangeX', { from: r.from, to: r.to })}</p>
      </header>
      </SkyStrip>
      <div className="city-switch">
        <Segmented
          label={t('cityTab.when')}
          value={v === 'finde' ? 'finde' : 'week'}
          onChange={(x) => go(...(x === 'finde' ? ['city', 'finde'] : ['city']))}
          options={[{ value: 'week', label: t('cityTab.thisWeek') }, { value: 'finde', label: data.plan?.items.length ? t('cityTab.weekendCount', { label: t('cityTab.weekend'), count: data.plan.items.length }) : t('cityTab.weekend') }]}
        />
      </div>
      {v !== 'finde' ? <Chips view={v} /> : null}
      <main className={`city-main${firstOpen ? ' first-open' : ''}`}>
        {data.loading && week ? <MiniLoader /> : null}
        {body}
      </main>
      <BottomNav active="city" />
    </div>
  )
}
