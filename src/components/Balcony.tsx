import { memo, useId, type ReactNode } from 'react'
import { BALCONY_H, type Plant } from '../lib/balcony'
import { mix } from '../lib/sky'

/**
 * v0.50 — the balcony: an iron railing where the sky meets the page, one flower pot that follows the month, warm
 * lights on the rail at Christmas and, some nights, a cat. One still drawing (nothing on it moves but the bulbs coming
 * on once), so it costs nothing to scroll. Decorative: hidden from screen readers by the sky that holds it.
 * `night` goes from 0 (day) to 1 (night), so everything darkens with the sky.
 */
export const Balcony = memo(function Balcony({ night, plant, garland = false, cat = false, boat = false }: { night: number; plant: Plant; garland?: boolean; cat?: boolean; boat?: boolean }) {
  const id = `b${useId().replace(/[^\w-]/g, '')}`
  const c = (day: string, dark: string) => mix(day, dark, night)
  const iron = c('#465472', '#3E4970')
  return (
    <svg className="balcony" width="100%" height={BALCONY_H} aria-hidden="true">
      <defs>
        {/* One span of railing: six bars and a pair of scrolls; it repeats on wider screens. */}
        <pattern id={`${id}r`} width="78" height={BALCONY_H} patternUnits="userSpaceOnUse">
          {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={i * 13 + 5.5} y="66" width="2" height="34" fill={iron} />)}
          <g fill="none" stroke={iron} strokeWidth="2" strokeLinecap="round">
            <path d="M39 97V85C39 73 60 73 60 81C60 86 49 86 49 81" />
            <path d="M39 97V85C39 73 18 73 18 81C18 86 29 86 29 81" />
          </g>
          <ellipse cx="39" cy="74" rx="3" ry="2.8" fill={iron} />
        </pattern>
        {garland ? <pattern id={`${id}w`} width="80" height="30" y="62" patternUnits="userSpaceOnUse"><path d="M0 2Q40 36 80 2" fill="none" stroke="#D9D2BF" strokeOpacity=".5" /></pattern> : null}
      </defs>
      {/* A sail far out, behind the railing. */}
      {boat ? (
        <svg x="80%" overflow="visible">
          <g className="balcony-boat" transform="translate(0 23) scale(.8)">
            <path d="M14 0V24H0C2 14 7 5 14 0Z" fill={c('#FFFFFF', '#8D98C4')} /><path d="M17 5V24H27C26 16 22 9 17 5Z" fill={c('#F7E3C8', '#6D78A6')} /><path d="M-2 27H30L25 33H4Z" fill={c('#C08672', '#141B38')} />
          </g>
        </svg>
      ) : null}
      <rect width="100%" height={BALCONY_H} fill={`url(#${id}r)`} />
      <rect y="66" width="100%" height="2.5" fill={iron} />
      <rect y="98" width="100%" height="4" fill={iron} />
      <rect y="55" width="100%" height="7" fill={iron} />
      <rect y="55" width="100%" height="1.6" fill={c('#6B7894', '#6C79A6')} />
      {garland ? (
        <g className="festa-lights">
          <rect y="62" width="100%" height="30" fill={`url(#${id}w)`} />
          {BULBS.map(([x, y], i) => (
            <g key={x} className="festa-bulb" style={{ animationDelay: `${0.4 + i * 0.16}s` }}>
              <circle cx={x} cy={y} r="8" fill="#F3D08A" opacity=".2" />
              <circle cx={x} cy={y} r="3" fill="#F3D08A" />
            </g>
          ))}
        </g>
      ) : null}
      <Pot plant={plant} c={c} />
      {cat ? <svg x="100%" overflow="visible"><g transform="translate(-92 0)"><Cat /></g></svg> : null}
    </svg>
  )
})

/** Two warm bulbs on each swag of the wire (as wide as the app's column). */
const BULBS: [number, number][] = Array.from({ length: 14 }, (_, i) => [Math.floor(i / 2) * 80 + (i % 2 ? 60 : 20), 77.5 + 2])

function Cat() {
  return (
    <g className="balcony-cat">
      <path d="M2 56C-5 41 0 27 10 23C8 17 8 11 10 3L16 9H22L28 3C30 11 30 17 28 23C38 27 43 41 36 56Z" fill="#0A0F20" />
      <path d="M32 54C44 55 46 66 41 76C39 81 43 85 46 82" fill="none" stroke="#0A0F20" strokeWidth="5" strokeLinecap="round" />
      {/* The moon's rim of light on its back. */}
      <path d="M28 3C30 11 30 17 28 23C38 27 43 41 36 56" fill="none" stroke="#8290BD" strokeWidth="1.1" />
    </g>
  )
}

type Tone = (day: string, dark: string) => string
const leaf = (l: number) => `M0 0C${l * 0.4} ${-l * 0.3} ${l * 0.32} ${-l * 0.8} 0 ${-l}C${-l * 0.32} ${-l * 0.8} ${-l * 0.4} ${-l * 0.3} 0 0Z`
const at = (x: number, y: number, a = 0) => `translate(${x} ${y}) rotate(${a})`
/** The leaves over the pot's rim: [x, length, angle]. */
const LEAVES: [number, number, number][] = [[26, 26, -58], [31, 24, -40], [37, 28, -30], [43, 24, -18], [49, 27, -8], [55, 25, 4], [61, 29, 12], [67, 24, 24], [74, 28, 34], [80, 24, 46], [93, 25, 62]]

function Pot({ plant, c }: { plant: Plant; c: Tone }) {
  const greens = [c('#5B8A74', '#1F4A40'), c('#6E9B84', '#28594B'), c('#4C7A65', '#183B34')]
  const blades = plant === 'narcissus' || plant === 'lavender'
  return (
    <g className={`balcony-pot is-${plant}`}>
      {blades
        ? LEAVES.map(([x, l, a], i) => <path key={i} d={`M0 0Q${a / 12} ${-l * 0.6} ${a / 5} ${-l - 2}`} transform={`translate(${x < 30 ? 30 : x > 88 ? 90 : x} 60)`} stroke={greens[i % 3]} strokeWidth="2.6" strokeLinecap="round" fill="none" />)
        : LEAVES.map(([x, l, a], i) => <path key={i} d={leaf(l)} transform={at(x, 59 + (i % 3), a)} fill={greens[i % 3]} />)}
      {FLOWERS[plant](c)}
      <path d="M22 60H100L94 92H28Z" fill={c('#C98B72', '#75504A')} />
      <rect x="19" y="56" width="84" height="9" rx="2" fill={c('#B57860', '#62423E')} />
    </g>
  )
}

const petals = (x: number, y: number, n: number, r: number, fill: string, turn = 0) =>
  Array.from({ length: n }, (_, i) => <path key={`${x}-${r}-${i}`} d={leaf(r)} transform={at(x, y, (i * 360) / n + turn)} fill={fill} />)

const FLOWERS: Record<Plant, (c: Tone) => ReactNode> = {
  // Two open bracts with their small yellow heart.
  poinsettia: (c) => [[41, 44], [80, 36]].map(([x, y]) => (
    <g key={x}>{petals(x, y, 6, 15, c('#C9605A', '#8E4450'))}{petals(x, y, 6, 10, c('#DB8178', '#A65C64'), 30)}<circle cx={x} cy={y} r="2.6" fill={c('#F2C94C', '#CDA64E')} /></g>
  )),
  narcissus: (c) => [[42, 33], [62, 28], [81, 35]].map(([x, y]) => (
    <g key={x}>{petals(x, y, 6, 10, c('#F7E7B0', '#A79A78'))}<circle cx={x} cy={y} r="3.6" fill={c('#E9B65A', '#A37F48')} /></g>
  )),
  // Round heads of small blooms.
  geranium: (c) => [[42, 37], [79, 32]].map(([x, y]) => (
    <g key={x}>{[[0, -6], [-7, -2], [7, -2], [-4, 5], [5, 5], [0, 0]].map(([dx, dy], i) => <circle key={i} cx={x + dx} cy={y + dy} r="4.6" fill={i % 2 ? c('#DB8178', '#A65C64') : c('#C9605A', '#8E4450')} />)}</g>
  )),
  lavender: (c) => [[36, 30], [48, 23], [61, 27], [74, 22], [86, 31]].map(([x, y]) => (
    <g key={x}>
      <path d={`M${x} ${y + 8}L${61 + (x - 61) * 0.7} 58`} stroke={c('#6E9B84', '#28594B')} strokeWidth="1.6" />
      {[0, 5, 10].map((d) => <ellipse key={d} cx={x} cy={y + d} rx={2.4 + d * 0.12} ry="3.4" fill={c(d === 5 ? '#A99BCB' : '#9485BC', d === 5 ? '#6B618E' : '#5D5480')} />)}
    </g>
  )),
  chrysanthemum: (c) => [[41, 42], [61, 33], [81, 41]].map(([x, y]) => (
    <g key={x}>{petals(x, y, 12, 11, c('#E3B075', '#8E6A4C'))}{petals(x, y, 8, 6.5, c('#D0935A', '#7A5740'), 20)}</g>
  )),
}
