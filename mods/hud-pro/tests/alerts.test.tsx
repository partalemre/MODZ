import { expect, test } from 'claude-code/testing'

import { BAND, MS_PER_HOUR, USAGE, start, stubSession, memoryAt } from './stubs'

type Drawn = { props: { alt: string } } | undefined

const CALM: any = {
  ...USAGE,
  rateLimits: [
    { kind: 'five_hour', percentUsed: 10, resetsAt: new Date(2 * MS_PER_HOUR).toISOString() },
    { kind: 'seven_day', percentUsed: 20, resetsAt: new Date(94 * MS_PER_HOUR).toISOString() },
  ],
}

test('band: alerts draws nothing of its own while every window is calm', { options: { band: 'alerts' } }, async ($, on) => {
  stubSession(on, CALM)
  await start($, 'desktop')

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: 'theirs' })).toBeDefined()
})

test('band: alerts on the desktop leaves the week to the session strip, even at 91%', { options: { band: 'alerts' } }, async ($, on) => {
  stubSession(on)
  await start($, 'desktop')

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
})

test('band: alerts on the desktop keeps the 5-hour window that needs a look, without the cost', { options: { band: 'alerts' } }, async ($, on) => {
  const rateLimits = [
    { kind: 'five_hour', percentUsed: 91, resetsAt: new Date(2 * MS_PER_HOUR).toISOString() },
    { kind: 'seven_day', percentUsed: 91, resetsAt: new Date(94 * MS_PER_HOUR).toISOString() },
  ]
  stubSession(on, { ...USAGE, rateLimits })
  await start($, 'desktop')

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const svg = (await ui.find({ type: 'Svg' })) as Drawn

  expect(svg?.props.alt).toBe('5 saatlik hak %91, 2sa 0dk sonra yenilenir')
})

test('band: with the world look on nothing of the meter stands above the message box, even a window that needs a look', { options: { band: 'alerts' } }, async ($, on) => {
  const rateLimits = [{ kind: 'five_hour', percentUsed: 91, resetsAt: new Date(2 * MS_PER_HOUR).toISOString() }]
  stubSession(on, { ...USAGE, rateLimits })
  on('state.get', { plugin: 'skins', key: 'prefs' }, () => ({ value: { value: { world: true }, version: 1 } }))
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
  await start($, 'desktop')

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const svg = (await ui.find({ type: 'Svg' })) as Drawn

  expect(svg?.props.alt).toContain('sohbet hafızası %75')
  expect(await ui.find({ key: 'compact' })).toBeUndefined()
})
