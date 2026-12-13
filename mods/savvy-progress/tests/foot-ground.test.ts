import { expect, test } from 'claude-code/testing'

import { worldSvg } from '../hooks/backdrop-scene'
import { groundSeen } from '../hooks/foot-ground'
import { gapOf, rgbOf } from '../hooks/sky-palette'
import type { Sky } from '../hooks/sun'

const sky = (phase: Sky['phase'], weather?: Sky['weather']): Sky => ({ phase, at: 0.5, weather })

test('the ground is the colour the backdrop shows at the window\'s foot: the app drew 23,23,35 there on a clear night', () => {
  // Read off a capture of the real window (2026-12-13, Tidemark, dark, night): flat from the message box up 130 pt.
  const MEASURED = '#171723'

  expect(rgbOf(groundSeen(sky('night'), 'dark', null))).toEqual([23, 22, 34])
  expect(gapOf(groundSeen(sky('night'), 'dark', null), MEASURED)).toBeLessThanOrEqual(1)
})

test('the ground moves with the hour, the weather and the window, as the backdrop does', () => {
  // Dusk's orange band reaches the foot through the three ranges: warmer than night's.
  const [duskRed, , duskBlue] = rgbOf(groundSeen(sky('dusk'), 'dark', null))
  const [nightRed, , nightBlue] = rgbOf(groundSeen(sky('night'), 'dark', null))
  expect(duskRed - duskBlue).toBeGreaterThan(nightRed - nightBlue + 20)
  // A dull sky lays its veil, snow lies on the near range: each its own colour.
  expect(groundSeen(sky('night', 'rain'), 'dark', null)).not.toBe(groundSeen(sky('night'), 'dark', null))
  expect(rgbOf(groundSeen(sky('night', 'snow'), 'dark', null))[0]).toBeGreaterThan(rgbOf(groundSeen(sky('night', 'rain'), 'dark', null))[0] ?? 0)
  // A light window's ground is the light page under a thin shade.
  expect(rgbOf(groundSeen(sky('day'), 'light', null)).every(channel => channel > 200)).toBe(true)
})

test('the ground is mixed from the numbers the backdrop is drawn with: each range\'s shade is in its style sheet', () => {
  const css = worldSvg({ sky: sky('night'), mood: 'sleeping' })

  expect(css).toContain('.b-far{fill:#000;opacity:.04}.b-mid{fill:#000;opacity:.05}.b-near{fill:#000;opacity:.07}')
  expect(css).toContain('.b-far{fill:#000;opacity:.2}.b-mid{fill:#000;opacity:.22}.b-near{fill:#000;opacity:.42}')
  expect(css).toContain('.b-veil{fill:#000;opacity:.05}')
  expect(css).toContain('.b-veil{opacity:.08}')
})
