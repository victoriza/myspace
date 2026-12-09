import { describe, expect, it } from 'vitest'
import { keepFirstSeen, parseFeedDate } from './parse'
import { eventEnds, isPastEvent } from './pastevent'
import type { FeedItem } from './types'

describe('v0.26.1 — feed dates and past events', () => {
  it('reads European time-zone names (ISGlobal writes CEST/CET)', () => {
    expect(parseFeedDate('Fri, 16 Oct 2026 11:19:00 CEST')).toBe(Date.UTC(2026, 9, 16, 9, 19))
    expect(parseFeedDate('Tue, 08 Dec 2026 10:00:00 CET')).toBe(Date.UTC(2026, 11, 8, 9, 0))
    expect(parseFeedDate('Tue, 08 Dec 2026 10:00:00 GMT')).toBe(Date.UTC(2026, 11, 8, 10, 0))
    expect(parseFeedDate('2026-12-08T10:00:00Z')).toBe(Date.UTC(2026, 11, 8, 10, 0))
    expect(parseFeedDate('')).toBeNull()
    expect(parseFeedDate('someday')).toBeNull()
  })

  it('an undated item keeps the time it was first seen', () => {
    const it0 = { id: 'a', date: 1000, undated: true } as FeedItem
    const later = { id: 'a', date: 9000, undated: true } as FeedItem
    const dated = { id: 'b', date: 5000 } as FeedItem
    expect(keepFirstSeen([later, dated], [it0, { ...dated, date: 1 }]).map((i) => i.date)).toEqual([1000, 5000])
    expect(keepFirstSeen([later], undefined)[0].date).toBe(9000)
  })

  const pub = Date.UTC(2026, 11, 9, 7, 0)
  const item = (title: string, summary: string) => ({ title, summary, date: pub })
  it('finds event dates in English, Spanish and Catalan', () => {
    expect(eventEnds('join our workshop on Oct 13–14!', pub)).toEqual([new Date(2026, 9, 15).getTime()])
    expect(eventEnds('el 13 y 14 de octubre', pub)).toEqual([new Date(2026, 9, 15).getTime()])
    expect(eventEnds("el 20 de gener de 2027", pub)).toEqual([new Date(2027, 0, 21).getTime()])
    expect(eventEnds('on January 15', pub)).toEqual([new Date(2027, 0, 16).getTime()])
  })

  it('hides an invitation to an event that has passed, keeps future events and news about past ones', () => {
    const now = pub
    expect(isPastEvent(item('Workshop on Responsible Data Sharing', 'Rethinking data sharing in global health collaborations: join our workshop on Oct 13–14!'), now)).toBe(true)
    expect(isPastEvent(item('Jornada de puertas abiertas', 'Inscríbete: te esperamos el 20 de diciembre.'), now)).toBe(false)
    expect(isPastEvent(item('The conference agreed a new plan', 'At the summit held on 13 October, delegates agreed to cut emissions.'), now)).toBe(false)
    expect(isPastEvent(item('Webinar: soil health', 'Register now for our webinar.'), now)).toBe(false)
    expect(isPastEvent(item('Taller de reciclatge', "T'hi esperem el 3 de novembre!"), now)).toBe(true)
  })
})
