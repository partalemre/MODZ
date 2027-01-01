// The scene over the message box on every system (2026-12-23: on a Windows laptop it stood a hundred points out of the
// box's left side, laid out for the box of a Mac): its room on each, and a card that
// fits the rows there are.
import { expect, test } from 'claude-code/testing'

import type { AgentRun } from '../types'
import { fitSpot, pressOnCard } from '../hooks/foot-card'
import { bodyOf } from '../hooks/foot-gait'
import { footOf } from '../hooks/foot'
import { FOOT_ROWS } from '../hooks/foot-client'
import type { FootLine } from '../hooks/foot-client'
import { sceneOf } from '../hooks/foot-hook'
import type { Spot } from '../hooks/foot-lay'
import { runRects } from '../hooks/foot-outside'
import { footRoom } from '../hooks/foot-room'
import { OUTSIDE_SIZE } from '../hooks/outside-figure'
import type { LiveRun } from '../hooks/outside-live'
import type { SceneSpec } from '../hooks/strip-scene'
import { seated } from './foot-seat'

const pane = (floatColumns: number, floatRows = 14) => ({ floatColumns, floatRows })

test('room: the scene is as wide as the message box on every system, in whole columns', () => {
  for (const [platform, widest] of [['macos', 122], ['windows', 107], ['linux', 107], [undefined, 107]] as const) expect([platform, footRoom(pane(200), platform).cols]).toEqual([platform, widest])
  // macOS: 8 columns clear of the box. Windows: 64 pt of 7.15 pt cells (a 728 pt pane's box is 664 pt, 2026-12-24).
  expect([97, 40, 20, 0].map(columns => footRoom(pane(columns), 'macos').cols)).toEqual([89, 32, 30, 30])
  expect(footRoom(pane(101), 'windows').cols).toBe(92)
  for (let columns = 40; columns < 200; columns++) {
    const { cols, right } = footRoom(pane(columns), 'windows')
    const box = Math.min(768, columns * 7.15 - 64)
    expect([columns, cols * 7.15 <= Math.max(box, 30 * 7.15) + 1e-6, cols * 7.15 > box - 7.15, right >= 1.3 && right < 1.8]).toEqual([columns, true, true, true])
  }
})

const run = (id: string): AgentRun =>
  ({ id, type: 'general-purpose', description: 'x', model: 'claude-haiku-5', status: 'running', startedAt: 0, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0, steps: 1, round: 1, toolCount: 1, lastKind: 'read' }) as AgentRun
const live = (o: Partial<LiveRun> = {}): LiveRun => ({ worker: 'dimi', id: 'job', startedBy: 'claude', task: 'x', now: '', folder: '', path: '', startedAt: 0, updatedAt: 0, state: 'working', ...o }) as LiveRun
const scene = (enrich: Record<string, LiveRun> = {}): SceneSpec => ({
  width: 900, crew: [], mood: 'working', steps: [], sky: { phase: 'day', at: 0.4 }, helpers: [{ run: run('h1'), motion: '' }], now: 60_000, lead: { busyMs: 0, cost: 0 }, outside: { figures: [], enrich, more: 0, hasLog: true },
})

const LINES: FootLine[] = [{ text: 'Name', isBold: true }, ...Array.from({ length: 12 }, (_, i) => ({ text: `line ${i}` })), { text: 'log', action: 'log' }, { text: 'open', action: 'open' }]
const spot: Spot = { key: 'c:lead', x: 200, lift: 1, tall: 52, half: 30, over: 59, lines: LINES }

test('card: cut in its middle to the rows there are, the name and the presses kept, a mark where lines are missing', () => {
  const kept = (rows: number) => fitSpot(spot, { cols: 89, rows })?.lines.map(line => line.text)
  // 14 rows, 59 pt of them the crabs' and two the frame's: eight lines.
  expect(kept(14)).toEqual(['Name', 'line 0', 'line 1', 'line 2', 'line 3', '…', 'log', 'open'])
  expect(kept(9)).toEqual(['Name', '…', 'open'])
  expect(kept(8)).toEqual(['Name', '…'])
  expect(kept(7)).toEqual(['Name'])
  expect(kept(6)).toBeUndefined()
  expect(fitSpot(spot, { cols: 89, rows: 24 })).toBe(spot)
})

test('card: whatever rows the surface has, the region asks for no more, and the card`s top stands inside it', () => {
  const foot = footOf(scene(), 89)
  for (const maxRows of [0, 4, 6, 7, 9, 11, 14, 17, 40]) {
    const one = seated({ ...sceneOf({ ...foot, helpers: foot.helpers.map(helper => ({ ...helper, lines: LINES })) }, 'lead'), maxRows })
    one.draw()
    one.surface.state = { ...one.surface.state, hover: 'c:h1', pinned: 'c:h1' }
    const drawn = one.draw()
    const height = JSON.parse(drawn).props.height as number
    if (maxRows > 0) expect(height).toBeLessThanOrEqual(maxRows)
    expect(height).toBeGreaterThanOrEqual(FOOT_ROWS.rest)
    if (!drawn.includes('"key":"card"')) {
      expect(maxRows > 0 && maxRows < 7).toBe(true)
      continue
    }
    const card = drawn.slice(drawn.indexOf('"key":"card"'))
    const rows = [...card.matchAll(/"maxLines":(\d+)/g)].reduce((sum, found) => sum + Number(found[1]), 0)
    expect([maxRows, Number(/"bottom":([\d.]+)/.exec(card)?.[1]) + rows + 2 <= height]).toEqual([maxRows, true])
    expect(card).toContain('"Name"')
  }
})

test('card: a press on a card that was cut lands on the line drawn there', () => {
  const room = { cols: 89, rows: 14 }
  // The last line is the row over the frame's foot: 59 pt and a row up.
  expect(pressOnCard(fitSpot(spot, room) as Spot, room, 200 / 8.4, 14 - 59 / 17 - 1.5)).toBe('open')
})

test('courier: one that stands for an outside worker`s run is drawn as that worker, any other helper as before', () => {
  const [plain] = footOf(scene(), 89).helpers
  const [courier] = footOf(scene({ h1: live() }), 89).helpers
  expect(plain?.size).toBeLessThan(OUTSIDE_SIZE)
  expect(courier?.size).toBe(OUTSIDE_SIZE)
  const inks = (rects: readonly (readonly unknown[])[] | undefined) => new Set(rects?.map(rect => rect[4]))
  expect([...inks(bodyOf(courier?.rects ?? []))].every(c => inks(runRects(live())).has(c))).toBe(true)
  expect(inks(courier?.rects)).not.toEqual(inks(plain?.rects))
  expect(courier).toMatchObject({ id: 'h1', isMoving: true })
})
