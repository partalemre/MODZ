import type { AgentRun } from '../types'
import { t } from './i18n'
import { lookOf } from './identity'
import { crewStateOf, kindOf } from './crew-state'

// What the panel works out on its own, from what it already holds: who went silent, who failed a moment ago. No model
// is asked. A call that runs long is work, never trouble: only crew-state.ts's `silent` is (no call, no request, no word).

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
export { QUIET_MS } from './crew-state'
// A failure stays on the attention line this long after it happened.
const FAILURE_FRESH_MS = 10 * MINUTE

/** `isQuiet`: always true here (only silence is trouble); kept so main's callers read one shape. */
export type Stuck = { reason: string; since: number; isQuiet: boolean }

export type Attention = { agentId: string; name: string; title: string; reason: string; role: 'warn' | 'danger' }

/** "40 sn", "3 dk", "2 sa": a span read at a glance, rounded down. */
export const roughSpan = (ms: number): string => {
  const s = t()
  if (ms < MINUTE) return s.seconds(Math.floor(ms / SECOND))
  if (ms < HOUR) return s.minutes(Math.floor(ms / MINUTE))
  return s.hours(Math.floor(ms / HOUR))
}

/** Why a helper looks stuck, or null: only one stored as silent is; `at` only words how long. */
export function stuckOf(a: AgentRun, at: number): Stuck | null {
  const state = crewStateOf(a)
  return state.kind === 'silent' ? { reason: t().quiet(roughSpan(Math.max(0, at - state.since))), since: state.since, isQuiet: true } : null
}

/** A running helper nothing has been heard from for long: it must not read as at work. */
export const isSilent = (a: AgentRun, at: number): boolean => stuckOf(a, at)?.isQuiet === true

const attention = (a: AgentRun, reason: string, role: Attention['role']): Attention => ({
  agentId: a.id,
  name: lookOf(a).name,
  title: a.description || a.type,
  reason,
  role,
})

// A run that failed on its own (not one the person stopped) in the last few minutes.
const isFreshFailure = (a: AgentRun, at: number): boolean =>
  kindOf(a) === 'failed' && a.endedAt !== undefined && at - a.endedAt < FAILURE_FRESH_MS

/** The one agent that most needs a look: the longest stuck first, then the latest fresh failure. */
export function attentionOf(list: AgentRun[], at: number): Attention | null {
  const stuck = list
    .map(a => ({ a, why: stuckOf(a, at) }))
    .filter((x): x is { a: AgentRun; why: Stuck } => x.why !== null)
    .sort((x, y) => x.why.since - y.why.since)[0]
  if (stuck) return attention(stuck.a, stuck.why.reason, 'warn')
  const failed = list.filter(a => isFreshFailure(a, at)).sort((x, y) => (y.endedAt ?? 0) - (x.endedAt ?? 0))[0]
  return failed ? attention(failed, t().failedNow, 'danger') : null
}
