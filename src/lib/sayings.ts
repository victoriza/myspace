/**
 * v0.24 — one traditional saying for the season at the end of the day (Hecho por hoy). Refranes and dites are
 * old, anonymous and in the public domain. Shown in the app's language when there's one in it; English gets a
 * translation of the Spanish or Catalan one (marked as such).
 * `from`/`to` are [month, day], inclusive.
 */
export interface Saying {
  from: [number, number]
  to: [number, number]
  es?: string
  ca?: string
  /** English translation (of the Catalan when there is one, else the Spanish). */
  en: string
}

export const SAYINGS: Saying[] = [
  { from: [12, 13], to: [12, 31], ca: 'Per Santa Llúcia, un pas de puça.', es: 'Por Santa Lucía, mengua la noche y crece el día.', en: 'By Saint Lucy’s day, the days grow by a flea’s step.' },
  { from: [1, 1], to: [1, 31], es: 'En enero, se hiela el agua en el puchero.', en: 'In January, the water freezes in the pot.' },
  { from: [3, 1], to: [3, 31], es: 'Marzo ventoso y abril lluvioso sacan a mayo florido y hermoso.', en: 'A windy March and a rainy April bring a May in bloom.' },
  { from: [4, 1], to: [4, 30], ca: 'L’abril, cada gota val per mil.', es: 'En abril, aguas mil.', en: 'In April, every drop is worth a thousand.' },
  { from: [5, 1], to: [5, 31], ca: 'Fins al quaranta de maig no et treguis el saig.', es: 'Hasta el cuarenta de mayo no te quites el sayo.', en: 'Until the fortieth of May, keep your coat on.' },
  { from: [6, 1], to: [6, 30], es: 'Junio, hoz en puño.', en: 'June: sickle in hand.' },
  { from: [8, 1], to: [8, 31], es: 'Agosto, frío en rostro.', en: 'August: a cool breeze on your face.' },
  { from: [9, 1], to: [9, 30], es: 'Septiembre, o seca las fuentes o se lleva los puentes.', en: 'September either dries the springs or washes away the bridges.' },
  { from: [11, 1], to: [11, 10], es: 'Por los Santos, la nieve en los altos.', en: 'By All Saints, snow on the peaks.' },
  { from: [11, 11], to: [11, 20], ca: 'Per Sant Martí, mata el porc i enceta el bon vi.', en: 'By Saint Martin’s day, kill the pig and open the good wine.' },
]

const key = (m: number, d: number) => m * 100 + d

/** Today's saying in the best language for the app ({ text, lang, translated }), or null when the season has none. */
export function sayingFor(date: Date, lang: 'es' | 'en' | 'ca'): { text: string; lang: 'es' | 'en' | 'ca'; translated: boolean; from?: 'es' | 'ca' } | null {
  const k = key(date.getMonth() + 1, date.getDate())
  const s = SAYINGS.find((x) => key(...x.from) <= k && k <= key(...x.to))
  if (!s) return null
  if (lang === 'en') return { text: s.en, lang: 'en', translated: true, from: s.ca ? 'ca' : 'es' }
  if (lang === 'ca' && s.ca) return { text: s.ca, lang: 'ca', translated: false }
  if (s.es) return { text: s.es, lang: 'es', translated: false }
  return { text: s.ca!, lang: 'ca', translated: false }
}
