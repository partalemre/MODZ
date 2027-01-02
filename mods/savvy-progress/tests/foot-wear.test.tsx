// What the hour and the weather do to the crabs (foot-wear.ts), a finished plan's cheer, and the turtle that crosses
// the sand now and then (foot-life.tsx).
import { expect } from 'claude-code/testing'

import type { AgentRun } from '../types'
import { footOf } from '../hooks/foot'
import { BEATS, LAID, crabFrame } from '../hooks/foot-gait'
import { groundSeen } from '../hooks/foot-ground'
import { laidOf } from '../hooks/foot-hook'
import { FOOT_CEIL, GRID, dotFor } from '../hooks/foot-lay'
import Life from '../hooks/foot-life'
import { cheering } from '../hooks/foot-wear'
import type { SceneSpec } from '../hooks/strip-scene'
import { test } from './fixtures'

const COLS = 122
const SNOW = '#F4F3EE'
const run = (o: Partial<AgentRun> & { id: string }): AgentRun =>
  ({ type: 'general-purpose', description: 'Draw', model: 'claude-opus-5-6', status: 'running', startedAt: 1, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0, steps: 1, round: 1, toolCount: 1, lastKind: 'edit', ...o }) as AgentRun
const scene = (sky: Partial<SceneSpec['sky']>, o: Partial<SceneSpec> = {}): SceneSpec => ({
  width: 900,
  crew: [run({ id: 'main', isMain: true })],
  mood: 'working',
  steps: [],
  sky: { phase: 'day', at: 0.4, season: 'summer', ...sky },
  helpers: [{ run: run({ id: 'h1', look: 1 }), motion: '' as const }],
  now: 1000,
  ...o,
})
const RESTS = { crew: [], helpers: [], mood: 'sleeping' } as const
const sizeOf = (spec: SceneSpec): number => footOf(spec, COLS).lead.rects.length

test('wear: snow lies on top of every crab and raises none of them; rain drips from them, and nothing of it is left on a dry day', () => {
  const dry = footOf(scene({}), COLS)
  const snowy = footOf(scene({ weather: 'snow', season: 'winter' }), COLS)
  for (const [crab, bare] of [[snowy.lead, dry.lead], [snowy.helpers[0]!, dry.helpers[0]!]] as const) {
    const more = crab.rects.slice(bare.rects.length)
    expect(more.length).toBeGreaterThan(2)
    expect(more.every(([, , , h, c]) => h === 1 && c === SNOW)).toBe(true)
    expect(Math.min(...crab.rects.map(([, y]) => y))).toBe(Math.min(...bare.rects.map(([, y]) => y)))
  }
  const wet = footOf(scene({ weather: 'rain' }), COLS)
  const drops = (beat: number): number => crabFrame(wet.lead, beat).length - crabFrame(dry.lead, beat).length
  expect([...BEATS].some(beat => drops(Number(beat)) > 0)).toBe(true)
  expect(wet.lead.rects.every(([, y, , h]) => y + h <= GRID.feet)).toBe(true)
})

test('wear: by night a lantern stands beside the session`s crab, at rest too, and is left behind on a walk; on a fine day one that rests wears sunglasses', () => {
  const lit = (spec: SceneSpec) => footOf(spec, COLS).lead.rects.filter(rect => rect[5] === LAID).length
  expect([lit(scene({ phase: 'night' })) > 0, lit(scene({ phase: 'night' }, RESTS)) > 0, lit(scene({})), lit(scene({ phase: 'night', weather: 'storm' }))]).toEqual([true, true, 0, 0])
  const sleeper = footOf(scene({ phase: 'night' }, RESTS), COLS).lead
  expect(crabFrame(sleeper, 0).some(rect => rect[5] === LAID)).toBe(true)
  expect(crabFrame(sleeper, 0, true).some(rect => rect[5] === LAID)).toBe(false)
  expect(sizeOf(scene({}, RESTS))).toBeGreaterThan(sizeOf(scene({ weather: 'overcast' }, RESTS)))
  expect(sizeOf(scene({ season: 'winter' }, RESTS))).toBe(sizeOf(scene({ weather: 'overcast' }, RESTS)))
})

test('wear: a finished plan has everybody cheer, without their work and never over the room there is', () => {
  const party = cheering(footOf(scene({ phase: 'night' }), COLS))
  for (const crab of [party.lead, ...party.helpers]) {
    expect([crab.isMoving, crab.sign]).toEqual([true, 'ok'])
    expect(new Set([...BEATS].map(beat => JSON.stringify(crabFrame(crab, Number(beat))))).size).toBeGreaterThan(2)
    for (const beat of BEATS) for (const [, y] of crabFrame(crab, Number(beat))) expect((GRID.feet - y) * dotFor(crab)).toBeLessThanOrEqual(FOOT_CEIL)
  }
})

// Who crosses: a turtle the beach, a cat the park.
for (const [who, where] of [['turtle', 'tropic'], ['cat', 'istanbul']] as const)
  test(`life: a ${who} crosses the scene now and then on a dry day, from end to end, and never by night`, () => {
    const at = (t: number, sky: Partial<SceneSpec['sky']> = {}): number | undefined => {
      const spec = scene({ where, ...sky })
      const props = footOf(spec, COLS)
      const life = { cols: COLS, laid: laidOf(props), air: props.air, inks: groundSeen(spec.sky, 'dark', null), isLively: true }
      const surface = { elements: { Box: 'Box', Text: 'Text' }, state: { t, ref: { props: life, beat: 0 } }, setState: () => undefined, every: () => () => undefined }
      const tree = JSON.stringify((Life as unknown as (props: unknown, surface: unknown) => unknown)(life, surface))
      const from = tree.indexOf(`"key":"${who}-0"`)

      return from < 0 ? undefined : Number(/"left":([0-9.]+)/.exec(tree.slice(from))?.[1])
    }
    const seen = Array.from({ length: 1000 }, (_, i) => at(i * 12))
    const shown = seen.filter(x => x !== undefined)
    expect([shown.length > 60, shown.length < 400]).toEqual([true, true])
    expect([Math.min(...shown) < 12, Math.max(...shown) > COLS - 16]).toEqual([true, true])
    expect(at(seen.findIndex(x => x !== undefined) * 12 + 120, { phase: 'night' })).toBeUndefined()
  })
