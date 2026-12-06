import { expect } from 'claude-code/testing'

import { test, BAND, setup } from './fixtures'

const DESK = { ...BAND, surface: 'desktop' } as const

test('strip: each fact is named by a plain button and said in words; the time opens the Agents pane', async ($, on) => {
  const { world } = await setup($, on)
  const ui = await $.ui.mount(DESK)
  for (const id of ['cost', 'tokens', 'time']) expect(await ui.find({ key: `savvy-chip-press-${id}` })).toBeDefined()
  expect((await ui.find({ key: 'savvy-chip-press-cost' }))?.props?.label).toBe('maliyet')
  expect(await ui.find({ type: 'Text', text: '%20 kullanıldı' })).toBeDefined()
  // The way to the panel is offered only while the hub runs.
  expect(await ui.find({ key: 'savvy-panel' })).toBeUndefined()
  await ui.press({ key: 'savvy-chip-press-time' })
  expect(world.opened).toEqual(['savvy-agents'])
})

test('strip: a button says the same on every draw; what changes is the Text beside it', async ($, on) => {
  const { clock } = await setup($, on, { usage: { cost: { usd: 0.4 }, rateLimits: [{ kind: 'seven_day', percentUsed: 8 }] } })
  const labels = async () => {
    const ui = await $.ui.mount(DESK)
    const found = await ui.findAll({ type: 'Button' })
    await ui.unmount()

    return found.map((n: any) => `${n.props.key}=${n.props.label}`).sort()
  }
  const before = await labels()
  await $.tool.call({ tool: 'Read', file_path: '/w/a.ts' })
  await clock.advance(5 * 60_000)
  expect(await labels()).toEqual(before)
})
