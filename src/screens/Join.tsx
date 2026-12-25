import type { TFunction } from 'i18next'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Group, ListRow } from '../components/Rows'
import { PlanTile } from './city/shared'
import { MiniLoader } from '../components/Cosy'
import { Header } from '../components/ui'
import { dateOf, ymd } from '../lib/cityweek'
import { mergePlans, readShared, type Shared } from '../lib/familyshare'
import { prunePlan, type SavedPlan } from '../lib/cityplan'
import { cityPatch, SUGGESTED_SOURCES } from '../lib/sources'
import { travelPatch } from '../lib/citykit'
import { loadCityPlan, saveCityPlan } from '../lib/storage'
import { cityById } from '../lib/sun'
import { INTERESTS, type Lang } from '../lib/types'
import { setFamilyKey } from '../lib/familyKey'
import { toast } from '../components/Toast'
import { goReplace } from '../router'
import { useApp } from '../state'

const LOCALE: Record<Lang, string> = { es: 'es-ES', en: 'en-GB', ca: 'ca-ES' }

/**
 * v0.17 — a link from someone at home: a weekend plan ("Añadir a mi finde") or a whole setup
 * ("Usar este feed"). Nothing is changed until the person taps; "Ahora no" leaves everything as it was.
 */
export function Join({ kind, code }: { kind?: string; code?: string }) {
  if (kind === 'casa') return <HomeKey code={code} />
  return <SharedJoin kind={kind} code={code} />
}

/** v0.60.1 — `/unirse/casa/<key>`: this phone gets the family key (the home library), then on to Hoy. */
function HomeKey({ code }: { code?: string }) {
  const { t } = useTranslation()
  const { refresh } = useApp()
  const [ok] = useState(() => !!code && setFamilyKey(code))
  useEffect(() => {
    if (!ok) return
    void refresh({ force: true })
    goReplace()
    // After this render, so the toast's host is there.
    window.setTimeout(() => toast(t('join.homeReady')), 0)
  }, [ok, refresh, t])
  if (ok) return null
  return (
    <div className="screen join">
      <Header title={t('join.setupTitle')} onBack={() => goReplace()} />
      <main className="stack"><Broken /></main>
    </div>
  )
}

function SharedJoin({ kind, code }: { kind?: string; code?: string }) {
  const { t } = useTranslation()
  const [shared, setShared] = useState<Shared | null | undefined>(undefined)
  useEffect(() => {
    let alive = true
    void readShared(kind, code).then((s) => alive && setShared(s))
    return () => {
      alive = false
    }
  }, [kind, code])
  const title = kind === 'setup' ? t('join.setupTitle') : t('join.planTitle')
  return (
    <div className="screen join">
      <Header title={title} onBack={() => goReplace()} />
      <main className="stack">
        {shared === undefined ? <MiniLoader /> : shared === null ? <Broken /> : shared.kind === 'plan' ? <PlanJoin plan={shared.plan} /> : <SetupJoin setup={shared.setup} />}
      </main>
    </div>
  )
}

function Broken() {
  const { t } = useTranslation()
  return (
    <div className="card pad-card stack-tight">
      <p>{t('join.broken')}</p>
      <button className="btn-primary" onClick={() => goReplace()}>{t('join.goOn')}</button>
    </div>
  )
}

function PlanJoin({ plan }: { plan: SavedPlan }) {
  const { t, i18n } = useTranslation()
  const { settings, updateSettings } = useApp()
  const today = ymd(new Date())
  const upcoming = prunePlan(plan, today)
  const city = cityById(plan.city)
  const fmt = new Intl.DateTimeFormat(LOCALE[i18n.language as Lang] ?? 'es-ES', { weekday: 'long', day: 'numeric' })
  if (!upcoming) {
    return (
      <div className="card pad-card stack-tight">
        <p>{t('join.planPast')}</p>
        <button className="btn-primary" onClick={() => goReplace()}>{t('join.goOn')}</button>
      </div>
    )
  }
  const days = [...new Set(upcoming.items.map((i) => i.day ?? ''))].sort((a, b) => (a || '9').localeCompare(b || '9'))
  const add = () => {
    // v0.66: a plan for another city: with no city yet it becomes home; otherwise you're there for a while (home stays).
    if (!settings.city) updateSettings({ ...cityPatch(settings, { city: plan.city }), cityTab: true }, { silent: true })
    else if (settings.city !== plan.city) updateSettings({ ...travelPatch(settings, plan.city), cityTab: true }, { silent: true })
    else if (settings.cityTab === false) updateSettings({ cityTab: true }, { silent: true })
    saveCityPlan(mergePlans(prunePlan(loadCityPlan(plan.city), today), upcoming))
    goReplace('city', 'finde')
  }
  return (
    <>
      <p className="muted pad-x">{t('join.planIntro', { city: city?.name ?? '' })}</p>
      {days.map((d) => (
        <Group key={d || 'food'} id={`join-${d || 'any'}`} title={d ? cap(fmt.format(dateOf(d)).replace(',', '')) : undatedLabel(upcoming.items, t)}>
          <ul>
            {upcoming.items.filter((i) => (i.day ?? '') === d).sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99')).map((i) => <ListRow key={i.id} lead={<PlanTile kind={i.kind} time={i.time} />} title={i.title} meta={i.place} />)}
          </ul>
        </Group>
      ))}
      {settings.city && settings.city !== plan.city ? <p className="muted small pad-x">{t('join.planCity', { city: city?.name ?? '' })}</p> : null}
      <div className="stack-tight pad-x">
        <button className="btn-primary" onClick={add}>{t('join.planAdd')}</button>
        <button className="btn-link" onClick={() => goReplace()}>{t('join.notNow')}</button>
      </div>
      <p className="muted small pad-x">{t('join.onlyHere')}</p>
    </>
  )
}

function SetupJoin({ setup }: { setup: NonNullable<Extract<Shared, { kind: 'setup' }>['setup']> }) {
  const { t } = useTranslation()
  const { settings, updateSettings, refresh } = useApp()
  const interests = INTERESTS.filter((i) => !(setup.topicsOff ?? []).includes(i)).length
  const sources = setup.enabledSources?.length ?? 0
  const city = cityById(setup.city)
  const use = () => {
    const { homeKey, ...rest } = setup
    if (homeKey) setFamilyKey(homeKey)
    updateSettings({
      ...rest,
      city: setup.city,
      knownSources: SUGGESTED_SOURCES.map((s) => s.id),
      knownInterests: INTERESTS,
      onboarded: true,
    })
    void refresh({ force: true })
    goReplace()
  }
  const lines = [
    t('join.setupInterests', { count: interests }),
    t('join.setupSources', { count: sources }),
    setup.minutesPerDay ? t('join.setupMinutes', { count: setup.minutesPerDay }) : null,
    city ? t('join.setupCity', { city: city.name }) : null,
  ].filter(Boolean) as string[]
  return (
    <>
      <p className="muted pad-x">{t('join.setupIntro')}</p>
      <ul className="card pad-card join-list">
        {lines.map((l) => <li key={l}>{l}</li>)}
      </ul>
      <p className="muted small pad-x">{settings.onboarded ? t('join.setupReplace') : t('join.setupKeep')}</p>
      <div className="stack-tight pad-x">
        <button className="btn-primary" onClick={use}>{t('join.setupUse')}</button>
        <button className="btn-link" onClick={() => goReplace()}>{t('join.notNow')}</button>
      </div>
      <p className="muted small pad-x">{t('join.onlyHere')}</p>
    </>
  )
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** v0.30: undated saved things are places to eat, books, or both. */
function undatedLabel(items: { day?: string; kind: string }[], t: TFunction): string {
  const kinds = new Set(items.filter((i) => !i.day).map((i) => i.kind))
  return kinds.size > 1 ? t('cityTab.anyDaySaved') : kinds.has('libro') ? t('cityTab.bookSaved') : t('cityTab.foodSaved')
}
