// The sky behind the chat read through the app's glass (hooks/sky-palette.ts), where the world's sun and moon go
// (hooks/backdrop-world.ts), and what the backdrop tells others: the chat's width it heard, the sky it drew.
import { expect } from 'claude-code/testing'

import { WORLD_SCENE, worldSvg } from '../hooks/backdrop-scene'
import { worldLightPlace } from '../hooks/backdrop-world'
import { contrast, gapOf, luminance, PAGE, seenOf, washOf } from '../hooks/sky-palette'
import type { Phase, Sky } from '../hooks/sun'
import type { Weather } from '../hooks/weather'
import { test, setup } from './fixtures'

const PHASES: Phase[] = ['dawn', 'day', 'dusk', 'night']
const WEATHERS: (Weather | undefined)[] = [undefined, 'clear', 'cloudy', 'overcast', 'fog', 'rain', 'snow', 'storm']
const TEXT = { dark: '#f0eee8', light: '#1c1b19' } as const
// WCAG AA for body text.
const AA = 4.5
// A channel this far off the page is a colour one sees at a glance.
const SEEN_GAP = 18

test('through the glass every sky differs from the bare page where its colour gathers, and body text keeps AA everywhere', () => {
  for (const scheme of ['dark', 'light'] as const) {
    for (const phase of PHASES) {
      for (const weather of WEATHERS) {
        const wash = washOf({ phase, at: 0.5, weather }, scheme)
        const seen = [wash.top, wash.horizon, wash.haze].map(tint => seenOf(tint, scheme))
        for (const ground of seen) expect(contrast(ground, TEXT[scheme]), `${scheme} ${phase} ${weather}`).toBeGreaterThanOrEqual(AA)
        expect(Math.max(gapOf(seen[0] ?? '', PAGE[scheme]), gapOf(seen[1] ?? '', PAGE[scheme])), `${scheme} ${phase} ${weather}`).toBeGreaterThanOrEqual(SEEN_GAP)
      }
    }
  }
})

test('whatever the picture holds (a sun, a cloud rim, a flash), body text over it keeps AA through the glass', () => {
  expect(contrast(seenOf(['#ffffff', 1], 'dark'), TEXT.dark)).toBeGreaterThanOrEqual(AA)
  expect(contrast(seenOf(['#000000', 1], 'light'), TEXT.light)).toBeGreaterThanOrEqual(AA)
})

test('in the dark each hour of a clear sky is told apart by its horizon, and day is the lightest', () => {
  const horizons = PHASES.map(phase => seenOf(washOf({ phase, at: 0.5 }, 'dark').horizon, 'dark'))
  horizons.forEach((one, i) => horizons.slice(i + 1).forEach(other => expect(gapOf(one, other)).toBeGreaterThanOrEqual(SEEN_GAP)))
  const tops = PHASES.map(phase => luminance(seenOf(washOf({ phase, at: 0.5 }, 'dark').top, 'dark')))
  expect(Math.max(...tops)).toBe(tops[PHASES.indexOf('day')])
})

// The far range's highest crest, px over the window's foot (backdrop-scene.ts, worldFar).
const FAR_CREST = 341
// The chat column as measured at 1512 pt wide: the side list ends near 243 pt, a cell is 8.4 pt.
const chatEnd = (cols: number) => 243 + cols * 8.4
// The biggest light's reach from its middle (a low sun).
const R = 30

test('the world`s sun and moon cross the chat column over the hills, never behind the open panel, at any width', () => {
  for (const cols of [60, 97, 130, 144, 200]) {
    for (let at = 0; at <= 1; at += 1 / 48) {
      for (const phase of PHASES) {
        const { x, up } = worldLightPlace({ phase, at }, { cols })
        expect(x + R, `${cols} cells, ${phase} ${at}`).toBeLessThan(chatEnd(cols))
        expect(x - R).toBeGreaterThan(243)
        expect(up - R).toBeGreaterThan(FAR_CREST)
      }
    }
  }
  expect(worldLightPlace({ phase: 'day', at: 0.5 }, { cols: 97 }).up).toBeGreaterThan(worldLightPlace({ phase: 'dusk', at: 1 }, { cols: 97 }).up)
  // Not told the width, the light keeps to the column the open panel leaves.
  expect(worldLightPlace({ phase: 'dusk', at: 1 }, undefined)).toEqual(worldLightPlace({ phase: 'dusk', at: 1 }, { cols: 97 }))
  expect(worldSvg({ sky: { phase: 'dusk', at: 1 }, mood: 'sleeping', room: { cols: 97 } })).not.toBe(worldSvg({ sky: { phase: 'dusk', at: 1 }, mood: 'sleeping', room: { cols: 144 } }))
  // A cell or two of a window being dragged is the same drawing.
  expect(worldSvg({ sky: { phase: 'day', at: 0.5 }, mood: 'sleeping', room: { cols: 145 } })).toBe(worldSvg({ sky: { phase: 'day', at: 0.5 }, mood: 'sleeping', room: { cols: 146 } }))
})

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

// A drawing writes nothing itself: what it keeps is written on the clock's next beat.
async function valueOf($: any, clock: any, key: string, wanted: (value: unknown) => boolean): Promise<unknown> {
  let value: unknown
  for (let i = 0; i < TRIES && !wanted(value); i += 1) {
    await clock.advance(1)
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
