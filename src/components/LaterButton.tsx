import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toggleLater, useLater } from '../lib/later'
import type { FeedItem } from '../lib/types'
import { Bookmark } from '../screens/city/shared'
import { toast } from './Toast'

/** v0.59: the same gold bookmark as in Ciudad, for a story in Hoy: «Para más tarde». */
export function LaterButton({ item }: { item: FeedItem }) {
  const { t } = useTranslation()
  const saved = useLater().some((l) => l.item.id === item.id)
  const [justSaved, setJustSaved] = useState(false)
  return (
    <button
      className={`save-btn${saved ? ' on' : ''}${justSaved && saved ? ' just-saved' : ''}`}
      aria-pressed={saved}
      aria-label={t(saved ? 'later.unsave' : 'later.save', { title: item.title })}
      onClick={(e) => {
        e.stopPropagation()
        const now = toggleLater(item)
        setJustSaved(now)
        if (now) toast(t('later.saved'))
      }}
    >
      {justSaved && saved ? (
        <svg className="save-rays" width="44" height="44" viewBox="0 0 44 44" aria-hidden="true"><path d="M22 4v5M22 35v5M4 22h5M35 22h5M9 9l3.5 3.5M31.5 31.5 35 35M9 35l3.5-3.5M31.5 12.5 35 9" /></svg>
      ) : null}
      <Bookmark filled={saved} size={21} />
    </button>
  )
}
