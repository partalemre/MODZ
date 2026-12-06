import type { EngineInterface } from 'claude-code'

import type { AgentRun } from '../types'
import { heard, ownTasks, patchRun, toolActivity } from './agents'
import { writeAgents } from './crew-view'
import { closeEvent, openEvent } from './history'
import { MAIN_ID } from './main-run'
import { outsideCall } from './outside'
import { settleOutside } from './outside-spec'
import { TASK_TOOLS } from './tasks'
import { touchFile } from './touched'

// How one tool call of a loop the panel tracks is written to the agents list.

// A call shorter than this is told once, as done, in one write: drawn live for a blink it said nothing, and its opening
// write redrew the list's every reader. One still open by then is shown as under way.
export const OPEN_SHOWN_MS = 500

type Facts = { call: Record<string, unknown>; at: number; id: string | undefined }
type CallResult = { deny?: unknown; isError?: boolean; result?: unknown }

const opened = (facts: Facts) => (a: AgentRun): AgentRun =>
  outsideCall(heard(openEvent(touchFile(toolActivity(a, facts.call), facts), facts), facts.at), facts)

// A tracked call's one or two writes: the opening only once it has run a while, the close with its tasks folded in.
export function trackCall($: EngineInterface, who: string, facts: Facts) {
  let opening: Promise<unknown> | undefined
  const timer = $.clock.after(OPEN_SHOWN_MS, () => {
    // A courier's long command: its worker's model is read once its opening is stored, so it shows while the call runs.
    const isBash = facts.call.tool === 'Bash'
    opening = writeAgents($, list => patchRun(list, who, opened(facts))).then(() => (isBash ? settleOutside($, who) : undefined))
  })
  return async (result: CallResult) => {
    timer.cancel()
    if (opening) await opening
    const closing = { id: facts.id, tool: String(facts.call.tool), at: await $.clock.now(), isError: result.deny !== undefined || result.isError === true }
    // A courier's command and its output say how the worker outside Claude is doing.
    const seen = { call: facts.call, at: closing.at, result: result.result, isClosed: true }
    const isTasks = TASK_TOOLS.includes(closing.tool) && !closing.isError
    const close = (a: AgentRun): AgentRun => {
      const done = outsideCall(heard(closeEvent(opening ? a : opened(facts)(a), closing), closing.at), seen)
      return isTasks && who !== MAIN_ID ? ownTasks(done, facts.call, result.result) : done
    }
    await writeAgents($, list => patchRun(list, who, close))
  }
}
