// The village's shore (hooks/village-shore.ts): the backdrop's place seen small. It is a still picture, the same for the
// same facts, coloured for dark and light, and its weather is the one outside.
import { expect } from 'claude-code/testing'
import { test } from './budget'

import { shoreOf } from '../hooks/village-shore'
import type { Sky } from '../../savvy-progress/hooks/sun'

const shore = (sky: Sky, over: { width?: number; isWorking?: boolean } = {}) => {
  const { back, front } = shoreOf({ width: over.width ?? 365, height: 72, sky, ground: undefined, isWorking: over.isWorking ?? false })

  return back + front
}
const DAY: Sky = { phase: 'day', at: 0.4 }
const WEATHERS = ['clear', 'cloudy', 'overcast', 'fog', 'rain', 'snow', 'storm'] as const

test('the same facts give the very same shore, and nothing in it moves', () => {
  for (const weather of WEATHERS) {
    const drawn = shore({ ...DAY, weather })
    expect(drawn).toBe(shore({ ...DAY, weather }))
    expect(drawn).not.toContain('@keyframes')
  }
})

test('every ink the shore names has its colour in a dark and in a light window', () => {
  for (const phase of ['dawn', 'day', 'dusk', 'night'] as const) {
    for (const weather of WEATHERS) {
      const drawn = shore({ phase, at: 0.5, weather })
      for (const [, ink] of drawn.matchAll(/class="(?:b-\w+ )?[fsc]-([a-z]+\d?)/g)) expect(drawn.split(`--${ink}:#`).length).toBe(3)
      expect(drawn).not.toMatch(/NaN|undefined/)
    }
  }
})

test("the lighthouse's lamp is lit by night, and by day only while a chat works", () => {
  expect(shore(DAY)).not.toContain('b-beam')
  expect(shore(DAY, { isWorking: true })).toContain('b-beam')
  expect(shore({ phase: 'night', at: 0.5 })).toContain('b-beam')
})

test('rain falls in the rain, fog lies in the fog, and no boat is out in a storm', () => {
  expect(shore({ ...DAY, weather: 'rain' })).toContain('s-rain')
  expect(shore({ ...DAY, weather: 'fog' })).toContain('vs-fog')
  expect(shore(DAY)).toContain('b-boat0')
  expect(shore({ ...DAY, weather: 'storm' })).not.toContain('b-boat0')
})
