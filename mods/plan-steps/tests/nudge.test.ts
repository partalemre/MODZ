import { expect, test } from 'claude-code/testing'

import { countCall, NUDGE_CALLS, NUDGE_LATER_GAP, NUDGE_SECOND_CALLS, nudgeText, resetNudge } from '../hooks/nudge'

const dueAfter = (runLength: number): number[] =>
  Array.from({ length: runLength }, (_, i) => (countCall(true, true) ? i + 1 : 0)).filter(n => n > 0)

test('the first reminder comes at the first line, then they back off while the list stays still', () => {
  resetNudge()
  const runLength = NUDGE_SECOND_CALLS + NUDGE_LATER_GAP * 2
  expect(dueAfter(runLength)).toEqual([
    NUDGE_CALLS,
    NUDGE_SECOND_CALLS,
    NUDGE_SECOND_CALLS + NUDGE_LATER_GAP,
    NUDGE_SECOND_CALLS + NUDGE_LATER_GAP * 2,
  ])
})

test('a move of the list resets the back-off, so the next reminder comes at the first line again', () => {
  resetNudge()
  dueAfter(NUDGE_SECOND_CALLS + 1)
  resetNudge()
  expect(dueAfter(NUDGE_CALLS)).toEqual([NUDGE_CALLS])
})

test('helpers, and a session with no open plan, never count', () => {
  resetNudge()
  expect(Array.from({ length: NUDGE_CALLS * 2 }, () => countCall(false, true) || countCall(true, false)).some(Boolean)).toBe(false)
})

test('the reminder says how long the run is, which tool ticks a step, and one step at a time', () => {
  const text = nudgeText(NUDGE_SECOND_CALLS)
  expect(text).toContain(`${NUDGE_SECOND_CALLS} calls`)
  expect(text).toContain('update_plan')
  expect(text).toContain('TodoWrite')
  expect(text).toContain('one at a time')
})
