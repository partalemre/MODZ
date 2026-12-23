// What stands behind the scene's crabs (owner, 2026-12-07: "more trees and grass, as background, natural sizes, never in
// front of an agent"; 2026-12-23: green trees over a green plan hid the steps): two rows of trees, landmarks and low
// growth, still, under the room over the box, and none where a crab, a mark of the plan or the flag stands.
import { expect } from 'claude-code/testing'

import type { AgentRun } from '../types'
import { footOf } from '../hooks/foot'
import Far from '../hooks/foot-far'
import { FOOT_CEIL, FOOT_CELL, FOOT_ROWS } from '../hooks/foot-client'
import { laidOf } from '../hooks/foot-hook'
import { layout } from '../hooks/foot-lay'
import Life from '../hooks/foot-life'
import Near from '../hooks/foot-near'
import { clearOf, landmarks } from '../hooks/foot-place'
import type { SceneSpec } from '../hooks/strip-scene'
import type { Sky } from '../hooks/sun'
import { test, SECOND } from './fixtures'

const NOW = 10 * 3_600_000
const UI = { Box: 'Box', Text: 'Text' }
const run = (o: Partial<AgentRun> & { id: string }): AgentRun =>
  ({ type: 'general-purpose', description: 'Çiz', model: 'claude-opus-5-5', status: 'running', startedAt: NOW - 60 * SECOND, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 1, steps: 1, round: 1, toolCount: 1, ...o }) as AgentRun
const scene = (helpers: number, sky: Partial<Sky> = {}): SceneSpec => ({
  width: 900,
  crew: [run({ id: 'main', isMain: true })],
  mood: 'working',
  steps: Array.from({ length: 6 }, (_, i) => ({ subject: `Adım ${i}`, status: i < 2 ? 'completed' : i === 2 ? 'in_progress' : 'pending' })),
  sky: { phase: 'day', at: 0.4, season: 'summer', ...sky },
  helpers: Array.from({ length: helpers }, (_, i) => ({ run: run({ id: `h${i}`, look: i + 1 }), motion: '' as const })),
  now: NOW,
})
const groundOf = (helpers: number, cols: number, sky?: Partial<Sky>) => {
  const foot = footOf(scene(helpers, sky), cols)

  return { cols, laid: laidOf(foot), air: foot.air }
}
const drawnBy = (part: unknown, props: unknown): string => JSON.stringify((part as (props: unknown, surface: unknown) => unknown)(props, { elements: UI, every: () => () => undefined, setState: () => undefined, isMotionReduced: true }))
// Every filled box of a drawing whose key matches, in points: its left, its right, its foot and its top over the edge.
const boxes = (drawn: string, key = /./) =>
  [...drawn.matchAll(/"key":"([^"]*)"[^}]*?"left":(-?[\d.]+),"top":(-?[\d.]+),"width":([\d.]+),"height":([\d.]+),"backgroundColor":"([^"]*)"/g)]
    .filter(found => key.test(found[1] ?? ''))
    .map(([, , l, t, w, h, c]) => {
      const [left, top, wide, tall] = [l, t, w, h].map(Number) as [number, number, number, number]

      return { left: left * FOOT_CELL.w, right: (left + wide) * FOOT_CELL.w, foot: (FOOT_ROWS.rest - top - tall) * FOOT_CELL.h, top: (FOOT_ROWS.rest - top) * FOOT_CELL.h, c }
    })
// An edge is set an eighth of a pixel aside (foot-ink.tsx).
const HAIR = 0.1
const TREE_MAX = 80_000
const GROWS = /^(near|far|g)\d/

test('ground: still and seeded, under the room over the box, small enough, and clear of every crab, every step and the flag', () => {
  for (const cols of [30, 90, 120]) {
    for (const helpers of [0, 3, 5]) {
      const ground = groundOf(helpers, cols)
      const clear = clearOf(ground.laid, cols)
      expect(clear).toHaveLength(1 + helpers + 1 + 6)
      for (const part of [Far, Near]) {
        const drawn = drawnBy(part, ground)
        expect(drawnBy(part, ground)).toBe(drawn)
        expect(drawn.length).toBeLessThan(TREE_MAX)
        for (const box of boxes(drawn)) expect(box.top).toBeLessThanOrEqual(FOOT_CEIL + HAIR)
        for (const box of boxes(drawn, GROWS)) expect(clear.some(([from, to]) => box.right > from + HAIR && box.left < to - HAIR)).toBe(false)
      }
    }
  }
})

test('ground: two rows of trees, the near ones taller than a middle-sized crab, the far ones smaller and up the ground', () => {
  const ground = groundOf(0, 120)
  const [near, far] = [boxes(drawnBy(Near, ground), /^near/), boxes(drawnBy(Far, ground), /^far/)]
  // A crab at 1.5 points a pixel stands 26 × 1.5 = 39 points.
  expect(Math.max(...near.map(box => box.top))).toBeGreaterThan(32)
  expect(Math.max(...far.map(box => box.top))).toBeLessThan(Math.max(...near.map(box => box.top)) + 6)
  expect(Math.min(...far.map(box => box.foot))).toBeGreaterThan(Math.min(...near.map(box => box.foot)))
})

test('ground: the mill, the pond and the cabin stand apart and clear of the plan; a scene too full goes without', () => {
  const { laid } = groundOf(1, 120)
  const at = landmarks(laid, 120)
  const all = [at.mill, at.pond, at.cabin].filter((x): x is number => x !== undefined)
  expect(all).toHaveLength(3)
  for (const step of layout(laid, 120).steps) for (const x of all) expect(Math.abs(step - x)).toBeGreaterThan(20)
  expect(Object.keys(landmarks(groundOf(5, 30).laid, 30))).toHaveLength(0)
})

test('ground: the season and the weather change its colours; by night a window and a lamp are lit', () => {
  const near = (sky: Partial<Sky>) => new Set(boxes(drawnBy(Near, groundOf(0, 120, sky)), /^near/).map(box => box.c))
  const [summer, autumn, snowy] = [near({}), near({ season: 'autumn' }), near({ season: 'winter', weather: 'snow' })]
  expect([...autumn].some(c => summer.has(c) && !/^#(7a5b45|57412f)$/i.test(c ?? ''))).toBe(false)
  expect(snowy.has('#E9EEF6')).toBe(true)
  expect(drawnBy(Far, groundOf(0, 120, { phase: 'night' }))).toContain('#FFD27A')
  expect(drawnBy(Far, groundOf(0, 120))).not.toContain('#FFD27A')
})

const living = (sky?: Partial<Sky>, helpers = 0) => drawnBy(Life, { ...groundOf(helpers, 120, sky), isLively: true })

test('life: what moves goes by the hour and the weather, and a frame of it stays small', () => {
  const [day, night, rain, snow, gale] = [living(), living({ phase: 'night' }), living({ weather: 'rain' }), living({ weather: 'snow', season: 'winter' }), living({ wind: 2 })]
  const has = (drawn: string, key: string): boolean => drawn.includes(`"key":"${key}`)
  expect([has(day, 'bl0'), has(day, 'ff'), has(day, 'drop'), has(day, 'leaf')]).toEqual([true, false, false, false])
  expect([has(night, 'bl0'), has(night, 'ff')]).toEqual([false, true])
  expect([has(rain, 'drop'), has(rain, 'bl0'), has(rain, 'flake')]).toEqual([true, false, false])
  expect([has(snow, 'flake'), has(snow, 'drop'), has(snow, 'bl0')]).toEqual([true, false, false])
  expect(has(gale, 'leaf')).toBe(true)
  // Sent whole at every frame, seven times a second: an eighth of what one tree may be.
  for (const drawn of [day, night, rain, snow, gale]) expect(drawn.length).toBeLessThan(14_000)
})

test('life: the grass is lower than a crab`s legs and nothing moves in front of the plan`s steps', () => {
  const { laid } = groundOf(3, 120)
  const reeds = boxes(living({}, 3), /^r[ft]\d/)
  expect(reeds.length).toBeGreaterThan(4)
  for (const blade of reeds) expect(blade.top).toBeLessThanOrEqual(1 + 9)
  for (const x of layout(laid, 120).steps) for (const blade of reeds) expect(Math.abs((blade.left + blade.right) / 2 - x)).toBeGreaterThan(8)
})
