import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Header, Icon, Segmented, Switch } from '../components/ui'
import type { Strictness } from '../lib/types'
import { useApp } from '../state'

export function Filters() {
  const { t } = useTranslation()
  const { settings, updateSettings, refresh, today, showFiltered } = useApp()
  const filtered = today?.filtered ?? []
  // v0.58: grouped by source, so one busy source (Hacker News) never hides what else was set aside.
  const bySource = new Map<string, typeof filtered>()
  for (const h of filtered) bySource.set(h.item.sourceName, [...(bySource.get(h.item.sourceName) ?? []), h])
  const groups = [...bySource.entries()]
  const why = (h: (typeof filtered)[number]) =>
    t(`hidden.kind.${h.kind}`) + (h.word ? ` «${h.word === 'ALL CAPS' || h.word === 'caps words' ? t('hidden.caps') : h.word}»` : '')
  const row = (h: (typeof filtered)[number], withSource: boolean) => (
    <li key={h.item.id} className="hidden-row">
      <span className="hidden-text">
        <span className="hidden-title">{h.item.title}</span>
        <span className="muted small">{withSource ? `${h.item.sourceName} · ${why(h)}` : why(h)}</span>
      </span>
      <button className="pill" onClick={() => showFiltered(h.item.id)}>{t('filters.show')}</button>
    </li>
  )
  const [word, setWord] = useState('')
  const change = (patch: Parameters<typeof updateSettings>[0]) => {
    updateSettings(patch)
    setTimeout(() => void refresh({ force: true }), 0)
  }
  const addWord = () => {
    const w = word.trim()
    if (w && !settings.blockWords.includes(w)) change({ blockWords: [...settings.blockWords, w] })
    setWord('')
  }

  return (
    <div className="screen">
      <Header title={t('filters.title')} />
      <main className="stack">
        <section className="card pad-card stack-tight">
          <h2 className="card-title">{t('filters.strictness')}</h2>
          <Segmented<Strictness>
            label={t('filters.strictness')}
            value={settings.strictness}
            onChange={(strictness) => change({ strictness })}
            options={(['relaxed', 'balanced', 'strict'] as const).map((v) => ({ value: v, label: t(`filters.${v}`) }))}
          />
          <p className="muted small">{t(`filters.${settings.strictness}Help`)}</p>
        </section>

        <section className="card list">
          <div className="row">
            <span className="row-text">
              <strong>{t('filters.hidePolitics')}</strong>
              <span className="muted small">{t('filters.hidePoliticsHelp')}</span>
            </span>
            <Switch label={t('filters.hidePolitics')} checked={settings.hidePolitics} onChange={(hidePolitics) => change({ hidePolitics })} />
          </div>
          <div className="row">
            <span className="row-text"><strong>{t('filters.skipShorts')}</strong></span>
            <Switch label={t('filters.skipShorts')} checked={settings.skipShorts} onChange={(skipShorts) => change({ skipShorts })} />
          </div>
        </section>

        <section className="card pad-card stack-tight">
          <h2 className="card-title">{t('filters.alwaysHide')}</h2>
          <div className="word-chips">
            {settings.blockWords.map((w) => (
              <button key={w} className="word-chip" aria-label={t('filters.removeWord', { word: w })} onClick={() => change({ blockWords: settings.blockWords.filter((x) => x !== w) })}>
                {w} <span className="x" aria-hidden="true">{Icon.close}</span>
              </button>
            ))}
          </div>
          <form className="input-row" onSubmit={(e) => { e.preventDefault(); addWord() }}>
            <label className="sr-only" htmlFor="new-word">{t('filters.addWord')}</label>
            <input id="new-word" value={word} onChange={(e) => setWord(e.target.value)} placeholder={t('filters.addWord')} />
            <button className="btn-primary small" type="submit">+</button>
          </form>
        </section>

        <section className="card pad-card stack-tight" aria-labelledby="hidden-today">
          <h2 className="card-title" id="hidden-today">{t('hidden.title')}{filtered.length ? ` · ${filtered.length}` : ''}</h2>
          {filtered.length ? (
            <ul className="hidden-list">
              {groups.map(([source, items]) =>
                items.length === 1 ? (
                  row(items[0], true)
                ) : (
                  <li key={source} className="hidden-group">
                    <details>
                      <summary className="hidden-row">
                        <span className="hidden-text">
                          <span className="hidden-title">{source}</span>
                          <span className="muted small">
                            {new Set(items.map(why)).size === 1 ? `${items.length} · ${why(items[0])}` : items.length}
                          </span>
                        </span>
                        <span className="hidden-chevron" aria-hidden="true">{Icon.chevron}</span>
                      </summary>
                      <ul className="hidden-list">{items.map((h) => row(h, false))}</ul>
                    </details>
                  </li>
                ),
              )}
            </ul>
          ) : (
            <p className="muted small">{t('hidden.none')}</p>
          )}
        </section>
      </main>
    </div>
  )
}
