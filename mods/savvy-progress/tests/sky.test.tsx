// The sky behind the chat read through the app's glass (hooks/sky-palette.ts), where the world's sun and moon go
// (hooks/backdrop-world.ts), and what the backdrop tells others: the chat's width it heard, the sky it drew.
import { expect } from 'claude-code/testing'

import { backdropKey, backdropSvg, worldSvg } from '../hooks/backdrop-scene'
import { lookOf } from '../hooks/backdrop-sky'
import { worldLightPlace } from '../hooks/backdrop-world'
import { contrast, gapOf, luminance, PAGE, seenOf, washOf } from '../hooks/sky-palette'
import type { Phase, Sky } from '../hooks/sun'
import type { Weather } from '../hooks/weather'
import { test } from './fixtures'

const PHASES: Phase[] = ['dawn', 'day', 'dusk', 'night']
const WEATHERS: (Weather | undefined)[] = [undefined, 'clear', 'cloudy', 'overcast', 'fog', 'rain', 'snow', 'storm']
const TEXT = { dark: '#f0eee8', light: '#1c1b19' } as const
// Dim words (the theme's muted text) keep 3:1 over every layer that stands still.
const DIM = { dark: '#958fa2', light: '#6b665e' } as const
const DIM_MIN = 3
// WCAG AA for body text.
const AA = 4.5
// A channel this far off the page is a colour one sees at a glance.
const SEEN_GAP = 18

test('through the glass every sky differs from the bare page where its colour gathers; body text keeps AA and dim text 3:1', () => {
  for (const scheme of ['dark', 'light'] as const) {
    for (const phase of PHASES) {
      for (const weather of WEATHERS) {
        const wash = washOf({ phase, at: 0.5, weather }, scheme)
        // The haze lies over the whole window, the top's and the horizon's colour over it.
        const seen = [[wash.haze, wash.top], [wash.haze, wash.horizon], [wash.haze]].map(tints => seenOf(tints, scheme))
        for (const ground of seen) {
          expect(contrast(ground, TEXT[scheme]), `${scheme} ${phase} ${weather}`).toBeGreaterThanOrEqual(AA)
          expect(contrast(ground, DIM[scheme]), `dim: ${scheme} ${phase} ${weather} ${ground}`).toBeGreaterThanOrEqual(DIM_MIN)
        }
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
  const seen = (phase: Phase, part: 'top' | 'horizon') => seenOf([washOf({ phase, at: 0.5 }, 'dark').haze, washOf({ phase, at: 0.5 }, 'dark')[part]], 'dark')
  const horizons = PHASES.map(phase => seen(phase, 'horizon'))
  horizons.forEach((one, i) => horizons.slice(i + 1).forEach(other => expect(gapOf(one, other)).toBeGreaterThanOrEqual(SEEN_GAP)))
  const tops = PHASES.map(phase => luminance(seen(phase, 'top')))
  expect(Math.max(...tops)).toBe(tops[PHASES.indexOf('day')])
})

// The far range's highest crest, px over the window's foot (backdrop-scene.ts, worldFar).
const FAR_CREST = 341
// A cell of the chat, in pt.
const CELL = 8.4
// The biggest light's reach from its middle (a low sun).
const R = 30
// The desktop's title bar, pt from the window's top.
const TITLE = 52

test('the world`s sun and moon stay in the chat column wherever it starts: list shown or hidden, panel open or shut, split', () => {
  // Where the chat starts (side list shown, hidden, a split view's right half) and how many cells it is wide.
  const layouts = [[243, 97], [0, 126], [243, 144], [0, 180], [756, 60], [0, 40]] as const
  for (const [left, cols] of layouts) {
    for (let at = 0; at <= 1; at += 1 / 48) {
      for (const phase of PHASES) {
        const { x, up } = worldLightPlace({ phase, at }, { cols })
        expect(x + R, `${left}+${cols} cells, ${phase} ${at}`).toBeLessThan(left + cols * CELL)
        expect(up - lookOf({ phase, at })[0], 'the whole disc over the far hills').toBeGreaterThan(FAR_CREST)
      }
    }
  }
  // Not told the width, the light keeps to the column the open panel leaves.
  expect(worldLightPlace({ phase: 'dusk', at: 1 }, undefined)).toEqual(worldLightPlace({ phase: 'dusk', at: 1 }, { cols: 97 }))
})

test('the noon sun stands whole under the title bar in a window 650 to 1080 pt tall, over the dusk sun', () => {
  const noon = worldLightPlace({ phase: 'day', at: 0.5 }, { cols: 97 })
  for (const tall of [650, 700, 800, 949, 1080]) expect(noon.up + R, `${tall} pt`).toBeLessThanOrEqual(tall - TITLE)
  expect(noon.up).toBeGreaterThan(worldLightPlace({ phase: 'dusk', at: 1 }, { cols: 97 }).up)
})

test('only the world is drawn again for a new chat width; a cell or two of a drag is the same drawing', () => {
  const dusk = { sky: { phase: 'dusk', at: 1 }, mood: 'sleeping' } as const
  expect(worldSvg({ ...dusk, room: { cols: 97 } })).not.toBe(worldSvg({ ...dusk, room: { cols: 144 } }))
  expect(worldSvg({ ...dusk, room: { cols: 145 } })).toBe(worldSvg({ ...dusk, room: { cols: 146 } }))
  expect(backdropKey({ ...dusk, room: { cols: 97 } })).not.toBe(backdropKey(dusk))
  expect(backdropSvg({ ...dusk, room: { cols: 97 } })).toBe(backdropSvg({ ...dusk, room: { cols: 144 } }))
})
