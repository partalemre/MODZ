import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { addRun, endRun, wake } from '../hooks/agents'
import { FINAL, HELD_MAX_MS, QUIET_MS, UNLISTED_STALE_MS, crewStateOf, stateOf, withStates } from '../hooks/crew-state'
import { byNotice } from '../hooks/wakes'
import { evicted, tallied } from '../hooks/crew-view'
import { crewCountOf } from '../hooks/pane-data'
import { MAX_RUNS } from '../hooks/state'
import { lookOf } from '../hooks/identity'
import type { AgentRun, CrewTally, ToolEvent } from '../types'
import { closeAll, isExplained, movedRuns, replay } from './replay'
import type { EngineModel, ReplayKind, ReplayRow, World } from './replay'

// The one state every surface says (crew-state.ts), case by case, then over random event sequences.

const MINUTE = 60_000
const run = (id: string, patch: Partial<AgentRun> = {}): AgentRun => ({
  ...addRun([], { id, agentId: id, type: 'general-purpose', description: id, model: 'm', at: 0 })[0]!,
  heardAt: 0,
  ...patch,
})
const call = (tool: string, at: number): ToolEvent => ({ tool, target: '', at })

test('an open call is work however long it runs; so is a request in flight', () => {
  expect(stateOf(run('a', { history: [call('Bash', 0)] }), 40 * MINUTE)).toEqual({ kind: 'working', since: 0, tool: 'Bash' })
  expect(stateOf(run('a', { stepAt: MINUTE }), 90 * MINUTE)).toEqual({ kind: 'working', since: MINUTE })
})

test('no call, no request, no word: working for QUIET_MS, then silent, never done', () => {
  expect(stateOf(run('a'), QUIET_MS - 1).kind).toBe('working')
  expect(stateOf(run('a'), QUIET_MS)).toEqual({ kind: 'silent', since: 0 })
  expect(stateOf(run('a'), 48 * 60 * MINUTE).kind).toBe('silent')
})

test('a parent whose only open call waits on its own sub-agent waits on it, by name; with no known child it works', () => {
  const parent = run('p', { history: [call('Agent', 0)] })
  const child = run('c', { parentId: 'p', look: 5 })
  expect(stateOf(parent, 30 * MINUTE, [parent, child])).toEqual({ kind: 'waiting', since: 0, waitsOn: 'child', child: lookOf(child).name })
  expect(stateOf(parent, 30 * MINUTE, [parent]).kind).toBe('working')
  // The child's answer is an event: the parent is back at work at once.
  expect(stateOf(parent, 30 * MINUTE, [parent, endRun(child, { reason: 'answer', at: MINUTE })]).kind).toBe('working')
})

test('answered: done, unless the engine still holds it (its own work) or a sub-agent of its runs', () => {
  const answered = endRun(run('a'), { reason: 'answer', at: MINUTE })
  expect(stateOf(answered, 2 * MINUTE).kind).toBe('done')
  const held = { ...answered, engine: { status: 'waiting', since: MINUTE + 3000 } }
  expect(stateOf(held, 2 * MINUTE)).toEqual({ kind: 'waiting', since: MINUTE, waitsOn: 'own' })
  // An engine word older than the answer says nothing of after it.
  expect(stateOf({ ...answered, engine: { status: 'waiting', since: MINUTE - 1 } }, 2 * MINUTE).kind).toBe('done')
  expect(stateOf({ ...held, misses: 3 }, 2 * MINUTE).kind).toBe('done')
  const child = run('c', { parentId: 'a' })
  expect(stateOf(answered, 2 * MINUTE, [answered, child])).toMatchObject({ kind: 'waiting', waitsOn: 'child' })
})

test('a hold after the answer is bounded: nothing of its own heard for HELD_MAX_MS is done; a word of its own reopens the wait', () => {
  const answered = { ...endRun(run('a'), { reason: 'answer', at: MINUTE }), engine: { status: 'waiting', since: MINUTE + 3000 } }
  expect(stateOf(answered, MINUTE + HELD_MAX_MS - 1).kind).toBe('waiting')
  // 15 hours held with nothing heard (Nori's case): done, never waiting for good.
  expect(stateOf(answered, 15 * 60 * MINUTE)).toMatchObject({ kind: 'done' })
  // Heard again (a call of its own background work): it waits again, from its answer.
  const heard = { ...answered, heardAt: 15 * 60 * MINUTE }
  expect(stateOf(heard, 15 * 60 * MINUTE + MINUTE)).toEqual({ kind: 'waiting', since: MINUTE, waitsOn: 'own' })
  // A sub-agent still running keeps it waiting however long: that wait has its own state.
  const child = run('c', { parentId: 'a', history: [call('Bash', 0)] })
  expect(stateOf(answered, 15 * 60 * MINUTE, [answered, child])).toMatchObject({ kind: 'waiting', waitsOn: 'child' })
})

test('a request or call whose close never came is not work for good: bounded by the list`s word, or by UNLISTED_STALE_MS', () => {
  const lost = run('a', { stepAt: 0 })
  const open = run('b', { history: [call('Bash', 0)] })
  expect(stateOf(lost, UNLISTED_STALE_MS - 1).kind).toBe('working')
  expect(stateOf(open, UNLISTED_STALE_MS - 1).kind).toBe('working')
  // Listed as idle: lost after HELD_MAX_MS with no word of its own.
  const idleSoon = { isListed: true, engine: { status: 'idle', since: MINUTE } }
  expect(stateOf({ ...open, ...idleSoon }, HELD_MAX_MS - 1).kind).toBe('working')
  expect(stateOf({ ...open, ...idleSoon }, HELD_MAX_MS)).toMatchObject({ kind: 'waiting', waitsOn: 'message' })
  // Never listed, 3 hours on: silent (the roster then ends it), never at work for good.
  expect(stateOf(lost, 180 * MINUTE).kind).toBe('silent')
  expect(stateOf(open, 180 * MINUTE).kind).toBe('silent')
  // Listed as idle after it: it waits for a message; listed as running: the engine vouches for the work.
  const idle = { isListed: true, engine: { status: 'idle', since: 180 * MINUTE } }
  expect(stateOf({ ...lost, ...idle }, 180 * MINUTE)).toMatchObject({ kind: 'waiting', waitsOn: 'message' })
  expect(stateOf({ ...open, ...idle }, 180 * MINUTE)).toMatchObject({ kind: 'waiting', waitsOn: 'message' })
  expect(stateOf({ ...open, isListed: true, engine: { status: 'running', since: 180 * MINUTE } }, 180 * MINUTE).kind).toBe('working')
  // A late "completed" notice is believed of a request gone stale, not of a fresh one.
  expect(byNotice(lost, { status: 'completed', taskId: 'a' }, 180 * MINUTE).status).toBe('done')
  expect(byNotice(lost, { status: 'completed', taskId: 'a' }, MINUTE).status).toBe('running')
})

test('an unknown engine word, `idle` or `pending`, never ends a run', () => {
  for (const status of ['idle', 'pending', 'snoozing']) {
    const answered = { ...endRun(run('a'), { reason: 'answer', at: MINUTE }), engine: { status, since: 2 * MINUTE } }
    expect(stateOf(answered, 3 * MINUTE).kind).toBe('waiting')
  }
  expect(stateOf(run('a', { engine: { status: 'idle', since: MINUTE } }), 3 * MINUTE)).toMatchObject({ kind: 'waiting', waitsOn: 'message' })
})

test('ends come only from definite signals: a stop, an error, the engine dropping it with no end seen', () => {
  expect(stateOf(endRun(run('a'), { reason: 'aborted', at: MINUTE }), 2 * MINUTE).kind).toBe('stopped')
  expect(stateOf(endRun(run('a'), { reason: 'error', at: MINUTE }), 2 * MINUTE).kind).toBe('failed')
  expect(stateOf(run('a', { status: 'ended', endedAt: MINUTE }), 2 * MINUTE).kind).toBe('ended')
})

test('woken (a message, its own request) it works at once, under its name, one round on; a late reply keeps a stop', () => {
  const answered = endRun(run('a', { look: 2 }), { reason: 'answer', at: MINUTE })
  const woken = wake(answered, 2 * MINUTE)
  expect(woken).toMatchObject({ status: 'running', round: 2, look: 2, wokeAt: 2 * MINUTE })
  expect(stateOf(woken, 2 * MINUTE).kind).toBe('working')
  const stopped = endRun(run('a', { stepAt: MINUTE }), { reason: 'aborted', at: 2 * MINUTE })
  expect(endRun(stopped, { reason: 'answer', at: 3 * MINUTE })).toBe(stopped)
  expect(stateOf(wake(stopped, 4 * MINUTE), 4 * MINUTE).kind).toBe('working')
})

test('the state a surface reads is the stored one, never one worked out with a clock of its own', () => {
  const list = withStates([run('a')], QUIET_MS + 1)
  expect(crewStateOf(list[0]!).kind).toBe('silent')
  expect(withStates(list, QUIET_MS + 5000)).toBe(list)
  // A run stored before states were is read as of its own last word: at work, not silent.
  expect(crewStateOf(run('a')).kind).toBe('working')
})

// A small seeded generator, so a failure names the seed that made it.
function random(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

const KINDS: ReplayKind[] = ['open', 'close', 'ask', 'reply', 'answer', 'send', 'stop', 'heard']
const TOOLS = ['Bash', 'Read', 'Agent']

function sequence(seed: number): ReplayRow[] {
  const next = random(seed)
  const pick = <T>(list: readonly T[]): T => list[Math.floor(next() * list.length)]!
  const ids = ['h1', 'h2', 'h3']
  const rows: ReplayRow[] = ids.map((id, i) => [i * 1000, 'spawn', id, i === 2 ? { parentId: 'h1' } : {}])
  let at = 5000
  for (let n = 0; n < 40; n++) {
    // Gaps from a second to five minutes: many cross the silent threshold, many do not.
    at += Math.floor(next() * 5 * MINUTE) + 1000
    const kind = pick(KINDS)
    const extra = kind === 'open' || kind === 'close' ? { call: `c${Math.floor(next() * 3)}`, tool: pick(TOOLS) } : {}
    rows.push([at, kind, pick(ids), extra])
  }
  return rows
}

type Timeline = string[]

// Every poll's states, and the transitions no event explains: none but working → silent may happen between events.
// A write hands over a new list only when a run moved, so the same list as at the last poll holds the same states.
function timeline(rows: ReplayRow[], model: EngineModel): { line: Timeline; unexplained: number } {
  const seen = new Map<string, string>()
  const facts = new Map<string, string>()
  const line: Timeline = []
  let unexplained = 0
  let list: World['list'] | undefined
  let states = ''
  const onPoll = (world: World, poll: { at: number; isEvent: boolean; row?: ReplayRow }): void => {
    if (world.list !== list) {
      list = world.list
      states = list.map(a => a.crew?.kind).join(',')
      const moved = movedRuns(world, facts)
      for (const a of list) {
        const kind = a.crew?.kind ?? ''
        const was = seen.get(a.id)
        if (was !== undefined && was !== kind && !isExplained(world, a, { poll, moved }) && !(was === 'working' && kind === 'silent')) unexplained++
        seen.set(a.id, kind)
      }
    }
    line.push(`${poll.at}:${states}`)
  }
  const world = replay({ rows, start: 0, model, onPoll })
  closeAll(world, onPoll)
  return { line, unexplained }
}

// A test of its own for each sequence: the time limit holds for one of them, not for all together, and a failure
// names its seed.
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8]
for (const seed of SEEDS) {
  for (const model of ['A', 'B'] as EngineModel[]) {
    test(`property: event sequence ${seed} (engine ${model}), replayed twice at one-second polls, gives the same timeline and no unexplained change`, () => {
      const rows = sequence(seed)
      const first = timeline(rows, model)
      const second = timeline(rows, model)
      expect(second.line.join('|') === first.line.join('|')).toBe(true)
      expect(first.unexplained).toBe(0)
    })
  }
}

test('property: the total never shrinks, past the list`s cap too, and the buckets always add up to it', () => {
  let list: AgentRun[] = []
  let gone: CrewTally = { done: 0, failed: 0, stopped: 0, ended: 0 }
  let total = 0
  for (let n = 0; n < MAX_RUNS + 60; n++) {
    const started = addRun(list, { id: `h${n}`, agentId: `h${n}`, type: 't', description: `w${n}`, model: 'm', at: n * 1000 })
    const ended = n % 3 === 0 ? started : started.map(a => (a.id === `h${n - 1}` ? endRun(a, { reason: n % 2 ? 'answer' : 'aborted', at: n * 1000 }) : a))
    const kept = evicted(withStates(ended, n * 1000))
    list = kept.list
    gone = tallied(gone, kept.gone)
    expect(kept.gone.every(a => FINAL.includes(a.crew?.kind ?? 'working'))).toBe(true)
    const c = crewCountOf(list, gone)
    expect(c.running + (c.waiting ?? 0) + (c.quiet ?? 0) + c.done + c.failed + (c.stopped ?? 0) + (c.ended ?? 0)).toBe(c.total)
    expect(c.total).toBeGreaterThanOrEqual(total)
    total = c.total
  }
  expect(list.length).toBeLessThanOrEqual(MAX_RUNS)
  expect(total).toBe(MAX_RUNS + 60)
})
