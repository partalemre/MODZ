// The scene on the screens people really have (owner, 2026-12-23: fine on a Mac, "very ugly" on a Windows laptop, and
// mad when the window is resized): each pixel of a crab a whole number of the screen's at every scale, places told
// apart from widths, and a resize that tells the scene's Clients nothing new for most of its steps.
import { expect } from 'claude-code/testing'

import type { AgentRun } from '../types'
import { footOf } from '../hooks/foot'
import { FOOT_CEIL, FOOT_CELL, FOOT_ROWS } from '../hooks/foot-client'
import { cellWidth, dotOf, screenScale, snap } from '../hooks/foot-grain'
import { laidOf, sceneOf } from '../hooks/foot-hook'
import { BADGES_MAX } from '../hooks/foot-lay'
import Plan, { badgeRows } from '../hooks/foot-plan'
import { COLS_MIN, sceneBand } from '../hooks/foot-turf'
import type { SceneSpec } from '../hooks/strip-scene'
import { seated } from './foot-seat'
import { test, SECOND } from './fixtures'

const NOW = 10 * 3_600_000
const SCALES = [1, 1.1, 1.25, 1.5, 1.75, 2, 2.2, 2.5, 3]
const UI = { Box: 'Box', Text: 'Text' }
const run = (o: Partial<AgentRun> & { id: string }): AgentRun =>
  ({ type: 'general-purpose', description: 'x', model: 'claude-opus-5-5', status: 'running', startedAt: NOW - 60 * SECOND, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0, steps: 1, round: 1, toolCount: 1, lastKind: 'read', ...o }) as AgentRun
const scene = (steps: number, at: number): SceneSpec => ({
  width: 900,
  crew: [run({ id: 'main', isMain: true })],
  mood: 'working',
  steps: Array.from({ length: steps }, (_, i) => ({ subject: `Step ${i + 1}`, status: i < at ? 'completed' : i === at ? 'in_progress' : 'pending' })),
  sky: { phase: 'day', at: 0.4 },
  helpers: ['claude-fable-5-2', 'claude-opus-5-5', 'claude-haiku-5'].map((model, i) => ({ run: run({ id: `h${i}`, look: i + 1, model }), motion: '' as const })),
  now: NOW,
})
function onScreen<T>(scale: number, act: () => T): T {
  const screen = globalThis as { devicePixelRatio?: number }
  const was = screen.devicePixelRatio
  screen.devicePixelRatio = scale
  try {
    return act()
  } finally {
    if (was === undefined) delete screen.devicePixelRatio
    else screen.devicePixelRatio = was
  }
}
// A crab's boxes in the screen's own pixels, less the eighth each edge is set aside: how far from whole, at worst.
const offGrid = (drawn: string, scale: number, id: string): number =>
  Math.max(...[...drawn.matchAll(new RegExp(`"key":"${id}-\\d+"[^}]*?"left":(-?[\\d.]+),"top":(-?[\\d.]+),"width":([\\d.]+),"height":([\\d.]+)`, 'g'))].flatMap(([, l, t, w, h]) => {
    const [left, top, wide, tall] = [l, t, w, h].map(Number) as [number, number, number, number]
    const cell = cellWidth()
    const px = [left * cell * scale - 0.125, (FOOT_ROWS.rest - top) * FOOT_CELL.h * scale + 0.125, wide * cell * scale, tall * FOOT_CELL.h * scale]

    return px.map(n => Math.abs(n - Math.round(n)))
  }))

test('screen: with none to ask it is a 2x one; a nonsense scale is not believed', () => {
  expect(screenScale()).toBe(2)
  expect(onScreen(1.25, screenScale)).toBe(1.25)
  expect([0, -1, 99, Number.NaN].map(scale => onScreen(scale, screenScale))).toEqual([2, 2, 2, 2])
})

test('screen: a crab`s pixel is a whole number of the screen`s at every scale, fits the room, and smaller ranks are never bigger', () => {
  for (const scale of SCALES) {
    const dots = [2, 1.5, 1].map(size => dotOf(size, scale))
    for (const dot of dots) expect(Number.isInteger(Math.round(dot * scale * 1e6) / 1e6)).toBe(true)
    expect(26 * (dots[0] ?? 0) + 1).toBeLessThanOrEqual(FOOT_CEIL)
    expect([...dots].sort((a, b) => b - a)).toEqual(dots)
    if (scale >= 1.5) expect(dots[1]).toBeLessThan(dots[0] ?? 0)
    expect(Math.abs(snap(10.3, scale) * scale - Math.round(10.3 * scale))).toBeLessThan(1e-6)
  }
})

test('screen: every edge of every crab falls on a pixel of the screen, at every scale and both strides', () => {
  for (const scale of SCALES) {
    onScreen(scale, () => {
      const foot = footOf(scene(7, 3), 90)
      for (const id of ['lead', 'h0', 'h1', 'h2']) {
        const one = seated(sceneOf(foot, id))
        one.draw()
        for (const stride of [0, 1]) {
          one.surface.state = { ...one.surface.state, stride }
          expect([scale, id, offGrid(one.draw(), scale, id) < 0.05]).toEqual([scale, id, true])
        }
      }
    })
  }
})

test('resize: over a band of widths the scene`s Clients are laid out the same, and never past the box', () => {
  const bands = Array.from({ length: 93 }, (_, i) => sceneBand(COLS_MIN + i))
  bands.forEach((band, i) => {
    expect(band.from + band.cols).toBeLessThanOrEqual(COLS_MIN + i)
    expect(COLS_MIN + i - band.cols).toBeLessThan(6)
  })
  // Ninety-two steps of a dragged edge tell the Clients of a new width fifteen times.
  expect(new Set(bands.map(band => band.cols)).size).toBe(16)
  expect(sceneBand(10)).toEqual({ cols: COLS_MIN, from: 0 })
})

test('resize: a crab stands where the hook laid it out, whatever width its region has come to by then', () => {
  const foot = footOf(scene(7, 3), 90)
  const one = seated(sceneOf(foot, 'lead'))
  const before = one.draw()
  one.surface.columns = 61
  expect(one.draw()).toBe(before)
})

const planOf = (steps: number, at: number) => {
  const foot = footOf(scene(steps, at), 120)

  return JSON.stringify((Plan as any)({ cols: 120, laid: laidOf(foot), isAllDone: at >= steps }, { elements: UI }))
}

test('plan: a badge a step in inks no tree has, a number on each to come, the count on the flag', () => {
  const plan = planOf(7, 3)
  for (const i of [0, 1, 2, 4, 5, 6]) expect(plan).toContain(`"key":"m${i}-0"`)
  // The step under way is the violet stretch under the session crab.
  expect(plan).not.toContain('"key":"m3-0"')
  expect(plan).toContain('"key":"stand"')
  expect(plan).toContain('"4/7"')
  const inks = [...plan.matchAll(/"backgroundColor":"#(..)(..)(..)"/g)].map(found => found.slice(1, 4).map(part => Number.parseInt(part, 16)) as [number, number, number])
  expect(inks.length).toBeGreaterThan(50)
  // None is green: green is never the strongest of its three.
  for (const [red, green, blue] of inks) expect(green <= Math.max(red, blue)).toBe(true)
})

test('plan: a badge widens for a mark of two figures and keeps its rim all round', () => {
  const [one, two] = [['x', 'x', 'x', 'x', 'x'], ['xxxxxxx', 'xxxxxxx']].map(badgeRows) as [string[], string[]]
  expect([one[0]?.length, two[0]?.length]).toEqual([9, 11])
  for (const rows of [one, two]) for (const row of rows) expect(/^\.*o.*o\.*$/.test(row)).toBe(true)
})

test('plan: all done the whole road and the flag are gold; a long plan has studs, not badges; none leaves no road', () => {
  const done = planOf(5, 5)
  expect(done).not.toContain('"key":"stand"')
  expect(done).toContain('"5/5"')
  // Pale on a light theme's sand, the pole needs its dark rim, drawn first so it lies behind.
  expect(done.indexOf('"key":"pole-rim"')).toBeGreaterThan(0)
  expect(done.indexOf('"key":"pole-rim"')).toBeLessThan(done.indexOf('"key":"pole"'))
  const long = planOf(BADGES_MAX + 5, 4)
  expect(long).toContain('"key":"m0"')
  expect(long).not.toContain('"key":"m0-0"')
  expect(long.length).toBeLessThan(30_000)
  const none = planOf(0, 0)
  expect(none).not.toContain('"key":"road"')
  expect(none).not.toContain('"key":"pole"')
})

// The cell of the app's code font differs by system: at 8.4 points on Windows, where it is 7.15, the scene came out a
// seventh too narrow. Each asked at a scale of its own, since a width once measured is kept for its scale.
test('screen: the cell is as wide as the app has it on macOS and on Windows', () => {
  const screen = globalThis as { navigator?: unknown }
  const was = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  const on = (platform: string, scale: number): number => {
    Object.defineProperty(screen, 'navigator', { configurable: true, value: { platform, userAgent: '' } })
    try {
      return onScreen(scale, cellWidth)
    } finally {
      if (was === undefined) delete screen.navigator
      else Object.defineProperty(screen, 'navigator', was)
    }
  }
  expect(on('MacIntel', 4.01)).toBe(FOOT_CELL.w)
  expect(on('Win32', 4.02)).toBe(7.15)
  expect(on('Linux x86_64', 4.03)).toBe(FOOT_CELL.w)
})
