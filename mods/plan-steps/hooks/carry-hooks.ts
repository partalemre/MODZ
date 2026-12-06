import { atom, read, update } from 'claude-code'
import type { EngineInterface, On } from 'claude-code'

import { endedPlans, freshPlan, keptPlans, movedPlan, ownPlan, plansOf, restoredTasks, SECTION_ID, sectionText, signatureOf, STORE_KEY } from './carry'
import type { CarryCause, Owner, Plans } from './carry'
import { isSame } from './kit/same'
import { resolvePlan } from './match'
import type { Plan } from './match'
import type { PlanDoc, PlanTask, StoredPlan, StoredStep } from '../types'

// The engine reads each module's use of the mod's values from that module's own source.
const carriedAtom = atom({ plugin: 'plan-steps', key: 'carried' } as const, null)
const dismissedAtom = atom({ plugin: 'plan-steps', key: 'dismissed' } as const, null)
const docAtom = atom({ plugin: 'plan-steps', key: 'doc' } as const, null)
const tasksAtom = atom({ plugin: 'plan-steps', key: 'tasks' } as const, [])

// The plan outliving the conversation (carry.ts is the pure half): kept in $.store whenever it changes,
// brought back into a conversation that starts empty, and carried by one short system prompt section after
// a compaction, a /clear or a new session. This file talks to the rest of the mod through $.state alone.

const reason = (error: unknown): string => (error instanceof Error ? error.message : 'unknown')

const isOpenPlan = (plan: Plan | null): plan is Plan => plan !== null && plan.steps.some(step => step.status !== 'completed')

async function currentPlan($: EngineInterface): Promise<Plan | null> {
  return resolvePlan(await read($, tasksAtom), await read($, docAtom))
}

// The session and its project root, not the repository's: a worktree has its own plan, and parallel
// worktrees would otherwise overwrite each other's.
async function ownerOf($: EngineInterface): Promise<Owner | null> {
  try {
    return { root: await $.session.root(), session: await $.session.id() }
  } catch (error) {
    $.ui.log(`plan-steps: no session or project root (${reason(error)})`, { to: 'debug' })

    return null
  }
}

async function readPlans($: EngineInterface): Promise<Plans> {
  return plansOf(await $.store.get(STORE_KEY))
}

// Writes only when the kept plans changed. A failing store costs the carrying alone.
async function changePlans($: EngineInterface, change: (plans: Plans) => Plans): Promise<void> {
  try {
    const before = await readPlans($)
    const next = change(before)
    if (!isSame(before, next)) await $.store.set(STORE_KEY, next)
  } catch (error) {
    $.ui.log(`plan-steps: could not keep the plan (${reason(error)})`, { to: 'debug' })
  }
}

// The values a state.set hook was handed win over a read, which sees its dispatch's moment.
type Written = { tasks?: PlanTask[]; doc?: PlanDoc | null }

async function keepPlan($: EngineInterface, written: Written): Promise<void> {
  const owner = await ownerOf($)
  if (owner === null) return
  const plan = resolvePlan(written.tasks ?? (await read($, tasksAtom)), written.doc === undefined ? await read($, docAtom) : written.doc)
  const seen = { owner, plan, dismissed: await read($, dismissedAtom), now: await $.clock.now() }
  await changePlans($, plans => keptPlans(plans, seen))
}

// Freezes the section once per event: the same text on every request after, so the prompt cache holds.
async function arm($: EngineInterface, plan: { title: string; steps: readonly StoredStep[] }, cause: CarryCause): Promise<void> {
  const signature = signatureOf(plan.steps)
  if ((await read($, dismissedAtom)) === signature) return
  const carried = { text: sectionText(plan, cause), signature, at: await $.clock.now() }
  await update($, carriedAtom, () => carried)
}

// The plan this conversation may take up: after a /clear its own (kept under the id that just ended, else the
// project's entry from before plans had owners, most likely this chat's), in a new session the newest one of the
// project whose session has ended.
async function planToTake($: EngineInterface, owner: Owner, from: string | null): Promise<{ session: string; plan: StoredPlan } | null> {
  const plans = await readPlans($)
  const now = await $.clock.now()
  if (from === null) return freshPlan(plans, { root: owner.root, now })
  const at = [from, owner.root].find(session => ownPlan(plans, { session, now }) !== null)

  return at === undefined ? null : { session: at, plan: plans[at] as StoredPlan }
}

// A chat come back (resumed, or picked with /resume) is alive again: its kept plan loses its end stamp, so no
// new chat in the project takes it from under it.
async function wake($: EngineInterface): Promise<void> {
  const owner = await ownerOf($)
  if (owner !== null) await changePlans($, plans => movedPlan(plans, { from: owner.session, to: owner.session }))
}

// An empty conversation gets its plan back, as the task list and as the section. The plan moves under this
// session first, so the task list written next keeps its time. The `carried` write tells the register file to
// bring the pane, the status line and the hub up to date.
async function restore($: EngineInterface, cause: CarryCause, from: string | null = null): Promise<void> {
  const owner = await ownerOf($)
  if (owner === null) return
  try {
    const taken = await planToTake($, owner, from)
    if (taken === null || (await read($, dismissedAtom)) === signatureOf(taken.plan.steps)) return
    await changePlans($, plans => movedPlan(plans, { from: taken.session, to: owner.session }))
    await update($, tasksAtom, () => restoredTasks(taken.plan))
    await arm($, taken.plan, cause)
  } catch (error) {
    $.ui.log(`plan-steps: could not bring the plan back (${reason(error)})`, { to: 'debug' })
  }
}

// A new process with nothing said yet; a resumed session, or a reload, already holds its plan.
async function isEmptyConversation($: EngineInterface): Promise<boolean> {
  try {
    return (await $.session.turns()) === 0 && (await currentPlan($)) === null
  } catch (error) {
    $.ui.log(`plan-steps: turns not readable (${reason(error)})`, { to: 'debug' })

    return false
  }
}

// The session ended for good (not a /clear): its open plan may now be taken up by a new session in the project.
// Called from the register file's session.end hook, the mod's one hook on that event without a matcher.
export async function leavePlan($: EngineInterface, session: string): Promise<void> {
  const now = await $.clock.now()
  await changePlans($, plans => endedPlans(plans, { session, now }))
}

function keeping(on: On): void {
  // Every change of the task list or the plan document, whoever made it.
  on('state.set', { plugin: 'plan-steps', key: 'tasks' }, async ($, e, next) => {
    const done = await next(e)
    await keepPlan($, { tasks: e.value })

    return done
  }).catch(($, e, next) => next(e))

  on('state.set', { plugin: 'plan-steps', key: 'doc' }, async ($, e, next) => {
    const done = await next(e)
    await keepPlan($, { doc: e.value })

    return done
  }).catch(($, e, next) => next(e))
}

function bringingBack(on: On): void {
  // The register file's own session.start hook takes every start; this one only a person's session.
  on('session.start', { isInteractive: true }, async ($, e, next) => {
    const done = await next(e)
    if (await isEmptyConversation($)) await restore($, 'fresh')
    else await wake($)

    return done
  }).catch(($, e, next) => next(e))

  // The register file emptied the left chat's plan before `next`; the process goes on as the picked chat.
  on('session.end', { reason: 'resume' }, async ($, e, next) => {
    const done = await next(e)
    await wake($)

    return done
  }).catch(($, e, next) => next(e))

  // After the register file's reset (it runs before `next`), whichever way round the two hooks sit. The
  // process goes on under a new id: the plan kept under the ending one is this conversation's own.
  on('session.end', { reason: 'clear' }, async ($, e, next) => {
    const done = await next(e)
    await restore($, 'clear', e.sessionId)

    return done
  }).catch(($, e, next) => next(e))

  on('session.compact', async ($, e, next) => {
    const result = await next(e)
    if (e.agentId !== undefined || e.trigger === 'precompute' || result.messages === undefined) return result
    const plan = await currentPlan($)
    if (isOpenPlan(plan)) await arm($, { title: plan.source, steps: plan.steps }, 'compact')

    return result
  }).catch(($, e, next) => next(e))
}

export function wireCarry(on: On): void {
  keeping(on)
  bringingBack(on)

  // The section rides every request until the plan is done, marked done or replaced by another one.
  on('prompt.compose', async ($, e, next) => {
    const composed = await next(e)
    const carried = await read($, carriedAtom)
    if (carried === null) return composed
    const plan = await currentPlan($)
    if (!isOpenPlan(plan) || signatureOf(plan.steps) !== carried.signature) return composed
    if ((await read($, dismissedAtom)) === carried.signature) return composed

    return { sections: [...composed.sections, { id: SECTION_ID, text: carried.text, scope: 'session' as const }] }
  }).catch(($, e, next) => next(e))
}
