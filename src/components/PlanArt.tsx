import { memo, useId } from 'react'

/**
 * v0.54 — the drawings for City's big card, in the balcony's own hand: flat shapes, soft colour, one warm light. Each
 * kind of plan has one. Decorative: the card's words say what it is. (Generated once from the approved mockup, then
 * kept by hand.)
 */
export type ArtKind = 'cine' | 'escena' | 'musica' | 'comer' | 'libro' | 'expo' | 'feria'
/** A plan with no drawing of its own (a festival, a walk) gets the market: something going on out in the city. */
export const artFor = (kind: string): ArtKind => (['cine', 'escena', 'musica', 'comer', 'libro', 'expo'].includes(kind) ? (kind as ArtKind) : 'feria')

function Bulbs({ y, dip, n, line }: { y: number; dip: number; n: number; line: string }) {
  return (
    <>
      <path d={`M-4 ${y}Q179 ${y + dip * 2} 362 ${y}`} fill="none" stroke={line} strokeWidth="1" />
      {Array.from({ length: n }, (_, i) => {
        const t = (i + 0.5) / n
        const x = -4 + 366 * t
        const yy = y + 4 * dip * t * (1 - t) + 5
        return <g key={i} fill="#FFE3A0"><circle cx={x} cy={yy} r="9" opacity=".22" /><circle cx={x} cy={yy} r="2.6" /></g>
      })}
    </>
  )
}

const SPINES = ['#B5654A', '#3F6A72', '#D9A441', '#6D5A7D', '#4E7562', '#C98B72', '#EADBC0']
/** A row of book spines standing on `y`; the same seed always gives the same shelf. */
function Books({ x, y, w, seed, scale = 1 }: { x: number; y: number; w: number; seed: number; scale?: number }) {
  const out = []
  let h = seed * 7919
  const rnd = () => ((h = (h * 48271) % 2147483647) / 2147483647)
  for (let at = x; at < x + w - 8 * scale; ) {
    const bw = (5 + Math.floor(rnd() * 4)) * scale
    const bh = (17 + rnd() * 10) * scale
    out.push(<rect key={at} x={at} y={y - bh} width={bw} height={bh} rx="1" fill={SPINES[Math.floor(rnd() * SPINES.length)]} />)
    at += bw + scale
  }
  return <>{out}</>
}

export const PlanArt = memo(function PlanArt({ kind }: { kind: ArtKind }) {
  const id = `a${useId().replace(/[^\w-]/g, '')}`
  return (
    <svg className="plan-art" viewBox="0 0 358 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {DRAW[kind](id)}
    </svg>
  )
})

/* prettier-ignore */
const DRAW: Record<ArtKind, (id: string) => React.ReactNode> = {
  feria: (id) => (
    <>
      <defs><linearGradient id={`${id}mk`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E9C9B4"/><stop offset=".6" stopColor="#F3DDC6"/><stop offset="1" stopColor="#F7E8D6"/></linearGradient></defs><rect width="358" height="190" fill={`url(#${id}mk)`}/><g fill="#DDB79F" opacity=".7"><path d="M60 104V78l60-24h118l60 24v26z"/><path d="M152 54V40l27-14 27 14v14z"/></g><g fill="#EBCDB8" opacity=".9"><path d="M74 104V90a8 8 0 0 1 16 0v14z"/><path d="M101 104V90a8 8 0 0 1 16 0v14z"/><path d="M128 104V90a8 8 0 0 1 16 0v14z"/><path d="M155 104V90a8 8 0 0 1 16 0v14z"/><path d="M182 104V90a8 8 0 0 1 16 0v14z"/><path d="M209 104V90a8 8 0 0 1 16 0v14z"/><path d="M236 104V90a8 8 0 0 1 16 0v14z"/><path d="M263 104V90a8 8 0 0 1 16 0v14z"/></g><rect y="150" width="358" height="40" fill="#E2C7AC"/><rect x="-18" y="96" width="102" height="62" fill="#7A5546" opacity=".28"/><rect x="-20" y="90" width="3" height="78" fill="#8B6553"/><rect x="83" y="90" width="3" height="78" fill="#8B6553"/><rect x="-12" y="100" width="6" height="26" rx="1" fill="#EADBC0"/><rect x="-5" y="105" width="5" height="21" rx="1" fill="#B5654A"/><rect x="1" y="102" width="8" height="24" rx="1" fill="#6D5A7D"/><rect x="10" y="106" width="8" height="20" rx="1" fill="#B5654A"/><rect x="19" y="109" width="8" height="17" rx="1" fill="#EADBC0"/><rect x="28" y="103" width="8" height="23" rx="1" fill="#4E7562"/><rect x="37" y="102" width="5" height="24" rx="1" fill="#D9A441"/><rect x="43" y="100" width="6" height="26" rx="1" fill="#B5654A"/><rect x="50" y="109" width="7" height="17" rx="1" fill="#B5654A"/><rect x="58" y="99" width="5" height="27" rx="1" fill="#4E7562"/><rect x="64" y="103" width="5" height="23" rx="1" fill="#C98B72"/><rect x="70" y="103" width="6" height="23" rx="1" fill="#C98B72"/><rect x="-16" y="126" width="98" height="3" fill="#8B6553"/><rect x="-12" y="130" width="6" height="22" rx="1" fill="#6D5A7D"/><rect x="-5" y="132" width="6" height="20" rx="1" fill="#C98B72"/><rect x="2" y="134" width="5" height="18" rx="1" fill="#3F6A72"/><rect x="8" y="127" width="6" height="25" rx="1" fill="#3F6A72"/><rect x="15" y="125" width="8" height="27" rx="1" fill="#B5654A"/><rect x="24" y="128" width="8" height="24" rx="1" fill="#6D5A7D"/><rect x="33" y="128" width="8" height="24" rx="1" fill="#4E7562"/><rect x="42" y="129" width="6" height="23" rx="1" fill="#B5654A"/><rect x="49" y="132" width="8" height="20" rx="1" fill="#EADBC0"/><rect x="58" y="131" width="5" height="21" rx="1" fill="#4E7562"/><rect x="64" y="128" width="8" height="24" rx="1" fill="#6D5A7D"/><rect x="-22" y="152" width="110" height="18" rx="2" fill="#A97B62"/><path d="M-26.0 78h19.7v24a9.8 9.8 0 0 1 -19.7 0z" fill="#C0735A"/><path d="M-6.3 78h19.7v24a9.8 9.8 0 0 1 -19.7 0z" fill="#FBF1E2"/><path d="M13.3 78h19.7v24a9.8 9.8 0 0 1 -19.7 0z" fill="#C0735A"/><path d="M33.0 78h19.7v24a9.8 9.8 0 0 1 -19.7 0z" fill="#FBF1E2"/><path d="M52.7 78h19.7v24a9.8 9.8 0 0 1 -19.7 0z" fill="#C0735A"/><path d="M72.3 78h19.7v24a9.8 9.8 0 0 1 -19.7 0z" fill="#FBF1E2"/><rect x="120" y="96" width="118" height="62" fill="#7A5546" opacity=".28"/><rect x="118" y="90" width="3" height="78" fill="#8B6553"/><rect x="237" y="90" width="3" height="78" fill="#8B6553"/><rect x="126" y="108" width="5" height="18" rx="1" fill="#B5654A"/><rect x="132" y="107" width="7" height="19" rx="1" fill="#C98B72"/><rect x="140" y="105" width="7" height="21" rx="1" fill="#4E7562"/><rect x="148" y="100" width="6" height="26" rx="1" fill="#B5654A"/><rect x="155" y="103" width="6" height="23" rx="1" fill="#C98B72"/><rect x="162" y="101" width="8" height="25" rx="1" fill="#D9A441"/><rect x="171" y="101" width="8" height="25" rx="1" fill="#D9A441"/><rect x="180" y="109" width="5" height="17" rx="1" fill="#D9A441"/><rect x="186" y="104" width="8" height="22" rx="1" fill="#6D5A7D"/><rect x="195" y="101" width="8" height="25" rx="1" fill="#3F6A72"/><rect x="204" y="106" width="6" height="20" rx="1" fill="#3F6A72"/><rect x="211" y="107" width="5" height="19" rx="1" fill="#D9A441"/><rect x="217" y="107" width="6" height="19" rx="1" fill="#4E7562"/><rect x="224" y="101" width="7" height="25" rx="1" fill="#C98B72"/><rect x="122" y="126" width="114" height="3" fill="#8B6553"/><rect x="126" y="126" width="8" height="26" rx="1" fill="#D9A441"/><rect x="135" y="133" width="7" height="19" rx="1" fill="#3F6A72"/><rect x="143" y="130" width="5" height="22" rx="1" fill="#4E7562"/><rect x="149" y="126" width="8" height="26" rx="1" fill="#B5654A"/><rect x="158" y="127" width="7" height="25" rx="1" fill="#4E7562"/><rect x="166" y="129" width="5" height="23" rx="1" fill="#3F6A72"/><rect x="172" y="129" width="8" height="23" rx="1" fill="#3F6A72"/><rect x="181" y="132" width="6" height="20" rx="1" fill="#B5654A"/><rect x="188" y="133" width="5" height="19" rx="1" fill="#4E7562"/><rect x="194" y="129" width="5" height="23" rx="1" fill="#EADBC0"/><rect x="200" y="131" width="5" height="21" rx="1" fill="#3F6A72"/><rect x="206" y="129" width="6" height="23" rx="1" fill="#B5654A"/><rect x="213" y="132" width="7" height="20" rx="1" fill="#6D5A7D"/><rect x="221" y="130" width="7" height="22" rx="1" fill="#EADBC0"/><rect x="116" y="152" width="126" height="18" rx="2" fill="#A97B62"/><path d="M112.0 78h22.3v24a11.2 11.2 0 0 1 -22.3 0z" fill="#4F7C85"/><path d="M134.3 78h22.3v24a11.2 11.2 0 0 1 -22.3 0z" fill="#FBF1E2"/><path d="M156.7 78h22.3v24a11.2 11.2 0 0 1 -22.3 0z" fill="#4F7C85"/><path d="M179.0 78h22.3v24a11.2 11.2 0 0 1 -22.3 0z" fill="#FBF1E2"/><path d="M201.3 78h22.3v24a11.2 11.2 0 0 1 -22.3 0z" fill="#4F7C85"/><path d="M223.7 78h22.3v24a11.2 11.2 0 0 1 -22.3 0z" fill="#FBF1E2"/><rect x="274" y="96" width="102" height="62" fill="#7A5546" opacity=".28"/><rect x="272" y="90" width="3" height="78" fill="#8B6553"/><rect x="375" y="90" width="3" height="78" fill="#8B6553"/><rect x="280" y="100" width="6" height="26" rx="1" fill="#4E7562"/><rect x="287" y="104" width="6" height="22" rx="1" fill="#4E7562"/><rect x="294" y="99" width="8" height="27" rx="1" fill="#4E7562"/><rect x="303" y="100" width="5" height="26" rx="1" fill="#B5654A"/><rect x="309" y="105" width="8" height="21" rx="1" fill="#4E7562"/><rect x="318" y="106" width="6" height="20" rx="1" fill="#C98B72"/><rect x="325" y="101" width="8" height="25" rx="1" fill="#EADBC0"/><rect x="334" y="103" width="8" height="23" rx="1" fill="#C98B72"/><rect x="343" y="106" width="6" height="20" rx="1" fill="#C98B72"/><rect x="350" y="101" width="6" height="25" rx="1" fill="#6D5A7D"/><rect x="357" y="99" width="5" height="27" rx="1" fill="#EADBC0"/><rect x="276" y="126" width="98" height="3" fill="#8B6553"/><rect x="280" y="129" width="5" height="23" rx="1" fill="#6D5A7D"/><rect x="286" y="132" width="5" height="20" rx="1" fill="#6D5A7D"/><rect x="292" y="131" width="8" height="21" rx="1" fill="#C98B72"/><rect x="301" y="135" width="6" height="17" rx="1" fill="#4E7562"/><rect x="308" y="130" width="8" height="22" rx="1" fill="#B5654A"/><rect x="317" y="130" width="6" height="22" rx="1" fill="#B5654A"/><rect x="324" y="133" width="8" height="19" rx="1" fill="#4E7562"/><rect x="333" y="129" width="7" height="23" rx="1" fill="#6D5A7D"/><rect x="341" y="125" width="7" height="27" rx="1" fill="#D9A441"/><rect x="349" y="133" width="8" height="19" rx="1" fill="#C98B72"/><rect x="358" y="125" width="7" height="27" rx="1" fill="#D9A441"/><rect x="270" y="152" width="110" height="18" rx="2" fill="#A97B62"/><path d="M266.0 78h19.7v24a9.8 9.8 0 0 1 -19.7 0z" fill="#D0A04C"/><path d="M285.7 78h19.7v24a9.8 9.8 0 0 1 -19.7 0z" fill="#FBF1E2"/><path d="M305.3 78h19.7v24a9.8 9.8 0 0 1 -19.7 0z" fill="#D0A04C"/><path d="M325.0 78h19.7v24a9.8 9.8 0 0 1 -19.7 0z" fill="#FBF1E2"/><path d="M344.7 78h19.7v24a9.8 9.8 0 0 1 -19.7 0z" fill="#D0A04C"/><path d="M364.3 78h19.7v24a9.8 9.8 0 0 1 -19.7 0z" fill="#FBF1E2"/><path d="M-4 16Q179 52 362 16" fill="none" stroke="#B58F7A" strokeWidth="1"/><circle cx="16" cy="24.8" r="9" fill="#FFE3A0" opacity=".22"/><circle cx="16" cy="24.8" r="2.6" fill="#FFE3A0"/><circle cx="57" cy="31.0" r="9" fill="#FFE3A0" opacity=".22"/><circle cx="57" cy="31.0" r="2.6" fill="#FFE3A0"/><circle cx="98" cy="35.4" r="9" fill="#FFE3A0" opacity=".22"/><circle cx="98" cy="35.4" r="2.6" fill="#FFE3A0"/><circle cx="138" cy="38.1" r="9" fill="#FFE3A0" opacity=".22"/><circle cx="138" cy="38.1" r="2.6" fill="#FFE3A0"/><circle cx="179" cy="39.0" r="9" fill="#FFE3A0" opacity=".22"/><circle cx="179" cy="39.0" r="2.6" fill="#FFE3A0"/><circle cx="220" cy="38.1" r="9" fill="#FFE3A0" opacity=".22"/><circle cx="220" cy="38.1" r="2.6" fill="#FFE3A0"/><circle cx="260" cy="35.4" r="9" fill="#FFE3A0" opacity=".22"/><circle cx="260" cy="35.4" r="2.6" fill="#FFE3A0"/><circle cx="301" cy="31.0" r="9" fill="#FFE3A0" opacity=".22"/><circle cx="301" cy="31.0" r="2.6" fill="#FFE3A0"/><circle cx="342" cy="24.8" r="9" fill="#FFE3A0" opacity=".22"/><circle cx="342" cy="24.8" r="2.6" fill="#FFE3A0"/>
    </>
  ),
  escena: (id) => (
    <>
      <defs><radialGradient id={`${id}sp`} cx=".5" cy="0" r="1"><stop offset="0" stopColor="#FFE7B0" stopOpacity=".55"/><stop offset="1" stopColor="#FFE7B0" stopOpacity="0"/></radialGradient><linearGradient id={`${id}cu`} x1="0" x2="1"><stop offset="0" stopColor="#54303D"/><stop offset=".5" stopColor="#6D3F49"/><stop offset="1" stopColor="#54303D"/></linearGradient></defs><rect width="358" height="190" fill="#2A2238"/><rect x="0" width="30" height="156" fill={`url(#${id}cu)`}/><rect x="30" width="30" height="156" fill={`url(#${id}cu)`}/><rect x="60" width="30" height="156" fill={`url(#${id}cu)`}/><rect x="90" width="30" height="156" fill={`url(#${id}cu)`}/><rect x="120" width="30" height="156" fill={`url(#${id}cu)`}/><rect x="150" width="30" height="156" fill={`url(#${id}cu)`}/><rect x="180" width="30" height="156" fill={`url(#${id}cu)`}/><rect x="210" width="30" height="156" fill={`url(#${id}cu)`}/><rect x="240" width="30" height="156" fill={`url(#${id}cu)`}/><rect x="270" width="30" height="156" fill={`url(#${id}cu)`}/><rect x="300" width="30" height="156" fill={`url(#${id}cu)`}/><rect x="330" width="30" height="156" fill={`url(#${id}cu)`}/><path d="M0 0h358v20q-22 18-45 0-22 18-45 0-22 18-45 0-22 18-44 0-22 18-45 0-22 18-45 0-22 18-45 0-22 18-44 0z" fill="#45262F"/><rect y="150" width="358" height="40" fill="#3A2730"/><path d="M0 150h358" stroke="#8A5B52" strokeWidth="1.5"/><path d="M150 -6h58l58 168H92z" fill={`url(#${id}sp)`}/><ellipse cx="179" cy="163" rx="88" ry="12" fill="#FFE7B0" opacity=".22"/><g fill="none" stroke="#F1E3D0" strokeLinecap="round"><path d="M150 162V104" strokeWidth="2"/><path d="M140 163h20" strokeWidth="3"/></g><rect x="146" y="92" width="8" height="14" rx="4" fill="#F1E3D0"/><g stroke="#C99A6B" strokeWidth="3" strokeLinecap="round"><path d="M196 132v31M222 132v31M198 148h22"/><path d="M196 132h26" strokeWidth="5"/><path d="M222 130V98" /></g><path d="M200 102h22M200 114h22" stroke="#C99A6B" strokeWidth="3" strokeLinecap="round"/>
    </>
  ),
  cine: (id) => (
    <>
      <defs><linearGradient id={`${id}se`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#39456F"/><stop offset="1" stopColor="#2B3559"/></linearGradient><linearGradient id={`${id}sc`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F3C9A0"/><stop offset=".55" stopColor="#EFA988"/><stop offset="1" stopColor="#7FA6B8"/></linearGradient></defs><rect width="358" height="190" fill={`url(#${id}se)`}/><rect x="62" y="22" width="234" height="98" rx="3" fill={`url(#${id}sc)`}/><circle cx="206" cy="76" r="15" fill="#FFE9B8"/><rect x="62" y="84" width="234" height="36" fill="#5E8AA0"/><path d="M186 84h40l-6 2h-30zM180 92h52M188 100h36" stroke="#F8DDB0" strokeWidth="2" opacity=".6"/><path d="M118 92h44l-8 11h-27z" fill="#473B52"/><path d="M139 90V46c15 10 22 25 22 40zM136 88V54c-10 9-15 20-16 33z" fill="#F8EBD6"/><rect x="-8" y="136" width="22" height="50" rx="7" fill="#46527F"/><rect x="18" y="136" width="22" height="50" rx="7" fill="#46527F"/><rect x="44" y="136" width="22" height="50" rx="7" fill="#46527F"/><rect x="70" y="136" width="22" height="50" rx="7" fill="#46527F"/><rect x="96" y="136" width="22" height="50" rx="7" fill="#46527F"/><rect x="122" y="136" width="22" height="50" rx="7" fill="#46527F"/><rect x="148" y="136" width="22" height="50" rx="7" fill="#46527F"/><rect x="174" y="136" width="22" height="50" rx="7" fill="#46527F"/><rect x="200" y="136" width="22" height="50" rx="7" fill="#46527F"/><rect x="226" y="136" width="22" height="50" rx="7" fill="#46527F"/><rect x="252" y="136" width="22" height="50" rx="7" fill="#46527F"/><rect x="278" y="136" width="22" height="50" rx="7" fill="#46527F"/><rect x="304" y="136" width="22" height="50" rx="7" fill="#46527F"/><rect x="330" y="136" width="22" height="50" rx="7" fill="#46527F"/><rect x="356" y="136" width="22" height="50" rx="7" fill="#46527F"/><rect x="-24" y="158" width="28" height="50" rx="9" fill="#3A4570"/><rect x="8" y="158" width="28" height="50" rx="9" fill="#3A4570"/><rect x="40" y="158" width="28" height="50" rx="9" fill="#3A4570"/><rect x="72" y="158" width="28" height="50" rx="9" fill="#3A4570"/><rect x="104" y="158" width="28" height="50" rx="9" fill="#3A4570"/><rect x="136" y="158" width="28" height="50" rx="9" fill="#3A4570"/><rect x="168" y="158" width="28" height="50" rx="9" fill="#3A4570"/><rect x="200" y="158" width="28" height="50" rx="9" fill="#3A4570"/><rect x="232" y="158" width="28" height="50" rx="9" fill="#3A4570"/><rect x="264" y="158" width="28" height="50" rx="9" fill="#3A4570"/><rect x="296" y="158" width="28" height="50" rx="9" fill="#3A4570"/><rect x="328" y="158" width="28" height="50" rx="9" fill="#3A4570"/><rect x="360" y="158" width="28" height="50" rx="9" fill="#3A4570"/><rect x="-8" y="182" width="36" height="50" rx="11" fill="#2D365B"/><rect x="32" y="182" width="36" height="50" rx="11" fill="#2D365B"/><rect x="72" y="182" width="36" height="50" rx="11" fill="#2D365B"/><rect x="112" y="182" width="36" height="50" rx="11" fill="#2D365B"/><rect x="152" y="182" width="36" height="50" rx="11" fill="#2D365B"/><rect x="192" y="182" width="36" height="50" rx="11" fill="#2D365B"/><rect x="232" y="182" width="36" height="50" rx="11" fill="#2D365B"/><rect x="272" y="182" width="36" height="50" rx="11" fill="#2D365B"/><rect x="312" y="182" width="36" height="50" rx="11" fill="#2D365B"/><rect x="352" y="182" width="36" height="50" rx="11" fill="#2D365B"/>
    </>
  ),
  musica: (id) => (
    <>
      <defs><linearGradient id={`${id}mu`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4A3A57" /><stop offset="1" stopColor="#6C4C5E" /></linearGradient><radialGradient id={`${id}ml`} cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#FFE3A6" stopOpacity=".5" /><stop offset="1" stopColor="#FFE3A6" stopOpacity="0" /></radialGradient></defs>
      <rect width="358" height="190" fill={`url(#${id}mu)`} />
      <rect y="152" width="358" height="38" fill="#3E2E3A" /><path d="M0 152h358" stroke="#8D6A70" strokeWidth="1.5" />
      <ellipse cx="182" cy="112" rx="120" ry="74" fill={`url(#${id}ml)`} />
      {/* the double bass */}
      <g transform="translate(16 22) rotate(5 150 110) scale(.88)"><path d="M147 24h7v66h-7z" fill="#5A3A2E" /><path d="M144 20q6.500-6 13 0v8h-13z" fill="#5A3A2E" /><path d="M150.500 72c-15 0-21 10-18 21 2 7 1 10-4 16-8 10-7 44 22 44s30-34 22-44c-5-6-6-9-4-16 3-11-3-21-18-21z" fill="#B9784C" /><path d="M141 104q-4 6 0 12M160 104q4 6 0 12" fill="none" stroke="#6E4331" strokeWidth="1.8" strokeLinecap="round" /><path d="M148 30v102M150.500 30v102M153 30v102" stroke="#F0DFC4" strokeWidth=".7" /><path d="M144 132h13l-2 8h-9z" fill="#5A3A2E" /><path d="M150.500 153v10" stroke="#D9CBB8" strokeWidth="1.6" /></g>
      {/* a small amplifier and a lamp */}
      <rect x="206" y="118" width="46" height="40" rx="4" fill="#33283A" /><rect x="210" y="126" width="38" height="28" rx="2" fill="#57465B" /><g fill="#E9C877"><circle cx="214" cy="122" r="1.4" /><circle cx="220" cy="122" r="1.4" /><circle cx="226" cy="122" r="1.4" /></g>
      <path d="M276 160V84" stroke="#2F2433" strokeWidth="2.5" /><path d="M264 160h24" stroke="#2F2433" strokeWidth="3" strokeLinecap="round" /><path d="M262 84l7-20h14l7 20z" fill="#F3D08A" /><ellipse cx="276" cy="160" rx="42" ry="6" fill="#FFE3A6" opacity=".16" />
      <Bulbs y={14} dip={14} n={10} line="#8C7488" />
    </>
  ),
  comer: (id) => (
    <>
      <defs><linearGradient id={`${id}co`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F1D6B8" /><stop offset="1" stopColor="#F8EAD6" /></linearGradient></defs>
      <rect width="358" height="190" fill={`url(#${id}co)`} />
      {/* a window on the street, a shelf of bottles */}
      <rect x="34" y="34" width="104" height="92" rx="4" fill="#C98B72" /><rect x="40" y="40" width="92" height="80" fill="#CFE2E4" /><path d="M40 120V92l14-8 14 8v28zM72 120V78h18v42zM94 120V96l16-9 22 9v24z" fill="#E7C9AE" /><path d="M86 40v80M40 80h92" stroke="#C98B72" strokeWidth="3" />
      <path d="M214 78h116" stroke="#8B6553" strokeWidth="4" strokeLinecap="round" /><g>{[[224, 26, '#4E7562'], [242, 32, '#7A3F45'], [260, 24, '#D9A441'], [280, 30, '#3F6A72'], [300, 26, '#B5654A'], [316, 22, '#6D5A7D']].map(([x, h, f]) => <path key={x} d={`M${x} 76v-${h}h3v-8h4v8h3v${h}z`} fill={f as string} />)}</g>
      {/* the table */}
      <path d="M60 146h238l14 44H46z" fill="#FBF4E8" /><path d="M60 146h238l3 9H57z" fill="#E9D8C2" />
      <ellipse cx="136" cy="163" rx="36" ry="9" fill="#FFFFFF" /><ellipse cx="136" cy="162" rx="23" ry="5.5" fill="#E6EEF0" /><path d="M120 160q8-12 17-6 9-9 16 6-16 6-33 0z" fill="#C96A4E" /><circle cx="131" cy="154" r="2.6" fill="#5E8A6B" /><circle cx="143" cy="153" r="2.6" fill="#D9A441" />
      <ellipse cx="232" cy="165" rx="32" ry="8" fill="#FFFFFF" /><ellipse cx="232" cy="164" rx="20" ry="5" fill="#E6EEF0" /><path d="M219 162q13-11 26 0-13 5-26 0z" fill="#7FA37F" />
      <path d="M176 158v-34h5v-18h8v18h5v34z" fill="#3F5F57" /><rect x="176" y="134" width="18" height="13" fill="#F3E3C8" />
      {[[158, 160], [206, 161]].map(([x, y]) => <g key={x}><path d={`M${x - 6} ${y - 30}h12q0 14-6 15-6-1-6-15z`} fill="#FFFFFF" opacity=".75" /><path d={`M${x - 5.5} ${y - 24}h11q-1 8-5.5 9-4.5-1-5.5-9z`} fill="#8E3F49" /><path d={`M${x} ${y - 15}v13M${x - 5} ${y - 1.5}h10`} stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" /></g>)}
      <path d="M179 0v22" stroke="#8B6553" strokeWidth="1.5" /><path d="M162 40q2-18 17-18t17 18z" fill="#C0735A" /><ellipse cx="179" cy="42" rx="15" ry="3" fill="#FFE9B8" />
    </>
  ),
  libro: (id) => (
    <>
      <defs><linearGradient id={`${id}li`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#CFDCD2" /><stop offset="1" stopColor="#E4EBDF" /></linearGradient></defs>
      <rect width="358" height="190" fill={`url(#${id}li)`} />
      <Books x={22} y={74} w={150} seed={3} scale={1.9} /><Books x={236} y={74} w={104} seed={9} scale={1.9} /><rect x="12" y="74" width="334" height="5" rx="1" fill="#9A7560" />
      {/* a plant trailing from the shelf */}
      <path d="M190 74v-18h30v18z" fill="#C98B72" /><path d="M205 56c-12-2-18-12-17-20 9 0 16 8 17 20 0-13 6-22 16-24 1 11-5 21-16 24z" fill="#6E9B84" />
      {/* the armchair, a lamp and an open book */}
      <path d="M58 186v-40q0-34 36-34t36 34v40z" fill="#5E8A7A" /><path d="M46 186v-30q0-9 9-9t9 9v30zM124 186v-30q0-9 9-9t9 9v30z" fill="#4D7567" /><rect x="62" y="158" width="64" height="18" rx="6" fill="#7AA593" />
      <path d="M72 156l22-7 22 7-22 6z" fill="#FFFDF6" /><path d="M94 149v13" stroke="#C9B79C" strokeWidth="1.2" />
      <path d="M268 186V118" stroke="#6E5548" strokeWidth="3" /><path d="M252 186h32" stroke="#6E5548" strokeWidth="4" strokeLinecap="round" /><path d="M246 120l10-24h24l10 24z" fill="#F0C979" /><path d="M246 120h44l34 70H212z" fill="#FFE9B8" opacity=".4" />
    </>
  ),
  expo: () => (
    <>
      <rect width="358" height="190" fill="#EBDCCB" /><rect y="154" width="358" height="36" fill="#CDB299" /><path d="M0 154h358" stroke="#B89A80" strokeWidth="1.5" />
      {[[78, 1], [179, 2], [280, 3]].map(([x]) => <path key={x} d={`M${x - 7} 0h14l30 154h-74z`} fill="#FFF6E2" opacity=".45" />)}
      <rect x="40" y="44" width="76" height="74" fill="#7A5546" /><rect x="45" y="49" width="66" height="64" fill="#F7EEDF" /><rect x="51" y="55" width="54" height="52" fill="#EDB48E" /><circle cx="86" cy="76" r="10" fill="#FFE3A3" /><path d="M51 88q14-9 27 0t27 0v19H51z" fill="#5E8AA0" />
      <rect x="138" y="32" width="84" height="98" fill="#33405F" /><rect x="143" y="37" width="74" height="88" fill="#F7EEDF" /><rect x="149" y="43" width="62" height="76" fill="#DCE5E4" /><circle cx="172" cy="72" r="17" fill="#B5654A" /><path d="M170 103q22-46 34-8 4 14-6 24h-36q-4-8 8-16z" fill="#3F6A72" /><path d="M157 60l22-9 15 22" fill="none" stroke="#1D2746" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="244" y="44" width="76" height="74" fill="#7A5546" /><rect x="249" y="49" width="66" height="64" fill="#F7EEDF" /><rect x="255" y="55" width="54" height="52" fill="#F0E0C2" /><path d="M262 98c4-20 10-30 20-32 10 2 16 12 20 32z" fill="#6E9B84" /><path d="M282 98V66" stroke="#F0E0C2" strokeWidth="1.6" /><circle cx="271" cy="66" r="5" fill="#C9605A" /><circle cx="294" cy="68" r="5" fill="#D9A441" />
      {/* a bench to sit and look */}
      <rect x="128" y="158" width="102" height="8" rx="3" fill="#8B6553" /><path d="M140 166v13M218 166v13" stroke="#6E4D40" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
}
