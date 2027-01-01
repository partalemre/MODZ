// The crabs' sand and the backdrop's are one beach (hooks/foot-ground.ts, foot-light.tsx): the same colour where they
// meet, the same things on it, the same light.
import { expect, test } from 'claude-code/testing'

import type { FootProps } from '../hooks/foot-client'
import { airOf } from '../hooks/foot-air'
import { groundSeen } from '../hooks/foot-ground'
import { inLight, shadows } from '../hooks/foot-light'
import { backdropSvg } from '../hooks/backdrop-scene'
import { gapOf, GLASS, hexOf, PAGE, rgbOf } from '../hooks/sky-palette'
import type { Scheme } from '../hooks/sky-palette'
import type { Phase, Sky } from '../hooks/sun'
import { GROUNDS } from './sky-grounds'

const PHASES: Phase[] = ['dawn', 'day', 'dusk', 'night']
const WEATHERS = [undefined, 'rain', 'snow', 'fog', 'storm'] as const
// What the backdrop's drawing says its near sand is, as the app's glass lets it through.
function sandBehind(sky: Sky, scheme: Scheme, ground?: (typeof GROUNDS)[string]): string {
  const sheets = backdropSvg({ sky, mood: 'sleeping', ground }).split('@media (prefers-color-scheme: dark)')
  const drawn = /--sand0:(#[0-9a-f]{6})/i.exec(sheets[scheme === 'light' ? 0 : 1] ?? '')?.[1] ?? ''
  const [page, glass] = [ground?.[scheme].page ?? PAGE[scheme], ground?.glass ?? GLASS]

  return hexOf(rgbOf(drawn).map((v, i) => v * (1 - glass) + (rgbOf(page)[i] ?? 0) * glass))
}

test('the sand under the crabs is the very colour the backdrop shows beside it, at every hour, weather, scheme and look', () => {
  for (const scheme of ['dark', 'light'] as const)
    for (const phase of PHASES)
      for (const weather of WEATHERS)
        for (const ground of [undefined, GROUNDS.nord, GROUNDS.noir]) {
          const sky: Sky = { phase, at: 0.5, weather }
          expect(gapOf(groundSeen(sky, scheme, ground).sand0, sandBehind(sky, scheme, ground)), `${scheme} ${phase} ${weather} ${ground?.muted}`).toBeLessThanOrEqual(1)
        }
})

const LAID = { stand: 0.5, steps: ['done', 'now', 'next'], lead: { size: 2 }, helpers: [{ size: 1.5 }] } as const
const CRAB = { size: 2, rects: [[0, 0, 4, 4, '#ff6040', 'bd'], [1, 1, 1, 1, 'rgba(0,0,0,0.5)', 'bd']] }

test('the hour`s light falls on the crabs: least by day, most by night, and their shadows lie to the side only where there is a light', () => {
  const props = { lead: CRAB, helpers: [CRAB] } as unknown as FootProps
  const moved = (phase: Phase): number => gapOf(String(inLight(props, phase, groundSeen({ phase, at: 0.5 }, 'dark', null)).lead.rects[0]?.[4]), '#ff6040')
  expect(moved('day')).toBeGreaterThan(0)
  expect(moved('night')).toBeGreaterThan(moved('day'))
  expect(moved('night')).toBeLessThan(60)
  expect(inLight(props, 'night', groundSeen({ phase: 'night', at: 0.5 }, 'dark', null)).helpers[0]?.rects[1]?.[4]).toBe('rgba(0,0,0,0.5)')

  const laid = (sky: Sky) => shadows({ Box: 'Box' }, { laid: LAID, cols: 100, air: airOf(sky) })
  expect(laid({ phase: 'dusk', at: 0.5 }).length).toBeGreaterThan(laid({ phase: 'dusk', at: 0.5, weather: 'rain' }).length)
  expect(airOf({ phase: 'dusk', at: 0.5 }).lean).toBeGreaterThan(airOf({ phase: 'day', at: 0.5 }).lean)
})
