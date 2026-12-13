import { useEffect, useState } from 'react'

/**
 * v0.18 — "Enlace copiado": a small pill that rises from the bottom like a wave, stays 2.4 s and goes.
 * One at a time; read out by screen readers (role="status").
 */
type Action = { label: string; onClick: () => void }
let show: ((text: string, action?: Action) => void) | null = null

/** v0.43: an optional action ("Ver") makes the pill tappable and lets it stay a little longer. */
export function toast(text: string, action?: Action) {
  show?.(text, action)
}

export function ToastHost() {
  const [msg, setMsg] = useState<{ text: string; n: number; action?: Action } | null>(null)
  useEffect(() => {
    let timer = 0
    show = (text, action) => {
      window.clearTimeout(timer)
      setMsg((m) => ({ text, action, n: (m?.n ?? 0) + 1 }))
      timer = window.setTimeout(() => setMsg(null), action ? 3600 : 2400)
    }
    return () => {
      show = null
      window.clearTimeout(timer)
    }
  }, [])
  return (
    <div className="toast-host" role="status" aria-live="polite">
      {msg ? (
        <span key={msg.n} className={`toast${msg.action ? ' with-action' : ''}`}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
          {msg.text}
          {msg.action ? (
            <button className="toast-action" onClick={() => { const a = msg.action; setMsg(null); a?.onClick() }}>{msg.action.label}</button>
          ) : null}
          <svg className="toast-wave" width="100" height="6" viewBox="0 0 100 6" aria-hidden="true"><path d="M0 3 Q 6.25 0 12.5 3 T 25 3 T 37.5 3 T 50 3 T 62.5 3 T 75 3 T 87.5 3 T 100 3" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
        </span>
      ) : null}
    </div>
  )
}
