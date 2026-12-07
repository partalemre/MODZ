import type { EngineInterface, SessionMessage } from 'claude-code'

import type { PlanTask } from '../types'
import { replayDesk } from './tasks'
import type { DeskCall } from './tasks'

export const DESK_PLAN = 'mcp__ccd_turn__update_plan'
export const DESK_WRAP_UP = 'mcp__ccd_turn__wrap_up'

// The newest rows read first. A whole conversation's rows (121 MB on a long chat) were read at every start and every
// update_plan; the list is rebuilt from these when they hold a call that lays the whole list out, which starts it over.
export const RECENT_ROWS = 200

type Uses = NonNullable<SessionMessage['toolUses']>

const deskCallsOf = (messages: readonly SessionMessage[], skipId: unknown): DeskCall[] =>
  messages
    .flatMap((message): Uses => (message.role === 'assistant' ? (message.toolUses ?? []) : []))
    .filter(use => (use.tool === DESK_PLAN || use.tool === DESK_WRAP_UP) && use.tool_use_id !== skipId && use.isError !== true)
    .map(use => ({ isWrapUp: use.tool === DESK_WRAP_UP, plan: use.input as DeskCall['plan'] }))

// A call with `items` sets the whole list (tasks.ts `fromDeskPlan`), so the calls before it change nothing.
function fromWholeList(calls: DeskCall[]): DeskCall[] | null {
  const at = calls.findLastIndex(call => !call.isWrapUp && Array.isArray(call.plan.items))
  return at === -1 ? null : calls.slice(at)
}

// The newest rows when they hold the list's start, else the whole conversation (an engine without ranged reads too).
async function deskCalls($: EngineInterface, skipId: unknown): Promise<DeskCall[]> {
  const recent = await $.session.messages({ last: RECENT_ROWS }).catch(() => null)
  const calls = recent === null || 'deny' in recent ? null : fromWholeList(deskCallsOf(recent, skipId))
  if (calls !== null) return calls
  const all = await $.session.messages()
  return 'deny' in all ? [] : deskCallsOf(all, skipId)
}

/** The desktop list as the main conversation's earlier update_plan and wrap_up calls built it; [] if unreadable. */
export async function deskTasks($: EngineInterface, skipId?: unknown, isTurnOver = false): Promise<PlanTask[]> {
  try {
    return replayDesk(await deskCalls($, skipId), { isTurnOver })
  } catch (error) {
    $.ui.log(`plan-steps: transcript not readable (${error instanceof Error ? error.message : 'unknown'})`, { to: 'debug' })

    return []
  }
}
