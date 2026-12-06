import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { addRun } from '../hooks/agents'
import { prunedCss } from '../hooks/css-prune'
import { agentCard } from '../hooks/row-crab'
import { withStates } from '../hooks/crew-state'
import { movingOf } from '../hooks/transcript'
import type { AgentRun, CrewSpot } from '../types'

// What a helper's card costs the desktop: a moving card is a frame (a document of its own), a still one an image.

const run = (patch: Partial<AgentRun> = {}): AgentRun => ({ ...addRun([], { id: 'a1', agentId: 'a1', type: 'general-purpose', description: 'Work', model: 'm', at: 0 })[0]!, heardAt: 1000, ...patch })
const keyframes = (source: string): number => (source.match(/@keyframes/g) ?? []).length

test('an ended, stopped or quiet helper`s card is a still image: no frame, no loop', () => {
  for (const ended of [run({ status: 'done', endedAt: 5 }), run({ status: 'failed', endReason: 'aborted', endedAt: 5 })]) {
    const card = agentCard(ended, { at: 2000 })
    expect(card.isMoving).toBe(false)
    expect(card.crab.source).not.toContain('infinite')
  }
  const later = 1000 + 13 * 3_600_000
  const quiet = agentCard(withStates([run({ lastKind: 'edit' })], later)[0]!, { at: later })
  expect(quiet.isMoving).toBe(false)
  expect(quiet.crab.source).not.toContain('infinite')
})

test('a working helper`s card is a frame with the motion of its own kind of work only', () => {
  const card = agentCard(run({ lastKind: 'edit' }), { at: 2000 })
  expect(card.isMoving).toBe(true)
  // Its walk, its costume's prop, its thought's picture, its arrival and hover: 10 sets, where every card carried 46.
  expect(keyframes(card.crab.source)).toBeLessThanOrEqual(10)
  expect(card.crab.source).toContain('mv-edit')
  expect(card.crab.source).not.toContain('.mv-search')
  // One of too many at work at once stands still, and so is an image.
  expect(agentCard(run({ lastKind: 'edit' }), { at: 2000, isStill: true }).isMoving).toBe(false)
})

test('with six at work only the four newest move', () => {
  const index: CrewSpot[] = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'].map(id => ({ id, status: 'running', kind: 'working' }))
  const resting: CrewSpot[] = [{ id: 'a7', status: 'done', kind: 'done' }, { id: 'a8', status: 'running', kind: 'silent' }, { id: 'a9', status: 'done', kind: 'waiting' }]
  // A silent or waiting helper is no worker: four newcomers of those leave the working ones moving.
  expect([...movingOf([...index, ...resting])]).toEqual(['a3', 'a4', 'a5', 'a6'])
})

test('the style cutter keeps a rule the markup uses, its keyframes, and at-rules with anything kept', () => {
  const css = '.a{animation:x 1s infinite}@keyframes x{to{opacity:0}}.b{animation:y 1s}@keyframes y{to{opacity:1}}:is(.a,.z) .c{fill:red}@media (prefers-reduced-motion: reduce){.a{animation:none}.b{animation:none}}'
  const kept = prunedCss(css, '<g class="a"><g class="c"/></g>')
  expect(kept).toContain('.a{animation:x 1s infinite}')
  expect(kept).toContain('@keyframes x')
  expect(kept).not.toContain('@keyframes y')
  expect(kept).toContain(':is(.a,.z) .c')
  expect(kept).toContain('@media (prefers-reduced-motion: reduce){.a{animation:none}}')
})
