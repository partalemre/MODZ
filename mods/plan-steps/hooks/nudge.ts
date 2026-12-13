import { atom, read } from 'claude-code'
import type { EngineInterface, On } from 'claude-code'

import { resolvePlan } from './match'
import type { Plan } from './match'

// The plan is only as true as the main loop keeps it: in a week of sessions it often sat on step 1 while the work
// went on, then jumped several steps at once or was ticked off whole by the wrap-up. After a run of tool calls with
// no move, the next tool result carries one short reminder; a move resets the count.
//
// The first reminder comes at NUDGE_CALLS, because that one is what keeps the list true. If the list still has not
// moved, the step is likely just long (a big refactor, a test run), and each reminder is re-read from the cache on
// every later request (one chat had 115 of them), so the next ones back off: one at NUDGE_SECOND_CALLS, then one
// every NUDGE_LATER_GAP calls.

export const NUDGE_CALLS = 15
export const NUDGE_SECOND_CALLS = 45
export const NUDGE_LATER_GAP = 90
const DESK_PLAN = 'mcp__ccd_turn__update_plan'

// The engine reads each module's use of the mod's values from that module's own source.
const docAtom = atom({ plugin: 'plan-steps', key: 'doc' } as const, null)
const tasksAtom = atom({ plugin: 'plan-steps', key: 'tasks' } as const, [])

let calls = 0
// The run length when the due call was counted, for the reminder's own words.
let dueCalls = 0
// The main-loop call that crossed the line: its result, and only its, carries the reminder. The classic event names
// a helper's call unreliably, so counting happens on tool.call (register.tsx), where `agentId` is sure.
let dueId: string | null = null

async function currentPlan($: EngineInterface): Promise<Plan | null> {
  return resolvePlan(await read($, tasksAtom), await read($, docAtom))
}

export const resetNudge = (): void => {
  calls = 0
  dueCalls = 0
  dueId = null
}

/** Counts a call the main loop made while a plan is open; the one that crosses the line is due a reminder. */
export async function noteCall($: EngineInterface, call: { tool: string; agentId?: string; tool_use_id?: unknown }): Promise<void> {
  if (call.tool === DESK_PLAN || typeof call.tool_use_id !== 'string') return
  const plan = await currentPlan($).catch(() => null)
  const isOpen = plan !== null && plan.steps.some(step => step.status !== 'completed')
  const isMainLoop = call.agentId === undefined
  // A due reminder its call never delivered (the call failed) rides the next counted call, so the back-off does
  // not swallow it.
  if (countCall(isMainLoop, isOpen)) {
    dueId = call.tool_use_id
    dueCalls = calls
  } else if (dueId !== null && isMainLoop && isOpen) dueId = call.tool_use_id
}

export const nudgeText = (runCalls: number): string =>
  `Plan check: ${runCalls} calls, list unmoved. Tick done steps now: ` +
  'update_plan advance/done/start, else TodoWrite/TaskUpdate; one at a time.'

const isDueAt = (runCalls: number): boolean =>
  runCalls === NUDGE_CALLS ||
  runCalls === NUDGE_SECOND_CALLS ||
  (runCalls > NUDGE_SECOND_CALLS && (runCalls - NUDGE_SECOND_CALLS) % NUDGE_LATER_GAP === 0)

/** Whether this call is one that crosses a line; counts it. */
export function countCall(isMainLoop: boolean, isOpenPlan: boolean): boolean {
  if (!isMainLoop || !isOpenPlan) return false
  calls += 1
  return isDueAt(calls)
}

export function wireNudge(on: On): void {
  on('classic.PostToolUse', async ($, e, next) => {
    const result = await next(e)
    if (dueId === null || (e as unknown as { tool_use_id?: unknown }).tool_use_id !== dueId) return result
    dueId = null

    return { ...result, additionalContext: [...(result.additionalContext ?? []), nudgeText(dueCalls)] }
  }).catch(($, e, next) => next(e))
}
