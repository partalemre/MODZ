// Many helpers at work: each writes what it is at several times a second. The scene keeps its own pace through it, and
// still draws the moment something counts as news. A system to a test file, as in foot-fall.ts.
import { expect } from 'claude-code/testing'

import { addRun } from '../hooks/agents'
import type { AgentRun } from '../types'
import { sceneOn } from './foot-fall'

const HELPERS = 6
const ROUND = 250

const START = 1_000_000

// The helpers after `n` of their steps: the same helpers, each with more behind it.
const crowdAt = (n: number): AgentRun[] =>
  Array.from({ length: HELPERS }, (_, i) => i)
    .reduce<AgentRun[]>((list, i) => addRun(list, { id: `h${i}`, agentId: `h${i}`, type: 'general-purpose', description: `Helper ${i}`, model: 'm', at: START }), [])
    .map((run, i) => ({ ...run, heardAt: START, steps: n, tokens: n * 1000 * (i + 1), costUsd: n * 0.1 }))

/** Has the crowd work for half a minute and tells how often the scene was drawn. */
export async function crowdDrawn(platform: string): Promise<number> {
  const scene = sceneOn(platform, START)
  await scene.alive()
  await scene.write('savvy-progress', 'crab', { mood: 'working', since: scene.clock.now })
  await scene.write('savvy-progress', 'agents', crowdAt(0))
  await scene.drawn()
  let draws = 0
  for (let n = 1; n <= (30 * 1000) / ROUND; n += 1) {
    await scene.write('savvy-progress', 'agents', crowdAt(n))
    draws += await scene.pass(ROUND)
  }
  // A question for the person does not wait for the next reading.
  await scene.pass(100)
  await scene.write('savvy-progress', 'asking', true)
  expect(await scene.pass(0)).toBe(1)

  return draws
}
