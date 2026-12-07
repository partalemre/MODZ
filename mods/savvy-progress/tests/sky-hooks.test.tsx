// The backdrop's hooks (hooks/backdrop.tsx): a side panel opening (the chat's width changing beside the prompt)
// leaves the drawing as it is, the sky it drew is told to the modz panel, and a look skins paints repaints it.
import { expect } from 'claude-code/testing'

import { SKY_SCENE, WORLD_SCENE } from '../hooks/backdrop-scene'
import type { Phase, Sky } from '../hooks/sun'
import { test, setup } from './fixtures'

const PHASES: Phase[] = ['dawn', 'day', 'dusk', 'night']
// Stands for the skins mod: `world` on, so the foot scene answers beside the prompt.
// A reader stands beside it: a test's own `$` reads no state.
const SKINS = {
  plugins: [
    {
      name: 'skins',
      register(on: any) {
        on('command.run', { command: 'world' }, async ($: any) => { await $.state.set({ plugin: 'skins', key: 'prefs' }, { world: true }); return {} })
        // Nord's ground (tests/sky-grounds.ts), written out: a plugin here runs on its own, without this file's imports.
        on('command.run', { command: 'nord' }, async ($: any) => { await $.state.set({ plugin: 'skins', key: 'ground' }, {"dark":{"page":"#1f222b","text":"#e5e9f0","dim":"#a0a3a8"},"light":{"page":"#f4f4f4","text":"#1f1f1f","dim":"#565656"},"muted":"#7b88a1","glass":0.68}); return {} })
      },
    },
    {
      name: 'reader',
      register(on: any) {
        on('command.run', { command: 'read-sky' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'savvy-progress', key: 'sky' })).value ?? null) }))
      },
    },
  ],
}
const FOOT = { plugin: 'savvy-progress', surface: 'desktop' as const, component: 'BesidePrompt' as const, requestId: 'beside', props: { maxColumns: 2, floatColumns: 97, floatRows: 14, isWorking: false, view: {} } }
const BACKDROP = { plugin: 'savvy-progress', surface: 'desktop', component: 'Backdrop', props: { scene: WORLD_SCENE, plugin: 'skins', glass: false } } as const
const TRIES = 20
// How long each width stands: longer than any wait the hook could put between hearing a width and drawing again.
const SETTLE = 500
const BEAT = 50

// A drawing writes nothing itself: what it keeps is written on a later beat of the clock.
async function valueOf($: any, clock: any, key: string, wanted: (value: unknown) => boolean): Promise<unknown> {
  let value: unknown
  for (let i = 0; i < TRIES && !wanted(value); i += 1) {
    await clock.advance(BEAT)
    value = JSON.parse(String(((await $.command.run({ command: `read-${key}`, args: '' } as never)) as { text?: string }).text ?? 'null'))
  }

  return value
}

test('desktop: the chat growing or shrinking (a side panel opening or closing) leaves both scenes as drawn, so nothing jumps', SKINS, async ($: any, on: any) => {
  const { clock } = await setup($, on)
  await $.command.run({ command: 'world' } as never)
  for (const scene of [WORLD_SCENE, SKY_SCENE]) {
    const backdrop = await $.ui.mount({ ...BACKDROP, props: { ...BACKDROP.props, scene } } as never)
    const before = (await backdrop.find({ type: 'Svg' }))?.props?.source as string
    for (const cols of [97, 144, 60, 180]) {
      const foot = await $.ui.mount({ ...FOOT, props: { ...FOOT.props, floatColumns: cols } } as never)
      expect(((await foot.findAll({ type: 'Client' })) as unknown[]).length).toBeGreaterThan(0)
      await clock.advance(SETTLE * 2)
      await foot.unmount()
    }
    expect((await backdrop.find({ type: 'Svg' }))?.props?.source, scene).toBe(before)
  }
})

test('desktop: the backdrop tells the panel the sky it drew', SKINS, async ($: any, on: any) => {
  const { clock } = await setup($, on)
  await $.ui.mount(BACKDROP as never)
  const told = (await valueOf($, clock, 'sky', value => value !== null && value !== undefined)) as Sky
  expect(PHASES).toContain(told.phase)
  expect(told.at).toBeGreaterThanOrEqual(0)
})

test('desktop: a look skins paints redraws the sky behind the chat in its colours, at once', SKINS, async ($: any, on: any) => {
  await setup($, on)
  const backdrop = await $.ui.mount(BACKDROP as never)
  const before = (await backdrop.find({ type: 'Svg' }))?.props?.source as string
  await $.command.run({ command: 'nord' } as never)
  const after = (await backdrop.find({ type: 'Svg' }))?.props?.source as string
  expect(after).not.toBe(before)
})
