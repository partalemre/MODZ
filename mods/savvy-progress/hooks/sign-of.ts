import type { AgentRun, CrabMood, WorkKind } from '../types'
import { isWorking, kindOf } from './crew-state'
import type { Sign } from './foot-sign'
import type { Helper } from './strip-crew'

// Which sign a crab of the foot scene carries (foot-sign.tsx draws it), from facts the scene already holds.

// A call that failed is told for these alone: a search that finds nothing, or a page that is gone, is no mishap.
const CAN_FAIL: readonly WorkKind[] = ['edit', 'run', 'test', 'save']

// The latest call says it: under way or just over its kind of work, a cross once it failed, a tick for a passed check.
function callSign(run: AgentRun): Sign {
  const kind = run.lastKind ?? 'other'
  const last = run.history?.at(-1)
  if (last?.endAt === undefined) return kind
  if (last.isError === true && CAN_FAIL.includes(kind)) return 'bad'

  return kind === 'test' && last.isError === false ? 'ok' : kind
}

const ENDS: Partial<Record<ReturnType<typeof kindOf>, Sign>> = { done: 'ok', failed: 'bad', waiting: 'wait', silent: 'wait' }

/** A helper's sign; none for one that was stopped or whose end nobody saw. */
export const helperSign = ({ run, motion }: Helper): Sign | undefined => (isWorking(run) && motion !== 'leave' ? callSign(run) : ENDS[kindOf(run)])

const RESTS: Record<CrabMood, Sign> = { sleeping: 'sleep', working: 'other', happy: 'ok', worried: 'bad' }

/** The session crab's: it waits on the person before anything else, then its work, then how its last turn went. */
export const leadSign = (spec: { crew: readonly AgentRun[]; mood: CrabMood; isAsking?: boolean }): Sign => {
  const main = spec.crew.find(a => a.isMain === true)
  if (spec.isAsking === true) return 'ask'

  return main === undefined ? RESTS[spec.mood] : callSign(main)
}
