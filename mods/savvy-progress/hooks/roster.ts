import type { AgentInfo } from 'claude-code'

import type { AgentRun } from '../types'
import { windowOf } from './pricing'
import { tradeOfTask } from './trade'
import { nextLook } from './identity'
import { keptEnded } from './agents'
import { ENGINE_ENDED, HELD_MAX_MS, MISS_POLLS, answeredOf, isInFlight, lastEventOf, stateOf } from './crew-state'

// The engine's own agent list, folded in at each beat. It adds a helper spawned before this mod loaded and records
// what the engine says of each run; crew-state.ts decides what that means. Only an end the engine names
// (completed, failed, killed) or a helper gone from the list beat after beat ends a run here, and never one that
// answered: its answer already told how it ended.

export const isEnded = (info: Pick<AgentInfo, 'status'>): boolean => ENGINE_ENDED.includes(info.status)

/** A word read this soon after a run's own event may have been taken before it: it is not recorded. */
export const ROSTER_LAG_MS = 2000

const arrival = (info: AgentInfo, list: AgentRun[], at: number): AgentRun => ({
  id: info.id,
  agentId: info.id,
  parentId: info.parentId,
  type: info.type,
  description: info.description,
  model: '',
  status: 'running',
  startedAt: at,
  contextTokens: 0,
  contextMax: windowOf(''),
  tokens: 0,
  costUsd: 0,
  steps: 0,
  round: 1,
  look: nextLook(list),
  // Met late, with no brief: dressed for what its type and title say.
  trade: tradeOfTask({ type: info.type, description: info.description }),
  toolCount: 0,
})

// The engine named its end. It ends when it was last heard, not now: a run found hours later did not work all that
// time. `completed` with no answer seen is still the engine's own word that it completed.
const settled = (a: AgentRun, info: AgentInfo): AgentRun => ({
  ...keptEnded(a),
  status: info.status === 'completed' ? 'done' : 'failed',
  endReason: info.status === 'killed' ? 'aborted' : a.endReason,
  endedAt: a.endedAt ?? lastEventOf(a),
})

// A run the engine lists: marked as listed, its word kept with the moment it was first read; nothing moves when the
// word is the same, so a beat that learns nothing writes nothing.
function seen(a: AgentRun, info: AgentInfo, at: number): AgentRun {
  const isNewWord = a.engine?.status !== info.status
  const name = info.name ?? a.engineName
  if (!isNewWord && a.isListed === true && (a.misses ?? 0) === 0 && name === a.engineName) return a
  return { ...a, isListed: true, misses: 0, ...(name === undefined ? {} : { engineName: name }), engine: isNewWord ? { status: info.status, since: at } : a.engine }
}

// A run missing from the list: counted beat by beat, up to MISS_POLLS (then no more writes). Unanswered and still
// running by then, it ended with no end seen: `ended`, its result unknown. A run never listed (a workflow's agent, which
// no list names, or one an older build kept as running) has no list to vouch for it: it is counted only once it has been
// silent for HELD_MAX_MS, so one at work is left to its own events and a long-silent one ends at the same MISS_POLLS
// instead of staying silent for good. Its next request reopens it.
// Cheap tests first: the beat asks this of every unlisted run.
const isLostUnlisted = (a: AgentRun, at: number): boolean =>
  a.status === 'running' && at - lastEventOf(a) >= HELD_MAX_MS && stateOf(a, at).kind === 'silent'

function missed(a: AgentRun, at: number): AgentRun {
  const misses = a.misses ?? 0
  if (a.isListed !== true && !isLostUnlisted(a, at)) return a
  if (misses >= MISS_POLLS) return a
  const next = { ...a, misses: misses + 1 }
  const isGone = next.misses >= MISS_POLLS && a.status === 'running' && answeredOf(a) === undefined
  return isGone ? { ...keptEnded(next), status: 'ended', endedAt: lastEventOf(a) } : next
}

// A run that ended with no end seen and is listed again at work was not over: the engine holds it.
const back = (a: AgentRun, info: AgentInfo): AgentRun =>
  a.status === 'ended' && !isEnded(info) ? { ...a, status: 'running', endedAt: undefined } : a

/** After a wake, an end word read within this long may be the engine's word from before it: it is not believed. */
export const WAKE_GRACE_MS = 30_000

// An end the engine names is believed of a run with no request in flight and no call open (unless gone stale), and
// not just after a wake: a helper a message woke is at work, whatever the list still says of its last turn.
const isSettleable = (a: AgentRun, at: number): boolean =>
  !isInFlight(a, at) && (a.wokeAt === undefined || at - a.wokeAt >= WAKE_GRACE_MS)

function foldOne(a: AgentRun, info: AgentInfo | undefined, at: number): AgentRun {
  if (a.isMain === true) return a
  // The list and the events race: a word read just after the run's own event may be older than it.
  if (at - lastEventOf(a) < ROSTER_LAG_MS) return a
  if (info === undefined) return missed(a, at)
  const next = back(seen(a, info, at), info)
  return next.status === 'running' && isEnded(info) && answeredOf(next) === undefined && isSettleable(next, at) ? settled(next, info) : next
}

// A run whose spawn named no agent id waits under its tool call; the roster's entry with the same
// words is that agent, and from then on its own events find it.
const sameWords = (a: AgentRun, info: AgentInfo): boolean =>
  a.agentId === undefined && a.status === 'running' && a.description === info.description && a.type === info.type

const adopt = (a: AgentRun, info: AgentInfo): AgentRun => ({ ...a, agentId: info.id, parentId: a.parentId ?? info.parentId })

// The session's own loop, reopened for a turn that woke on its own (main-run.ts). One the person stopped stays stopped.
export const reopen = (a: AgentRun): AgentRun =>
  a.status === 'running' || a.endReason === 'aborted' ? a : { ...a, status: 'running', endReason: undefined, endedAt: undefined }

/** The list with the roster folded in; the same array when nothing moved. A failed read is no roster: call none. */
export function reconcile(list: AgentRun[], roster: AgentInfo[], at: number): AgentRun[] {
  let next = list
  // Asked once a second of every run in a long session: each entry is looked up, not searched for.
  const known = new Set(list.flatMap(a => (a.agentId === undefined ? [a.id] : [a.agentId, a.id])))
  for (const info of roster) {
    if (known.has(info.id)) continue
    const waiting = next.find(a => sameWords(a, info))
    if (waiting) next = next.map(a => (a === waiting ? adopt(a, info) : a))
    // An ended agent never seen before is not added: its card would show a duration nobody observed.
    else if (!isEnded(info)) next = [...next, arrival(info, next, at)]
  }
  const listed = new Map(roster.map(info => [info.id, info]))
  const folded = next.map(a => foldOne(a, listed.get(a.agentId ?? a.id), at))
  return folded.every((a, i) => a === next[i]) ? next : folded
}
