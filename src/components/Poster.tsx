import type { ReactNode } from 'react'

/**
 * v0.51 — the one strong thing on Ciudad's pages: an edge-to-edge poster for what you shouldn't miss. Its drawing says
 * what kind of plan it is — pennants for a fair, seats and a beam for a film, frames for an exhibition. Still drawings,
 * decorative; the text sits on the flat part (AA, tested in v051.spec).
 */
export type PosterKind = 'feria' | 'cine' | 'expo'

const W = 560 // the widest the column gets, with room to spare; narrower screens crop it evenly

function Pennants() {
  const n = Math.ceil(W / 33)
  const y = (x: number) => 9 + 8 * Math.sin((x / W) * Math.PI)
  return (
    <svg className="poster-art top" width={W} height="46" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => <path key={i} d={`M${i * 33 + 3} ${y(i * 33 + 3).toFixed(1)}h26l-13 25Z`} fill="#fff" opacity={[0.15, 0.1, 0.2][i % 3]} />)}
      <path d={`M0 9Q${W / 2} 25 ${W} 9`} fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="1.2" />
    </svg>
  )
}
function SeatsAndBeam() {
  return (
    <>
      <svg className="poster-beam" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M100 6 0 34V100Z" fill="#FFE9A8" opacity=".09" /></svg>
      <svg className="poster-art foot" width={W} height="24" aria-hidden="true">
        {Array.from({ length: Math.ceil(W / 32) }, (_, i) => <path key={i} d={`M${i * 32 + 3} 24V9a7 7 0 0 1 7-7h12a7 7 0 0 1 7 7v15Z`} fill="#fff" opacity=".07" />)}
      </svg>
    </>
  )
}
function Frames() {
  return (
    <svg className="poster-frames" width="134" height="140" viewBox="0 0 134 140" fill="none" stroke="#fff" strokeOpacity=".13" strokeWidth="5" aria-hidden="true">
      <path d="M3 3h50v62H3zM67 17h80v50H67zM13 81h92v54H13z" />
    </svg>
  )
}

/** `children` = the poster's text (a link) and its bookmark. */
export function Poster({ kind, children }: { kind: PosterKind; children: ReactNode }) {
  return (
    <div className={`city-pick with-save poster p-${kind}`}>
      {kind === 'feria' ? <Pennants /> : kind === 'cine' ? <SeatsAndBeam /> : <Frames />}
      {children}
    </div>
  )
}

/** Bulbs on a wire: over «Esta noche» in the week. */
export function Bulbs() {
  const at = (x: number) => 4 + 14 * Math.sin((x / W) * Math.PI)
  return (
    <svg className="poster-art top bulbs" width={W} height="34" aria-hidden="true">
      <path d={`M0 4Q${W / 2} 32 ${W} 4`} fill="none" stroke="#E7D9F5" strokeOpacity=".5" />
      {Array.from({ length: 11 }, (_, i) => 30 + i * 50).map((x) => <g key={x}><circle cx={x} cy={at(x) + 5} r="8" fill="#F4C860" opacity=".22" /><circle cx={x} cy={at(x) + 5} r="3.6" fill="#F9D98A" /></g>)}
    </svg>
  )
}

/** The market's awning, over Comer in the week. */
export function Awning() {
  return (
    <svg className="poster-art top" width="100%" height="18" aria-hidden="true">
      <defs>
        <pattern id="week-awning" width="36" height="18" patternUnits="userSpaceOnUse">
          <path d="M0 0H18V9a9 9 0 0 1-18 0Z" fill="var(--awning-a)" />
          <path d="M18 0H36V9a9 9 0 0 1-18 0Z" fill="var(--awning-b)" />
        </pattern>
      </defs>
      <rect width="100%" height="18" fill="url(#week-awning)" />
    </svg>
  )
}
