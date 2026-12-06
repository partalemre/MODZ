import { atom, read } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { AgentRun } from '../types'
import { endRun, patchRun, wake } from './agents'
import { writeAgents } from './crew-view'
import { answeredOf, lastEventOf } from './crew-state'
import { ROSTER_LAG_MS } from './roster'

// Words the main loop or the harness says to a helper's task, which change it before its own loop says anything:
// a SendMessage wakes it at once, a TaskStop stops it at once, the harness's notice of its end ends it.

type On = Parameters<Register>[0]

// State refs live in each file that reads them: the scan follows literals, not imports.
const agents = atom({ plugin: 'savvy-progress', key: 'agents' } as const, [])

/** The helper a SendMessage `to` or a TaskStop `task_id` names: its agent id, its name in the engine, or its row's id. */
export const runNamed = (list: readonly AgentRun[], to: string): AgentRun | undefined =>
  list.find(a => a.isMain !== true && (a.agentId === to || a.engineName === to || a.id === to))

// A name the list has not learned yet (the beat has not read it): the engine's own list knows it.
async function agentIdOf($: EngineInterface, to: string): Promise<string | undefined> {
  const known = runNamed(await read($, agents), to)
  if (known?.agentId !== undefined) return known.agentId
  const roster = await $.agent.list().catch(() => [])
  return roster.find(info => info.name === to || info.id === to)?.id
}

async function onAgent($: EngineInterface, to: unknown, fn: (a: AgentRun, at: number) => AgentRun): Promise<void> {
  if (typeof to !== 'string' || to === '') return
  const id = await agentIdOf($, to)
  if (id === undefined) return
  const at = await $.clock.now()
  await writeAgents($, list => patchRun(list, id, a => fn(a, at)))
}

const isDone = (result: { deny?: unknown; isError?: boolean }): boolean => result.deny === undefined && result.isError !== true

/** The harness's notice of a background task, by its tags; null for any other text. */
export type Notice = { taskId?: string; toolUseId?: string; status: string }

const tag = (text: string, name: string): string | undefined => new RegExp(`<${name}>\\s*([^<\\s]+)\\s*</${name}>`).exec(text)?.[1]

// shortcut: the notice's tags are read as the transcript shows them (<task-id>, <tool-use-id>, <status>); the engine's
// types do not spell them. A text without them changes nothing.
export function noticeOf(text: string): Notice | null {
  if (!text.includes('<task-notification>')) return null
  const status = tag(text, 'status')
  if (status === undefined) return null
  const taskId = tag(text, 'task-id')
  const toolUseId = tag(text, 'tool-use-id')
  return { status, ...(taskId === undefined ? {} : { taskId }), ...(toolUseId === undefined ? {} : { toolUseId }) }
}

// The notice may come long after, and a helper woken since is on a new turn: it is believed only of a run with nothing
// open, no request in flight and no word of its own for a moment. Only the engine's three words for an end count.
const REASON: Record<string, string> = { completed: 'answer', failed: 'error', killed: 'aborted' }

export function byNotice(a: AgentRun, notice: Notice, at: number): AgentRun {
  const reason = REASON[notice.status]
  const isOpenNow = (a.history ?? []).some(e => e.endAt === undefined) || a.stepAt !== undefined
  if (reason === undefined || a.status !== 'running' || answeredOf(a) !== undefined) return a
  if (reason !== 'aborted' && (isOpenNow || at - lastEventOf(a) < ROSTER_LAG_MS)) return a
  return endRun(a, { reason, at })
}

/** A harness notice folded into the run it names, if it names one. */
export async function noticed($: EngineInterface, text: string): Promise<void> {
  const notice = noticeOf(text)
  if (notice === null) return
  const at = await $.clock.now()
  const isNamed = (a: AgentRun): boolean => (notice.taskId !== undefined && a.agentId === notice.taskId) || (notice.toolUseId !== undefined && a.toolUseId === notice.toolUseId)
  await writeAgents($, list => list.map(a => (a.isMain !== true && isNamed(a) ? byNotice(a, notice, at) : a)))
}

export function onWakes(on: On): void {
  // A message to a helper's task wakes it under the same name, at once: its first reply may take a while.
  on('tool.call', { tool: 'SendMessage' }, async ($, e, next) => {
    const result = await next(e)
    if (isDone(result)) await onAgent($, (e as { to?: unknown }).to, wake)
    return result
  }).catch(($, e, next) => next(e))

  // The engine's TaskStop takes an agent id or name too; a shell's id names no helper and changes nothing.
  on('tool.call', { tool: 'TaskStop' }, async ($, e, next) => {
    const result = await next(e)
    const call = e as { task_id?: unknown; shell_id?: unknown }
    if (isDone(result)) await onAgent($, call.task_id ?? call.shell_id, (a, at) => (a.status === 'running' ? endRun(a, { reason: 'aborted', at }) : a))
    return result
  }).catch(($, e, next) => next(e))
}
