import { expect, test } from 'claude-code/testing'

import { isFaded } from '../hooks/format'

// An old judgment must not read like a new one: the guessed percent in a project's Details fold says when it is old.
const NOW = Date.parse('2026-11-10T12:00:00Z')
const DAY_MS = 86_400_000

const estimateAt = (at: number) => ({ kind: 'estimate', value: 62, at, isStale: false, basis: '' }) as const

test('an estimate weeks old reads as old; a fresh one does not', () => {
  expect(isFaded(estimateAt(NOW - 30 * DAY_MS), NOW)).toBe(true)
  expect(isFaded(estimateAt(NOW - 3_600_000), NOW)).toBe(false)
  expect(isFaded({ ...estimateAt(NOW), isStale: true }, NOW)).toBe(true)
})
