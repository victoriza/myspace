import type { Locator } from '@playwright/test'
import { PNG } from 'pngjs'

type RGB = [number, number, number]
const lin = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const lum = ([r, g, b]: RGB) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
const ratio = (a: RGB, b: RGB) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

function averageColor(png: Buffer): RGB {
  const img = PNG.sync.read(png)
  let r = 0, g = 0, b = 0, n = 0
  for (let i = 0; i < img.data.length; i += 4) {
    r += img.data[i]; g += img.data[i + 1]; b += img.data[i + 2]; n++
  }
  return [r / n, g / n, b / n]
}

/** Contrast of an element's text against what is really behind it. */
export async function measure(loc: Locator) {
  await loc.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await loc.page().waitForTimeout(150)
  const info = await loc.evaluate((el) => {
    const cs = getComputedStyle(el)
    let opacity = 1
    for (let e: Element | null = el; e; e = e.parentElement) opacity *= Number(getComputedStyle(e).opacity)
    const m = cs.color.match(/[\d.]+/g)!.map(Number)
    return { rgb: m.slice(0, 3) as [number, number, number], alpha: (m[3] ?? 1) * opacity, size: parseFloat(cs.fontSize), weight: Number(cs.fontWeight) }
  })
  // Hide the text (and icons drawn in currentColor), photograph what's behind, then put it back.
  await loc.evaluate((el) => {
    for (const e of [el, ...el.querySelectorAll('*')] as HTMLElement[]) {
      e.dataset.e2eStyle = e.getAttribute('style') ?? ''
      e.style.setProperty('color', 'transparent', 'important')
      e.style.setProperty('text-decoration-color', 'transparent', 'important')
    }
  })
  // Only the area the text actually covers (a full-width line's empty right side may hold the sun's glow).
  const box = await loc.evaluate((el) => {
    const r = document.createRange()
    r.selectNodeContents(el)
    const t = r.getBoundingClientRect()
    const own = el.getBoundingClientRect()
    // Buttons and pills: their own box (their background is part of the design).
    const useOwn = getComputedStyle(el).backgroundColor !== 'rgba(0, 0, 0, 0)'
    const b = useOwn || !t.width ? own : t
    return { x: b.left, y: b.top, width: b.width, height: b.height }
  })
  const bg = averageColor(await loc.page().screenshot({ clip: box, animations: 'disabled' }))
  await loc.evaluate((el) => {
    for (const e of [el, ...el.querySelectorAll('*')] as HTMLElement[]) e.setAttribute('style', e.dataset.e2eStyle ?? '')
  })
  const text = info.rgb.map((c, i) => c * info.alpha + bg[i] * (1 - info.alpha)) as RGB
  const large = info.size >= 24 || (info.size >= 18.66 && info.weight >= 700)
  return { ratio: ratio(text, bg), needed: large ? 3 : 4.5, text, bg }
}

