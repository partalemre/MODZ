import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { setLang } from '../hooks/i18n'
import { readingOf, shareNumber, shareOf, trackLimit } from '../hooks/limit'
import { headOf } from '../hooks/pane-data'

// These words are the Turkish ones (MODZ_LANG=tr).
setLang('tr')

const at = (percent: number, usd: number, resetsAt = 'r1') => ({ percent, usd, resetsAt })

test('no share until the window moved half a point on real spend', () => {
  const track = trackLimit(trackLimit(null, at(20, 0)), at(20.3, 0.4))
  expect(shareOf(0.2, track)).toBe(null)
})

test('an agent gets the session rate times its own dollars', () => {
  const track = trackLimit(trackLimit(null, at(20, 0)), at(23.5, 1))
  expect(shareOf(0.56, track)?.toFixed(2)).toBe('1.96')
})

test('a share past the whole window is no share: the rate was wrong', () => {
  const track = trackLimit(trackLimit(null, at(20, 0)), at(23.5, 1))
  expect(shareOf(28, track)?.toFixed(0)).toBe('98')
  expect(shareOf(30, track)).toBe(null)
})

test('a reset window starts a new base and keeps the rate it learned', () => {
  let track = trackLimit(null, at(20, 0))
  track = trackLimit(track, at(24, 2))
  track = trackLimit(track, at(1, 2.1, 'r2'))
  expect(track.basePercent).toBe(1)
  expect(shareOf(1, track)?.toFixed(2)).toBe('2.00')
})

test('only the five_hour window with a dollar figure makes a reading', () => {
  expect(readingOf([{ kind: 'seven_day', percentUsed: 9 }], 1)).toBe(null)
  expect(readingOf([{ kind: 'five_hour', percentUsed: 9 }], undefined)).toBe(null)
  expect(readingOf([{ kind: 'five_hour', percentUsed: 9, resetsAt: 'r' }], 1)).toEqual({ percent: 9, usd: 1, resetsAt: 'r' })
})

test('shares read as <0.1, one decimal under 10, whole points above', () => {
  expect(shareNumber(0.04)).toBe('<0,1')
  expect(shareNumber(3.44)).toBe('3,4')
  expect(shareNumber(12.6)).toBe('13')
})

// The head's spent facts as one line of words: "Bu ajanlar: süre 0:01 · maliyet ≈$0,50 · token 5".
const flat = (spent: { lead: string; facts: [string, string][] } | null): string =>
  spent === null ? '' : `${spent.lead}: ${spent.facts.map(f => f.join(' ').trim()).join(' · ')}`

test('the Agents head says no cost and no share when no helper has a priced model', () => {
  const run = (model: string) => ({ id: model, agentId: model, type: 'general-purpose', description: 'x', model, status: 'done', startedAt: 0, endedAt: 1000, contextTokens: 0, contextMax: 1, tokens: 5, costUsd: 0, steps: 1, round: 1, toolCount: 1 })
  const head = (model: string) => flat(headOf({ list: [run(model)], running: [], at: 2000, limit: null } as never).spent)
  expect(head('some-unpriced-model')).not.toContain('$')
  expect(head('claude-opus-5-5')).toContain('$')
})

test('a sum that leaves out a helper with no price says it is the least, its share too', () => {
  const run = (model: string, costUsd: number) => ({ id: model, agentId: model, type: 'general-purpose', description: 'x', model, status: 'done', startedAt: 0, endedAt: 1000, contextTokens: 0, contextMax: 1, tokens: 5, costUsd, steps: 1, round: 1, toolCount: 1 })
  const limit = trackLimit(trackLimit(null, at(20, 0)), at(23.5, 1))
  const head = (list: unknown[]) => flat(headOf({ list, running: [], at: 2000, limit } as never).spent)
  const mixed = head([run('claude-opus-5-5', 0.5), run('some-unpriced-model', 0)])
  // One hedge, said once: "at least", never "at least about".
  expect(mixed).toContain('maliyet en az $0,50')
  expect(mixed).toContain('5 saatlik haktan en az %')
  expect(mixed).not.toContain('en az ≈')
  for (const [lang, said] of [['en', 'at least $0.50'], ['ru', 'не менее $0,50']] as const) {
    setLang(lang)
    const spent = head([run('claude-opus-5-5', 0.5), run('some-unpriced-model', 0)])
    expect(spent).toContain(said)
    expect(spent).not.toMatch(/(at least|не менее) ≈/)
  }
  setLang('tr')
  expect(head([run('claude-opus-5-5', 0.5)])).toContain('maliyet ≈$0,50')
  // A helper not yet answered (no model, nothing used) leaves the sum whole.
  const fresh = { ...run('', 0), tokens: 0 }
  expect(head([run('claude-opus-5-5', 0.5), fresh])).toContain('maliyet ≈$0,50')
})
