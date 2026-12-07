// The sky behind the chat in each look (hooks/sky-look.ts): words over it keep reading in every look and scheme,
// each hour stays its own, a grey look's sky is grey, Tidemark is drawn exactly as before, and a new look draws anew.
import { expect } from 'claude-code/testing'

import { backdropKey, backdropSvg, worldSvg } from '../hooks/backdrop-scene'
import { groundIn, lchOf, skyLookOf } from '../hooks/sky-look'
import { contrast, gapOf, seenOf, washOf } from '../hooks/sky-palette'
import type { Phase } from '../hooks/sun'
import type { Weather } from '../hooks/weather'
import { test } from './fixtures'
import { GROUNDS } from './sky-grounds'

const PHASES: Phase[] = ['dawn', 'day', 'dusk', 'night']
const WEATHERS: (Weather | undefined)[] = [undefined, 'clear', 'cloudy', 'overcast', 'fog', 'rain', 'snow', 'storm']
const SCHEMES = ['dark', 'light'] as const
const AA = 4.5
const DIM_MIN = 3
// A channel this far apart is a difference one sees at a glance.
const SEEN_GAP = 18
// OKLCH chroma under which an ink reads as grey.
const GREY = 0.02

test('in every look and scheme body text keeps AA and dim text 3:1 over every layer of the sky that stands still', () => {
  for (const [name, ground] of Object.entries(GROUNDS)) {
    const look = skyLookOf(ground)
    for (const scheme of SCHEMES) {
      for (const phase of PHASES) {
        for (const weather of WEATHERS) {
          const wash = look.wash({ phase, at: 0.5, weather }, scheme)
          for (const tints of [[wash.haze, wash.top], [wash.haze, wash.horizon], [wash.haze]]) {
            const seen = seenOf(tints, scheme, look)
            const where = `${name} ${scheme} ${phase} ${weather} ${seen}`
            expect(contrast(seen, ground[scheme].text), where).toBeGreaterThanOrEqual(AA)
            expect(contrast(seen, ground[scheme].dim), `dim: ${where}`).toBeGreaterThanOrEqual(DIM_MIN)
          }
        }
      }
      // Whatever the picture holds (a sun, a cloud rim, a flash), the look's glass keeps body text at AA over it.
      const boldest = scheme === 'dark' ? '#ffffff' : '#000000'
      expect(contrast(seenOf([boldest, 1], scheme, look), ground[scheme].text), `${name} ${scheme} boldest`).toBeGreaterThanOrEqual(AA)
    }
  }
})

test('in every look a clear sky tells its hours apart in the dark and stands off the bare page', () => {
  for (const [name, ground] of Object.entries(GROUNDS)) {
    const look = skyLookOf(ground)
    const seen = (phase: Phase, part: 'top' | 'horizon') => seenOf([look.wash({ phase, at: 0.5 }, 'dark').haze, look.wash({ phase, at: 0.5 }, 'dark')[part]], 'dark', look)
    const horizons = PHASES.map(phase => seen(phase, 'horizon'))
    PHASES.forEach((phase, i) => {
      const away = Math.max(gapOf(seen(phase, 'top'), ground.dark.page), gapOf(seen(phase, 'horizon'), ground.dark.page))
      expect(away, `${name} ${phase} off the page`).toBeGreaterThanOrEqual(SEEN_GAP)
      horizons.slice(i + 1).forEach((other, j) => expect(gapOf(other, horizons[i] ?? ''), `${name} ${phase} vs ${PHASES[i + 1 + j]}`).toBeGreaterThanOrEqual(SEEN_GAP))
    })
    const tops = PHASES.map(phase => lchOf(seen(phase, 'top')).l)
    expect(Math.max(...tops), `${name}: day is the lightest`).toBe(tops[PHASES.indexOf('day')])
  }
})

test('noir and mono draw a grey night and day, with no purple; the others keep colour', () => {
  for (const name of ['noir', 'mono']) {
    const look = skyLookOf(GROUNDS[name])
    for (const phase of ['night', 'day'] as const) {
      const wash = look.wash({ phase, at: 0.5 }, 'dark')
      for (const [ink] of [wash.top, wash.horizon]) expect(lchOf(ink).c, `${name} ${phase} ${ink}`).toBeLessThan(GREY)
    }
  }
  for (const name of ['tokyo-night', 'nord', 'gruvbox']) expect(lchOf(skyLookOf(GROUNDS[name]).wash({ phase: 'night', at: 0.5 }, 'dark').top[0]).c, name).toBeGreaterThan(GREY)
})

test('Tidemark told as a look draws exactly the sky drawn before looks were told', () => {
  for (const phase of PHASES) {
    const spec = { sky: { phase, at: 0.4, weather: 'rain' as const }, mood: 'working' as const, at: 5_000 }
    expect(backdropSvg({ ...spec, ground: GROUNDS.tidemark })).toBe(backdropSvg(spec))
    expect(worldSvg({ ...spec, ground: GROUNDS.tidemark })).toBe(worldSvg(spec))
  }
})

test('another look makes another drawing, so a look changed repaints the sky', () => {
  const spec = { sky: { phase: 'night' as const, at: 0.4 }, mood: 'sleeping' as const }
  const keys = new Set(Object.values(GROUNDS).map(ground => backdropKey({ ...spec, ground })))
  // Tidemark's own and no look told are the same sky.
  expect(backdropKey({ ...spec, ground: GROUNDS.tidemark })).toBe(backdropKey(spec))
  expect(keys.size).toBe(Object.keys(GROUNDS).length)
  expect(worldSvg({ ...spec, ground: GROUNDS.nord })).not.toBe(worldSvg(spec))
})

test('a ground read from another mod is used only when it is whole', () => {
  expect(groundIn(GROUNDS.nord)).toEqual(GROUNDS.nord)
  expect(groundIn(null)).toBeUndefined()
  expect(groundIn({ ...GROUNDS.nord, glass: 2 })).toBeUndefined()
  expect(groundIn({ ...GROUNDS.nord, dark: { page: 'red', text: '#ffffff', dim: '#888888' } })).toBeUndefined()
})

test('a look the person makes with a light page and dim words gets a thinner sky, never words that do not read', () => {
  const made = { dark: { page: '#3a3f4a', text: '#e8e8e8', dim: '#a8a8a8' }, light: { page: '#d8d8d0', text: '#202020', dim: '#4a4a4a' }, muted: '#9a8f7a', glass: 0.7 }
  const look = skyLookOf(made)
  let isThinned = false
  for (const scheme of SCHEMES) {
    for (const phase of PHASES) {
      const wash = look.wash({ phase, at: 0.5 }, scheme)
      isThinned ||= wash.top[1] < washOf({ phase, at: 0.5 }, scheme).top[1]
      for (const tints of [[wash.haze, wash.top], [wash.haze, wash.horizon], [wash.haze]]) {
        const seen = seenOf(tints, scheme, look)
        expect(contrast(seen, made[scheme].text), `${scheme} ${phase}`).toBeGreaterThanOrEqual(AA)
        expect(contrast(seen, made[scheme].dim), `dim ${scheme} ${phase}`).toBeGreaterThanOrEqual(DIM_MIN)
      }
    }
  }
  expect(isThinned).toBe(true)
})
