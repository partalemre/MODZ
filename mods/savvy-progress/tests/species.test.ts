// The creature an agent is by its model's family, and how big it stands (hooks/species.ts).
import { expect } from 'claude-code/testing'

import { crabRects } from '../hooks/crabs'
import { merged, over } from '../hooks/foot'
import { lookAt, lookOf } from '../hooks/identity'
import { LEAD_SIZE, familyOf, sizeOf } from '../hooks/species'
import type { Family } from '../hooks/species'
import { test } from './fixtures'

const FAMILIES: Family[] = ['fable', 'mythos', 'opus', 'sonnet', 'haiku']
const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max']
const OUTFITS = ['other', 'fable', 'heavy', 'careful', 'medium', 'light', 'explore', 'read', 'write', 'test', 'ship', 'radio', 'lead', 'plan', 'review', 'design', 'guard']
const sizes = (family: Family): number[] => EFFORTS.map(effort => sizeOf({ model: `claude-${family}-5-5`, effort }))
// The picture some boxes paint: each pixel's colour, the last painted on top.
const picture = (rects: readonly (readonly [number, number, number, number, string, string])[]): Map<string, string> => {
  const seen = new Map<string, string>()
  for (const [x, y, wide, tall, c] of rects) for (let row = y; row < y + tall; row++) for (let col = x; col < x + wide; col++) seen.set(`${col},${row}`, c)

  return seen
}

// The picture as the eye sees it: each see-through ink over what was painted before it.
const shown = (rects: readonly (readonly [number, number, number, number, string, string])[]): Map<string, string> => {
  const seen = new Map<string, string>()
  for (const [x, y, wide, tall, c] of rects) for (let row = y; row < y + tall; row++) for (let col = x; col < x + wide; col++) seen.set(`${col},${row}`, over(c, seen.get(`${col},${row}`)))

  return seen
}

test('a model names its family; one that is not Claude`s names none', () => {
  expect(familyOf('claude-opus-5-5')).toBe('opus')
  expect(familyOf('Claude Fable 5.2')).toBe('fable')
  expect(familyOf('claude-mythos-5-2')).toBe('mythos')
  expect(familyOf('claude-haiku-5-5')).toBe('haiku')
  expect(familyOf('gpt-5')).toBeUndefined()
  expect(familyOf(undefined)).toBeUndefined()
})

test('size: whole and half points a pixel, the session crab and Fable-class 2, Opus and Sonnet 1.5, Haiku 1, effort apart', () => {
  for (const family of FAMILIES) {
    const all = sizes(family)
    expect(new Set(all).size).toBe(1)
    expect((all[0] ?? 0) * 2 % 1).toBe(0)
    expect(all[0]).toBeLessThanOrEqual(LEAD_SIZE)
  }
  expect(LEAD_SIZE).toBe(2)
  expect(FAMILIES.map(family => sizes(family)[0])).toEqual([2, 2, 1.5, 1.5, 1])
  // No smaller family passes a bigger one, and one of no known family stands as a middle one.
  expect(sizeOf({ model: 'gpt-5' })).toBe(1.5)
})

test('a run of a known family is that family`s creature; an outside worker`s and one with no model are the crab as it was', () => {
  expect(lookOf({ id: 'a', look: 1, model: 'claude-sonnet-5-5' }).kind).toBe('sonnet')
  expect(lookOf({ id: 'a', look: 1 }).kind).toBeUndefined()
  expect(lookOf({ id: 'a', look: 1, model: 'claude-opus-5-5', outside: 'codex' } as never).kind).toBeUndefined()
  const plain = crabRects({ costume: 'write', look: lookAt(1) })
  expect(plain[0]).toEqual([7, 10, 16, 12, lookAt(1).shell, 'bd'])
  expect(plain.some(rect => rect[5] === 'bk')).toBe(false)
})

test('every creature in every outfit stays on its grid, differs from the others behind it, and wears the outfit whole', () => {
  for (const costume of OUTFITS) {
    const plain = picture(crabRects({ costume, look: lookAt(2) }))
    const drawn = FAMILIES.map(kind => crabRects({ costume, look: { ...lookAt(2), kind } }))
    for (const rects of drawn) {
      for (const [x, y, wide, tall] of rects) expect(x >= 0 && y >= 0 && x + wide <= 30 && y + tall <= 28).toBe(true)
      expect(rects.some(rect => rect[5] === 'bk')).toBe(true)
      // What the outfit paints over the body (not the shell's own colour) is painted the same on every creature.
      const seen = picture(rects)
      const worn = [...plain].filter(([at, c]) => c !== lookAt(2).shell && Number(at.split(',')[0]) >= 7 && Number(at.split(',')[0]) <= 22 && Number(at.split(',')[1]) < 22)
      expect(worn.filter(([at, c]) => seen.get(at) !== c).length).toBeLessThanOrEqual(8)
    }
    expect(new Set(drawn.map(rects => JSON.stringify(rects.filter(rect => rect[5] === 'bk')))).size).toBe(FAMILIES.length)
  }
})

for (const kind of [undefined, ...FAMILIES]) {
  test(`merged boxes paint the same picture in few boxes, the body whole under what moves (${kind ?? 'the crab'})`, () => {
    for (const costume of OUTFITS) {
      const painted = crabRects({ costume, look: { ...lookAt(3), ...(kind === undefined ? {} : { kind }) } })
      const few = merged(painted)
      // See-through glass is mixed into what it covers (foot.ts `over`): a box in cells has one colour.
      expect([...picture(few)].sort()).toEqual([...shown(painted)].sort())
      expect(few.length).toBeLessThan(130)
      expect(few[0]?.[5]).toBe('bd')
    }
  })
}
