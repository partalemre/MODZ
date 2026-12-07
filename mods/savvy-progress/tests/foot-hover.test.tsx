// The card under the pointer (owner, 2026-12-07: "the card opens at about 5 fps"): it is whole on the one drawing that
// opens it, the timer draws nothing more for it, and a pointer that moves along a crab or across to the next draws
// once per crab it comes onto, never per move. The hook's own tree is not drawn at all: the module writes no $.state.
import { expect } from 'claude-code/testing'

import type { AgentRun } from '../types'
import { setLang } from '../hooks/i18n'
import { footOf } from '../hooks/foot'
import { FOOT_CELL, FOOT_ROWS, crabPlaces } from '../hooks/foot-client'
import type { FootProps } from '../hooks/foot-client'
import { sceneOf } from '../hooks/foot-hook'
import type { SceneSpec } from '../hooks/strip-scene'
import { seated } from './foot-seat'
import { test, SECOND } from './fixtures'

const NOW = 10 * 3_600_000
const MINUTE = 60 * SECOND
const COLS = 89
const run = (o: Partial<AgentRun> & { id: string }): AgentRun =>
  ({ type: 'general-purpose', description: 'Kartı yeniden tasarla', model: 'claude-opus-5-5', effort: 'medium', status: 'running', startedAt: NOW - 10 * MINUTE, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 5, steps: 1, round: 1, toolCount: 1, trade: 'design', ...o }) as AgentRun
const scene: SceneSpec = {
  width: 900,
  crew: [run({ id: 'main', isMain: true, model: 'claude-fable-5-2' })],
  mood: 'working',
  steps: [{ subject: 'Bir', status: 'completed' }, { subject: 'İki', status: 'in_progress' }, { subject: 'Üç', status: 'pending' }],
  sky: { phase: 'day', at: 0.4 },
  helpers: [{ run: run({ id: 'h1', look: 1 }), motion: '' }],
  now: NOW,
  lead: { busyMs: 37 * MINUTE, cost: 4.2 },
}

// Every crab standing still, so the legs' stride draws nothing and every drawing counted is the pointer's.
const still = (foot: FootProps): FootProps => ({ ...foot, lead: { ...foot.lead, isMoving: false }, helpers: foot.helpers.map(one => ({ ...one, isMoving: false })) })
// The pointer `dx` points beside a crab's middle and `up` points over the box, in the region's rows as they stand now.
const at = (foot: FootProps, i: number, spot: { dx: number; up: number; rows: number }) => {
  const x = ((crabPlaces(foot, COLS)[i]?.x ?? 0) + spot.dx) / FOOT_CELL.w

  return { type: 'move', x: Math.floor(x), y: 0, fine: { x, y: spot.rows - spot.up / FOOT_CELL.h } }
}
const cards = (drawn: string): number => drawn.match(/"key":"card"/g)?.length ?? 0

test('hover: resting on a crab is one drawing with the card whole; moves on it and ticks draw nothing more', () => {
  setLang('tr')
  const foot = still(footOf(scene, COLS))
  const lead = seated(sceneOf(foot, foot.lead.id))
  lead.draw()
  const seatedWrites = lead.kept.writes
  lead.point(at(foot, 0, { dx: 0, up: 20, rows: FOOT_ROWS.rest }))
  expect(lead.kept.writes - seatedWrites).toBe(1)
  const opened = lead.draw()
  expect(cards(opened)).toBe(1)
  for (const dx of [-6, -3, 3, 6]) lead.point(at(foot, 0, { dx, up: 24, rows: FOOT_ROWS.tall }))
  for (let i = 0; i < 10; i++) lead.tick()
  expect(lead.kept.writes - seatedWrites).toBe(1)
  expect(lead.draw()).toBe(opened)
})

test('hover: sweeping from one crab across to the next draws once per crab, with one card at every drawing', () => {
  setLang('tr')
  const foot = still(footOf(scene, COLS))
  const lead = seated(sceneOf(foot, foot.lead.id))
  lead.draw()
  const seatedWrites = lead.kept.writes
  const [from, to] = crabPlaces(foot, COLS).map(place => place.x) as [number, number]
  const strides = 24
  let rows = FOOT_ROWS.rest
  for (let k = 0; k <= strides; k++) {
    const dx = ((to - from) * k) / strides
    lead.point(at(foot, 0, { dx, up: 30, rows }))
    lead.tick()
    const drawn = lead.draw()
    rows = JSON.parse(drawn).props.height
    expect(cards(drawn)).toBeLessThanOrEqual(1)
  }
  // Onto the session crab, then onto its helper: two drawings, however many moves.
  expect(lead.kept.writes - seatedWrites).toBe(2)
  expect(lead.draw()).toContain('Opus 5.5')
})
