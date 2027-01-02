// What lies and stands on the sand about the scene's crabs: three rows of small things and the landmarks, still, under
// the room over the box, and none where a crab, a mark of the plan or the flag stands.
import { expect } from 'claude-code/testing'

import type { AgentRun } from '../types'
import { footOf } from '../hooks/foot'
import Far from '../hooks/foot-far'
import { FOOT_CEIL, FOOT_CELL, FOOT_ROWS } from '../hooks/foot-client'
import { groundSeen } from '../hooks/foot-ground'
import { laidOf } from '../hooks/foot-hook'
import { STUD, layout } from '../hooks/foot-lay'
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
const scene = (helpers: number, sky: Partial<Sky> = {}, steps = 6): SceneSpec => ({
  width: 900,
  crew: [run({ id: 'main', isMain: true })],
  mood: 'working',
  steps: Array.from({ length: steps }, (_, i) => ({ subject: `Adım ${i}`, status: i < 2 ? 'completed' : i === 2 ? 'in_progress' : 'pending' })),
  sky: { phase: 'day', at: 0.4, season: 'summer', ...sky },
  helpers: Array.from({ length: helpers }, (_, i) => ({ run: run({ id: `h${i}`, look: i + 1 }), motion: '' as const })),
  now: NOW,
})
const groundOf = (helpers: number, cols: number, sky?: Partial<Sky>, steps?: number) => {
  const spec = scene(helpers, sky, steps)
  const foot = footOf(spec, cols)

  return { cols, laid: laidOf(foot), air: foot.air, inks: groundSeen(spec.sky, 'dark', null) }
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
const GROWS = /^(near|mid|far)\d/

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

test('ground: what lies far up the sand is smaller than what lies near', () => {
  const ground = groundOf(0, 120)
  const [near, far] = [boxes(drawnBy(Near, ground), /^near/), boxes(drawnBy(Far, ground), /^far/)]
  expect(near.length).toBeGreaterThan(20)
  expect(far.length).toBeGreaterThan(20)
  // A pixel of a near thing is two points, of a far one a single point.
  const least = (all: typeof near): number => Math.min(...all.map(box => box.top - box.foot))
  expect(least(near)).toBeGreaterThan(least(far) * 1.5)
  expect(Math.min(...far.map(box => box.foot))).toBeGreaterThan(Math.min(...near.map(box => box.foot)))
})

test('ground: the parasol, the castle and the fire stand apart and clear of the plan; a scene too full goes without', () => {
  const { laid } = groundOf(1, 120)
  const all = Object.values(landmarks(laid, 120))
  expect(all).toHaveLength(3)
  for (const step of layout(laid, 120).steps) for (const x of all) expect(Math.abs(step - x)).toBeGreaterThan(20)
  expect(Object.keys(landmarks(groundOf(5, 30).laid, 30))).toHaveLength(0)
})

// A plan of many steps is set as low studs, close together: a beach kept clear of each of them stood all but bare.
test('ground: under a long plan the beach is as full as ever, and only what lies by the road keeps clear of its studs', () => {
  for (const cols of [107, 120]) {
    const ground = groundOf(2, cols, {}, 24)
    expect(Object.keys(landmarks(ground.laid, cols))).toHaveLength(3)
    const [far, mid] = [/^far/, /^mid/].map(row => boxes(drawnBy(Far, ground), row))
    expect(far?.length).toBeGreaterThan(20)
    expect(mid?.length).toBeGreaterThan(20)
    // Behind the road nothing small comes down to the studs' tops.
    for (const box of [...(far ?? []), ...(mid ?? [])]) expect(box.foot).toBeGreaterThan(STUD.h + 1)
    const clear = clearOf(ground.laid, cols)
    for (const box of boxes(drawnBy(Near, ground), /^near/)) expect(clear.some(([from, to]) => box.right > from + HAIR && box.left < to - HAIR)).toBe(false)
  }
})

test('ground: the season and the weather change what stands there; the fire is lit from dusk on, unless it is wet', () => {
  const far = (sky: Partial<Sky>) => drawnBy(Far, groundOf(0, 120, sky))
  const [summer, autumn, snowy] = [far({ where: 'tropic' }), far({ where: 'tropic', season: 'autumn' }), far({ season: 'winter', weather: 'snow' })]
  const shade = (drawn: string) => boxes(drawn, /^shade/).length
  expect(shade(summer)).not.toBe(shade(autumn))
  expect(boxes(snowy, /^castle/).length).not.toBe(boxes(summer, /^castle/).length)
  // A park has a cat and a cart where a beach has its parasol and its castle; snow that lies has its crab under any sky.
  const park = far({})
  for (const mark of [/^shade/, /^castle/]) expect(boxes(park, mark).length).not.toBe(boxes(summer, mark).length)
  expect(boxes(far({ weather: 'clear', isWhite: true }), /^castle/).length).toBe(boxes(snowy, /^castle/).length)
  const isLit = (sky: Partial<Sky>) => [far(sky).includes('"key":"glow'), living(sky).includes('"key":"flame')]
  expect([isLit({}), isLit({ phase: 'night' }), isLit({ phase: 'dusk' }), isLit({ phase: 'night', weather: 'rain' })]).toEqual([[false, false], [true, true], [true, true], [false, false]])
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
