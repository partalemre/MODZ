// A crab is seen at its work (foot-work.ts), moves by a round of beats (foot-gait.ts) and walks when its place changes
// (foot-walk.ts): each piece of work stays in the room the scene leaves it, and every walk ends at the crab's place.
import { expect } from 'claude-code/testing'

import type { AgentRun, WorkKind } from '../types'
import { footOf } from '../hooks/foot'
import { BEATS, bodyOf, crabFrame } from '../hooks/foot-gait'
import { GRID, WORK_REACH, crabGround, dotFor } from '../hooks/foot-lay'
import { laidOf, sceneOf } from '../hooks/foot-hook'
import { noPlaces, onTheWay, walkedTo } from '../hooks/foot-walk'
import type { SceneSpec } from '../hooks/strip-scene'
import { test } from './fixtures'
import { seated } from './foot-seat'

const KINDS: readonly WorkKind[] = ['read', 'search', 'edit', 'run', 'test', 'save', 'web', 'message', 'agent', 'wait', 'other']
const COLS = 122
const run = (o: Partial<AgentRun> & { id: string }): AgentRun =>
  ({ type: 'general-purpose', description: 'Draw', model: 'claude-opus-5-6', status: 'running', startedAt: 1, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0, steps: 1, round: 1, toolCount: 1, ...o }) as AgentRun
const scene = (kind: WorkKind, helpers: number, at = 3): SceneSpec => ({
  width: 900,
  crew: [run({ id: 'main', isMain: true, lastKind: kind })],
  mood: 'working',
  steps: Array.from({ length: 7 }, (_, i) => ({ subject: `Step ${i}`, status: i < at ? 'completed' : i === at ? 'in_progress' : 'pending' })),
  sky: { phase: 'day', at: 0.4, season: 'summer' },
  helpers: Array.from({ length: helpers }, (_, i) => ({ run: run({ id: `h${i}`, look: i + 1, lastKind: kind }), motion: '' as const })),
  now: 1000,
})
const workOf = (crab: { rects: readonly (readonly [number, number, number, number, string, string])[] }) => crab.rects.filter(rect => rect[5].startsWith('@') && !rect[5].endsWith('^'))

test('work: every kind of work is seen beside the crab, another picture at each half of its round, inside the room it has', () => {
  for (const kind of KINDS) {
    const { lead } = footOf(scene(kind, 0), COLS)
    const work = workOf(lead)
    expect([kind, work.length > 4]).toEqual([kind, true])
    for (const [x, y, w, h] of work) expect([kind, x >= -WORK_REACH - 1, x + w <= GRID.w + WORK_REACH + 1, y >= 8, y + h <= GRID.feet]).toEqual([kind, true, true, true, true])
    const pictures = new Set([...BEATS].map(beat => JSON.stringify(crabFrame(lead, Number(beat)))))
    expect([kind, pictures.size > 2]).toEqual([kind, true])
    // A round comes back to where it began, and nothing ever rises over the crab's own top.
    expect(crabFrame(lead, 8)).toEqual(crabFrame(lead, 0))
    const top = Math.min(...lead.rects.map(([, y]) => y))
    for (const beat of BEATS) expect(Math.min(...crabFrame(lead, Number(beat)).map(([, y]) => y))).toBeGreaterThanOrEqual(top)
  }
})

test('work: at the plan`s end it stands on the side away from the flag, and in a full scene only the session`s crab has it', () => {
  expect(footOf(scene('edit', 0, 0), COLS).lead.side).toBe(1)
  expect(footOf(scene('edit', 0, 6), COLS).lead.side).toBe(-1)
  const full = footOf(scene('edit', 5), COLS)
  expect([workOf(full.lead).length > 0, full.helpers.every(crab => workOf(crab).length === 0)]).toEqual([true, true])
  const resting = footOf({ ...scene('edit', 0), crew: [], mood: 'sleeping' }, COLS).lead
  expect(crabFrame(resting, 3)).toEqual(bodyOf(resting.rects))
  expect(workOf(resting)).toEqual([])
})

test('walk: a crab whose place changes sets out from the old one and ends at the new, and a wider scene is laid out at once', () => {
  const places = noPlaces()
  const drawn = (at: number, now: number, cols = COLS) => {
    const props = footOf(scene('edit', 1, at), cols)

    return { props: onTheWay(props, laidOf(props), places, now), x: crabGround(laidOf(props), cols)[0]?.x ?? 0 }
  }
  const first = drawn(2, 0)
  expect(first.props.lead.walk).toBeUndefined()
  const set = drawn(3, 1000)
  expect(Math.round(set.x + walkedTo(set.props.lead.walk))).toBe(Math.round(first.x))
  const half = drawn(3, 1600)
  expect([half.props.lead.walk?.id, half.x + walkedTo(half.props.lead.walk) > first.x, walkedTo(half.props.lead.walk) < 0]).toEqual([set.props.lead.walk?.id, true, true])
  // The plan goes on once more while it is on its way: it turns where it is.
  const again = drawn(4, 1600)
  expect(Math.round(again.x + walkedTo(again.props.lead.walk))).toBe(Math.round(half.x + walkedTo(half.props.lead.walk)))
  expect(drawn(4, 9000).props.lead.walk).toBeUndefined()
  expect(drawn(4, 9100, COLS - 20).props.lead.walk).toBeUndefined()
  expect(dotFor(set.props.lead)).toBeGreaterThan(1)
})

test('walk: its Client takes the crab there by its own clock, shadow and sign with it, and then only steps it', () => {
  const places = noPlaces()
  const told = (at: number, now: number) => {
    const props = footOf(scene('edit', 0, at), COLS)

    return sceneOf(onTheWay(props, laidOf(props), places, now), 'lead')
  }
  const here = told(2, 0)
  const there = told(3, 1000)
  const seat = seated(here)
  // The crab's first box, in cells from the scene's left.
  const leftOf = (tree: string): number => Number(/"left":([0-9.]+)/.exec(tree.slice(tree.indexOf('"key":"lead-0"')))?.[1])
  const from = leftOf(seat.draw())
  const way = [leftOf(seat.draw(there))]
  expect(seat.draw(there)).toContain('cast-lead')
  for (let frame = 0; frame < 120; frame += 1) {
    seat.clock.now += 33
    seat.tick()
    way.push(leftOf(seat.draw(there)))
  }
  expect(Math.abs((way[0] ?? 0) - from)).toBeLessThan(1)
  // A lean toward its work is a pixel or so; the way itself never turns back.
  for (const [i, x] of way.entries()) if (i > 0) expect(x).toBeGreaterThan((way[i - 1] ?? 0) - 1)
  expect((way.at(-1) ?? 0) - from).toBeGreaterThan(10)
  expect(seat.draw(there)).not.toContain('cast-lead')
  // Once there it is drawn no oftener than it steps, and not at all while a beat changes nothing.
  const { writes } = seat.kept
  for (let frame = 0; frame < 72; frame += 1) seat.tick()
  expect(seat.kept.writes - writes).toBeLessThanOrEqual(8)
})
