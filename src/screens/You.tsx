import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { SkyStrip } from '../components/Sky'
import { BottomNav, Icon, Segmented } from '../components/ui'
import { APP_VERSION, hasUnreadNotes } from '../lib/changelog'
import { setupOf, shareUrl } from '../lib/familyshare'
import { loadLastVersion } from '../lib/storage'
import { cityById } from '../lib/sun'
import { INTERESTS } from '../lib/types'
import { useInstall } from '../lib/install'
import { landingUrl, shareLink } from '../lib/share'
import type { Lang } from '../lib/types'
import { useUpdate } from '../lib/update'
import { go } from '../router'
import { useApp } from '../state'

/** Small line icons for the rows (decorative; the row text says what it is). */
const glyph = (d: ReactNode) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
)
const G = {
  install: glyph(<><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><path d="M12 7v7m-3-3 3 3 3-3" /></>),
  play: glyph(<><rect x="3" y="5" width="18" height="14" rx="3.5" /><path d="m10.5 9.5 4 2.5-4 2.5z" /></>),
  sun: glyph(<><circle cx="12" cy="13" r="4" /><path d="M3 18c2-1.3 4 1.3 6 0s4 1.3 6 0 4 1.3 6 0M12 4v2M5.6 6.6l1.4 1.4M18.4 6.6 17 8" /></>),
  rules: glyph(<><path d="M9 6h11M9 12h11M9 18h11" /><path d="M4 6h.01M4 12h.01M4 18h.01" strokeWidth="2.6" /></>),
  spark: glyph(<path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7z" />),
  share: glyph(<><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" /><path d="M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12" /></>),
  person: glyph(<><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c1.2-3.6 4-5.5 7-5.5s5.8 1.9 7 5.5" /></>),
  sky: glyph(<><path d="M8 4.5v1.5M3.5 9H5M4.8 5.8l1 1" /><path d="M6.5 11.5a3.5 3.5 0 0 1 6.3-2.2" /><path d="M8 19h9a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6 1.3A2.9 2.9 0 0 0 8 19z" /></>),
  feed: glyph(<><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></>),
  city: glyph(<><path d="M3 21h18" /><path d="M5 21V9l5-3v15" /><path d="M10 21V4l9 4v13" /><path d="M14 10h2M14 14h2" /></>),
  family: glyph(<><circle cx="8.5" cy="8" r="3" /><circle cx="16.5" cy="9.5" r="2.4" /><path d="M3 19.5c.9-3 3-4.7 5.5-4.7s4.6 1.7 5.5 4.7M14 15.4c.8-.4 1.6-.6 2.5-.6 2 0 3.6 1.4 4.3 3.9" /></>),
}

function Row({ icon, title, hint, onClick, dot, dotLabel }: { icon: ReactNode; title: string; hint?: string; onClick?: () => void; dot?: boolean; dotLabel?: string }) {
  const body = (
    <>
      <span className="more-icon">{icon}</span>
      <span className="row-text">
        <span className="more-title">{title}{dot ? <span className="new-dot" role="img" aria-label={dotLabel} /> : null}</span>
        {hint ? <span className="muted small">{hint}</span> : null}
      </span>
      {onClick ? Icon.chevron : null}
    </>
  )
  return onClick ? (
    <button className="row link-row more-row" onClick={onClick}>{body}</button>
  ) : (
    <div className="row more-row">{body}</div>
  )
}

/**
 * Tú (v0.17): one tab for everything about you and the app — Personalizar and Más together, grouped:
 * your feed, your city, your sky and language; with the family; on your phone; about; your data.
 */
export function You() {
  const { t, i18n } = useTranslation()
  const { settings, updateSettings, resetAll } = useApp()
  const install = useInstall()
  const update = useUpdate()
  const [confirm, setConfirm] = useState(false)
  const [showSteps, setShowSteps] = useState(false)
  const [note, setNote] = useState<{ row: string; text: string } | null>(null)
  const lang = i18n.language as Lang
  // Made ahead of the tap: phones only open the share sheet straight from a tap.
  const [setupLink, setSetupLink] = useState('')
  useEffect(() => {
    let alive = true
    void shareUrl({ kind: 'setup', setup: setupOf(settings) }, lang).then((u) => alive && setSetupLink(u))
    return () => {
      alive = false
    }
  }, [settings, lang])
  const say = (row: string, r: 'shared' | 'copied' | 'failed') => {
    if (r === 'shared') return
    setNote({ row, text: r === 'copied' ? t('share.copied') : t('share.failed') })
    setTimeout(() => setNote(null), 3000)
  }
  const shareApp = async () => say('app', await shareLink({ title: 'Space Feed', text: t('share.appText'), url: landingUrl(lang) }))
  const shareSetup = async () => {
    if (!setupLink) return
    say('setup', await shareLink({ title: 'Space Feed', text: t('you.setupText'), url: setupLink }))
  }
  const unread = hasUnreadNotes(loadLastVersion())
  const city = cityById(settings.city)
  const interests = INTERESTS.filter((i) => !(settings.topicsOff ?? []).includes(i)).length

  return (
    <div className="screen with-nav">
      <SkyStrip height={136}>
        <header className="top-header on-strip">
          <h1>{t('you.title')}</h1>
          <p className="small strip-sub">{t('you.subtitle')}</p>
        </header>
      </SkyStrip>
      <main className="stack">
        <h2 className="section-label">{t('you.yours')}</h2>
        <div className="card list">
          <Row icon={G.feed} title={t('you.feed')} hint={t('you.feedHint', { minutes: settings.minutesPerDay, interests, sources: settings.enabledSources.length })} onClick={() => go('you', 'feed')} />
          <Row icon={G.city} title={t('city.title')} hint={city ? city.name : t('you.cityNone')} onClick={() => go('you', 'city')} />
          <Row icon={G.sky} title={t('skySettings.title')} hint={settings.sunCompanion === false ? t('you.skyHintOff') : t('you.skyHint')} onClick={() => go('you', 'sky')} />
          <div className="row more-row you-lang">
            <span className="row-text">
              <span className="more-title" id="you-lang">{t('customize.language')}</span>
              <Segmented<Lang>
                label={t('customize.language')}
                value={settings.lang}
                onChange={(l) => updateSettings({ lang: l })}
                options={(['es', 'ca', 'en'] as const).map((l) => ({ value: l, label: t(`langs.${l}`), lang: l }))}
              />
            </span>
          </div>
        </div>

        <h2 className="section-label">{t('you.family')}</h2>
        <div className="card list">
          <Row icon={G.family} title={t('you.setup')} hint={note?.row === 'setup' ? note.text : t('you.setupHint')} onClick={shareSetup} />
          <Row icon={G.share} title={t('share.app')} hint={note?.row === 'app' ? note.text : t('share.appHint')} onClick={shareApp} />
        </div>

        <h2 className="section-label">{t('more.onPhone')}</h2>
        <div className="card list">
          {!install.installed ? (
            <Row
              icon={G.install}
              title={t('more.install')}
              hint={showSteps ? (install.ios ? t('more.installIos') : t('more.installOther')) : t('more.installHint')}
              onClick={() => (install.canPrompt ? void install.install() : setShowSteps((v) => !v))}
            />
          ) : null}
          <Row icon={G.play} title={t('more.youtube')} hint={t('more.youtubeHint')} />
        </div>

        <h2 className="section-label">{t('more.aboutSection')}</h2>
        <div className="card list">
          <Row icon={G.sun} title={t('more.why')} hint={t('more.whyHint')} onClick={() => go('why')} />
          <Row icon={G.rules} title={t('more.rules')} hint={t('more.rulesHint')} onClick={() => go('rules')} />
          <Row icon={G.spark} title={t('more.news')} hint={t('more.newsHint', { version: APP_VERSION })} onClick={() => go('changelog')} dot={unread} dotLabel={t('more.newsUnread')} />
          <Row icon={G.person} title={t('more.who')} hint={t('more.whoHint')} onClick={() => go('about')} />
        </div>

        <h2 className="section-label">{t('more.data')}</h2>
        <div className="card pad-card stack-tight">
          <p className="muted small">{t('more.dataHint')}</p>
          {confirm ? (
            <div className="stack-tight" role="group" aria-label={t('more.reset')}>
              <p className="small warn">{t('more.resetAsk')}</p>
              <div className="row-start">
                <button className="btn-link danger-link" onClick={() => { resetAll(); go('why') }}>{t('more.resetYes')}</button>
                <button className="btn-link" onClick={() => setConfirm(false)}>{t('more.cancel')}</button>
              </div>
            </div>
          ) : (
            <button className="btn-link danger-link align-start" onClick={() => setConfirm(true)}>{t('more.reset')}</button>
          )}
        </div>

        <p className="more-footer muted small">
          {t('more.footer', { version: APP_VERSION })}
          {update.available ? <> · <button className="link-btn" onClick={update.apply}>{t('update.apply')}</button></> : null}
        </p>
      </main>
      <BottomNav active="you" />
    </div>
  )
}
