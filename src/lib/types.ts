export type Lang = 'es' | 'en' | 'ca'

/** The kinds of content a person can turn on or off in Customize. */
export type ContentType = 'news' | 'video' | 'newsletter' | 'tech' | 'picture'

export const CONTENT_TYPES: ContentType[] = ['news', 'video', 'newsletter', 'tech', 'picture']

/** What a source mostly covers — used to keep each day balanced across subjects. */
export type Topic =
  | 'science' | 'planet' | 'tech' | 'progress' | 'society' | 'culture' | 'nature' | 'solutions' | 'games'
  | 'space' | 'mind' | 'history' | 'art' | 'music' | 'places'

/** Interests, in two groups (shown in onboarding and Customize). Each interest is one topic. */
export const INTEREST_GROUPS: { id: 'world' | 'mind'; interests: Topic[] }[] = [
  { id: 'world', interests: ['progress', 'solutions', 'planet', 'society', 'nature', 'places'] },
  { id: 'mind', interests: ['science', 'space', 'mind', 'history', 'art', 'music', 'culture', 'tech', 'games'] },
]

/** Subjects a person can switch on/off in Customize → Interests. */
export const INTERESTS: Topic[] = INTEREST_GROUPS.flatMap((g) => g.interests)

/** Interests that start off for new people (they switch on what they like). */
export const DEFAULT_TOPICS_OFF: Topic[] = ['places', 'mind', 'history', 'art', 'music', 'culture', 'tech', 'games']

/** Interests that existed before v0.10 (used once to switch new interests off for existing people). */
export const V09_INTERESTS: Topic[] = ['science', 'planet', 'progress', 'society', 'solutions', 'culture', 'tech', 'games']

/**
 * The editorial angle of a source:
 * good = something good happened · progress = something is improving over time (with data) ·
 * solutions = someone found a fix that works.
 */
export type Angle = 'good' | 'progress' | 'solutions'

/** v0.61: 'wikibest' (Wikipedia's best articles) and 'story' (a public-domain story) only come through the library. */
export type SourceKind = 'rss' | 'youtube' | 'wikipedia' | 'hn' | 'library' | 'wikibest' | 'story'

export interface Source {
  /** v0.58.2: switched off and out of sight (why, and when it was checked): never listed, fetched or turned on. */
  blocked?: string
  /** v0.61: only read on the PC for the library (never listed in Fonts or fetched by the phone). */
  libraryOnly?: boolean
  id: string
  name: string
  lang: Lang
  type: ContentType
  kind: SourceKind
  /** RSS/Atom URL (kind 'rss'). */
  url?: string
  /** YouTube channel id (UC…), if known. */
  channelId?: string
  /** YouTube handle (@name), resolved to a channel id on first use. */
  handle?: string
  /** On by default for new users. */
  defaultOn?: boolean
  /** On by default only for people using the app in these languages. */
  defaultOnFor?: Lang[]
  /** Added by the user (not from the suggested list). */
  custom?: boolean
  topic?: Topic
  angle?: Angle
  /** Home page — if the feed URL stops working, the app looks for the feed here. */
  site?: string
  /** Switched on when its topic is switched on in Interests (for topics that start off, like games). */
  onWithTopic?: boolean
  /** Roughly how often it posts. */
  often?: 'daily' | 'few' | 'weekly'
  /** Local source: on when the person picks this city in Personalizar → Tu ciudad (see sun.ts CITIES). */
  city?: string
  /** v0.30.3: a local source that stays off until the person turns it on in Fuentes (not switched on with the city). */
  cityOff?: boolean
}

export interface FeedItem {
  id: string
  sourceId: string
  sourceName: string
  type: ContentType
  title: string
  link: string
  /** Published time, ms since epoch. */
  date: number
  /** Plain-text summary (short). */
  summary: string
  /** Full article HTML if the feed includes it (unsanitized — sanitize before rendering). */
  content?: string
  image?: string
  author?: string
  videoId?: string
  /** Length in minutes, when the source tells us (videos). */
  minutes?: number
  /** Words of text the feed sent for this item (full description or content, before the summary is cut). */
  words?: number
  /** Exact length in seconds (videos), when known. */
  seconds?: number
  isShort?: boolean
  /** v0.60: from the library (prepared at home, any age): only fills time the new stories leave. */
  library?: boolean
  /** v0.61: a public-domain story from the library: one a day, in its own place at the end of Avui. */
  story?: boolean
  /** v0.62: from the library, Wikipedia or a story: no date of its own to show. */
  timeless?: boolean
  /** v0.62: when it entered the library, ms (library items only). */
  addedAt?: number
  /** v0.62: where it comes from and its licence, shown under the text (Wikipedia's CC BY-SA). */
  credit?: string
  /** v0.26.1: the feed gave no date we could read; `date` is when we first saw it (kept across fetches). */
  undated?: boolean
}

export type Strictness = 'relaxed' | 'balanced' | 'strict'

export type Appearance = 'sky' | 'light' | 'dark'

export interface Settings {
  lang: Lang
  /** v0.48: the languages of the news in Hoy (pictures show in any). Missing or empty = all three. */
  newsLangs?: Lang[]
  onboarded: boolean
  types: Record<ContentType, boolean>
  /** Daily time budget in minutes; the feed is filled up to this estimated reading/watching time. */
  minutesPerDay: 10 | 20 | 30
  strictness: Strictness
  hidePolitics: boolean
  skipShorts: boolean
  blockWords: string[]
  blockedChannels: string[]
  /** Ids of sources the person follows. */
  enabledSources: string[]
  customSources: Source[]
  /** Interests switched off in Customize (their sources are off and their items are left out). */
  topicsOff: Topic[]
  /** Suggested sources the person has already been offered — new suggestions that are on by default get switched on once. */
  knownSources: string[]
  /** Interests the person has already been offered — new ones that start off are switched off once. */
  knownInterests?: Topic[]
  /** Hour of the day when tomorrow's feed opens. */
  openHour: number
  /**
   * The city you're in now: a city id from CITIES (picked by hand; the phone's location is never used). Ciudad, the
   * sky and the weather follow it. v0.66: when travelling it differs from `homeCity`.
   */
  city?: string
  /** v0.66: home — Hoy's local news come from here wherever you are. Missing = same as `city`. */
  homeCity?: string
  /** With a city: its local sources (only cities that have them). Default on. */
  cityNews?: boolean
  /** With a city that has one: the Ciudad tab (what's on this week). Default on. */
  cityTab?: boolean
  /** With a city: the real weather on the sky (Open-Meteo, no keys). Default on. */
  cityWeather?: boolean
  /** v0.16.1: the sun that keeps you company — the day's arc over the bottom bar and the sun as reading progress. Default on. */
  sunCompanion?: boolean
  /** v0.34: Aspecto — 'sky' (default): light by day, the evening theme from sunset to sunrise, whatever the phone's
   *  dark mode; 'light': light pages all day; 'dark': the evening theme all day (the Feed's day sky dimmed to match). */
  appearance?: Appearance
  /** With a city: the sky and the evening theme follow its real sunrise and sunset. Default on. */
  citySky?: boolean
  /** Ciudad: who the plans are for — changes the copy between "tú" and "vosotros". Default 'solo'. */
  cityCompany?: 'solo' | 'pair' | 'friends'
  /**
   * Where Comer counts walks from, per city (v0.66): city id → a starting point of that city's kit ('all' = the whole
   * city). Missing = the kit's default (Barcelona: the Arc de Triomf metro station). Only on the phone.
   */
  foodFrom?: Record<string, string>
  /** v0.25: a third, exceptional place further away every other week. Default on. */
  foodFar?: boolean
}
