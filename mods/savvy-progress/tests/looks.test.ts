import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { titleOf } from '../hooks/chats'

// What the pane must never say: a chat named after injected context.

test('injected context does not name a chat; the words after it do', () => {
  expect(titleOf('<system-reminder>\nSomething\n</system-reminder>\nFix the checkout')).toBe('Fix the checkout')
  expect(titleOf('<system-reminder>only this</system-reminder>')).toBe('')
  expect(titleOf('Use a < b in the loop')).toBe('Use a < b in the loop')
})
