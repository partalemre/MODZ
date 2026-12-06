import type { AgentRun, Flow, Phase, PlannedTask } from '../types'
import { clip, norm } from './format'

export const PHASES: readonly Phase[] = ['plan', 'design', 'delegate', 'review', 'close']
export const TIERS: readonly string[] = ['fable', 'heavy', 'careful', 'medium', 'light']
// The tool's schema is advice to the model, not a check: what a call may ask the band
// and the panel to draw is bounded here.
const MAX_TASKS = 200
const MAX_AFTER = 20
const MAX_TITLE = 120

export type ProgressInput = {
  title?: string
  total?: number
  done?: number
  phase?: Phase
  finished?: boolean
  tasks?: { title?: string; tier?: string; after?: number[] }[]
}

export type Planned = PlannedTask & { n: number }

// The title a flow has until a progress call names it; never shown (job.ts titles it by its helpers).
export const UNTITLED = 'savvy-flow'

export const blankFlow = (): Flow => ({
  title: UNTITLED,
  total: 0,
  done: 0,
  phase: 'plan',
  isFinished: false,
  tasks: [],
})

export const isNewFlow = (prev: Flow | null, input: ProgressInput): boolean =>
  !prev || prev.isFinished || (input.title !== undefined && clip(input.title.trim(), MAX_TITLE) !== prev.title)

// Only a known tier is kept: the name is later a key into the tier tables.
const tierName = (v: string): string => {
  const tier = v.replace(/^savvy-/, '').trim().toLowerCase()
  return TIERS.includes(tier) ? tier : ''
}

const cleanTasks = (tasks: ProgressInput['tasks']): PlannedTask[] | undefined =>
  tasks
    ?.filter(task => task.title?.trim())
    .slice(0, MAX_TASKS)
    .map(task => ({
      title: (task.title ?? '').trim(),
      tier: tierName(task.tier ?? ''),
      after: (task.after ?? []).filter(n => Number.isInteger(n) && n > 0).slice(0, MAX_AFTER),
    }))

export const mergeFlow = (prev: Flow | null, input: ProgressInput): Flow => {
  // A new title means a new flow: never carry counters over from an earlier one.
  const base = isNewFlow(prev, input) || !prev ? blankFlow() : { ...blankFlow(), ...prev }
  const tasks = cleanTasks(input.tasks) ?? base.tasks
  const total = Math.min(MAX_TASKS, Math.max(0, Math.round(input.total ?? (input.tasks ? tasks.length : base.total))))
  const done = Math.min(total || Infinity, Math.max(0, Math.round(input.done ?? base.done)))
  const phase = input.phase && PHASES.includes(input.phase) ? input.phase : base.phase
  return {
    title: clip(input.title?.trim() || base.title, MAX_TITLE),
    total,
    done,
    phase: input.finished ? 'close' : phase,
    isFinished: input.finished === true,
    tasks,
  }
}

// Planned tasks no run of this flow has picked up yet: a run is matched to its task by its description. The list keeps
// earlier flows' runs too, so only those started since this flow began count.
export const plannedOf = (f: Flow | null, list: AgentRun[]): Planned[] => {
  if (!f || f.isFinished) return []
  const started = new Set(list.filter(a => a.startedAt >= (f.startedAt ?? 0)).map(a => norm(a.description)))
  return (f.tasks ?? []).map((task, i) => ({ ...task, n: i + 1 })).filter(task => !started.has(norm(task.title)))
}
