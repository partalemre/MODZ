import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { titleOf } from '../hooks/chats'
import { meterSvg } from '../hooks/meter'

// What the pane must never say: a full bar with no percent, a chat named after injected context.

const TRACK = { x: 0, y: 0, w: 100, h: 6 }

test('a running unit never fills its track: a breathing dash on the neutral track', () => {
  const svg = meterSvg({ units: 1, done: 0, failed: 0, active: 1 }, TRACK)
  expect(svg).toContain('class="k" x="0.0" y="0" width="100.0"')
  expect(svg).toContain('class="f-edit live" x="0.0" y="0" width="34.0"')
})

test('a settled unit still fills its segment', () => {
  expect(meterSvg({ units: 1, done: 1, failed: 0, active: 0 }, TRACK)).toContain('class="m" x="0.0" y="0" width="100.0"')
})

test('injected context does not name a chat; the words after it do', () => {
  expect(titleOf('<system-reminder>\nSomething\n</system-reminder>\nFix the checkout')).toBe('Fix the checkout')
  expect(titleOf('<system-reminder>only this</system-reminder>')).toBe('')
  expect(titleOf('Use a < b in the loop')).toBe('Use a < b in the loop')
})
