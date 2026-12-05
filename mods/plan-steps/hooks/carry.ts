import type { Plan } from './match'
import { clip } from './progress'
import type { PlanTask, StoredPlan, StoredStep } from '../types'

// The plan kept on disk, one entry per session (two chats in one project never take each other's plan), and the
// short system prompt section that brings an open one back into a conversation that no longer holds it (after a
// compaction, a /clear, or a new session once the session that made it has ended).

export const MAX_AGE_MS = 24 * 60 * 60_000
export const SECTION_MAX = 600
export const SECTION_ID = 'plan-steps:open-plan'
export const STORE_KEY = 'plans'
const STEP_TITLE_MAX = 80
const FNV_OFFSET = 0x811c9dc5
const FNV_PRIME = 0x01000193
const HEX = 16
const RESTORED = 'stored-'

export type Plans = Record<string, StoredPlan>
export type CarryCause = 'compact' | 'clear' | 'fresh'

const LEAD: Record<CarryCause, string> = {
  compact: 'The conversation was just compacted, so the plan it was following is no longer in view.',
  clear: 'The conversation was cleared while a plan in this project was still open.',
  fresh: 'A plan from an earlier session in this project is still open.',
}
const TAIL = 'Pick up from the first open step unless the person asks for something else, and keep the task list current.'

// Names a plan by its step titles, so a new read of the same plan is the same plan whatever its statuses.
export function signatureOf(steps: readonly { title: string }[]): string {
  let hash = FNV_OFFSET
  for (const char of steps.map(step => step.title.trim().toLowerCase()).join('\n')) {
    hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), FNV_PRIME) >>> 0
  }

  return hash.toString(HEX)
}

export const isOpen = (steps: readonly StoredStep[]): boolean => steps.some(step => step.status !== 'completed')

const stepsOf = (plan: Plan): StoredStep[] => plan.steps.map(step => ({ title: step.title, status: step.status }))

const sameSteps = (a: readonly StoredStep[], b: readonly StoredStep[]): boolean =>
  a.length === b.length && a.every((step, k) => step.title === b[k]?.title && step.status === b[k]?.status)

// An entry kept by project root alone (before plans had owners) is read under that root, with no end stamp: its
// chat may still be open, so no new chat takes it; only a /clear in that project with no plan of its own does.
export function plansOf(value: unknown): Plans {
  if (typeof value !== 'object' || value === null) return {}
  const read = Object.entries(value as Record<string, StoredPlan | undefined>).map(([at, kept]): [string, StoredPlan | null] => {
    if (typeof kept !== 'object' || kept === null || !Array.isArray(kept.steps)) return [at, null]

    return [at, typeof kept.root === 'string' ? kept : { ...kept, root: at }]
  })

  return Object.fromEntries(read.filter((entry): entry is [string, StoredPlan] => entry[1] !== null))
}

// The plan's owner: the session that made it, in its project.
export type Owner = { root: string; session: string }

// The store once the person marked this session's plan done.
export function withoutPlan(plans: Plans, session: string): Plans {
  return Object.fromEntries(Object.entries(plans).filter(([at]) => at !== session))
}

function pruned(plans: Plans, now: number): Plans {
  return Object.fromEntries(Object.entries(plans).filter(([, kept]) => now - kept.at <= MAX_AGE_MS))
}

const isYoungOpen = (kept: StoredPlan | undefined, now: number): kept is StoredPlan =>
  kept !== undefined && now - kept.at <= MAX_AGE_MS && isOpen(kept.steps)

// The same plan left behind in this project by a chat no longer holding it: ended (this chat before a resume under
// a new id) or kept by project alone. Another chat's live entry is never one, whatever its steps.
function withoutTwins(plans: Plans, owner: Owner, signature: string): Plans {
  const isTwin = ([at, kept]: [string, StoredPlan]): boolean =>
    at !== owner.session && kept.root === owner.root && (kept.endedAt !== undefined || at === kept.root) && signatureOf(kept.steps) === signature

  return Object.fromEntries(Object.entries(plans).filter(entry => !isTwin(entry)))
}

// The store after the plan in view changed: kept under its own session while open, dropped once done or
// marked done. An entry whose steps did not change keeps its time, so a carried plan still ages out. The
// owner writing is alive, so its end stamp goes (a chat resumed under its own id).
export function keptPlans(plans: Plans, seen: { owner: Owner; plan: Plan | null; dismissed: string | null; now: number }): Plans {
  const { plan, owner } = seen
  if (plan === null || plan.steps.length === 0) return pruned(plans, seen.now)
  const steps = stepsOf(plan)
  const young = pruned(plans, seen.now)
  // Only a writer with no entry yet (a chat resumed under a new id) claims a twin: one with its own plan may share
  // step titles with another chat's ended plan, which stays for that chat or the next one in the project.
  const next = young[owner.session] === undefined ? withoutTwins(young, owner, signatureOf(steps)) : young
  const before = next[owner.session]
  if (seen.dismissed === signatureOf(steps) || !isOpen(steps)) return withoutPlan(next, owner.session)
  if (before !== undefined && sameSteps(before.steps, steps)) {
    const alive: StoredPlan = { ...before, root: owner.root }
    delete alive.endedAt

    return { ...next, [owner.session]: alive }
  }

  return { ...next, [owner.session]: { title: plan.source, steps, at: seen.now, root: owner.root } }
}

// The session's own open plan, young enough to bring back (after a /clear).
export function ownPlan(plans: Plans, at: { session: string; now: number }): StoredPlan | null {
  const kept = plans[at.session]

  return isYoungOpen(kept, at.now) ? kept : null
}

// The newest young open plan of this project whose session has ended: a live session's plan stays its own.
export function freshPlan(plans: Plans, at: { root: string; now: number }): { session: string; plan: StoredPlan } | null {
  const found = Object.entries(plans)
    .filter(([, kept]) => kept.root === at.root && kept.endedAt !== undefined && isYoungOpen(kept, at.now))
    .sort(([, a], [, b]) => b.at - a.at)[0]

  return found === undefined ? null : { session: found[0], plan: found[1] }
}

// The plan passes to the session that takes it up, keeping its time; it is live again, nobody else's to take.
export function movedPlan(plans: Plans, move: { from: string; to: string }): Plans {
  const kept = plans[move.from]
  if (kept === undefined) return plans
  const alive = { ...kept }
  delete alive.endedAt

  return { ...withoutPlan(plans, move.from), [move.to]: alive }
}

// The store once a session ended: its open plan may now be taken up by a new session in the project.
export function endedPlans(plans: Plans, at: { session: string; now: number }): Plans {
  const kept = plans[at.session]

  return kept === undefined ? plans : { ...plans, [at.session]: { ...kept, endedAt: at.now } }
}

function stepLine(step: StoredStep): string {
  return `\n- ${clip(step.title, STEP_TITLE_MAX)}${step.status === 'in_progress' ? ' (in progress)' : ''}`
}

// At most SECTION_MAX characters: as many open steps as fit, then how many more there are.
export function sectionText(plan: { title: string; steps: readonly StoredStep[] }, cause: CarryCause): string {
  const done = plan.steps.filter(step => step.status === 'completed').length
  const open = plan.steps.filter(step => step.status !== 'completed')
  const head = `${LEAD[cause]}\nPlan: ${clip(plan.title, STEP_TITLE_MAX)}, ${done} of ${plan.steps.length} steps done. Open steps:`
  const tail = `\n${TAIL}`
  const lines: string[] = []
  for (const [k, step] of open.entries()) {
    const more = `\n- and ${open.length - k - 1} more`
    const line = stepLine(step)
    const reserve = k === open.length - 1 ? 0 : more.length
    if (head.length + lines.join('').length + line.length + reserve + tail.length > SECTION_MAX) {
      lines.push(`\n- and ${open.length - k} more`)
      break
    }
    lines.push(line)
  }

  return head + lines.join('') + tail
}

// The kept steps as a task list, so the pane, the hub and the finish card know the plan again.
export function restoredTasks(plan: StoredPlan): PlanTask[] {
  return plan.steps.map((step, k) => ({ id: `${RESTORED}${k}`, subject: step.title, status: step.status }))
}

// A task list brought back from disk gives way to the first task the model creates.
export const withoutRestored = (tasks: PlanTask[]): PlanTask[] => tasks.filter(task => !task.id.startsWith(RESTORED))
