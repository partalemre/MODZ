// The journey over a place told from outside (the MODZ panel's shore): flat ground, the goal clear of what stands at
// the right end, the place's own layers in the picture, and the plain land left out.
import { expect, test } from 'claude-code/testing'

import { heroSvg, layOf } from '../hooks/plan-hero'

const steps = ['Bir', 'İki', 'Üç', 'Dört'].map((title, i) => ({ title, isDone: i < 1 }))
const scene = { back: '<g id="sea"/>', front: '<g id="rain"/>', height: 84, foot: 64, end: 36 }
const spec = { width: 400, steps, stand: 1 }

test('over a told place the path is flat and the goal keeps clear of the right end', () => {
  const plain = layOf(spec)
  const lay = layOf({ ...spec, scene })

  expect(lay.height).toBe(84)
  expect([0, 120, 390].map(lay.y)).toEqual([64, 64, 64])
  expect(lay.goal).toBe(plain.goal - 36)
  expect(lay.at(3)).toBeLessThan(lay.goal)
})

test('the told place is drawn instead of the plain land', () => {
  const lead = { costume: undefined, accent: undefined } as any
  const cues = { fresh: [], arrived: 0 }
  const hero = heroSvg({ ...spec, scene, isLive: false, lead, helpers: [], theme: 'dark' as any, alt: 'Plan', tip: (_, title) => title }, cues)

  expect(hero.height).toBe(84)
  expect(hero.source).toContain('id="sea"')
  expect(hero.source).toContain('id="rain"')
  expect(hero.source).not.toContain('NaN')
})
