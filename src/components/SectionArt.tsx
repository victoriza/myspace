/**
 * v0.37 — each Ciudad section draws its own small identity into the sky strip at the top of its page, kept out of the
 * title's band (the strip is 100 px: the title sits at 34–62 px), so the text's tested contrast doesn't change:
 *  - escena: a velvet curtain instead of the sky, with a scalloped valance and a spotlight that comes on once;
 *  - cine: a row of seats along the foot (navy by day, the page's own colour at night) and a faint projector beam;
 *  - musica: a string of warm bulbs across the top that light up one by one, once;
 *  - comer: a striped market awning with a scalloped edge at the foot.
 * Purely decorative (aria-hidden); "reduce motion" keeps the drawings and drops the movement.
 */
export type SectionArtKind = 'escena' | 'cine' | 'musica' | 'comer'

export function SectionArt({ kind, night }: { kind: SectionArtKind; night: boolean }) {
  if (kind === 'escena') {
    return (
      <div className="art art-escena" aria-hidden="true">
        <svg className="art-velvet" width="100%" height="100%" preserveAspectRatio="none">
          <defs>
            <pattern id="art-folds" width="39" height="100" patternUnits="userSpaceOnUse">
              <rect width="39" height="100" fill="var(--velvet)" />
              <rect x="0" width="9" height="100" fill="var(--velvet-dark)" opacity=".38" />
              <rect x="22" width="5" height="100" fill="#fff" opacity=".05" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#art-folds)" />
        </svg>
        <span className="art-spot" />
        <svg className="art-valance" width="100%" height="26">
          <defs>
            <pattern id="art-scallop" width="39" height="26" patternUnits="userSpaceOnUse">
              <path d="M0 0H39V8Q19.5 30 0 8Z" fill="var(--velvet-dark)" />
              <path d="M0 8Q19.5 30 39 8" fill="none" stroke="#E9B949" strokeOpacity=".55" strokeWidth="1.4" />
            </pattern>
          </defs>
          <rect width="100%" height="26" fill="url(#art-scallop)" />
        </svg>
      </div>
    )
  }
  if (kind === 'cine') {
    return (
      <div className="art art-cine" aria-hidden="true">
        <span className="art-beam" />
        <svg className="art-seats" width="100%" height="16">
          <defs>
            <pattern id="art-seat" width="30" height="16" patternUnits="userSpaceOnUse">
              <path d="M3 16V8a6 6 0 0 1 6-6h12a6 6 0 0 1 6 6v8Z" fill="var(--seat)" />
            </pattern>
          </defs>
          <rect width="100%" height="16" fill="url(#art-seat)" />
        </svg>
      </div>
    )
  }
  if (kind === 'musica') {
    const bulbs = Array.from({ length: 13 }, (_, i) => i)
    return (
      <div className="art art-musica" aria-hidden="true">
        <svg width="100%" height="30" viewBox="0 0 390 30" preserveAspectRatio="none" className="art-wire">
          <path d="M-5 4 Q 97 24 195 10 T 395 6" fill="none" stroke={night ? '#d9d2bf' : '#4a3f2c'} strokeOpacity=".45" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="art-bulbs">
          {bulbs.map((i) => {
            const x = 0.03 + (i / (bulbs.length - 1)) * 0.94
            // On the wire's curve (two quadratic sags, in the 390 × 30 box), hanging just below it.
            const X = x * 390
            const q = (t: number, a: number, c: number, b: number) => (1 - t) ** 2 * a + 2 * (1 - t) * t * c + t * t * b
            const y = X < 195 ? q((X + 5) / 200, 4, 24, 10) : q((X - 195) / 200, 10, -4, 6)
            return <span key={i} className="art-bulb" style={{ left: `${x * 100}%`, top: `${y + 1.5}px`, animationDelay: `${0.25 + i * 0.12}s` }} />
          })}
        </div>
      </div>
    )
  }
  return (
    <div className="art art-comer" aria-hidden="true">
      <svg width="100%" height="24">
        <defs>
          <pattern id="art-awning" width="36" height="24" patternUnits="userSpaceOnUse">
            <path d="M0 0H18V14Q9 24 0 14Z" fill="var(--awning-a)" />
            <path d="M18 0H36V14Q27 24 18 14Z" fill="var(--awning-b)" />
          </pattern>
        </defs>
        <rect width="100%" height="24" fill="url(#art-awning)" />
      </svg>
    </div>
  )
}
