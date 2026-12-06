import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { AgentRun, CrewSpot } from '../types'
import { isSame } from './same'

// What the conversation's rows read instead of the whole agents list (which reached 1.36 MB and is rewritten on every
// call of every helper): a small index of which helper stands where, and one value per helper with what its card
// shows. A helper's call then redraws its own card, not every row that might hold one.

// State refs live in each file that reads them: the scan follows literals, not imports.
const agents = atom({ plugin: 'savvy-progress', key: 'agents' } as const, [])
const crewIndex = atom({ plugin: 'savvy-progress', key: 'crewIndex' } as const, [])


// A card says the work before and the work now, each a run of like calls merged with its count: enough steps for that.
const CARD_STEPS = 12

/** Where each helper stands and what decides whether the plan step is said under it: never its words or its tools. */
export const crewIndexOf = (list: readonly AgentRun[]): CrewSpot[] =>
  list
    .filter(run => run.isMain !== true)
    .map(run => ({
      id: run.id,
      ...(run.toolUseId === undefined ? {} : { toolUseId: run.toolUseId }),
      status: run.status,
      ...(run.planStep === undefined ? {} : { planSubject: run.planStep.subject }),
      saysPlan: run.planStep !== undefined && !run.stepNote && !run.history?.at(-1)?.because,
    }))

/** A helper as its card needs it: its newest steps, none of what only the Agents page shows. */
export const cardRunOf = (run: AgentRun): AgentRun => {
  const { files: _files, thread: _thread, todos: _todos, ...rest } = run
  return (run.history?.length ?? 0) > CARD_STEPS ? { ...rest, history: run.history?.slice(-CARD_STEPS) } : rest
}

// The cards last written. The engine hands back a copy of what it stores, so a run untouched by a write is not the same
// object again: each card is compared by what it holds. Lost on a reload, harmlessly: every card is written once more.
const written = new Map<string, AgentRun>()

/** Brings the index and the changed helpers' cards in line with `list`; writes only what moved. */
export async function syncCrew($: EngineInterface, list: readonly AgentRun[]): Promise<void> {
  const index = crewIndexOf(list)
  if (!isSame(index, await read($, crewIndex))) await update($, crewIndex, () => index)
  for (const run of list) {
    if (run.isMain === true) continue
    const card = cardRunOf(run)
    if (isSame(card, written.get(run.id))) continue
    written.set(run.id, card)
    await $.state.set({ plugin: 'savvy-progress', key: 'crewCard', id: run.id }, card)
  }
}

/** The one way the agents list is written: the rows' index and cards follow it. */
export async function writeAgents($: EngineInterface, fn: (list: AgentRun[]) => AgentRun[]): Promise<AgentRun[]> {
  const next = await update($, agents, fn)
  await syncCrew($, next)
  return next
}

/** For a draw: the cards of the helpers standing at a row, in the index's order; one not yet written is left out. */
export async function cardsOf($: EngineInterface, spots: readonly CrewSpot[]): Promise<AgentRun[]> {
  // One helper's own value each: its write redraws the rows it stands at, no other.
  const runs = await Promise.all(spots.map(async spot => (await $.state.get({ plugin: 'savvy-progress', key: 'crewCard', id: spot.id })).value))
  return runs.filter((run): run is AgentRun => run !== null && run !== undefined)
}

