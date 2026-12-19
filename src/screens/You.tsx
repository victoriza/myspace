import { useEffect, useState } from 'react'
import { firstInVisit } from '../lib/motion'
import { useTranslation } from 'react-i18next'
import { Group, line, ListRow, Tile, TileIcon, type TileIconName, type Tone } from '../components/Rows'
import { TabHeader } from '../components/TabHeader'
import { Segmented } from '../components/ui'
import { toast } from '../components/Toast'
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

function Row({ icon, tone, title, hint, onClick, dot, expanded }: { icon: TileIconName; tone?: Tone; title: string; hint?: string; onClick: () => void; dot?: string; expanded?: boolean }) {
  return <ListRow as="div" lead={<Tile tone={tone}>{TileIcon[icon]}</Tile>} title={title} meta={hint} dot={dot} onClick={onClick} expanded={expanded} />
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
  const [langOpen, setLangOpen] = useState(false)
  const [dataOpen, setDataOpen] = useState(false)
  const lang = i18n.language as Lang
  // Made ahead of the tap: phones only open the share sheet straight from a tap.
  const [setupLink, setSetupLink] = useState('')
  useEffect(() => {
    let alive = true
    void shareUrl({ kind: 'setup', setup: setupOf(settings) }).then((u) => alive && setSetupLink(u))
    return () => {
      alive = false
    }
  }, [settings, lang])
  const say = (_row: string, r: 'shared' | 'copied' | 'failed') => {
    if (r === 'shared') return
    toast(r === 'copied' ? t('share.copied') : t('share.failed'))
  }
  const shareApp = async () => say('app', await shareLink({ title: 'Balcó', text: t('share.appText'), url: landingUrl(lang) }))
  const shareSetup = async () => {
    if (!setupLink) return
    say('setup', await shareLink({ title: 'Balcó', text: t('you.setupText'), url: setupLink }))
  }
  const unread = hasUnreadNotes(loadLastVersion())
  const city = cityById(settings.city)
  const interests = INTERESTS.filter((i) => !(settings.topicsOff ?? []).includes(i)).length

  const [settle] = useState(() => firstInVisit('you'))
  return (
    <div className="screen with-nav">
      <TabHeader view="sea" title={t('feed.home')} sub={t('you.sub')} bar={{ title: t('feed.home') }} />
      <main className={`page-main${settle ? ' settle' : ''}`}>
        <Group id="you-yours" title={t('you.yours')}>
          <Row icon="sun" tone="feria" title={t('you.feed')} hint={t('you.feedHint', { minutes: settings.minutesPerDay, interests })} onClick={() => go('you', 'feed')} />
          <Row icon="city" tone="cine" title={t('city.title')} hint={city ? line(city.name, t(`cityTab.company.${settings.cityCompany ?? 'solo'}`).toLowerCase()) : t('you.cityNone')} onClick={() => go('you', 'city')} />
          <Row icon="sky" tone="musica" title={t('skySettings.title')} hint={t('you.skyHint')} onClick={() => go('you', 'sky')} />
          <Row icon="lang" tone="libro" title={t('customize.language')} hint={t(`langs.${settings.lang}`)} onClick={() => setLangOpen((v) => !v)} expanded={langOpen} />
          {langOpen ? (
            <div className="row-panel">
              <Segmented<Lang>
                label={t('customize.language')}
                value={settings.lang}
                onChange={(l) => updateSettings({ lang: l })}
                options={(['es', 'ca', 'en'] as const).map((l) => ({ value: l, label: t(`langs.${l}`), lang: l }))}
              />
            </div>
          ) : null}
        </Group>

        <Group id="you-family" title={t('you.family')}>
          <Row icon="heart" tone="escena" title={t('you.setup')} hint={t('you.setupHint')} onClick={shareSetup} />
          <Row icon="share" tone="comer" title={t('share.app')} hint={t('share.appHint')} onClick={shareApp} />
        </Group>

        {/* Only while there's something to install. */}
        {!install.installed ? (
          <Group id="you-phone" title={t('more.onPhone')}>
            <Row icon="phone" tone="libro" title={t('more.install')} hint={showSteps ? (install.ios ? t('more.installIos') : t('more.installOther')) : t('more.installHint')} onClick={() => (install.canPrompt ? void install.install() : setShowSteps((v) => !v))} />
          </Group>
        ) : null}

        <Group id="you-about" title={t('more.aboutSection')}>
          <Row icon="why" title={t('more.why')} hint={t('more.whyHint')} onClick={() => go('why')} />
          <Row icon="info" title={t('more.how')} hint={t('more.howHint')} onClick={() => go('how')} />
          <Row icon="news" title={t('more.news')} hint={t('more.newsHint', { version: APP_VERSION })} onClick={() => go('changelog')} dot={unread ? t('more.newsUnread') : undefined} />
          <Row icon="person" title={t('more.who')} hint={t('more.whoHint')} onClick={() => go('about')} />
          <Row icon="lock" title={t('more.data')} hint={t('you.dataShort')} onClick={() => setDataOpen((v) => !v)} expanded={dataOpen} />
          {dataOpen ? (
            <div className="row-panel">
              <p>{t('more.dataHint')}</p>
              {confirm ? (
                <div role="group" aria-label={t('more.reset')}>
                  <p className="warn">{t('more.resetAsk')}</p>
                  <div className="row-start">
                    <button className="btn-link danger-link" onClick={() => { resetAll(); go('why') }}>{t('more.resetYes')}</button>
                    <button className="btn-link" onClick={() => setConfirm(false)}>{t('more.cancel')}</button>
                  </div>
                </div>
              ) : (
                <button className="btn-link danger-link align-start" onClick={() => setConfirm(true)}>{t('more.reset')}</button>
              )}
            </div>
          ) : null}
        </Group>

        <p className="more-footer muted small">
          {t('more.footer', { version: APP_VERSION })}
          {update.available ? <>, <button className="link-btn" onClick={update.apply}>{t('update.apply')}</button></> : null}
        </p>
      </main>
    </div>
  )
}
