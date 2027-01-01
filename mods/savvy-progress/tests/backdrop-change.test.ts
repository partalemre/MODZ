// The backdrop moving on: when the hour or the weather changes, the drawing carries the old sky for one play of a
// few seconds and lets it go. Each piece rests at the new steady picture (reduced motion shows only that), starts
// from the old one, and carries on from where it was when the drawing is made again mid-change.
import { expect } from 'claude-code/testing'

import { isFirstFlash, isMoved } from '../hooks/backdrop-change'
import { backdropSvg } from '../hooks/backdrop-scene'
import type { BackdropSpec } from '../hooks/backdrop-scene'
import { TIDEMARK_LOOK } from '../hooks/sky-look'
import { test } from './fixtures'

const AT = 1_000_000
const CLOUDY: BackdropSpec = { sky: { phase: 'day', at: 0.4, weather: 'cloudy' }, mood: 'sleeping', at: AT }
const STORM: BackdropSpec = { sky: { phase: 'day', at: 0.4, weather: 'storm' }, mood: 'sleeping', at: AT }
const moving = (from: BackdropSpec, to: BackdropSpec, seconds = 0): BackdropSpec => ({ ...to, at: AT + seconds * 1000, was: { sky: from.sky, at: AT } })
const PIECES = ['b-wold', 'b-new', 'b-cin', 'b-fin', 'b-fogin', 'b-flash', 'b-set']
// Every play of a change, as its rule names it: a name, a length, an easing, a start.
const plays = (svg: string): string[] => [...svg.matchAll(/animation:(b-(?:hue-light|hue-dark|lt|rise|set|wold|new|cin|fin|fogin|flash)) [^;}]*/g)].map(found => found[0])

test('a steady sky carries no change: none of its pieces, no play of one', () => {
  const steady = backdropSvg(STORM)
  expect(PIECES.filter(piece => steady.includes(`class="${piece}"`))).toEqual([])
  expect(plays(steady)).toEqual([])
})

test('a storm coming in: old clouds thin away, the deck drifts in, rain thickens, one flash; each play once, from the old picture', () => {
  const svg = backdropSvg(moving(CLOUDY, STORM))
  for (const piece of ['b-wold', 'b-cin', 'b-fin', 'b-flash']) expect(svg).toContain(`class="${piece}"`)
  const each = plays(svg)
  expect(each.length).toBeGreaterThan(4)
  // Played once and resting at the steady picture: never looping, never holding the old one at the end.
  expect(each.every(play => play.endsWith(' backwards') && !play.includes('infinite') && !play.includes('forwards'))).toBe(true)
  // What leaves rests unseen; what comes rests as drawn.
  for (const leaving of ['b-wold', 'b-flash']) expect(svg).toContain(`.${leaving}{opacity:0;`)
  expect(svg).toContain('@media (prefers-reduced-motion: reduce){*{animation:none!important}}')
})

test('drawn again mid-change, the change carries on from where it was', () => {
  const start = backdropSvg(moving(CLOUDY, STORM))
  const later = backdropSvg(moving(CLOUDY, STORM, 5))

  expect(start).toContain('animation:b-wold 7s ease-in-out 0.00s backwards')
  expect(later).toContain('animation:b-wold 7s ease-in-out -5.00s backwards')
})

test('the hour moving on: every colour turns from the old hour`s, the moon sets as the sun rises', () => {
  const night: BackdropSpec = { sky: { phase: 'night', at: 0.95, weather: 'clear' }, mood: 'sleeping' }
  const dawn: BackdropSpec = { sky: { phase: 'dawn', at: 0.02, weather: 'clear' }, mood: 'sleeping' }
  const svg = backdropSvg(moving(night, dawn))

  // From night's own inks to dawn's: the picture rests at dawn's. The engine refuses a backslash anywhere in the sheet,
  // and a bare `<` would open a tag.
  const inkOf = (sky: BackdropSpec['sky']) => TIDEMARK_LOOK.inks(sky, 'dark').sand0
  expect(svg).toContain(`--sand0:color-mix(in srgb,${inkOf(dawn.sky)} var(--b-t),${inkOf(night.sky)})`)
  expect(svg).toContain('.b-root{--b-t:100%;animation:b-turn 9s steps(1,end) 0s backwards}')
  expect(svg).toMatch(/@keyframes b-turn\{0%\{--b-t:0%\}1\.4%\{--b-t:1\.4%\}[^]*98\.6%\{--b-t:98\.6%\}\}/)
  expect(svg).not.toContain('\\')
  expect(/<style>[^<]*<\/style>/.test(svg)).toBe(true)
  expect(svg).toContain('class="b-set"')
  expect(svg).toContain('animation:b-rise')
  // The same light only slides to its new place.
  const later: BackdropSpec = { sky: { phase: 'day', at: 0.6, weather: 'clear' }, mood: 'sleeping' }
  const slid = backdropSvg(moving({ ...later, sky: { ...later.sky, at: 0.5 } }, later))
  expect(slid).toContain('animation:b-lt')
  expect(slid).not.toContain('class="b-set"')
  // One the weather covers or frees fades where it stands.
  const covered = backdropSvg(moving(later, { ...later, sky: { ...later.sky, weather: 'rain' } }))
  expect(covered).not.toContain('class="b-set"')
  expect(covered).toContain('id="b-g-was"')
})

test('what counts as moving on, and when a storm may flash', () => {
  const day = { phase: 'day', at: 0.4 } as const
  expect(isMoved(day, { ...day, wind: 2 }), 'a wind getting up brings its own clouds').toBe(true)
  expect(isMoved(day, { ...day, wind: 0 }), 'still air told is still air').toBe(false)
  expect(isMoved(day, { ...day, at: 0.41 }), 'a few minutes of sun are the same step').toBe(false)
  expect(isMoved(day, { ...day, at: 0.5 })).toBe(true)
  expect(isMoved(day, { ...day, weather: 'rain' })).toBe(true)
  expect(isMoved(day, { ...day, phase: 'dusk' })).toBe(true)
  // The first weather a session hears is news, not a storm arriving: no flash at every start.
  expect(isFirstFlash(day, { ...day, weather: 'storm' })).toBe(false)
  expect(isFirstFlash({ ...day, weather: 'rain' }, { ...day, weather: 'storm' })).toBe(true)
  expect(isFirstFlash({ ...day, weather: 'storm' }, { ...day, weather: 'storm' })).toBe(false)
})

test('fog rolls in over the sea', () => {
  const clear: BackdropSpec = { sky: { phase: 'day', at: 0.4, weather: 'clear' }, mood: 'sleeping' }
  const fog = backdropSvg(moving(clear, { ...clear, sky: { ...clear.sky, weather: 'fog' } }))

  expect(fog).toContain('<g class="b-fogin">')
  expect(fog).toContain('b-bank')
  expect(backdropSvg({ ...clear, sky: { ...clear.sky, weather: 'fog' } })).not.toContain('class="b-fogin"')
})

// What the desktop takes is 131072 characters (docs/ENGINE-FACTS.md); a change is shown for a few seconds only.
const DESKTOP_ROOM = 100_000
const KINDS = [undefined, 'clear', 'cloudy', 'overcast', 'fog', 'rain', 'snow', 'storm'] as const

test('mid-change the drawing carries two skies and still fits what the desktop takes, a working night included', () => {
  let longest = 0
  // The hardest wind, which adds its breaths and its leaves to both skies.
  const wind = 2
  for (const phase of ['day', 'night'] as const) {
    for (const was of KINDS) {
      for (const weather of KINDS) {
        const to: BackdropSpec = { sky: { phase, at: 0.4, weather, wind }, mood: 'working', at: AT }
        const from: BackdropSpec = { ...to, sky: { phase: phase === 'day' ? 'night' : 'day', at: 0.3, weather: was, wind } }
        longest = Math.max(longest, backdropSvg(moving(from, to)).length)
      }
    }
  }
  expect(longest).toBeLessThan(DESKTOP_ROOM)
})

test('a piece both skies share stays put: through a change of hour under rain, only the hour moves', () => {
  const rainyDusk: BackdropSpec = { sky: { phase: 'dusk', at: 0.98, weather: 'rain' }, mood: 'sleeping' }
  const rainyNight: BackdropSpec = { sky: { phase: 'night', at: 0.05, weather: 'rain' }, mood: 'sleeping' }
  const svg = backdropSvg(moving(rainyDusk, rainyNight))

  expect(svg).toContain('@keyframes b-turn')
  expect(svg).not.toContain('class="b-cin"')
  expect(svg).not.toContain('class="b-fin"')
  expect(svg).not.toContain('class="b-wold"')
})
