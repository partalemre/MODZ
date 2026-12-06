import { expect } from 'claude-code/testing'

import { runwayOf } from '../hooks/runway'
import { fitRow, withPace } from '../hooks/strip'
import { test } from './fixtures'

const HOUR = 3_600_000
const DAY = 24 * HOUR
const NOW = Date.parse('2026-11-14T12:00:00Z')
const week = (percentUsed: number, daysLeft: number) => ({ kind: 'seven_day', percentUsed, resetsAt: new Date(NOW + daysLeft * DAY).toISOString() })

test('runway: half the week gone with 80% used runs out before the reset', async () => {
  // 3.5 days used 80 points, so the last 20 take 0.875 days more.
  const run = runwayOf(week(80, 3.5), NOW)
  expect(Math.round(((run?.endsAt ?? 0) - NOW) / HOUR)).toBe(21)
})

test('runway: a pace that lasts to the reset, a fresh window and an unknown one name no end', async () => {
  expect(runwayOf(week(40, 3.5), NOW)?.endsAt).toBe(null)
  expect(runwayOf(week(2, 6.9), NOW)?.endsAt).toBe(null)
  expect(runwayOf({ kind: 'seven_day', percentUsed: 80 }, NOW)?.endsAt).toBe(null)
  expect(runwayOf({ kind: 'spend_limit', percentUsed: 80 }, NOW)).toBe(null)
  expect(runwayOf(week(100, 2), NOW)?.endsAt).toBe(NOW)
})

test('strip: a tight row drops side notes, then whole facts by rank; the way to the panel stays', async () => {
  const slot = (id: string, rank: number, note?: string) => ({ chip: { id, label: id, value: '12345', ...(note ? { note } : {}) }, rank, press: () => undefined })
  const panel = { chip: { id: 'modz', label: 'modz', value: '' }, rank: 0, press: () => undefined }
  const slots = [slot('cost', 1, 'last turn'), slot('tokens', 3), slot('time', 4), panel]
  expect(fitRow(slots, 2000).map(one => one.chip.id)).toEqual(['cost', 'tokens', 'time', 'modz'])
  const tight = fitRow(slots, 300)
  expect(tight.map(one => one.chip.id)).toEqual(['cost', 'modz'])
  expect(tight[0]?.chip.note).toBeUndefined()
})

test('strip: a measured run-out moment counts only before the allowance resets', () => {
  const run = { kind: 'five_hour', percent: 60, resetsAt: 1000, endsAt: null }
  expect(withPace([run], { window: 'five_hour', fullAt: 900 })[0]?.endsAt).toBe(900)
  expect(withPace([run], { window: 'five_hour', fullAt: 1100 })[0]?.endsAt).toBe(null)
})
