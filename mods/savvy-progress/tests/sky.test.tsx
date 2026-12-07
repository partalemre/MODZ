// The sky behind the chat read through the app's glass (hooks/sky-palette.ts), and where the sun and moon go
// (hooks/backdrop-sky.ts, lightPlace): the same place in every layout, so a side panel opening moves nothing.
import { expect } from 'claude-code/testing'

import { backdropSvg, worldSvg } from '../hooks/backdrop-scene'
import { lightPlace } from '../hooks/backdrop-sky'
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
// The biggest light's reach from its middle (a low sun).
const R = 30
// The desktop's title bar, pt from the window's top.
const TITLE = 52
// Windows from the smallest the app is used at to a big one, the side list (280 pt) and the right panel (490 pt) shown or not.
const WINDOWS = [[1100, 700], [1300, 800], [1512, 949], [1920, 1080]] as const
const LIST = [0, 280]
const PANEL = [0, 490]

test('the sun and moon stay whole in the chat in every layout: list shown or hidden, panel open or shut, under the title bar, over the hills', () => {
  for (const [wide, tall] of WINDOWS) {
    for (const list of LIST) {
      for (const panel of PANEL) {
        for (let at = 0; at <= 1; at += 1 / 48) {
          for (const phase of PHASES) {
            const { x, y } = lightPlace({ phase, at })
            const where = `${wide}×${tall} list ${list} panel ${panel}, ${phase} ${at}`
            expect(x - R, where).toBeGreaterThan(list)
            expect(x + R, where).toBeLessThan(wide - panel)
            expect(y - R, where).toBeGreaterThan(TITLE)
            expect(y + R, where).toBeLessThan(tall - FAR_CREST)
          }
        }
      }
    }
  }
})

test('the light keeps to the upper sky: high at noon, low but still up at dawn and dusk', () => {
  const noon = lightPlace({ phase: 'day', at: 0.5 })
  const dusk = lightPlace({ phase: 'dusk', at: 1 })
  expect(noon.y).toBeLessThan(dusk.y)
  expect(dusk.y + R).toBeLessThan(TITLE + 250)
})

test('both scenes lay the light in the window`s own pixels, at the same place', () => {
  const spec = { sky: { phase: 'night', at: 0.25 }, mood: 'sleeping' } as const
  const { x, y } = lightPlace(spec.sky)
  const place = `<svg x="${x}" y="${y}" width="1" height="1" overflow="visible">`
  expect(worldSvg(spec)).toContain(place)
  expect(backdropSvg(spec)).toContain(place)
  // The light is not in the picture: it sits between the air's picture and the land's.
  expect(backdropSvg(spec)).toMatch(/<\/svg><g[^>]*><svg x="\d+" y="\d+" width="1" height="1" overflow="visible">/)
})
