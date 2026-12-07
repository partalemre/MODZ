// The backdrop's hooks (hooks/backdrop.tsx): the chat's width heard beside the prompt, kept once a drag has settled,
// and the sky it drew told to the modz panel.
import { expect } from 'claude-code/testing'

import { SKY_SCENE, WORLD_SCENE } from '../hooks/backdrop-scene'
import type { Phase, Sky } from '../hooks/sun'
import { test, setup } from './fixtures'

const PHASES: Phase[] = ['dawn', 'day', 'dusk', 'night']
// Stands for the skins mod: `world` on, so the foot scene answers beside the prompt.
// A reader stands beside it: a test's own `$` reads no state.
const SKINS = {
  plugins: [
    { name: 'skins', register(on: any) { on('command.run', { command: 'world' }, async ($: any) => { await $.state.set({ plugin: 'skins', key: 'prefs' }, { world: true }); return {} }) } },
    {
      name: 'reader',
      register(on: any) {
        on('command.run', { command: 'read-room' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'savvy-progress', key: 'room' })).value ?? null) }))
        on('command.run', { command: 'read-sky' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'savvy-progress', key: 'sky' })).value ?? null) }))
      },
    },
  ],
}
const FOOT = { plugin: 'savvy-progress', surface: 'desktop' as const, component: 'BesidePrompt' as const, requestId: 'beside', props: { maxColumns: 2, floatColumns: 97, floatRows: 14, isWorking: false, view: {} } }
const BACKDROP = { plugin: 'savvy-progress', surface: 'desktop', component: 'Backdrop', props: { scene: WORLD_SCENE, plugin: 'skins', glass: false } } as const
const TRIES = 20
// The width is written once none has come for half a second.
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

test('desktop: the chat`s width heard beside the prompt is kept, the foot scene still drawn, and the backdrop drawn by it', SKINS, async ($: any, on: any) => {
  const { clock } = await setup($, on)
  await $.command.run({ command: 'world' } as never)
  const foot = await $.ui.mount(FOOT as never)
  expect(((await foot.findAll({ type: 'Client' })) as unknown[]).length).toBeGreaterThan(0)
  expect(await valueOf($, clock, 'room', value => value === 96)).toBe(96)
  const backdrop = await $.ui.mount(BACKDROP as never)
  const open = (await backdrop.find({ type: 'Svg' }))?.props?.source as string
  await foot.unmount()
  await $.ui.mount({ ...FOOT, props: { ...FOOT.props, floatColumns: 144 } } as never)
  expect(await valueOf($, clock, 'room', value => value === 144)).toBe(144)
  // The backdrop reads the width: it is drawn again by itself, its light on the wider way.
  expect((await backdrop.find({ type: 'Svg' }))?.props?.source).not.toBe(open)
})

test('desktop: the backdrop tells the panel the sky it drew', SKINS, async ($: any, on: any) => {
  const { clock } = await setup($, on)
  await $.ui.mount(BACKDROP as never)
  const told = (await valueOf($, clock, 'sky', value => value !== null && value !== undefined)) as Sky
  expect(PHASES).toContain(told.phase)
  expect(told.at).toBeGreaterThanOrEqual(0)
})

const roomNow = async ($: any) => JSON.parse(String(((await $.command.run({ command: 'read-room', args: '' } as never)) as { text?: string }).text ?? 'null'))

test('desktop: a window being dragged writes its width once, after the last one has settled', SKINS, async ($: any, on: any) => {
  const { clock } = await setup($, on)
  for (let cols = 97; cols <= 141; cols += 4) {
    const foot = await $.ui.mount({ ...FOOT, props: { ...FOOT.props, floatColumns: cols } } as never)
    await clock.advance(SETTLE / 5)
    await foot.unmount()
  }
  expect(await roomNow($)).toBeNull()
  await clock.advance(SETTLE * 2)
  expect(await roomNow($)).toBe(140)
})

test('desktop: the sky alone is not drawn again for a new chat width', SKINS, async ($: any, on: any) => {
  const { clock } = await setup($, on)
  const sky = await $.ui.mount({ ...BACKDROP, props: { ...BACKDROP.props, scene: SKY_SCENE } } as never)
  const before = (await sky.find({ type: 'Svg' }))?.props?.source as string
  await $.ui.mount({ ...FOOT, props: { ...FOOT.props, floatColumns: 144 } } as never)
  expect(await valueOf($, clock, 'room', value => value === 144)).toBe(144)
  expect((await sky.find({ type: 'Svg' }))?.props?.source).toBe(before)
})
