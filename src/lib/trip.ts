/**
 * v0.69 — «Tu viaje» (Victor, 27 Dec 2026: "an additional section called trip with this content, as a 1 time thing").
 * A city kit may carry one trip: a plan day by day, the big night's options, places to keep and a few things worth
 * knowing. It shows as an extra word under the balcony, after the six usual sections, only while the kit has it.
 * Written in our own words; anything a public page doesn't confirm is left out (docs/adding-a-city.md).
 */
import type { TileIconName } from '../components/Rows'
import type { SavedItem } from './cityplan'
import type { Lang } from './types'

export type L = Record<Lang, string>

export interface TripStop {
  id: string
  name: string | L
  line: L
  /** Local time, when the plan has one. */
  time?: string
  icon: TileIconName
  /** What it saves as in Tu plan (dated stops and places to keep). Missing = not saveable (a walk). */
  saves?: SavedItem['kind']
  /** Its official page; else a map search for the name. */
  url?: string
}

export interface TripDay {
  day: string
  title: L
  stops: TripStop[]
}

export interface Trip {
  /** Last day the trip section is shown. */
  until: string
  days: TripDay[]
  /** The big night's choices (New Year's Eve), on its own day. */
  night?: { day: string; title: L; options: TripStop[] }
  keep: TripStop[]
  tips: L[]
  credit: L
}

export const mapSearch = (name: string, city: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${city}`)}`
