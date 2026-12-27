import { useState } from 'react'
import { path, toPath } from '../lib/paths'
import { SITE } from '../lib/share'
import { ShareIcon } from '../components/bits'
import { firstInVisit } from '../lib/motion'
import { useTranslation } from 'react-i18next'
import { MiniLoader, WaitCards } from '../components/Cosy'
import { TabHeader } from '../components/TabHeader'
import { Tabs } from '../components/Tabs'
import { Header } from '../components/ui'
import { windowDays } from '../lib/cityweek'
import { hasCityTab, kitFor, travelling } from '../lib/citykit'
import { cityById } from '../lib/sun'
import { go } from '../router'
import { useApp } from '../state'
import { Bookmark, type View, useCity, useFormats } from './city/shared'
import { WeekView, WeekendView } from './city/Week'
import { SECTIONS, sectionOf } from './city/sections'

/**
 * Ciudad. v0.54: the week and its sections (Cine, Escena…) are one screen — the balcony, the plain words and what's
 * under the one you're on; only that part changes. A film, a room or a place has its own page with Back.
 */
export function City({ view = '', arg }: { view?: string; arg?: string }) {
  const { t } = useTranslation()
  const { settings } = useApp()
  const data = useCity()
  const f = useFormats()
  const section = sectionOf(view)
  const v = (section ? section.view : view === 'finde' ? 'finde' : '') as View
  const ctx = settings.cityCompany && settings.cityCompany !== 'solo' ? 'group' : undefined
  // v0.23: the week settles in once per visit.
  const [firstOpen, setFirstOpen] = useState(() => !!data.week && firstInVisit('city'))
  if (v && firstOpen) setFirstOpen(false)

  if (!hasCityTab(data.city)) {
    return (
      <div className="screen with-nav city">
        <TabHeader view="sea" title={t('cityTab.title')} />
        <main className="page-main">
          <div className="page-empty">
            <p>{t('cityTab.noCity')}</p>
            <button className="btn-primary" onClick={() => go('you', 'city')}>{t('cityTab.pickCity')}</button>
          </div>
        </main>
      </div>
    )
  }

  const week = data.week
  const days = windowDays(week?.from ?? data.today)
  const body = (() => {
    if (!week) return data.loading || !data.failed ? <WaitCards text={t('cityTab.waiting')} /> : <p className="page-empty">{t('cityTab.failed')}</p>
    if (section) return <section.Page week={week} data={data} f={f} days={days} arg={arg ?? ''} />
    return v === 'finde' ? <WeekendView week={week} data={data} f={f} ctx={ctx} /> : <WeekView week={week} data={data} f={f} days={days} />
  })()

  // A detail page: Back, its name, and (v0.46) a way to share it.
  if (section && (!section.tab || arg)) {
    const shared = section.share && week ? section.share(arg ?? '', data, f) : null
    return (
      <div className="screen with-nav city">
        <Header
          title={section.title ? section.title(arg ?? '', data, t) : t(`cityTab.views.${section.view}`)}
          onBack={() => go(...(section.back ? section.back(arg ?? '') : ['city']))}
          right={shared ? <ShareIcon title={shared.title} text={shared.text} url={SITE + toPath(['city', section.view, ...(arg ? [arg] : [])])} /> : undefined}
        />
        <main className="page-main">{body}</main>
      </div>
    )
  }

  // v0.67: away from home, the title names the city you're in.
  const cityTitle = travelling(settings) ? (cityById(settings.city)?.name ?? t('cityTab.title', { context: ctx })) : t('cityTab.title', { context: ctx })
  const planTitle = t('cityTab.weekendTitle', { context: ctx })
  const saved = data.plan?.items.length ?? 0
  const r = f.range(days[0], days[days.length - 1])
  return (
    <div className="screen with-nav city">
      {v === 'finde' ? (
        <TabHeader view="city" title={planTitle} sub={t('cityTab.planSub', { context: ctx })} bar={{ title: planTitle }}>
          <a className="plan-link" href={path('city')}>{t('cityTab.thisWeek')}</a>
        </TabHeader>
      ) : (
        <>
          <TabHeader view="city" title={cityTitle} heading={section ? t(`cityTab.views.${section.view}`) : undefined} sub={r.month ? t('cityTab.weekRange', { from: r.from, to: r.to, month: r.month }) : t('cityTab.weekRangeX', { from: r.from, to: r.to })} windowsOn={!week}>
            <a className="plan-link" href={path('city/finde')}>
              <Bookmark filled={saved > 0} size={18} />{t('cityTab.planBtn')}{saved ? ` · ${saved}` : ''}
            </a>
          </TabHeader>
          <Tabs label={t('cityTab.chips.label')} active={v || 'all'} items={[{ id: 'all', label: t('cityTab.chips.all'), href: path('city') }, ...SECTIONS.filter((x) => x.tab && (!kitFor(settings.city)?.sections || kitFor(settings.city)!.sections!.includes(x.view))).map((x) => ({ id: x.view, label: t(`cityTab.chips.${x.view}`), href: path(`city/${x.view}`) }))]} />
        </>
      )}
      <main key={v} className={`page-main${firstOpen && !v ? ' first-open' : ''}`}>
        {data.loading && week ? <MiniLoader /> : null}
        {body}
      </main>
    </div>
  )
}
