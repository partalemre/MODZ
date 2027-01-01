import { expect, test } from 'claude-code/testing'

import { setLang } from '../hooks/lang'
import { pacesOf } from '../hooks/pace'
import { allowanceOf } from '../hooks/pace-section'
import { MS_PER_HOUR } from './stubs'

// The one sentence under the allowance: it weighs every window (a used-up one first, else the one that runs out
// soonest, else the fullest), says when each refills once in full words, and never claims more than it knows.

const NOW = Date.parse('2026-12-07T15:00:00')
const at = (hours: number): string => new Date(NOW + hours * MS_PER_HOUR).toISOString()
const gauge = (id: string, percent: number, resetsAt: string | null) => ({ id, label: id, percent, resetsAt })
const pace = (spec: { id: string; percent: number; resetsAt: string | null; perHour: number | null; fullAt?: number | null; readings?: number }) =>
  ({ gauge: gauge(spec.id, spec.percent, spec.resetsAt), readings: spec.readings ?? 9, perHour: spec.perHour, fullAt: spec.fullAt ?? null })
const say = (paces: any[], shares: any[] = []) => allowanceOf({ paces, shares, nowMs: NOW })

test('a used-up weekly window is the verdict, in red, though the 5-hour one is fine', () => {
  setLang('tr')
  const got = say([pace({ id: 'five_hour', percent: 20, resetsAt: at(2), perHour: 1 }), pace({ id: 'seven_day', percent: 100, resetsAt: at(85), perHour: 0.5 })])
  expect(got).toMatchObject({ verdict: 'Haftalık hak doldu', tone: 'danger' })
})

test('the window that runs out soonest is named, even when the 5-hour one lasts', () => {
  setLang('en')
  const got = say([pace({ id: 'five_hour', percent: 20, resetsAt: at(2), perHour: 1 }), pace({ id: 'seven_day', percent: 90, resetsAt: at(85), perHour: 1, fullAt: NOW + 10 * MS_PER_HOUR })])
  expect(got?.verdict).toBe('At this pace the weekly allowance runs out around Tuesday 01:00, before it refills')
  expect(got?.tone).toBe('warn')
})

test('every window lasting says so once; one alone is named', () => {
  setLang('tr')
  expect(say([pace({ id: 'five_hour', percent: 20, resetsAt: at(2), perHour: 1 }), pace({ id: 'seven_day', percent: 40, resetsAt: at(85), perHour: 0.4 })])?.verdict).toBe('Bu hızla iki hak da yenilenene kadar yetiyor')
  expect(say([pace({ id: 'seven_day', percent: 10, resetsAt: at(85), perHour: 0.1 })])).toMatchObject({ verdict: 'Bu hızla haftalık hak yenilenene kadar yetiyor', tone: 'neutral' })
})

test('when a window refills is said once, the day and time in full words and how long from now', () => {
  setLang('tr')
  expect(say([pace({ id: 'seven_day', percent: 10, resetsAt: at(85), perHour: 0.1 })])?.resets).toEqual(['Haftalık hak yenilenme: Cuma 04:00 · 3 gün 13 saat sonra'])
  setLang('en')
  expect(say([pace({ id: 'five_hour', percent: 10, resetsAt: at(0.75), perHour: 1 })])?.resets).toEqual(['The 5-hour allowance refills today 15:45 · in 45 minutes'])
})

test('with no reset known it says the rate, never "lasts"; a used-up one says no empty refill time', () => {
  setLang('en')
  const blind = say([pace({ id: 'five_hour', percent: 60, resetsAt: null, perHour: 30 })])
  expect(blind?.verdict).toBe('The 5-hour allowance is rising 30% an hour; when it refills is not known')
  expect(blind?.resets).toEqual([])
  expect(say([pace({ id: 'five_hour', percent: 100, resetsAt: null, perHour: 30 })])?.verdict).toBe('The 5-hour allowance is used up')
})

test('a weekly window with no reset is paced by its readings, and says what is left, and why no more, when they are too few', () => {
  setLang('en')
  const usage = { gauges: [gauge('seven_day', 30, null)], costUsd: null, context: null }
  const history = [10, 20].map(minute => ({ t: NOW - minute * 60_000, percents: { seven_day: 30 } }))
  const [only] = pacesOf({ usage, history, nowMs: NOW })
  expect(say(only === undefined ? [] : [only])).toMatchObject({ verdict: '70% of the weekly allowance is left', details: [expect.stringMatching(/^Not enough measurements to tell the pace yet: 2 of 3/), expect.anything()] })
})

test('a window whose reset passed says it refilled, never a red "used up" nor "0 of 3"', () => {
  setLang('tr')
  const got = say([pace({ id: 'seven_day', percent: 100, resetsAt: at(-1), perHour: null, readings: 0 })])
  expect(got).toMatchObject({ verdict: 'Haftalık hak yenilendi; hız birkaç turdan sonra görünür', tone: 'neutral', resets: [] })
})

test('turns that took no share are counted once, not listed as zeros', () => {
  setLang('tr')
  const shares = [3, 0, 0, 0, 0].map(share => ({ window: 'seven_day', share, percent: 10 }))
  const got = say([pace({ id: 'seven_day', percent: 10, resetsAt: at(85), perHour: 0.1 })], shares)
  expect(got?.details).toContain('Son 4 turda kullanım hakkından pay gitmedi')
  expect(got?.details.join(' ')).not.toMatch(/%0(?![,\d])/)
  expect(got?.details).toContain('Önceki turlar, yeniden eskiye: %3')
})

test('no allowance window: no verdict', () => {
  expect(say([])).toBeNull()
})
