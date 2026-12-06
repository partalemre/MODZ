import type { AgentRun } from '../types'
import { lookOf } from './identity'
import type { Helper } from './strip-crew'
import type { Step } from './strip-scene'
import { isOpen } from './crew-state'

// What the strip's scene remembers between draws, so a change plays its motion once, in the draws right after it:
// where the session's crab stood, which steps were seen done, which helpers worked on each step.
// shortcut: kept in the module, so an engine restart forgets it (the scene then just shows the state, unmoved).

// Which helper agents were seen at work while each step was under way, by the step's words.
const worked = new Map<string, Map<string, { name: string; shell: string }>>()

export function withCrew(steps: readonly Step[], crew: readonly AgentRun[]): Step[] {
  const current = steps.find(step => step.status === 'in_progress')
  for (const subject of worked.keys()) if (!steps.some(step => step.subject === subject)) worked.delete(subject)
  // A helper counts for the step it was sent out for; one sent for an earlier step still at work is not the new one's.
  for (const a of crew) {
    const subject = a.planStep?.subject ?? current?.subject
    if (a.isMain === true || subject === undefined) continue
    const seen = worked.get(subject) ?? new Map<string, { name: string; shell: string }>()
    seen.set(a.id, { name: lookOf(a).name, shell: lookOf(a).shell })
    worked.set(subject, seen)
  }

  return steps.map(step => ({ ...step, crew: [...(worked.get(step.subject)?.values() ?? [])] }))
}

// Where the crab last stood, so it walks to its new step once.
const WALK_MS = 3600
const stood = { x: Number.NaN, from: Number.NaN, at: 0 }

export function walkFrom(x: number, now: number): number | undefined {
  if (!Number.isNaN(stood.x) && x !== stood.x) {
    stood.from = stood.x
    stood.at = now
  }
  stood.x = x

  return now - stood.at < WALK_MS ? stood.from : undefined
}

// A step first seen not done and then done ticks once; steps done before the strip first looked never do.
const TICK_MS = 2500
const ticks = new Map<string, number>()

export function tickedOf(steps: readonly Step[], now: number): number[] {
  for (const step of steps) {
    const seen = ticks.get(step.subject)
    if (step.status !== 'completed') ticks.set(step.subject, 0)
    else if (seen === 0) ticks.set(step.subject, now)
    else if (seen === undefined) ticks.set(step.subject, -1)
  }

  return steps.flatMap((step, i) => {
    const at = ticks.get(step.subject) ?? -1

    return step.status === 'completed' && at > 0 && now - at < TICK_MS ? [i] : []
  })
}

// A helper hops in for this long after it starts, and shows how it went for this long after it ends.
const ARRIVE_MS = 2000
const LEAVE_MS = 2600

/** The helpers the scene draws now: those at work, and those that ended a moment ago, on their way out. */
export function helpersOf(agents: readonly AgentRun[], now: number): Helper[] {
  return agents.flatMap((run): Helper[] => {
    if (run.isMain === true) return []
    // Every helper whose loop is still held stands in the scene; only one at work moves (strip-crew.ts).
    if (isOpen(run)) return [{ run, motion: now - run.startedAt < ARRIVE_MS ? 'arrive' : '' }]

    return run.endedAt !== undefined && now - run.endedAt < LEAVE_MS ? [{ run, motion: 'leave' }] : []
  })
}
