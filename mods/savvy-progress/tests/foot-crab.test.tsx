// The crabs as the scene draws them (owner, 2026-12-07: "the agents still do not look really good; fix the details"):
// the astronaut's glass lets its face show through, the shrimp's legs stand under its middle, an everyday bib is centred.
import { expect } from 'claude-code/testing'

import { merged, over } from '../hooks/foot'
import { crabRects } from '../hooks/crabs'
import { lookAt } from '../hooks/looks'
import { test } from './fixtures'

const at = (rects: ReturnType<typeof merged>, x: number, y: number): string | undefined =>
  rects.filter(([rx, ry, w, h]) => x >= rx && x < rx + w && y >= ry && y < ry + h).at(-1)?.[4]

test('crab: see-through glass is mixed with what is under it, so the astronaut keeps its eyes; over nothing it stays see-through', () => {
  expect(over('rgba(255,255,255,0.5)', '#000000')).toBe('#808080')
  expect(over('rgba(255,255,255,0.5)', undefined)).toBe('rgba(255,255,255,0.5)')
  expect(over('#123456', '#000000')).toBe('#123456')
  for (const kind of [undefined, 'fable', 'haiku'] as const) {
    const rects = merged(crabRects({ costume: 'fable', look: { ...lookAt(0), ...(kind === undefined ? {} : { kind }) } }))
    // An eye (ink) and the shell beside it differ under the glass, and neither is the bare glass.
    const [eye, shell] = [at(rects, 9, 12), at(rects, 12, 16)]
    expect(eye).not.toBe(shell)
    expect([eye, shell].some(c => c?.startsWith('rgba'))).toBe(false)
  }
})

test('crab: the shrimp`s legs stand under its middle, the everyday bib`s badge too, each leg two pixels wide', () => {
  const legs = merged(crabRects({ costume: 'other', look: { ...lookAt(0), kind: 'haiku' } })).filter(([, y, , , , part]) => y === 22 && (part === 'la' || part === 'lb'))
  const middle = legs.reduce((sum, [x, , w]) => sum + x + w / 2, 0) / legs.length
  expect(middle).toBe(15)
  expect(legs.every(([, , w]) => w === 2)).toBe(true)
  const bib = crabRects({ costume: 'other' }).filter(([, y, , h]) => y === 18 && h === 1)
  const badge = bib.find(([, , w]) => w === 2) as [number, number, number]
  expect(badge[0] + badge[2] / 2).toBe(15)
})
