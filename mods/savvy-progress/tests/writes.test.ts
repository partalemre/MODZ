import { expect } from 'claude-code/testing'
import { SECOND, finish, modelStep, setup, spawn, test, tool } from './fixtures'

import { ENDED_HISTORY, addRun, endRun } from '../hooks/agents'
import { reconcile } from '../hooks/roster'
import { WRITE_WAIT_MS, isCrewBehind, withoutGone, writeAgents } from '../hooks/crew-view'
import { MAX_RUNS } from '../hooks/state'
import type { AgentRun, ToolEvent } from '../types'

// What the agents list keeps once a helper ended: the Agents page shows an ended helper's steps folded to five and
// at most ENDED_HISTORY once opened, so more is never kept (the list was 1.36 MB, 92 % of it old steps).

const steps = (n: number): ToolEvent[] => Array.from({ length: n }, (_, i) => ({ id: `t${i}`, tool: 'Read', at: i, endAt: i + 1 }) as ToolEvent)
const running = (): AgentRun => ({ ...addRun([], { id: 'a1', agentId: 'a1', type: 'general-purpose', description: 'Work', model: 'm', at: 0 })[0]!, history: steps(150) })

test('an ended helper keeps only its newest steps, by an answer, a stop, or the roster', () => {
  expect(ENDED_HISTORY).toBe(20)
  const answered = endRun(running(), { reason: 'answer', at: 200 })
  expect(answered.history).toHaveLength(ENDED_HISTORY)
  expect(answered.history?.at(-1)?.id).toBe('t149')
  expect(endRun(running(), { reason: 'aborted', at: 200 }).history).toHaveLength(ENDED_HISTORY)
  const closed = reconcile([running()], [{ id: 'a1', type: 'general-purpose', description: 'Work', status: 'completed' } as any], 3000)
  expect(closed[0]?.history).toHaveLength(ENDED_HISTORY)
  // A running one keeps its own cap (history.ts).
  expect(running().history).toHaveLength(150)
})

// Each value's version moves by one per write; a small plugin reads them (the list, the index, a1's and a2's cards, the seconds clock).
const VERSIONS = {
  name: 'versions',
  register(on: any) {
    on('command.run', { command: 'versions' }, async ($: any) => {
      const all = [
        await $.state.get({ plugin: 'savvy-progress', key: 'agents' }),
        await $.state.get({ plugin: 'savvy-progress', key: 'crewIndex' }),
        await $.state.get({ plugin: 'savvy-progress', key: 'crewCard', id: 'a1' }),
        await $.state.get({ plugin: 'savvy-progress', key: 'crewCard', id: 'a2' }),
        await $.state.get({ plugin: 'savvy-progress', key: 'now' }),
      ]
      return { text: JSON.stringify(all.map((one: any) => one.version)) }
    })
  },
}
const versions = async ($: any): Promise<number[]> => JSON.parse((await $.command.run({ command: 'versions', args: '' })).text)

test('a quick call of a helper is one write of the list, and of its own card; the rows` index is left alone', { plugins: [VERSIONS] }, async ($, on) => {
  await setup($, on)
  await spawn($, 'Work')
  await spawn($, 'Other work')
  await modelStep($, 'a1')
  const before = await versions($)
  await tool($, { tool: 'Read', file_path: '/w/a.ts', agentId: 'a1' })
  const after = await versions($)
  expect(after.map((v, i) => v - (before[i] ?? 0))).toEqual([1, 0, 1, 0, 0])
})

test('while a helper works, the beat writes no clock that moves each second', { plugins: [VERSIONS] }, async ($, on) => {
  const { clock } = await setup($, on)
  await spawn($, 'Work')
  await modelStep($, 'a1')
  const before = await versions($)
  await clock.advance(3 * SECOND)
  expect(((await versions($))[4] ?? 0) - (before[4] ?? 0)).toBe(0)
})

test('a request of a helper at work and its reply are one write of the list between them', { plugins: [VERSIONS] }, async ($, on) => {
  await setup($, on)
  await spawn($, 'Work')
  await modelStep($, 'a1')
  const before = await versions($)
  await modelStep($, 'a1')
  expect(((await versions($))[0] ?? 0) - (before[0] ?? 0)).toBe(1)
})

const LIST = {
  name: 'list',
  register(on: any) {
    on('command.run', { command: 'list' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'savvy-progress', key: 'agents' })).value) }))
  },
}
const listOf = async ($: any): Promise<AgentRun[]> => JSON.parse((await $.command.run({ command: 'list', args: '' })).text)

test('a request whose reply takes minutes never reads as silent, and wakes a helper that had ended at once', { plugins: [LIST] }, async ($, on) => {
  const { clock, world } = await setup($, on)
  await spawn($, 'Work')
  await modelStep($, 'a1')
  const send = () => $.turn.step({ turnId: 'turn-a1', index: 1, model: 'claude-opus-5-5', messageCount: 1, agentId: 'a1' })
  let release: () => void = () => undefined
  world.stepWait = new Promise<void>(resolve => { release = resolve })
  const reply = send().next()
  await clock.advance(5 * 60 * SECOND)
  expect((await listOf($))[0]?.crew?.kind).toBe('working')
  release()
  await reply
  world.stepWait = undefined

  await finish($, 'a1')
  expect((await listOf($))[0]?.crew?.kind).toBe('done')
  await modelStep($, 'a1')
  expect((await listOf($))[0]).toMatchObject({ status: 'running', round: 2, crew: { kind: 'working' } })
})

// A store that refuses one card write: the list is stored, the queue says it is behind, the next write catches up.
test('a failed card write leaves the queue behind until a write brings the card in line', async () => {
  const kept = new Map<string, unknown>()
  const keyOf = (ref: any): string => (ref.id === undefined ? ref.key : `${ref.key}/${ref.id}`)
  let refuse = 1
  const $ = {
    clock: { now: async () => 1000, after: () => ({ cancel: () => undefined }) },
    state: {
      get: async (ref: any) => ({ value: kept.get(keyOf(ref)), version: 0 }),
      set: async (ref: any, value: unknown) => {
        if (ref.key === 'crewCard' && refuse-- > 0) throw new Error('store busy')
        kept.set(keyOf(ref), value)
        return { isSet: true, version: 1 }
      },
    },
  } as any
  const add = (list: AgentRun[]) => addRun(list, { id: 'a1', agentId: 'a1', type: 'general-purpose', description: 'Work', model: 'm', at: 0 })
  await expect(writeAgents($, add)).rejects.toThrow('store busy')
  expect(isCrewBehind()).toBe(true)
  expect((kept.get('agents') as AgentRun[])[0]?.id).toBe('a1')
  await writeAgents($, list => list)
  expect(isCrewBehind()).toBe(false)
  expect((kept.get('crewCard/a1') as AgentRun)?.crew?.kind).toBe('working')
})

// A store whose first card write never returns (another mod's hook stuck on it): the next write waits WRITE_WAIT_MS at
// most, then goes on, so no surface freezes behind it.
test('a write that never settles holds the queue for WRITE_WAIT_MS at most', async () => {
  const kept = new Map<string, unknown>()
  const keyOf = (ref: any): string => (ref.id === undefined ? ref.key : `${ref.key}/${ref.id}`)
  const timers: { ms: number; fire: () => void; isCancelled: boolean }[] = []
  let hang = 1
  let release: (value: unknown) => void = () => undefined
  const $ = {
    clock: {
      now: async () => 1000,
      after: (ms: number, fire: () => void) => {
        const timer = { ms, fire, isCancelled: false }
        timers.push(timer)
        return { cancel: () => { timer.isCancelled = true } }
      },
    },
    state: {
      get: async (ref: any) => ({ value: kept.get(keyOf(ref)), version: 0 }),
      set: async (ref: any, value: unknown) => {
        if (ref.key === 'crewCard' && hang-- > 0) {
          return new Promise(resolve => {
            release = resolve
          }).then(() => {
            kept.set(keyOf(ref), value)
            return { isSet: true, version: 1 }
          })
        }
        kept.set(keyOf(ref), value)
        return { isSet: true, version: 1 }
      },
    },
  } as any
  const add = (id: string) => (list: AgentRun[]) => addRun(list, { id, agentId: id, type: 'general-purpose', description: 'Work', model: 'm', at: 0 })
  void writeAgents($, add('s1'))
  let isSecondDone = false
  const second = writeAgents($, add('s2')).then(list => {
    isSecondDone = true
    return list
  })
  for (let i = 0; i < 20; i++) await Promise.resolve()
  expect(isSecondDone).toBe(false)
  const wait = timers.filter(t => !t.isCancelled && t.ms === WRITE_WAIT_MS).at(-1)
  expect(wait).toBeDefined()
  wait!.fire()
  const list = await second
  expect(list.map(a => a.id)).toEqual(['s1', 's2'])
  expect((kept.get('crewCard/s2') as AgentRun)?.id).toBe('s2')
  expect(isCrewBehind()).toBe(false)
  // The stuck write settles at last, from its older list: the queue is behind again, so the beat writes the cards anew.
  release(undefined)
  for (let i = 0; i < 20; i++) await Promise.resolve()
  expect(isCrewBehind()).toBe(true)
})

// Past the cap, the oldest finished helper is dropped and counted apart; the engine still lists it as idle, and the
// beat must not bring it back as a new one (it would be counted twice).
test('a helper dropped past the cap is never brought back by the engine`s list', async () => {
  const kept = new Map<string, unknown>()
  const keyOf = (ref: any): string => (ref.id === undefined ? ref.key : `${ref.key}/${ref.id}`)
  const $ = {
    clock: { now: async () => 10_000_000, after: () => ({ cancel: () => undefined }) },
    state: {
      get: async (ref: any) => ({ value: kept.get(keyOf(ref)), version: 0 }),
      set: async (ref: any, value: unknown) => (kept.set(keyOf(ref), value), { isSet: true, version: 1 }),
    },
  } as any
  const done = (i: number): AgentRun => endRun(addRun([], { id: `d${i}`, agentId: `d${i}`, type: 'general-purpose', description: 'Work', model: 'm', at: i })[0]!, { reason: 'answer', at: i + 1, answer: 'ok' })
  const list = Array.from({ length: MAX_RUNS + 1 }, (_, i) => done(i))
  const after = await writeAgents($, () => list)
  expect(after.some(a => a.id === 'd0')).toBe(false)
  expect((kept.get('crewGone') as any)?.done).toBe(1)
  const roster = [{ id: 'd0', type: 'general-purpose', description: 'Work', status: 'idle' }, { id: 'n1', type: 'general-purpose', description: 'New', status: 'running' }] as any
  const shown = await withoutGone($, roster)
  expect(shown.map(info => info.id)).toEqual(['n1'])
  const next = reconcile(after, shown, 10_000_000)
  expect(next.filter(a => a.id === 'd0')).toEqual([])
  expect(next.some(a => a.id === 'n1')).toBe(true)
})
