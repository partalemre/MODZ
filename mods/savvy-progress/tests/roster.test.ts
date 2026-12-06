import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { lookAt, nextLook } from '../hooks/identity'
import { ROSTER_LAG_MS, WAKE_GRACE_MS, reconcile } from '../hooks/roster'
import { heard, wake } from '../hooks/agents'
import { HELD_MAX_MS, MISS_POLLS, stateOf } from '../hooks/crew-state'
import type { AgentRun } from '../types'

const info = (id: string, status: string, description = 'Work') => ({ id, type: 'general-purpose', description, status }) as any

const run = (id: string, patch: Partial<AgentRun> = {}): AgentRun => ({
  id, agentId: id, type: 'general-purpose', description: 'Work', model: 'm', status: 'running', startedAt: 1,
  contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0, steps: 0, round: 1, toolCount: 0, ...patch,
})

// Far enough past every run's own events that the roster's word is believed.
const LATER = 1 + ROSTER_LAG_MS + 1000

test('an agent only the engine knows is added as running, an ended unknown one is not', () => {
  const next = reconcile([], [info('a1', 'running'), info('a2', 'completed')], 5)
  expect(next.map(a => a.id)).toEqual(['a1'])
  expect(next[0]).toMatchObject({ status: 'running', startedAt: 5, look: 0 })
})

test('a run whose end event never came is closed by the roster, at its last word, not now', () => {
  const next = reconcile([run('a1', { heardAt: 50 })], [info('a1', 'killed')], LATER)
  expect(next[0]).toMatchObject({ status: 'failed', endReason: 'aborted', endedAt: 50 })
})

test('nothing moved returns the same list; a run without an agent id adopts the roster id', () => {
  // The first fold marks the run as listed and keeps the engine's word; from then on the same word moves nothing.
  const list = reconcile([run('a1')], [info('a1', 'running')], LATER)
  expect(list[0]).toMatchObject({ isListed: true, engine: { status: 'running', since: LATER } })
  expect(reconcile(list, [info('a1', 'running')], LATER + 1000)).toBe(list)
  const waiting = [run('toolu_1', { agentId: undefined })]
  expect(reconcile(waiting, [info('a7', 'running')], 2)[0]).toMatchObject({ id: 'toolu_1', agentId: 'a7' })
})

test('a word read right after the run`s own event is not believed: the event may be newer than the list', () => {
  const answered = [run('a1', { status: 'done', endedAt: 5000, answeredAt: 5000 })]
  expect(reconcile(answered, [info('a1', 'running')], 5000 + ROSTER_LAG_MS - 1)).toBe(answered)
  const later = reconcile(answered, [info('a1', 'waiting')], 5000 + ROSTER_LAG_MS)
  expect(later[0]?.engine).toEqual({ status: 'waiting', since: 5000 + ROSTER_LAG_MS })
})

test('looks are handed out in order and 32 of them are all different', () => {
  expect(nextLook([run('a', { look: 3 }), run('b')])).toBe(4)
  const seen = new Set(Array.from({ length: 32 }, (_, i) => JSON.stringify(lookAt(i))))
  expect(seen.size).toBe(32)
})

test('an answer is never undone by the roster: a stop stays a stop, an answer stays answered', () => {
  const done = [run('a1', { status: 'done', endedAt: 4, answeredAt: 4 })]
  const held = reconcile(done, [info('a1', 'waiting')], LATER)
  expect(held[0]?.status).toBe('done')
  expect(stateOf(held[0]!, LATER, held)).toMatchObject({ kind: 'waiting', waitsOn: 'own' })
  const stopped = [run('a2', { status: 'failed', endReason: 'aborted', endedAt: 4 })]
  expect(reconcile(stopped, [info('a2', 'waiting')], LATER)[0]).toMatchObject({ status: 'failed', endReason: 'aborted' })
})

test('missing once or twice is no end; MISS_POLLS beats in a row is, and an unanswered one ended with no end seen', () => {
  let list = reconcile([run('a1', { heardAt: 10 })], [info('a1', 'running')], LATER)
  for (let beat = 1; beat < MISS_POLLS; beat++) {
    list = reconcile(list, [], LATER + beat * 1000)
    expect(list[0]?.status).toBe('running')
  }
  // Back on the list: the count starts over.
  list = reconcile(list, [info('a1', 'running')], LATER + 5000)
  expect(list[0]?.misses).toBe(0)
  for (let beat = 1; beat <= MISS_POLLS; beat++) list = reconcile(list, [], LATER + 5000 + beat * 1000)
  expect(list[0]).toMatchObject({ status: 'ended', endedAt: 10, misses: MISS_POLLS })
  // No more writes once counted out.
  expect(reconcile(list, [], LATER + 60_000)).toBe(list)
})

test('a run the engine never listed is left to its events while at work, and ends like a listed one once silent', () => {
  // At work: heard a moment ago, or one long call still open; or silent for less than HELD_MAX_MS. Its absence from the
  // list ends nothing.
  const heard = [run('w1', { heardAt: LATER - 1000 })]
  expect(reconcile(heard, [], LATER)).toBe(heard)
  const quiet = [run('w3', { heardAt: 10 })]
  expect(reconcile(quiet, [], 10 + HELD_MAX_MS - 1)).toBe(quiet)
  const building = [run('w2', { heardAt: 10, history: [{ id: 't1', tool: 'Bash', target: 'make', at: 10 }] as any })]
  expect(reconcile(building, [], LATER + 3_600_000)).toBe(building)
  // Kept running by an older build, heard 15 hours ago, never listed: silent, then ended at its last word after the
  // same MISS_POLLS beats a listed one gets, never silent for good (and never a beat a second for good).
  const old = 10
  let list = [run('m2', { heardAt: old })]
  const at = old + 15 * 3_600_000
  for (let beat = 1; beat < MISS_POLLS; beat++) {
    list = reconcile(list, [], at + beat * 1000)
    expect(stateOf(list[0]!, at + beat * 1000).kind).toBe('silent')
  }
  list = reconcile(list, [], at + MISS_POLLS * 1000)
  expect(list[0]).toMatchObject({ status: 'ended', endedAt: old })
  expect(stateOf(list[0]!, at + MISS_POLLS * 1000).kind).toBe('ended')
  expect(reconcile(list, [], at + 60_000)).toBe(list)
  // Its next request reopens it, under its name, one round on.
  expect(wake(list[0]!, at + 70_000)).toMatchObject({ status: 'running', round: 2, misses: 0 })
  expect(stateOf(wake(list[0]!, at + 70_000), at + 71_000).kind).toBe('working')
})

test('an unknown engine word is never an end', () => {
  const list = reconcile([run('a1', { heardAt: 10 })], [info('a1', 'paused-for-reasons')], LATER)
  expect(list[0]?.status).toBe('running')
  expect(stateOf(list[0]!, LATER, list).kind).toBe('working')
})

test('a helper a message woke is not ended by the list`s old "completed" while its request is out or just after the wake', () => {
  const answered = run('a1', { status: 'done', heardAt: 60_000, answeredAt: 60_000, endedAt: 60_000, answer: 'x', isListed: true })
  const woke = 120_000
  const out = { ...heard(wake(answered, woke), woke), stepAt: woke }
  // 3 s on, the list still says completed: the request is out, it works.
  const read = reconcile([out], [info('a1', 'completed')], woke + 3000)
  expect(read[0]).toMatchObject({ status: 'running', round: 2 })
  expect(stateOf(read[0]!, woke + 3000).kind).toBe('working')
  // Its reply came (no request out), still inside the grace after the wake: the old word is not believed yet.
  const replied = { ...out, stepAt: undefined, heardAt: woke + 5000 }
  expect(reconcile([replied], [info('a1', 'completed')], woke + 8000)[0]?.status).toBe('running')
  // Past the grace, nothing in flight: the engine's end is believed.
  expect(reconcile([replied], [info('a1', 'completed')], woke + WAKE_GRACE_MS + 1)[0]?.status).toBe('done')
  // A request gone stale (no word for HELD_MAX_MS) no longer holds the end back.
  expect(reconcile([out], [info('a1', 'completed')], woke + HELD_MAX_MS + 1)[0]?.status).toBe('done')
})
