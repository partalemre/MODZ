import type { AgentInfo } from 'claude-code'

import type { AgentRun } from '../types'
import { windowOf } from './pricing'
import { tradeOfTask } from './trade'
import { nextLook } from './identity'
import { MAX_RUNS } from './state'
import { keptEnded } from './agents'
import { LONG_TOOL_MS, QUIET_MS } from './insight'

// The engine's own agent list is the truth about who exists and who ended. Events fill in the
// detail, but an agent spawned before this mod loaded, or one whose end event never came, would
// otherwise be missing or stuck: the roster adds the first and closes the second.

const ENDED = ['completed', 'failed', 'killed']

export const isEnded = (info: Pick<AgentInfo, 'status'>): boolean => ENDED.includes(info.status)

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

// An ended agent never seen before is not added: its card would show a duration nobody observed.
const settled = (a: AgentRun, info: AgentInfo, at: number): AgentRun => ({
  ...keptEnded(a),
  status: info.status === 'completed' ? 'done' : 'failed',
  endReason: info.status === 'killed' ? 'aborted' : a.endReason,
  endedAt: a.endedAt ?? at,
})

const lastHeard = (a: AgentRun): number => Math.max(a.heardAt ?? 0, a.startedAt)

// A helper the engine holds no loop for any more is over. It ends when it was last heard, not now: a run found
// hours later did not work all that time. Its words, if it gave any, were its answer.
const gone = (a: AgentRun): AgentRun => ({ ...keptEnded(a), status: 'done', endReason: undefined, endedAt: lastHeard(a) })

// Whether a running run the roster no longer shows a working loop for is over. `waiting` is a loop that ended its turn
// with background work left open (the harness calls it completed): over once it has been quiet a while, since a turn
// it wakes for is heard at once and reopens it. Missing: over at once if the roster ever listed it (the engine dropped
// it, or restarted); one it never listed (spawned outside the roster) only after a silence as long as a long call.
function isOver(a: AgentRun, info: AgentInfo | undefined, at: number): boolean {
  if (a.status !== 'running' || a.isMain === true || a.agentId === undefined) return false
  const quiet = at - lastHeard(a)
  if (info?.status === 'waiting') return quiet >= QUIET_MS
  if (info !== undefined) return false

  return a.isListed === true || quiet >= LONG_TOOL_MS
}

// A run whose spawn named no agent id waits under its tool call; the roster's entry with the same
// words is that agent, and from then on its own events find it.
const sameWords = (a: AgentRun, info: AgentInfo): boolean =>
  a.agentId === undefined && a.status === 'running' && a.description === info.description && a.type === info.type

const adopt = (a: AgentRun, info: AgentInfo): AgentRun => ({ ...a, agentId: info.id, parentId: a.parentId ?? info.parentId })

// A subagent woken again (a message, its background work done) works on: its next model request reopens it. One the
// person stopped stays stopped until a new turn of its own starts.
export const reopen = (a: AgentRun): AgentRun =>
  a.status === 'running' || a.endReason === 'aborted' ? a : { ...a, status: 'running', endReason: undefined, endedAt: undefined }

/**
 * The list with the roster folded in; the same array when nothing moved. Runs the roster lists are marked so, and a
 * running run the engine holds no working loop for is ended (`isOver`): at every beat, so at a start, a reload and
 * after a compaction too.
 */
export function reconcile(list: AgentRun[], roster: AgentInfo[], at: number): AgentRun[] {
  let next = list
  for (const info of roster) {
    const known = next.find(a => a.agentId === info.id || a.id === info.id)
    const waiting = known ? undefined : next.find(a => sameWords(a, info))
    if (waiting) next = next.map(a => (a === waiting ? adopt(a, info) : a))
    else if (!known && !isEnded(info)) next = [...next, arrival(info, next, at)].slice(-MAX_RUNS)
    else if (known?.status === 'running' && isEnded(info)) next = next.map(a => (a === known ? settled(a, info, at) : a))
  }
  const listed = new Map(roster.map(info => [info.id, info]))
  const byRun = (a: AgentRun): AgentInfo | undefined => listed.get(a.agentId ?? a.id)
  // Only a running run needs to be known as listed: written once, the first time the roster shows it.
  const isUnmarked = (a: AgentRun): boolean => a.status === 'running' && byRun(a) !== undefined && a.isListed !== true
  if (next.every(a => !isUnmarked(a) && !isOver(a, byRun(a), at))) return next

  return next.map(a => {
    const info = byRun(a)
    const marked = isUnmarked(a) ? { ...a, isListed: true } : a
    return isOver(marked, info, at) ? gone(marked) : marked
  })
}
