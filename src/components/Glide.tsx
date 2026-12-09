import { useLayoutEffect, useRef } from 'react'

/**
 * v0.18 — the selected control's background glides to the one you tap (420 ms, one soft curve).
 * It is drawn as a selected control itself (`className`), so it takes the exact colours each sky or theme
 * gives a selected one. v0.28: shared by the Feed's chips, Ciudad's days and Música's genres.
 * The parent needs `position: relative` (`.has-glide`) and each control a `data-glide` value.
 */
export function Glide({ active, className = 'chip on chip-glide' }: { active: string; className?: string }) {
  const ref = useRef<HTMLSpanElement | null>(null)
  const first = useRef(true)
  useLayoutEffect(() => {
    const place = () => {
      const el = ref.current?.parentElement?.querySelector<HTMLElement>(`[data-glide="${CSS.escape(active)}"]`)
      const glide = ref.current
      if (!el || !glide) return
      glide.style.width = `${el.offsetWidth}px`
      glide.style.height = `${el.offsetHeight}px`
      glide.style.top = `${el.offsetTop}px`
      glide.style.transform = `translateX(${el.offsetLeft}px)`
    }
    const glide = ref.current
    if (glide && first.current) glide.style.transition = 'none'
    place()
    if (glide && first.current) {
      void glide.offsetWidth
      glide.style.transition = ''
      first.current = false
    }
    // Fonts arriving or the screen turning change the controls' widths: follow them.
    const box = ref.current?.parentElement
    if (typeof ResizeObserver === 'undefined' || !box) return
    const ro = new ResizeObserver(place)
    ro.observe(box)
    box.querySelectorAll('[data-glide]').forEach((c) => ro.observe(c))
    return () => ro.disconnect()
  }, [active])
  return <span ref={ref} className={className} aria-hidden="true" />
}
