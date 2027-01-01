import { addRun, endRun, heard, patchRun, stepUsage, wake } from '../hooks/agents'
import { FINAL, withStates } from '../hooks/crew-state'
import { evicted, tallied } from '../hooks/crew-view'
import { closeEvent, openEvent } from '../hooks/history'
import { joinJob, sealJob } from '../hooks/job'
import { reconcile } from '../hooks/roster'
import type { AgentInfo } from 'claude-code'

import type { AgentRun, CrewKind, CrewTally, Job } from '../types'

// A session replayed through the same pure updates the hooks make (events.ts, wakes.ts, register.tsx's beat), each
// event in order and the beat between them: once a second while a helper works or is silent, every five otherwise.
// The engine's agent list is simulated (`EngineModel`), since no transcript records what it said.

export type ReplayKind = 'prompt' | 'spawn' | 'send' | 'stop' | 'ask' | 'reply' | 'answer' | 'open' | 'close' | 'heard'
export type ReplayExtra = { description?: string; toolUseId?: string; parentId?: string; call?: string; tool?: string; held?: boolean }
/** One event: ms after the session's start, its kind, the helper it is about, and what else it carries. */
export type ReplayRow = [number, ReplayKind, string, ReplayExtra?]

/**
 * What the engine's list says of a helper, by the review's models: A `running` until its answer, then `completed`;
 * B also `waiting` while only Agent calls are open and after an answer it will wake from; C only the latter, D only
 * the former. A `held` answer (its own background work left open) is `waiting` in every model.
 */
export type EngineModel = 'A' | 'B' | 'C' | 'D'

export type World = { list: AgentRun[]; roster: Map<string, string>; listed?: AgentInfo[]; job: Job | null; gone: CrewTally; at: number }

const USAGE = { model: 'claude-opus-5-5', effort: undefined, usage: { input_tokens: 10, output_tokens: 10, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } }
const BUSY_BEAT = 1000
const IDLE_BEAT = 5000
const NO_GONE: CrewTally = { done: 0, failed: 0, stopped: 0, ended: 0 }

export const blankWorld = (at: number): World => ({ list: [], roster: new Map(), job: null, gone: NO_GONE, at })

// The one write: each run's state brought to `at`, the list capped, the dropped counted (crew-view.ts `writeNow`).
function write(world: World, list: AgentRun[], at: number): void {
  const kept = evicted(withStates(list, at))
  world.list = kept.list
  world.gone = tallied(world.gone, kept.gone)
  world.at = at
}

const patch = (world: World, id: string, fn: (a: AgentRun) => AgentRun, at: number): void => write(world, patchRun(world.list, id, fn), at)

function spawnRow(world: World, id: string, extra: ReplayExtra, at: number): void {
  const spawn = { id, agentId: id, toolUseId: extra.toolUseId, parentId: extra.parentId, type: 'general-purpose', description: extra.description ?? id, model: 'claude-opus-5-5', at }
  write(world, addRun(world.list, spawn).map(a => (a.id === id ? heard(a, at) : a)), at)
  if (extra.parentId === undefined) world.job = joinJob(world.job, id, at)
}

const replied = (a: AgentRun, at: number): AgentRun => heard({ ...stepUsage(a, USAGE), stepAt: undefined }, at)

/** One event as the hooks apply it. */
export function apply(world: World, row: ReplayRow): void {
  const [, kind, id, extra = {}] = row
  const at = world.at
  if (kind === 'prompt') world.job = sealJob(world.job, world.list)
  else if (kind === 'spawn') spawnRow(world, id, extra, at)
  else if (kind === 'send') patch(world, id, a => wake(a, at), at)
  else if (kind === 'stop') patch(world, id, a => (a.status === 'running' ? endRun(a, { reason: 'aborted', at }) : a), at)
  else if (kind === 'ask') patch(world, id, a => ({ ...heard(wake(a, at), at), stepAt: at }), at)
  else if (kind === 'reply') patch(world, id, a => replied(a, at), at)
  else if (kind === 'answer') patch(world, id, a => endRun(replied(a, at), { reason: 'answer', at, answer: 'tamam' }), at)
  else if (kind === 'open') patch(world, id, a => heard(openEvent(a, { call: { tool: extra.tool ?? 'Bash' }, at, id: extra.call }), at), at)
  else if (kind === 'close') patch(world, id, a => heard(closeEvent(a, { id: extra.call, tool: '', at, isError: false }), at), at)
  else patch(world, id, a => heard(a, at), at)
}

/** A beat: the engine's list folded in and every state brought to `at` (register.tsx `syncRoster`). */
export function beat(world: World, at: number): void {
  // Made again only after a word changed (`says`): hours of beats in a row read the same list.
  world.listed ??= [...world.roster].map(([id, status]) => ({ id, status, type: 'general-purpose', description: '' }) as unknown as AgentInfo)
  write(world, reconcile(world.list, world.listed, at), at)
}

// The simulated engine's list takes a new word for one helper.
function says(world: World, id: string, status: string): void {
  if (world.roster.get(id) === status) return
  world.roster.set(id, status)
  world.listed = undefined
}

// The simulated engine's word for one helper after an event of its own.
function engineAfter(model: EngineModel, row: ReplayRow, state: { onlyAgent: boolean; willWake: boolean }): string | undefined {
  const [, kind, , extra = {}] = row
  if (kind === 'stop') return 'killed'
  if (kind === 'answer') {
    if (extra.held === true || ((model === 'B' || model === 'C') && state.willWake)) return 'waiting'
    return 'completed'
  }
  if (kind === 'prompt') return undefined
  return (model === 'B' || model === 'D') && state.onlyAgent ? 'waiting' : 'running'
}

export type Poll = { at: number; isEvent: boolean; row?: ReplayRow }
export type Replay = { rows: readonly ReplayRow[]; start: number; model: EngineModel; until?: number; onPoll?: (world: World, poll: Poll) => void }

const isBusy = (world: World): boolean => world.list.some(a => a.crew?.kind === 'working' || a.crew?.kind === 'silent')

function lastRowOf(rows: readonly ReplayRow[]): Map<string, number> {
  const last = new Map<string, number>()
  rows.forEach((row, i) => last.set(row[2], i))
  return last
}

/** A session's replay in steps: `to` carries it on from where it stands. One step or many, every poll is the same. */
export function replaying(run: Omit<Replay, 'until'>): { world: World; to: (until: number) => World } {
  const world = blankWorld(run.start)
  const open = new Map<string, Map<string, string>>()
  const lastRow = lastRowOf(run.rows)
  let next = 0
  const beatsTo = (to: number): void => {
    for (let at = world.at + (isBusy(world) ? BUSY_BEAT : IDLE_BEAT); at < to; at += isBusy(world) ? BUSY_BEAT : IDLE_BEAT) {
      beat(world, at)
      run.onPoll?.(world, { at, isEvent: false })
    }
  }
  const event = (row: ReplayRow, i: number): void => {
    const at = run.start + row[0]
    beatsTo(at)
    world.at = at
    apply(world, row)
    const calls = open.get(row[2]) ?? new Map<string, string>()
    if (row[1] === 'open') calls.set(row[3]?.call ?? '', row[3]?.tool ?? '')
    if (row[1] === 'close') calls.delete(row[3]?.call ?? '')
    if (row[1] === 'answer' || row[1] === 'stop') calls.clear()
    open.set(row[2], calls)
    const onlyAgent = calls.size > 0 && [...calls.values()].every(tool => tool === 'Agent')
    const word = engineAfter(run.model, row, { onlyAgent, willWake: (lastRow.get(row[2]) ?? i) > i })
    if (word !== undefined && row[2] !== '' && world.roster.get(row[2]) !== 'killed') says(world, row[2], word)
    if (row[1] === 'send' || row[1] === 'ask') says(world, row[2], 'running')
    run.onPoll?.(world, { at, isEvent: true, row })
  }
  const to = (until: number): World => {
    for (let row = run.rows[next]; row !== undefined && run.start + row[0] <= until; row = run.rows[next]) event(row, next++)
    beatsTo(until)
    return world
  }
  return { world, to }
}

export const endOf = (run: Pick<Replay, 'rows' | 'start'>): number => run.start + (run.rows.at(-1)?.[0] ?? 0)

/** The session replayed up to `until` (its end, else). */
export const replay = (run: Replay): World => replaying(run).to(run.until ?? endOf(run))

/** The engine at the session's end: every loop it held is over; a few beats let the list hear it. */
export function closeAll(world: World, onPoll?: Replay['onPoll']): void {
  for (const [id, status] of world.roster) if (status !== 'killed') says(world, id, 'completed')
  for (let n = 1; n <= 5; n++) {
    beat(world, world.at + IDLE_BEAT)
    onPoll?.(world, { at: world.at, isEvent: false })
  }
}

/** When each helper was really at work: from its start, or a message or request that woke it, to its answer or stop. */
export function truthOf(rows: readonly ReplayRow[], start: number): Map<string, [number, number][]> {
  const spans = new Map<string, [number, number][]>()
  const from = new Map<string, number>()
  for (const [ms, kind, id] of rows) {
    const at = start + ms
    if ((kind === 'spawn' || kind === 'ask') && !from.has(id)) from.set(id, at)
    if ((kind === 'answer' || kind === 'stop') && from.has(id)) {
      spans.set(id, [...(spans.get(id) ?? []), [from.get(id) ?? at, at]])
      from.delete(id)
    }
  }
  for (const [id, at] of from) spans.set(id, [...(spans.get(id) ?? []), [at, Number.POSITIVE_INFINITY]])
  return spans
}

export const isOver = (kind: CrewKind | undefined): boolean => kind !== undefined && FINAL.includes(kind)

// The runs whose stored facts (all but the state itself) moved since the last poll; `facts` is brought up to date.
// A write keeps every untouched run the same object, so only a run that is a new object is read whole.
const lastSeen = new WeakMap<Map<string, string>, Map<string, AgentRun>>()

export function movedRuns(world: World, facts: Map<string, string>): Set<string> {
  const moved = new Set<string>()
  const seen = lastSeen.get(facts) ?? new Map<string, AgentRun>()
  lastSeen.set(facts, seen)
  for (const a of world.list) {
    if (seen.get(a.id) === a) continue
    seen.set(a.id, a)
    const fact = JSON.stringify({ ...a, crew: undefined })
    if (facts.get(a.id) !== fact) moved.add(a.id)
    facts.set(a.id, fact)
  }
  return moved
}

// A change is explained by an event of its own or of its sub-agent, or by a fact of it or of its sub-agent that moved
// (the engine's new word, a sub-agent ended by the engine).
export function isExplained(world: World, a: AgentRun, at: { poll: { isEvent: boolean; row?: ReplayRow }; moved: Set<string> }): boolean {
  const kids = world.list.filter(kid => kid.parentId !== undefined && kid.parentId === a.agentId)
  const isOwnEvent = at.poll.isEvent && (at.poll.row?.[2] === a.id || kids.some(kid => kid.id === at.poll.row?.[2]))
  return isOwnEvent || at.moved.has(a.id) || kids.some(kid => at.moved.has(kid.id))
}
