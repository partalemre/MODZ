// What grows behind the scene's crabs (owner, 2026-12-07: "more trees and grass, as background, natural sizes, never in
// front of an agent"): two rows of trees and bushes and the grass, every one painted before the land and the crabs,
// none where a crab or the flag stands, a tree taller than a middle-sized crab yet under the room over the box.
import { expect } from 'claude-code/testing'

import type { AgentRun } from '../types'
import { footOf } from '../hooks/foot'
import { FOOT_CEIL, FOOT_CELL, FOOT_ROWS } from '../hooks/foot-client'
import { clearOf, lifeFacts } from '../hooks/foot-land'
import Grove, { groveAt } from '../hooks/foot-grove'
import Life from '../hooks/foot-life'
import type { SceneSpec } from '../hooks/strip-scene'
import { test, SECOND } from './fixtures'

const NOW = 10 * 3_600_000
const UI = { Box: 'Box', Text: 'Text' }
const run = (o: Partial<AgentRun> & { id: string }): AgentRun =>
  ({ type: 'general-purpose', description: 'Çiz', model: 'claude-opus-5-5', status: 'running', startedAt: NOW - 60 * SECOND, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 1, steps: 1, round: 1, toolCount: 1, ...o }) as AgentRun
const scene = (helpers: number): SceneSpec => ({
  width: 900,
  crew: [run({ id: 'main', isMain: true })],
  mood: 'working',
  steps: Array.from({ length: 6 }, (_, i) => ({ subject: `Adım ${i}`, status: i < 2 ? 'completed' : i === 2 ? 'in_progress' : 'pending' })),
  sky: { phase: 'day', at: 0.4 },
  helpers: Array.from({ length: helpers }, (_, i) => ({ run: run({ id: `h${i}`, look: i + 1 }), motion: '' as const })),
  now: NOW,
})
// Every filled box of a drawing, in points: its left, its right, its foot and its top over the box's edge.
const boxes = (drawn: string) =>
  [...drawn.matchAll(/"left":(-?[\d.]+),"top":(-?[\d.]+),"width":([\d.]+),"height":([\d.]+),"backgroundColor"/g)].map(([, l, t, w, h]) => {
    const [left, top, wide, tall] = [l, t, w, h].map(Number) as [number, number, number, number]

    return { left: left * FOOT_CELL.w, right: (left + wide) * FOOT_CELL.w, foot: (FOOT_ROWS.rest - top - tall) * FOOT_CELL.h, top: (FOOT_ROWS.rest - top) * FOOT_CELL.h }
  })
const HAIR = 0.05
const TREE_MAX = 80_000

test('grove: still and seeded, under the room over the box, crisp, small enough, and clear of every crab and the flag', () => {
  for (const cols of [30, 89, 122]) {
    for (const helpers of [0, 3, 5]) {
      const foot = footOf(scene(helpers), cols)
      const clear = clearOf(foot, cols)
      const rows = (['m', 'n'] as const).map(depth => JSON.stringify(Grove({ cols, clear, depth } as never, { elements: UI } as never)))
      for (const [i, depth] of (['m', 'n'] as const).entries()) expect(JSON.stringify(Grove({ cols, clear, depth } as never, { elements: UI } as never))).toBe(rows[i])
      for (const drawn of rows) expect(drawn.length).toBeLessThan(TREE_MAX / 2)
      for (const box of boxes(rows.join(''))) {
        expect(box.top).toBeLessThanOrEqual(FOOT_CEIL + HAIR)
        for (const edge of [box.left, box.right, box.foot, box.top]) expect(Math.abs(edge * 2 - Math.round(edge * 2))).toBeLessThan(HAIR)
        expect(clear.some(([from, to]) => box.right > from + HAIR && box.left < to - HAIR)).toBe(false)
      }
    }
  }
})

test('grove: two depths, the near trees taller than a middle-sized crab, the middle ones smaller and up the ground', () => {
  const foot = footOf(scene(0), 122)
  const of = (depth: string) => boxes(JSON.stringify(Grove({ cols: 122, clear: [], depth } as never, { elements: UI } as never)))
  const [near, middle] = [of('n'), of('m')]
  // A crab at 1.5 points a pixel stands 26 × 1.5 = 39 points on the path.
  expect(Math.max(...near.map(box => box.top))).toBeGreaterThan(39)
  expect(Math.max(...middle.map(box => box.top))).toBeLessThan(Math.max(...near.map(box => box.top)))
  expect(Math.min(...middle.map(box => box.foot))).toBeGreaterThan(Math.min(...near.map(box => box.foot)))
  expect(groveAt(122 * FOOT_CELL.w).length).toBeGreaterThan(20)
  expect(foot.rise.length).toBeGreaterThan(0)
})

test('life: the grass is lower than a crab`s legs and nothing grows where a crab stands', () => {
  const foot = footOf(scene(3), 122)
  const facts = lifeFacts(foot, 122)
  const surface: any = { elements: UI, state: undefined, columns: 122, isWindowFocused: true, isMotionReduced: true, setState: (next: unknown) => void (surface.state = next), every: () => () => undefined }
  const drawn = JSON.stringify(Life({ cols: 122, rise: foot.rise, isNight: false, isLively: true, ...facts } as never, surface))
  const grass = boxes(drawn.split('"key":"').filter(part => /^g\d+[ft]\d/.test(part)).map(part => `"key":"${part}`).join(''))
  expect(grass.length).toBeGreaterThan(20)
  // A 2-point crab's legs are 4 pixels, 8 points; the turf lifts the grass a point.
  for (const blade of grass) expect(blade.top).toBeLessThanOrEqual(1 + 8)
  const growth = boxes(drawn.split('"key":"').filter(part => /^g\d/.test(part)).map(part => `"key":"${part}`).join(''))
  for (const box of growth) expect(facts.clear.slice(0, -1).some(([from, to]) => box.right > from && box.left < to)).toBe(false)
})
