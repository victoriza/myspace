/** v0.24 — the parts of the sky's calendar that need no maths (the Feed uses them without loading astronomy-engine). */
export type Compass = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw'
export const compass = (az: number): Compass => (['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'] as const)[Math.round((((az % 360) + 360) % 360) / 45) % 8]

/**
 * Meteor showers that are worth looking up for in Spain (IMO calendar: peak night, where the radiant is when it's
 * best, and from what hour). The peak moves by a day at most between years; we call it "the peak night" only.
 */
export const METEORS: { id: string; month: number; day: number; dir: Compass; from: number }[] = [
  { id: 'quadrantids', month: 1, day: 3, dir: 'ne', from: 2 },
  { id: 'lyrids', month: 4, day: 22, dir: 'e', from: 23 },
  { id: 'perseids', month: 8, day: 12, dir: 'ne', from: 23 },
  { id: 'orionids', month: 10, day: 21, dir: 'e', from: 0 },
  { id: 'leonids', month: 11, day: 17, dir: 'e', from: 1 },
  { id: 'geminids', month: 12, day: 13, dir: 'e', from: 22 },
]

/** The meteor shower whose peak is tonight (the night that starts on `date`'s evening), with no maths needed. */
export function meteorsTonight(date: Date): (typeof METEORS)[number] | null {
  // After midnight and before dawn it's still "last night's" shower.
  const d = new Date(date)
  if (d.getHours() < 6) d.setDate(d.getDate() - 1)
  return METEORS.find((m) => m.month === d.getMonth() + 1 && m.day === d.getDate()) ?? null
}

