// The helper agents savvy-progress keeps a run for, as the chat rows read them: which Agent calls it draws a card for,
// and what the detail card says of each (its model, its thinking level, its cost).
import type { AgentFacts } from './plain-peek-agent'

// An agent's card stands under its call on the desktop (savvy-progress) and already says its task: only a call that
// mod drew a card for goes without our line, so without it (or for an agent it never saw) the line stays.
export const isAgentCall = (tool: string): boolean => tool === 'Agent' || tool === 'Task'
const SAVVY_AGENTS = { plugin: 'savvy-progress', key: 'agents' } as const

// What savvy-progress keeps of each helper's run (its cost, its thinking level), by the id of the call that started
// it; read only where an agent call is drawn. The ids are the calls it draws a card for.
export async function agentsOf($: any, calls: readonly { tool: string }[]): Promise<Map<string, AgentFacts>> {
  if (!calls.some(call => isAgentCall(call.tool))) return new Map()
  const value: unknown = (await $.state.get(SAVVY_AGENTS)).value
  const runs = Array.isArray(value) ? value : []

  return new Map(runs.flatMap(run => (typeof run?.toolUseId === 'string' ? [[run.toolUseId as string, factsOf(run)] as const] : [])))
}

const factsOf = (run: Record<string, unknown>): AgentFacts => ({
  ...(typeof run.model === 'string' ? { model: run.model } : {}),
  ...(typeof run.effort === 'string' ? { effort: run.effort } : {}),
  ...(typeof run.costUsd === 'number' ? { costUsd: run.costUsd } : {}),
})

export const isCarded = (call: { tool: string; tool_use_id?: string }, carded: Map<string, AgentFacts>): boolean =>
  isAgentCall(call.tool) && call.tool_use_id !== undefined && carded.has(call.tool_use_id)
