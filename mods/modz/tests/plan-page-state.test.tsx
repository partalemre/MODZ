// The hub's Plan page takes the plan's state from plan-steps' own card, so it never claims a quiet plan runs:
// a live card counts as just moved, any other card as quiet since a time not known here, no card as unknown.
import { expect, test } from 'claude-code/testing'

import { touchedOf } from '../hooks/pages/plan-touch'

const NOW = 6_000_000

test('the Plan page reads whether the plan runs from plan-steps\' card', () => {
  expect(touchedOf({ pane: 'plan', detail: '1/3 adım', tone: 'live', at: 1 }, NOW)).toBe(NOW)
  expect(touchedOf({ pane: 'plan', detail: '1/3 adım · bekliyor', tone: 'idle', at: 1 }, NOW)).toBe(-1)
  expect(touchedOf(undefined, NOW)).toBeNull()
})
