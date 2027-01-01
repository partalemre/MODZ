// The foot scene standing still (hooks/foot-still.tsx), drawn with no Client: at every hour, with any crew and plan, it
// is whole, fits what a drawing may hold, and its crabs show the same picture their Clients draw over them.
import { expect } from 'claude-code/testing'

import type { AgentRun } from '../types'
import { footOf } from '../hooks/foot'
import type { FootCrab } from '../hooks/foot-client'
import { BEATS, crabFrame } from '../hooks/foot-gait'
import { cellWidth, dotOf, tellScreen } from '../hooks/foot-grain'
import { groundSeen } from '../hooks/foot-ground'
import { laidOf } from '../hooks/foot-hook'
import { screenOf } from '../hooks/foot-probe'
import { stillCrab, stillScene } from '../hooks/foot-still'
import { covering } from '../hooks/foot-sprite'
import type { SceneSpec } from '../hooks/strip-scene'
import { test, SECOND } from './fixtures'

/** The test runner's console: a page of pictures is made of the scenes it prints. */
declare const console: { log: (text: string) => void }

const NOW = 10 * 3_600_000
const UI = { Box: 'Box', Text: 'Text' }
const MODELS = ['claude-fable-5-2', 'claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5', 'claude-opus-5-5']
const TRADES = ['build', 'search', 'test', 'design', 'read']
const run = (o: Partial<AgentRun> & { id: string }): AgentRun =>
  ({ type: 'general-purpose', description: 'Draw the scene', model: 'claude-opus-5-5', effort: 'high', status: 'running', startedAt: NOW - 60 * SECOND, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 1.2, steps: 1, round: 1, toolCount: 1, lastKind: 'edit', ...o }) as AgentRun
const scene = (helpers: number, sky: Partial<SceneSpec['sky']> = {}, steps = 7): SceneSpec => ({
  width: 900,
  crew: [run({ id: 'main', isMain: true, model: 'claude-fable-5-2' })],
  mood: 'working',
  steps: Array.from({ length: steps }, (_, i) => ({ subject: `Step ${i + 1}`, status: i < 3 ? 'completed' : i === 3 ? 'in_progress' : 'pending' })),
  sky: { phase: 'day', at: 0.4, season: 'summer', ...sky },
  helpers: Array.from({ length: helpers }, (_, i) => ({ run: run({ id: `h${i}`, look: i + 1, model: MODELS[i], trade: TRADES[i] } as Partial<AgentRun> & { id: string }), motion: '' as const })),
  now: NOW,
})
function drawn(spec: SceneSpec, cols: number, o: { isMoved?: boolean; spent?: number; beat?: number } = {}) {
  const props = footOf(spec, cols)
  const laid = laidOf(props)
  const inks = groundSeen(spec.sky, 'dark', null)
  const ground = { cols, laid, air: props.air, inks }

  return stillScene(UI, { props, ground, life: { ...ground, isLively: true }, plan: { cols, laid, isAllDone: false }, inks, isMoved: o.isMoved ?? false, spent: o.spent ?? 0, beat: { beat: o.beat ?? 0, t: (o.beat ?? 0) * 4 } })
}
const onWindows = <T,>(act: () => T, scale = 1): T => {
  tellScreen('windows', { cell: 7.15, scale })
  try {
    return act()
  } finally {
    tellScreen(undefined)
  }
}
const count = (tree: unknown, start: string): number => (JSON.stringify(tree).match(new RegExp(`"key":"${start}`, 'g')) ?? []).length

test('still: with any crew, plan and screen the scene fits what a drawing may hold, and its land, plan and crabs are whole', () => {
  for (const [platform, cols] of [['windows', 107], ['macos', 122]] as const) {
    tellScreen(platform)
    for (const helpers of [0, 3, 5]) {
      for (const steps of [0, 7, 12, 24]) {
        const tree = drawn(scene(helpers, {}, steps), cols)
        const size = JSON.stringify(tree).length
        expect([platform, helpers, steps, size < 96_000, size]).toEqual([platform, helpers, steps, true, size])
        expect([count(tree.back, 'land-') > 12, tree.helpers.filter(one => one.length > 20).length, tree.lead.length > 20, /NaN|undefined/.test(JSON.stringify(tree))]).toEqual([true, helpers, true, false])
      }
    }
  }
  tellScreen(undefined)
  // What the Clients take leaves less for what grows, and never touches the rest.
  const [free, full] = [drawn(scene(3), 107), drawn(scene(3), 107, { spent: 45_000 })]
  expect(JSON.stringify(full).length).toBeLessThan(JSON.stringify(free).length)
  expect(full.plan).toEqual(free.plan)
  expect(full.lead).toEqual(free.lead)
  expect(count(full.back, 'land-')).toBe(count(free.back, 'land-'))
})

test('still: pictures of it at every hour, on the screens a laptop has', () => {
  const skies: [string, Partial<SceneSpec['sky']>][] = [['day', {}], ['autumn', { wind: 2, season: 'autumn' }], ['night', { phase: 'night' }], ['rain', { weather: 'rain', wind: 1 }], ['snow', { weather: 'snow', season: 'winter' }]]
  onWindows(() => {
    for (const [label, sky] of skies) console.log(`@@STILL@@${label}@@${JSON.stringify(drawn(scene(3, sky), 107))}`)
    for (const beat of [1, 2, 3]) console.log(`@@STILL@@beat${beat}@@${JSON.stringify(drawn(scene(beat - 1, { wind: 1 }), 107, { beat }))}`)
    console.log(`@@STILL@@full@@${JSON.stringify(drawn(scene(5, {}, 12), 107))}`)
    console.log(`@@STILL@@moved@@${JSON.stringify(drawn(scene(3), 107, { isMoved: true, spent: 25_000 }))}`)
  })
  onWindows(() => console.log(`@@STILL@@scale15@@${JSON.stringify(drawn(scene(3), 107))}`), 1.5)
  expect(cellWidth()).toBe(8.4)
})

// A crab's pixels as the boxes laid in their order leave them.
const painted = (boxes: readonly (readonly [number, number, number, number, string])[]): Map<string, string> => {
  const out = new Map<string, string>()
  for (const [x, y, w, h, c] of boxes) for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) out.set(`${x + dx},${y + dy}`, c)

  return out
}

test('still: a crab standing shows what its Client draws, pixel for pixel; one a Client steps shows only what that Client always covers', () => {
  const props = footOf(scene(3), 89)
  const dot = dotOf(props.lead.size)
  const ofBoxes = (nodes: unknown[]): Map<string, string> =>
    painted((nodes as { props: Record<string, number> & { backgroundColor: string } }[]).map(({ props: p }) => [Math.round(((p.left ?? 0) * 8.4) / dot), Math.round(((p.top ?? 0) * 17) / dot), Math.round(((p.width ?? 0) * 8.4) / dot), Math.round(((p.height ?? 0) * 17) / dot), p.backgroundColor]))
  const frame = (crab: FootCrab, beat: number) => painted(crabFrame(crab, beat).map(([x, y, w, h, c]) => [x, y, w, h, c]))
  const frames = [...BEATS].map(beat => frame(props.lead, Number(beat)))
  const up = frames[0]!
  const whole = ofBoxes(stillCrab(UI, props, 0, false))
  expect(whole.size).toBe(up.size)
  expect([...whole.values()].sort()).toEqual([...up.values()].sort())
  const steady = ofBoxes(stillCrab(UI, props, 0, true))
  expect(steady.size).toBe([...up.keys()].filter(key => frames.slice(1).every(one => one.get(key)?.startsWith('#'))).length)
  expect(steady.size).toBeLessThan(whole.size)
  expect(steady.size).toBeGreaterThan(whole.size * 0.8)
})

test('still: with no Client a beat steps the crabs at work and what lives on the land, and nothing else; a Client`s own does not move', () => {
  const [one, two] = [drawn(scene(2), 107, { beat: 2 }), drawn(scene(2), 107, { beat: 3 })]
  expect(two.lead).not.toEqual(one.lead)
  expect(two.helpers).not.toEqual(one.helpers)
  expect(two.back).not.toEqual(one.back)
  expect(two.plan).toBe(two.plan)
  expect(two.plan).toEqual(one.plan)
  const land = (tree: { back: unknown[] }) => tree.back.filter(node => /"key":"(land|shade|castle|fire)/.test(JSON.stringify(node)))
  expect(land(two)).toEqual(land(one))
  // The two helpers step at other times: of the first three crabs, one is up while its neighbour is down.
  // A round is over after eight beats.
  expect(drawn(scene(2), 107, { beat: 10 }).lead).toEqual(one.lead)
  expect(drawn(scene(2), 107, { beat: 3, isMoved: true })).toEqual(drawn(scene(2), 107, { beat: 2, isMoved: true }))
})

test('still: in a crowd what stands on the land stays as it is from beat to beat, and comes back whole when the crowd has gone', () => {
  const growth = (beat: number, helpers: number): string => (JSON.stringify(drawn(scene(helpers), 107, { beat }).back).match(/"key":"(far|mid|near|rf|rt|shade|castle)[^"]*"/g) ?? []).join()
  growth(0, 5)
  const crowded = growth(1, 5)
  for (const beat of [2, 3, 4, 5]) expect(growth(beat, 5)).toBe(crowded)
  expect(growth(6, 0)).toContain('castle')
  expect(growth(6, 0).length).toBeGreaterThan(crowded.length)
})

test('covering: the boxes laid in order paint the grid again, each see-through pixel once', () => {
  const inks: Record<string, string> = { a: '#aaaaaa', b: '#bbbbbb', c: '#cccccc', g: 'rgba(1,2,3,0.5)' }
  const grid = ['..aabb', '.aaabb', 'ccaaaa', 'cgga..'].map(row => [...row].map(ch => inks[ch]))
  const boxes = covering(grid)
  const seen = painted(boxes)
  grid.forEach((row, y) => row.forEach((c, x) => expect(seen.get(`${x},${y}`)).toBe(c)))
  expect(seen.size).toBe(grid.flat().filter(c => c !== undefined).length)
  expect(boxes.filter(([, , , , c]) => c.startsWith('rgba')).reduce((sum, [, , w, h]) => sum + w * h, 0)).toBe(2)
})

test('scout: only a screen that can be is believed', () => {
  expect(screenOf({ screen: { cell: 7.15, scale: 1.5 } })).toEqual({ cell: 7.15, scale: 1.5 })
  for (const data of [null, 5, {}, { screen: null }, { screen: { cell: 7.15 } }, { screen: { cell: 0, scale: 1 } }, { screen: { cell: 7, scale: 99 } }]) expect(screenOf(data)).toBeUndefined()
})
