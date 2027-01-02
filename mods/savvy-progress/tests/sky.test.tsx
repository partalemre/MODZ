// The sky behind the chat read through the app's glass (hooks/sky-palette.ts), and where the sun and moon go
// (hooks/backdrop-light.ts, lightPlace): the same place in every layout, so a side panel opening moves nothing.
import { expect } from 'claude-code/testing'

import { SEA } from '../hooks/backdrop-land'
import { lightPlace } from '../hooks/backdrop-light'
import { backdropSvg } from '../hooks/backdrop-scene'
import { INK_NAMES } from '../hooks/shore-ink'
import type { InkName } from '../hooks/shore-ink'
import { TIDEMARK_LOOK } from '../hooks/sky-look'
import { contrast, gapOf, luminance, PAGE, seenOf } from '../hooks/sky-palette'
import type { Scheme } from '../hooks/sky-palette'
import type { Phase, Season, Sky } from '../hooks/sun'
import type { Weather } from '../hooks/weather'
import { test } from './fixtures'

const PHASES: Phase[] = ['dawn', 'day', 'dusk', 'night']
const WEATHERS: (Weather | undefined)[] = [undefined, 'clear', 'cloudy', 'overcast', 'fog', 'rain', 'snow', 'storm']
const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter']
// The park, bare and under snow, the beach, and the sand of an oasis.
const GROUNDS_SEEN: Partial<Sky>[] = [{}, { isWhite: true }, { where: 'tropic' }, { where: 'desert' }]
const TEXT = { dark: '#ece8e1', light: '#1c1b19' } as const
// Dim words (the theme's muted text, as skins lifts it over a picture) keep 4:1 over every wide colour.
const DIM = { dark: '#aba5b2', light: '#57534d' } as const
const DIM_MIN = 4
const LARGE_MIN = 3
// WCAG AA for body text.
const AA = 4.5
// A channel this far off the page is a colour one sees at a glance.
const SEEN_GAP = 18
// The sun, the lamps and their glow are small: body text keeps the 3:1 of large things over them.
const LIGHTS: readonly InkName[] = ['sun', 'halo', 'lamp']
const WIDE: readonly InkName[] = ['sky0', 'sky1', 'sky2', 'sky3', 'sea0', 'sea1', 'sea2', 'sand0', 'sand1', 'sand2', 'leaf0', 'leaf1', 'leaf2', 'pine0', 'pine1', 'pave', 'pool']
const seen = (sky: Sky, scheme: Scheme, name: InkName): string => seenOf([TIDEMARK_LOOK.inks(sky, scheme)[name], 1], scheme)
// A colour is a whole step of a channel once drawn, so a hair under the line is on it.
const HAIR = 0.03

// A test for each window and ground: the time limit is one pair's own.
for (const scheme of ['dark', 'light'] as const)
  for (const ground of GROUNDS_SEEN)
    test(`through the glass body text keeps AA over every ink of the shore and dim text 4:1 over the wide ones, at every hour, weather and season (${scheme}, ${JSON.stringify(ground)})`, () => {
      for (const phase of PHASES)
        for (const weather of WEATHERS)
          for (const season of SEASONS) {
            const sky: Sky = { phase, at: 0.5, weather, season, ...ground }
            const inks = INK_NAMES.map(name => [name, seen(sky, scheme, name)] as const)
            for (const [name, ink] of inks) {
              const where = `${scheme} ${phase} ${weather} ${season} ${name} ${ink}`
              expect(contrast(ink, TEXT[scheme]), where).toBeGreaterThanOrEqual((LIGHTS.includes(name) ? LARGE_MIN : AA) - HAIR)
              if (WIDE.includes(name)) expect(contrast(ink, DIM[scheme]), `dim: ${where}`).toBeGreaterThanOrEqual(DIM_MIN - HAIR)
            }
            expect(Math.max(gapOf(seen(sky, scheme, 'sky0'), PAGE[scheme]), gapOf(seen(sky, scheme, 'sky3'), PAGE[scheme])), `${scheme} ${phase} ${weather}`).toBeGreaterThanOrEqual(SEEN_GAP)
          }
    })

test('in the dark each hour of a clear sky is told apart by its colours, and day is the lightest', () => {
  const skies = PHASES.map(phase => (['sky0', 'sky1', 'sky2', 'sky3'] as const).map(name => seen({ phase, at: 0.5 }, 'dark', name)))
  skies.forEach((one, i) => skies.slice(i + 1).forEach(other => expect(Math.max(...one.map((ink, k) => gapOf(ink, other[k] ?? ink)))).toBeGreaterThanOrEqual(SEEN_GAP)))
  const tops = PHASES.map(phase => luminance(seen({ phase, at: 0.5 }, 'dark', 'sky0')))
  expect(Math.max(...tops)).toBe(tops[PHASES.indexOf('day')])
})

test('a season colours what grows, and snow lies on the sand', () => {
  const capes = SEASONS.map(season => seen({ phase: 'day', at: 0.5, season }, 'dark', 'isle2'))
  expect(new Set(capes).size).toBe(4)
  for (const phase of PHASES) expect(seen({ phase, at: 0.5, weather: 'snow' }, 'light', 'sand0')).not.toBe(seen({ phase, at: 0.5 }, 'light', 'sand0'))
})

// The islands' highest crest, px over the window's foot.
const CREST = SEA + 45
// The biggest light's reach from its middle (a low sun).
const R = 42
// The desktop's title bar, pt from the window's top.
const TITLE = 52
// Windows from the smallest the app is used at to a big one, the side list (280 pt) and the right panel (490 pt) shown or not.
const WINDOWS = [[1100, 700], [1300, 800], [1512, 949], [1920, 1080]] as const
const LIST = [0, 280]
const PANEL = [0, 490]

test('the sun and moon stay whole in the chat in every layout: list shown or hidden, panel open or shut, under the title bar, by day and night over the islands', () => {
  for (const [wide, tall] of WINDOWS) {
    for (const list of LIST) {
      for (const panel of PANEL) {
        for (let at = 0; at <= 1; at += 1 / 48) {
          for (const phase of PHASES) {
            const place = lightPlace({ phase, at })
            const { x } = place
            const where = `${wide}×${tall} list ${list} panel ${panel}, ${phase} ${at}`
            expect(x - R, where).toBeGreaterThan(list)
            expect(x + R, where).toBeLessThan(wide - panel)
            const y = 'top' in place ? place.top : tall - place.up
            expect(y - R, where).toBeGreaterThan(TITLE)
            // At dawn and dusk the sun stands on the sea itself.
            expect(y + ('top' in place ? R : 0), where).toBeLessThanOrEqual(tall - ('top' in place ? CREST : SEA))
          }
        }
      }
    }
  }
})

test('the sun rises out of the sea, stands high at noon and sets into the sea', () => {
  const up = (phase: Phase, at: number): number => {
    const place = lightPlace({ phase, at })

    return 'up' in place ? place.up : 900 - place.top
  }
  expect(up('dawn', 0)).toBeLessThan(SEA + R)
  expect(up('dawn', 1)).toBeGreaterThan(up('dawn', 0))
  expect(up('day', 0.5)).toBeGreaterThan(up('dawn', 1))
  expect(up('dusk', 1)).toBeLessThan(up('dusk', 0))
  expect(up('dusk', 1)).toBeLessThan(SEA + R)
})

test('the light is laid in the window`s own pixels', () => {
  const spec = { sky: { phase: 'night', at: 0.25 }, mood: 'sleeping' } as const
  const place = lightPlace(spec.sky)
  expect(backdropSvg(spec)).toContain(`translate(${place.x},${'top' in place ? place.top : -place.up})`)
})
