import { atom, read } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { AgentRun } from '../types'
import { heard, patchRun, wake } from './agents'
import { kindOf } from './crew-state'
import { crewOf } from './main-run'

// The agents list as last written, held in memory for this mod's hooks and timers. The stored list can pass 1 MB and
// every read of it copies it whole; only crew-view.ts writes it, in this same process, so what it wrote is what is
// stored. A drawing still reads the stored list: that read is what redraws it.

// State refs live in each file that reads them: the scan follows literals, not imports.
const agents = atom({ plugin: 'savvy-progress', key: 'agents' } as const, [])

let latest: AgentRun[] | undefined
let onBusy: (() => void) | undefined

// Requests sent and not yet stored, by the loop's agent id: each goes with the next write of the list, whichever it is.
const sent = new Map<string, number>()

const isMoving = (run: AgentRun): boolean => kindOf(run) === 'working' || kindOf(run) === 'silent'

/** The list as stored, without copying it out of the store again. */
export async function crewNow($: EngineInterface): Promise<AgentRun[]> {
  if (latest !== undefined) return latest
  const stored = await read($, agents)
  // A write may have settled meanwhile: its list is the newer one.
  latest ??= stored
  return latest
}

/** Whether a helper works or went silent, as last written; the session's own loop is not one. */
export const isCrewBusy = (): boolean => crewOf(latest ?? []).some(isMoving)

/** Whether any loop does, the session's own included. */
export const isAnyBusy = (): boolean => (latest ?? []).some(isMoving)

/** Notes the list just stored, and says so when helpers are at work. */
export function noteCrew(list: AgentRun[]): void {
  latest = list
  if (isCrewBusy()) onBusy?.()
}

/** `fn` runs after each write that leaves a helper at work. */
export const whenBusy = (fn: () => void): void => {
  onBusy = fn
}

/** A session starts (or restarts): the list is read from the store again. */
export function forgetCrew(): void {
  latest = undefined
  sent.clear()
}

/** The run of a loop as its request goes out: woken if it had ended, and heard from now on. */
const asSent = (at: number) => (a: AgentRun): AgentRun => ({ ...heard(wake(a, at), at), stepAt: at })

export const withRequest = (list: AgentRun[], who: string, at: number): AgentRun[] => patchRun(list, who, asSent(at))

/** Keeps a request for the next write to store. */
export const holdRequest = (who: string, at: number): void => void sent.set(who, at)

/** The requests held, to store with a write; `drop` once it is stored. */
export function heldRequests(): { apply: (list: AgentRun[]) => AgentRun[]; drop: () => void } {
  const taken = [...sent]
  return {
    apply: list => taken.reduce((all, [who, at]) => withRequest(all, who, at), list),
    drop: () => {
      for (const [who, at] of taken) if (sent.get(who) === at) sent.delete(who)
    },
  }
}
