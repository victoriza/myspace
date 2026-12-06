import { useEffect, useState } from 'react'

/**
 * v0.18 — "Enlace copiado": a small pill that rises from the bottom like a wave, stays 2.4 s and goes.
 * One at a time; read out by screen readers (role="status").
 */
let show: ((text: string) => void) | null = null

export function toast(text: string) {
  show?.(text)
}

export function ToastHost() {
  const [msg, setMsg] = useState<{ text: string; n: number } | null>(null)
  useEffect(() => {
    let timer = 0
    show = (text) => {
      window.clearTimeout(timer)
      setMsg((m) => ({ text, n: (m?.n ?? 0) + 1 }))
      timer = window.setTimeout(() => setMsg(null), 2400)
    }
    return () => {
      show = null
      window.clearTimeout(timer)
    }
  }, [])
  return (
    <div className="toast-host" role="status" aria-live="polite">
      {msg ? (
        <span key={msg.n} className="toast">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
          {msg.text}
          <svg className="toast-wave" width="100" height="6" viewBox="0 0 100 6" aria-hidden="true"><path d="M0 3 Q 6.25 0 12.5 3 T 25 3 T 37.5 3 T 50 3 T 62.5 3 T 75 3 T 87.5 3 T 100 3" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
        </span>
      ) : null}
    </div>
  )
}
