import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { setLang } from '../hooks/i18n'
import { runwayOf, whenText } from '../hooks/runway'
import type { Runway } from '../hooks/runway'
import { withPace } from '../hooks/strip'
import { leadCard } from '../hooks/strip-scene'
import type { SceneSpec } from '../hooks/strip-scene'

// "Bu hızla" on the session crab's card: when the allowance runs out at the pace so far, by the clock, or that it
// lasts until it starts over; said only from a measure, never guessed.

const HOUR = 3_600_000
const NOW = Date.parse('2026-12-07T09:00:00Z')
const LABEL = 'Bu hızla'

const spec = (limits?: readonly Runway[]): SceneSpec => ({
  width: 900,
  crew: [],
  mood: 'working',
  steps: [{ subject: 'Write the tests', status: 'in_progress' }],
  sky: { phase: 'day', at: 0.5 },
  lead: { busyMs: 20 * 60_000, cost: 3.1, ...(limits === undefined ? {} : { limits }) },
  now: NOW,
})
const paceOf = (limits?: readonly Runway[]) => leadCard(spec(limits)).find(line => line.label === LABEL)?.text
const five = (o: Partial<Runway>): Runway => ({ kind: 'five_hour', percent: 60, resetsAt: NOW + 3 * HOUR, endsAt: null, ...o })

test('the card says when the allowance that runs out first ends, by the clock', () => {
  setLang('tr')
  const week = { kind: 'seven_day', percent: 40, resetsAt: NOW + 40 * HOUR, endsAt: NOW + 30 * HOUR }
  expect(paceOf([five({ endsAt: NOW + 2 * HOUR }), week])).toBe(`5 saatlik hak ${whenText(NOW + 2 * HOUR, NOW)} civarı biter`)
  expect(paceOf([five({}), week])).toBe(`haftalık hak ${whenText(NOW + 30 * HOUR, NOW)} civarı biter`)
  expect(paceOf([five({ percent: 100, endsAt: NOW })])).toBe('5 saatlik hak doldu')
})

test('a moment that moves by a minute or two keeps the words on the card: it is said to the quarter hour', () => {
  setLang('tr')
  const said = paceOf([five({ endsAt: NOW + 2 * HOUR })])
  expect(paceOf([five({ endsAt: NOW + 2 * HOUR + 3 * 60_000 })])).toBe(said)
  expect(paceOf([five({ endsAt: NOW + 2 * HOUR - 4 * 60_000 })])).toBe(said)
})

test('a measured pace that lasts says so; no measure, no line', () => {
  setLang('tr')
  expect(paceOf([five({ isLasting: true })])).toBe('5 saatlik hak yenilenene kadar yetiyor')
  expect(paceOf([five({})])).toBeUndefined()
  expect(paceOf([])).toBeUndefined()
  expect(paceOf()).toBeUndefined()
  // Time and cost stay where they were; the card keeps to six lines.
  const card = leadCard(spec([five({ isLasting: true })]))
  expect(card.map(line => line.label)).toEqual([undefined, 'Şu an', 'Plan', 'Süre', 'Maliyet', LABEL])
})

test('only a window measured far enough, with its reset known, is said to last', () => {
  const week = (percentUsed: number, daysLeft: number) => ({ kind: 'seven_day', percentUsed, resetsAt: new Date(NOW + daysLeft * 24 * HOUR).toISOString() })
  expect(runwayOf(week(40, 3.5), NOW)?.isLasting).toBe(true)
  expect(runwayOf(week(80, 3.5), NOW)?.isLasting).toBeUndefined()
  expect(runwayOf(week(2, 6.9), NOW)?.isLasting).toBeUndefined()
  expect(runwayOf({ kind: 'seven_day', percentUsed: 40 }, NOW)?.isLasting).toBeUndefined()
  // The Usage mod's "no end" may mean no basis yet: it never makes a window last.
  expect(withPace([five({ isLasting: true })], { window: 'five_hour', fullAt: null })[0]?.isLasting).toBe(false)
})
