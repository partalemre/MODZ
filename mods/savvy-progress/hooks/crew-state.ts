import type { AgentRun, CrewKind, CrewState, ToolEvent } from '../types'
import { lookOf } from './identity'
import { isSame } from './same'

// What a helper is doing, said the same on every surface: the band, the strip, the Agents page, the cards in the
// conversation, the hub and the other chats. `stateOf` works it out from stored facts only; the one write of the
// list (crew-view.ts `writeAgents`) and the beat store its answer on the run as `crew`, so every surface reads one
// word, decided at one moment, and none keeps a clock or a rule of its own.
//
// Which wins, in order:
// 1. An end the events or the engine told for certain: a stop is `stopped`, an error `failed`, a helper the engine
//    dropped with no end seen `ended` (result unknown).
// 2. It answered: `waiting` while one of its own sub-agents still runs, or while the engine still holds its loop
//    (background work it owns) and it was heard from within HELD_MAX_MS; else `done`.
// 3. A call other than an Agent call is open, or a model request is in flight: `working`, however long it takes.
// 4. Only Agent calls are open: `waiting` on its sub-agent when one is known to run, else `working`.
// 5. The engine says it waits (a plan's approval, its own work) or idles for a message, read after its last event:
//    `waiting`.
// 6. Heard from within QUIET_MS: `working`; else `silent`, an inference worded as one, never an end.

/** No open call, no request in flight and no word for this long: said as silent ("N dk'dır ses yok"). */
export const QUIET_MS = 2 * 60_000

// The engine's words for a loop that is over (claude-code AgentStatus). Any other word, a new one included, is a loop
// the engine still holds: an unknown word is never taken for an end.
export const ENGINE_ENDED = ['completed', 'failed', 'killed']
const PAUSED = ['waiting', 'idle']
// Calls that only wait for a sub-agent: a parent blocked on one is not at work itself.
const AGENT_CALLS = ['Agent', 'Task']

/**
 * An answered helper the engine still holds, with nothing of its own heard for this long, is counted done: its answer
 * stands, and a hold with no sign of work (a loop the engine never let go of) must not keep it waiting for good.
 * Its next event of its own reopens it.
 */
export const HELD_MAX_MS = 30 * 60_000

/** Beats in a row a listed run must be missing from the engine's list before its loop counts as gone. */
export const MISS_POLLS = 3

/** The kinds that are over for good: nothing but a new event of its own changes them. */
export const FINAL: readonly CrewKind[] = ['stopped', 'done', 'failed', 'ended']

/** The kinds of a loop the engine still holds. */
export const OPEN: readonly CrewKind[] = ['working', 'waiting', 'silent']

// A value stored by hand or by an older build may lack a time: it counts as none, never as NaN.
const time = (value: number | undefined): number => (Number.isFinite(value) ? (value as number) : 0)

/** The last thing known of a run, whichever kind of event it was. */
export const lastEventOf = (a: AgentRun): number =>
  Math.max(time(a.heardAt), time(a.startedAt), time(a.wokeAt), time(a.answeredAt), time(a.endedAt))

const lastHeard = (a: AgentRun): number => Math.max(time(a.heardAt), time(a.startedAt), time(a.wokeAt))

/**
 * When it gave the answer it now stands on, or undefined while it has none (it works, or was woken since).
 * shortcut: a run an older build stored answered but reopened (status `running`, no `answeredAt`) is read from its
 * conversation's last turn: its answer, with nothing heard after it.
 */
export function answeredOf(a: AgentRun): number | undefined {
  if (a.status === 'done') return a.answeredAt ?? a.endedAt ?? lastHeard(a)
  if (a.status !== 'running' || a.answeredAt !== undefined || a.answer === undefined) return undefined
  const last = a.thread?.at(-1)
  return last?.from === 'agent' && last.at >= (a.heardAt ?? 0) && (a.wokeAt ?? 0) <= last.at ? last.at : undefined
}

// Whether the engine's list still holds its loop: a word read after `after`, not an end, and not gone missing since.
const isHeld = (a: AgentRun, after: number): boolean =>
  a.engine !== undefined && a.engine.since >= after && !ENGINE_ENDED.includes(a.engine.status) && (a.misses ?? 0) < MISS_POLLS

/** The name of a sub-agent of `a` still at work, the newest first; none when it has none. */
export function openChildOf(a: AgentRun, list: readonly AgentRun[]): string | undefined {
  if (a.agentId === undefined) return undefined
  const child = list.findLast(kid => kid.status === 'running' && kid.parentId === a.agentId)
  return child === undefined ? undefined : lookOf(child).name
}

function afterAnswer(a: AgentRun, answered: number, o: { at: number; list: readonly AgentRun[] }): CrewState {
  const child = openChildOf(a, o.list)
  if (child !== undefined) return { kind: 'waiting', since: answered, waitsOn: 'child', child }
  if (isHeld(a, answered) && o.at - lastEventOf(a) < HELD_MAX_MS) return { kind: 'waiting', since: answered, waitsOn: 'own' }
  return { kind: 'done', since: a.endedAt ?? answered }
}

const callState = (e: ToolEvent): CrewState => ({ kind: 'working', since: e.at, tool: e.tool })

/** With no list to say otherwise, an open call or a request with no word for this long is taken as lost. */
export const UNLISTED_STALE_MS = 2 * 60 * 60_000

/**
 * An open call or a request in flight whose close never came (an error, a reload mid-call): no longer taken for work,
 * so the helper can wait, go silent and end instead of working for good. Listed with a word other than `running`, it
 * is lost after HELD_MAX_MS with nothing of its own heard; never listed, after UNLISTED_STALE_MS (a long build is
 * work); listed as running, never: the engine vouches for it.
 */
export function isStaleWork(a: AgentRun, at: number): boolean {
  const quiet = at - lastEventOf(a)
  if (a.isListed !== true) return quiet >= UNLISTED_STALE_MS
  return a.engine !== undefined && a.engine.status !== 'running' && quiet >= HELD_MAX_MS
}

/** A request in flight or a call open, not gone stale: the run is at work whatever an older word says. */
export const isInFlight = (a: AgentRun, at: number): boolean =>
  (a.stepAt !== undefined || (a.history ?? []).some(e => e.endAt === undefined)) && !isStaleWork(a, at)

function atWork(a: AgentRun, at: number, list: readonly AgentRun[]): CrewState {
  // A parent with a sub-agent still at work is waiting on it, not lost, however long that takes.
  const isStale = isStaleWork(a, at) && openChildOf(a, list) === undefined
  const open = isStale ? [] : (a.history ?? []).filter(e => e.endAt === undefined)
  const work = open.find(e => !AGENT_CALLS.includes(e.tool))
  if (work !== undefined) return callState(work)
  if (a.stepAt !== undefined && !isStale) return { kind: 'working', since: a.stepAt }
  const first = open[0]
  if (first !== undefined) {
    const child = openChildOf(a, list)
    return child === undefined ? callState(first) : { kind: 'waiting', since: first.at, waitsOn: 'child', child }
  }
  const heard = lastHeard(a)
  const word = a.engine
  if (word !== undefined && PAUSED.includes(word.status) && word.since >= heard && (a.misses ?? 0) < MISS_POLLS) {
    return { kind: 'waiting', since: word.since, waitsOn: word.status === 'idle' ? 'message' : 'own' }
  }
  return at - heard < QUIET_MS ? { kind: 'working', since: heard } : { kind: 'silent', since: heard }
}

/** What `a` is doing at `at`; `list` is the rest of the session, for its sub-agents. */
export function stateOf(a: AgentRun, at: number, list: readonly AgentRun[] = []): CrewState {
  const ended = a.endedAt ?? lastHeard(a)
  if (a.status === 'failed') return { kind: a.endReason === 'aborted' ? 'stopped' : 'failed', since: ended }
  if (a.status === 'ended') return { kind: 'ended', since: ended }
  // The session's own loop waits on the person, never on a sub-agent: at work or done.
  if (a.isMain === true) return a.status === 'running' ? { kind: 'working', since: lastHeard(a) } : { kind: 'done', since: ended }
  const answered = answeredOf(a)
  return answered === undefined ? atWork(a, at, list) : afterAnswer(a, answered, { at, list })
}

/** The list with each run's `crew` brought up to `at`; the same array when no run's state moved. */
export function withStates(list: AgentRun[], at: number): AgentRun[] {
  let isMoved = false
  // Only a sub-agent at work is ever asked for: with those alone, a long list is not walked once for each run in it.
  const running = list.filter(a => a.status === 'running')
  const next = list.map(a => {
    const crew = stateOf(a, at, running)
    if (isSame(crew, a.crew)) return a
    isMoved = true
    return { ...a, crew }
  })
  return isMoved ? next : list
}

/**
 * The state a surface draws: the one stored with the run. A run stored before states were (an older build's value,
 * a hand-made one) is read as of its own last event, so it is never called silent or over by a clock of the reader's.
 */
export const crewStateOf = (a: AgentRun): CrewState => a.crew ?? stateOf(a, lastHeard(a))

export const kindOf = (a: AgentRun): CrewKind => crewStateOf(a).kind

export const isWorking = (a: AgentRun): boolean => kindOf(a) === 'working'

/** Its loop is still held: at work, waiting or silent; not over. */
export const isOpen = (a: AgentRun): boolean => OPEN.includes(kindOf(a))
