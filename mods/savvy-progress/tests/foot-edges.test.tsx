// The foot scene's ends (second review, 2026-12-07): four or five helpers stay inside the scene at every width, side by
// side where they fit and closed up where they do not; the flag past the last step shows beside the crab standing on it.
import { expect } from 'claude-code/testing'

import type { AgentRun } from '../types'
import { footOf } from '../hooks/foot'
import { FOOT_CELL, crabPlaces } from '../hooks/foot-client'
import type { FootProps } from '../hooks/foot-client'
import { lifeFacts } from '../hooks/foot-land'
import type { SceneSpec } from '../hooks/strip-scene'
import { test, SECOND } from './fixtures'

const NOW = 10 * 3_600_000
const WIDTHS = [30, 45, 60, 80, 97, 122, 144]
const CLASSES = ['claude-fable-5-2', 'claude-opus-5-5', 'claude-haiku-5']
// The flag's width as foot-life.tsx draws it: its pole and five strips.
const FLAG_W = 14
const run = (o: Partial<AgentRun> & { id: string }): AgentRun =>
  ({ type: 'general-purpose', description: 'x', model: 'claude-opus-5-5', status: 'running', startedAt: NOW - 60 * SECOND, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0, steps: 1, round: 1, toolCount: 1, lastKind: 'read', ...o }) as AgentRun
const steps = (n: number, at: number) => Array.from({ length: n }, (_, i) => ({ subject: `Step ${i + 1}`, status: i < at ? 'completed' : i === at ? 'in_progress' : 'pending' }))
const scene = (helpers: number, model: string, at: number): SceneSpec => ({
  width: 900,
  crew: [run({ id: 'main', isMain: true })],
  mood: 'working',
  steps: steps(6, at),
  sky: { phase: 'day', at: 0.4, weather: 'clear' },
  helpers: Array.from({ length: helpers }, (_, i) => ({ run: run({ id: `h${i}`, look: i + 1, model }), motion: '' as const })),
  now: NOW,
})
// Each crab's span along the scene, in points, the session crab first.
const spans = (foot: FootProps, cols: number) =>
  crabPlaces(foot, cols).map((at, i) => ({ x: at.x, half: (30 * ([foot.lead, ...foot.helpers][i]?.size ?? 1)) / 2 }))

test('four or five helpers stand inside the scene at every width; side by side where they fit, never two on one spot', () => {
  for (const cols of WIDTHS) {
    for (const model of CLASSES) {
      for (const count of [4, 5]) {
        for (const at of [0, 3, 5]) {
          const foot = footOf(scene(count, model, at), cols)
          const all = spans(foot, cols)
          const wide = cols * FOOT_CELL.w
          for (const one of all) expect([cols, model, count, at, one.x - one.half >= 0, one.x + one.half <= wide]).toEqual([cols, model, count, at, true, true])
          // Where the whole crew fits side by side across the scene, no two of them overlap.
          const needed = all.reduce((sum, one) => sum + one.half * 2, 0)
          const sorted = [...all].sort((a, b) => a.x - b.x)
          if (needed * 1.1 + 4 <= wide) {
            for (let i = 1; i < sorted.length; i++) {
              const [left, right] = [sorted[i - 1], sorted[i]] as [typeof all[number], typeof all[number]]
              expect([cols, model, count, at, right.x - left.x >= left.half + right.half - 0.01]).toEqual([cols, model, count, at, true])
            }
          }
          // Even closed up, no two stand on the same spot.
          expect(new Set(all.map(one => Math.round(one.x))).size).toBe(all.length)
        }
      }
    }
  }
})

test('the flag past the last step shows beside the session crab standing on it, inside the scene, at every width', () => {
  for (const cols of WIDTHS) {
    for (const at of [5, 6]) {
      const foot = footOf(scene(0, 'claude-opus-5-5', at), cols)
      const [lead] = spans(foot, cols)
      const { flag } = lifeFacts(foot, cols)
      expect([cols, at, flag >= (lead?.x ?? 0) + (lead?.half ?? 0)]).toEqual([cols, at, true])
      expect([cols, at, flag + FLAG_W <= cols * FOOT_CELL.w]).toEqual([cols, at, true])
    }
  }
})
