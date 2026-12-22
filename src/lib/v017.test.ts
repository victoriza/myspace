import { beforeEach, describe, expect, it } from 'vitest'
import { setFamilyKey } from './familyKey'
import { tonightPick, type SavedPlan } from './cityplan'
import type { CityWeek } from './cityweek'
import { cleanPlan, cleanSetup, decodePayload, encodePayload, mergePlans, readShared, setupOf, shareUrl } from './familyshare'
import { CHANGELOG, hasUnreadNotes, loudNotesSince } from './changelog'
import { claimMoment, resetMoments } from './moments'
import { defaultSettings } from './storage'

const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m)

const week: CityWeek = {
  city: 'barcelona',
  from: '2026-12-06',
  at: 0,
  failed: [],
  gigs: [],
  agenda: [],
  films: [
    { id: 'g1', cinema: 'glories', title: 'Una película', tags: ['VOSE'], url: 'https://x', sessions: [{ day: '2026-12-06', time: '19:00' }] },
    { id: 'p1', cinema: 'phenomena', title: 'Alien', tags: ['35 mm'], url: 'https://x', sessions: [{ day: '2026-12-06', time: '17:00' }, { day: '2026-12-06', time: '21:30' }] },
    { id: 'p2', cinema: 'phenomena', title: 'Paris, Texas', tags: ['VOSE'], url: 'https://x', sessions: [{ day: '2026-12-07', time: '20:00' }] },
  ],
}
const plan = (items: SavedPlan['items']): SavedPlan => ({ city: 'barcelona', items })

describe('v0.17 — one line on "Hecho por hoy"', () => {
  it('your plan for later today comes first', () => {
    const p = plan([{ id: 'a', kind: 'cine', title: 'Alien', place: 'Phenomena', day: '2026-12-06', time: '21:30' }])
    expect(tonightPick(p, week, at(6, 18))).toEqual({ kind: 'plan', time: '21:30', title: 'Alien', place: 'Phenomena', of: 'cine' })
  })
  it('then your plan for tomorrow', () => {
    const p = plan([{ id: 'b', kind: 'musica', title: 'Concierto', day: '2026-12-07', time: '20:00' }])
    expect(tonightPick(p, week, at(6, 22))?.kind).toBe('planTomorrow')
  })
  it('else one film this evening: the first cinema in order, a session still ahead', () => {
    expect(tonightPick(null, week, at(6, 18))).toMatchObject({ kind: 'film', time: '21:30', title: 'Alien', place: 'Phenomena', of: 'cine' })
  })
  it('nothing in the morning, nothing that starts in under half an hour', () => {
    expect(tonightPick(null, week, at(6, 11))).toBeNull()
    expect(tonightPick(null, week, at(6, 21, 10))).toBeNull()
  })
})

describe('v0.17 — share with the family (no server)', () => {
  it('a plan travels inside the link and comes back the same', async () => {
    const p = plan([{ id: 'film-1', kind: 'cine', title: 'Alien — 35 mm', place: 'Phenomena', placeId: 'phenomena', day: '2026-12-12', time: '21:30', url: 'https://phenomena-experience.com/' }])
    const url = await shareUrl({ kind: 'plan', plan: p })
    expect(url).toMatch(/^https:\/\/www\.balco\.app\/unirse\/plan\/[zj][\w-]+$/)
    const code = url.split('/').pop()!
    expect(await readShared('plan', code)).toEqual({ kind: 'plan', plan: p })
  })
  it('works without compression too, and refuses junk', async () => {
    const code = 'j' + btoa(JSON.stringify({ city: 'barcelona', items: [{ id: 'x', kind: 'plan', title: 'Mercat' }] })).replace(/=+$/, '')
    expect((await readShared('plan', code))?.kind).toBe('plan')
    expect(await readShared('plan', 'zzz')).toBeNull()
    expect(await readShared('plan', '')).toBeNull()
    expect(await readShared('other', code)).toBeNull()
    expect(await decodePayload('q' + code.slice(1))).toBeNull()
  })
  it('only http(s) links, real cities, known kinds, sane dates', () => {
    const p = cleanPlan({
      city: 'barcelona',
      items: [
        { id: 'a', kind: 'cine', title: 'Ok', url: 'javascript:alert(1)', day: '12/12', time: '9pm' },
        { id: 'b', kind: 'hack', title: 'No' },
        { id: 'c', kind: 'expo', title: 'Ok too', url: 'http://example.com/x', day: '2026-12-12', time: '10:00' },
      ],
    })!
    expect(p.items.map((i) => i.id)).toEqual(['a', 'c'])
    expect(p.items[0]).toMatchObject({ url: undefined, day: undefined, time: undefined })
    expect(p.items[1].url).toBe('http://example.com/x')
    expect(cleanPlan({ city: 'atlantis', items: [{ id: 'a', kind: 'cine', title: 'x' }] })).toBeNull()
  })
  it('a setup carries feed settings only — never seen items, history or language — and is checked', async () => {
    const s = { ...defaultSettings(), city: 'barcelona', minutesPerDay: 30 as const, lang: 'en' as const }
    const shared = setupOf(s)
    expect(shared).not.toHaveProperty('lang')
    expect(shared).not.toHaveProperty('onboarded')
    expect(shared).not.toHaveProperty('knownSources')
    const back = cleanSetup(JSON.parse(JSON.stringify(shared)))!
    expect(back.minutesPerDay).toBe(30)
    expect(back.city).toBe('barcelona')
    expect(back.enabledSources).toEqual(s.enabledSources)
    const bad = cleanSetup({ enabledSources: ['nope', s.enabledSources[0]], minutesPerDay: 999, lang: 'xx', onboarded: false, customSources: [{ id: 'z', name: 'Z', type: 'news', kind: 'rss', url: 'javascript:x' }] })!
    expect(bad.enabledSources).toEqual([s.enabledSources[0]])
    expect(bad.minutesPerDay).toBeUndefined()
    expect(bad).not.toHaveProperty('lang')
    expect(bad).not.toHaveProperty('onboarded')
    expect(bad.customSources).toEqual([])
    expect(cleanSetup({})).toBeNull()
    const enc = await encodePayload(shared)
    expect(enc.length).toBeLessThan(2000)
  })
  it('adding a plan keeps what you had, without doubles', () => {
    const mine = plan([{ id: 'a', kind: 'cine', title: 'A', day: '2026-12-12' }])
    const theirs = plan([{ id: 'a', kind: 'cine', title: 'A', day: '2026-12-12' }, { id: 'b', kind: 'comer', title: 'B' }])
    expect(mergePlans(mine, theirs).items.map((i) => i.id)).toEqual(['a', 'b'])
    expect(mergePlans({ city: 'madrid', items: mine.items }, theirs).items.map((i) => i.id)).toEqual(['a', 'b'])
  })
})

describe('v0.17 — calm', () => {
  it('quiet releases are listed but get no card or dot', () => {
    const quiet = CHANGELOG.find((e) => e.quiet)!
    expect(quiet).toBeTruthy()
    const before = CHANGELOG[CHANGELOG.indexOf(quiet) + 1].version
    expect(loudNotesSince(before).some((e) => e.quiet)).toBe(false)
    expect(hasUnreadNotes(null)).toBe(false)
  })
  it('one moment per open: the first to ask gets it', () => {
    resetMoments()
    expect(claimMoment('morning')).toBe(true)
    expect(claimMoment('morning')).toBe(true)
    expect(claimMoment('whatsNew')).toBe(false)
    expect(claimMoment('install')).toBe(false)
    resetMoments()
    expect(claimMoment('whatsNew')).toBe(true)
    expect(claimMoment('install')).toBe(false)
  })
})

describe('v0.60.1 — the family key in a setup link', () => {
  beforeEach(() => localStorage.clear())
  it('travels only from a phone that has it, and only a well-formed one is accepted', () => {
    const base = { enabledSources: ['library'], city: 'barcelona' }
    expect(setupOf(defaultSettings()).homeKey).toBeUndefined()
    expect(setFamilyKey('short')).toBe(false)
    expect(setFamilyKey('family-key-for-tests-0123')).toBe(true)
    expect(setupOf(defaultSettings()).homeKey).toBe('family-key-for-tests-0123')
    expect(cleanSetup({ ...base, homeKey: 'family-key-for-tests-0123' })?.homeKey).toBe('family-key-for-tests-0123')
    expect(cleanSetup({ ...base, homeKey: 'bad key <script>' })?.homeKey).toBeUndefined()
  })
})
