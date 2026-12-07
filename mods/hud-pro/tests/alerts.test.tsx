import { expect, test } from 'claude-code/testing'

import { BAND, MS_PER_HOUR, USAGE, start, stubSession, memoryAt } from './stubs'

test('band: on the desktop nothing of the meter stands above the message box, calm or a window that needs a look', { options: { band: 'alerts' } }, async ($, on) => {
  const rateLimits = [
    { kind: 'five_hour', percentUsed: 91, resetsAt: new Date(2 * MS_PER_HOUR).toISOString() },
    { kind: 'seven_day', percentUsed: 91, resetsAt: new Date(94 * MS_PER_HOUR).toISOString() },
  ]
  stubSession(on, { ...USAGE, rateLimits, context: memoryAt(150_000, 75) })
  await start($, 'desktop')

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
  expect(await ui.find({ type: 'Button' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: 'theirs' })).toBeDefined()
})

test('band: alerts on the terminal shows the warned window as text and drops the calm ones', { options: { band: 'alerts' } }, async ($, on) => {
  stubSession(on)
  await start($, 'terminal')

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  expect(await ui.find({ type: 'Text', text: '%91' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '%32' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: '≈$1,23' })).toBeUndefined()
})

test('band: alerts leaves Compact to others even when the context is past 70%', { options: { band: 'alerts' } }, async ($, on) => {
  stubSession(on, { ...USAGE, context: memoryAt(150_000, 75) })
  await start($, 'terminal')

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  expect(await ui.find({ type: 'Text', text: '%75' })).toBeDefined()
  expect(await ui.find({ key: 'compact' })).toBeUndefined()
})
