import type { AgentRun, PlanStep, ThreadTurn } from '../types'
import { clip, norm, toolDetail, toolName, toolTarget } from './format'
import { plainLang } from './i18n'
import { answeredOf } from './crew-state'
import { nextLook } from './identity'
import { plainCall, purposeOf } from './kit/plain'
import { settled, tradeOfCall, tradeOfTask } from './trade'
import { workKindOf } from './work-kind'
import { outsideEnded, outsideOf } from './outside'
import { costOf, tokensOf, windowOf } from './pricing'
import type { Usage } from './pricing'
import { applyTaskTool } from './tasks'

// Pure updates of the agent list; the hooks in events.ts feed them what the engine reports.

const BRIEF_MAX = 800
const ANSWER_MAX = 1500
// The conversation keeps its latest turns; the task it was handed stays above them as `brief`.
const THREAD_MAX = 12

export type Spawn = {
  id: string
  agentId?: string
  toolUseId?: string
  parentId?: string
  type: string
  description: string
  model: string
  effort?: string
  brief?: string
  isAsked?: boolean
  planStep?: PlanStep
  at: number
}

/** The step under way in a plan as the plan-steps mod keeps it, or none: where an agent sent out now belongs. */
export function planStepOf(plan: unknown): PlanStep | undefined {
  const steps = Array.isArray(plan) ? (plan as { subject?: unknown; status?: unknown }[]) : []
  const at = steps.findIndex(step => step?.status === 'in_progress')
  const subject = steps[at]?.subject

  return typeof subject === 'string' ? { subject, at: at + 1, of: steps.length } : undefined
}

// Helpers the main loop sends out just before it moves the plan on (it often moves it in its next message) serve the
// step it moved to. Only a move within MOVE_GRACE_MS of the launch counts: a step ticked off later was the helper's own.
// A plan that no longer holds a helper's step was replaced by a new one: launched just before, the helper serves the
// new plan's step under way (until one is under way its old step is held out of sight, so the next update can re-home
// it: shown, "Adım 2/7" stood beside a plan of four); launched long before, it serves no step of this plan. A kept step
// is renumbered where the plan now holds it. The same list when nothing moves.
export const MOVE_GRACE_MS = 2 * 60_000

type PlanRow = { subject?: unknown; status?: unknown }

type PlanNow = { steps: readonly PlanRow[]; current: PlanStep | undefined; now: number }

type Served = { planStep?: PlanStep; heldStep?: PlanStep }

function servedStep(run: AgentRun, { steps, current, now }: PlanNow): Served {
  const own = run.planStep ?? run.heldStep
  if (run.status !== 'running' || own === undefined) return { planStep: run.planStep, heldStep: run.heldStep }
  const isEarly = now - run.startedAt <= MOVE_GRACE_MS
  const index = steps.findIndex(one => one?.subject === own.subject)
  if (index === -1) {
    if (!isEarly || steps.length === 0) return {}
    return current === undefined ? { heldStep: own } : { planStep: current }
  }
  if (steps[index]?.status === 'completed' && isEarly && current !== undefined) return { planStep: current }

  return { planStep: own.at === index + 1 && own.of === steps.length ? own : { subject: own.subject, at: index + 1, of: steps.length } }
}

export function movedOn(list: AgentRun[], plan: unknown, now: number): AgentRun[] {
  const current = planStepOf(plan)
  const steps: readonly PlanRow[] = Array.isArray(plan) ? plan : []
  const next = list.map(run => servedStep(run, { steps, current, now }))
  const isSame = (run: AgentRun, step: Served | undefined) => step?.planStep === run.planStep && step?.heldStep === run.heldStep
  if (next.every((step, i) => list[i] !== undefined && isSame(list[i], step))) return list

  return list.map((run, i) => (isSame(run, next[i]) ? run : { ...run, planStep: next[i]?.planStep, heldStep: next[i]?.heldStep }))
}

export function addRun(list: AgentRun[], spawn: Spawn): AgentRun[] {
  // A courier's card names its worker, so its task drops the "Sol:"/"Neon:" prefix.
  const outside = outsideOf(spawn.description)
  const description = outside?.task ?? spawn.description
  const same = list.filter(a => description && norm(a.description) === norm(description))
  const run: AgentRun = {
    id: spawn.id,
    agentId: spawn.agentId,
    toolUseId: spawn.toolUseId,
    parentId: spawn.parentId,
    type: spawn.type,
    description,
    model: spawn.model,
    effort: spawn.effort,
    brief: spawn.brief?.trim() ? clip(spawn.brief.trim(), BRIEF_MAX) : undefined,
    isAsked: spawn.isAsked,
    planStep: spawn.planStep,
    // A helper is dressed once, for the task it was handed.
    trade: tradeOfTask({ type: spawn.type, description, brief: spawn.brief }),
    status: 'running',
    startedAt: spawn.at,
    contextTokens: 0,
    contextMax: windowOf(spawn.model),
    tokens: 0,
    costUsd: 0,
    steps: 0,
    round: 1 + same.length,
    // A run the roster met first keeps the look it arrived with.
    look: list.find(a => a.id === spawn.id)?.look ?? nextLook(list),
    toolCount: 0,
    outside,
  }
  return [...list.filter(a => a.id !== run.id), run]
}

const withTurn = (a: AgentRun, turn: ThreadTurn): AgentRun => ({ ...a, thread: [...(a.thread ?? []), turn].slice(-THREAD_MAX) })

/** A follow-up the person sent from the card: it waits under the conversation for the next answer. */
export const askedAgain = (a: AgentRun, text: string, at: number): AgentRun => withTurn(a, { from: 'you', text: clip(text.trim(), BRIEF_MAX), at })

export const patchRun = (list: AgentRun[], agentId: string, fn: (a: AgentRun) => AgentRun): AgentRun[] =>
  list.map(a => (a.agentId === agentId ? fn(a) : a))

type StepFacts = { model: string; effort: unknown; usage: Usage }

// One model request of a subagent: its context now, its tokens and cost so far. It wakes a run as the request goes
// out (`wake`), never as it comes back: a reply that lands after a stop leaves the run stopped.
export const stepUsage = (a: AgentRun, facts: StepFacts): AgentRun => ({
  ...a,
  model: facts.model,
  effort: typeof facts.effort === 'string' ? facts.effort : a.effort,
  contextTokens: tokensOf(facts.usage),
  contextMax: windowOf(facts.model),
  tokens: a.tokens + tokensOf(facts.usage),
  costUsd: a.costUsd + (costOf(facts.model, facts.usage, true) ?? 0),
  steps: a.steps + 1,
})

// An ended helper's steps as the Agents page can still show them: five folded, at most this many once opened.
export const ENDED_HISTORY = 20

/** An ended run as it is kept: its newest steps only. */
export const keptEnded = (a: AgentRun): AgentRun =>
  (a.history?.length ?? 0) > ENDED_HISTORY ? { ...a, history: a.history?.slice(-ENDED_HISTORY) } : a

type EndFacts = { reason: string; at: number; answer?: string; usage?: Usage & { model?: string } }

export const endRun = (a: AgentRun, facts: EndFacts): AgentRun => {
  const isAnswered = facts.reason === 'answer'
  // A reply that was under way when the person stopped it lands after the stop: it does not undo the stop.
  if (isAnswered && a.status === 'failed' && a.endReason === 'aborted') return a
  // A run whose steps went unseen still gets the turn's own sum.
  const usage = a.steps === 0 ? facts.usage : undefined
  const model = usage?.model || a.model
  const answer = facts.answer?.trim() ? clip(facts.answer.trim(), ANSWER_MAX) : undefined
  // A turn's last step and its `turn.complete` both end it: the answer is told once.
  const isTold = a.thread?.at(-1)?.text === answer
  const told = isAnswered && answer && !isTold ? withTurn(a, { from: 'agent', text: answer, at: facts.at }) : a
  // A turn's last step and its `turn.complete` both end it: the second keeps the first's moment.
  const isAgain = isAnswered && a.status === 'done'
  const ended = isAgain ? (a.endedAt ?? facts.at) : facts.at
  return {
    ...keptEnded(told),
    status: isAnswered ? 'done' : 'failed',
    endReason: isAnswered ? undefined : facts.reason,
    endedAt: ended,
    // The engine's word from before the answer says nothing of after it: the next beat reads a fresh one.
    ...(isAnswered ? { answeredAt: isAgain ? (a.answeredAt ?? ended) : facts.at, engine: undefined, misses: 0 } : {}),
    answer: answer ?? a.answer,
    outside: a.outside && outsideEnded(a.outside, isAnswered),
    ...(usage ? { model, tokens: tokensOf(usage), costUsd: costOf(model, usage, false) ?? 0 } : {}),
  }
}

// What the agent is doing now and how many tool calls it made. The main loop was handed no one task, so its job,
// and with it its costume, follows its calls.
export const toolActivity = (a: AgentRun, call: Record<string, unknown>): AgentRun => {
  const tool = String(call.tool ?? '')
  const dressed = a.isMain === true ? settled(a, tradeOfCall(tool, call)) : a

  return {
    ...a,
    toolCount: (a.toolCount || 0) + 1,
    lastTool: toolName(tool),
    lastKind: workKindOf(tool, call),
    trade: dressed.trade,
    tradeTrail: dressed.tradeTrail,
    lastTarget: toolTarget(call) || undefined,
    lastDetail: toolDetail(call) || undefined,
    // The agent's own words for the call lead; the rule-made sentence stands in when it wrote none.
    lastPlain: purposeOf(call) || plainCall(tool, call, plainLang()),
  }
}

export const ownTasks = (a: AgentRun, call: Record<string, unknown>, result: unknown): AgentRun => ({
  ...a,
  todos: applyTaskTool(a.todos ?? [], call, result),
})

export type StepInput = { done?: number; total?: number; note?: string }

// The worker's own report through the `step` tool.
export const stepReport = (a: AgentRun, input: StepInput): AgentRun => {
  const total = Math.max(0, Math.round(input.total ?? a.stepTotal ?? 0))
  const done = Math.max(0, Math.round(input.done ?? a.stepDone ?? 0))
  return { ...a, stepTotal: total, stepDone: total ? Math.min(total, done) : done, stepNote: input.note?.trim() || undefined }
}

/** Anything an agent's own loop reports counts as hearing from it: the quiet check reads this. */
export const heard = (a: AgentRun, at: number): AgentRun => ({ ...a, heardAt: Math.max(a.heardAt ?? 0, at) })

/** Its run has not ended by any event: what a surface says comes from crew-state.ts, not from this. */
export const isRunning = (a: AgentRun): boolean => a.status === 'running'

/**
 * Woken again (a message to it, a request or a call of its own, the harness's notice): at work at once, under its
 * name, one round on, without waiting for its first reply. A stop is no bar: a turn of its own is a new one.
 */
export const wake = (a: AgentRun, at: number): AgentRun =>
  a.isMain === true || (a.status === 'running' && answeredOf(a) === undefined)
    ? a
    : { ...a, status: 'running', endReason: undefined, endedAt: undefined, wokeAt: at, round: a.round + 1, engine: undefined, misses: 0, heardAt: Math.max(a.heardAt ?? 0, at) }

// Long enough to tell apart messages that close with the same sentence (two status notes, each ending "nothing is
// needed from you"): a short message is named by all of it.
const KEY_TAIL = 240
export const KEY_MARK = 'text:'

/**
 * A name for a piece of the main loop's writing, by how it ends: the event that says it was written and the row
 * that draws it carry no id in common, so its last words stand for it. Empty for nothing written.
 */
export function textKey(text: string): string {
  const words = text.replace(/\s+/g, ' ').trim()

  return words === '' ? '' : `${KEY_MARK}${words.slice(-KEY_TAIL)}`
}

/**
 * Whether a row's words are the newest written. A row may hold only the last block of what was written, so the
 * newest need only end with the row's words.
 */
export const isNewestWords = (row: string, newest: string): boolean =>
  row !== '' && newest.startsWith(KEY_MARK) && newest.endsWith(row.slice(KEY_MARK.length))

export const elapsed = (a: AgentRun, at: number): number => (a.endedAt ?? Math.max(at, a.startedAt)) - a.startedAt

export const ctxOf = (a: AgentRun): number =>
  a.contextMax ? Math.min(100, Math.round((a.contextTokens / a.contextMax) * 100)) : 0

export type Totals = { cost: number; tokens: number; time: number }

export const totals = (list: AgentRun[], at: number): Totals => {
  if (!list.length) return { cost: 0, tokens: 0, time: 0 }
  const start = Math.min(...list.map(a => a.startedAt))
  const end = Math.max(...list.map(a => a.endedAt ?? Math.max(at, a.startedAt)))
  return {
    cost: list.reduce((sum, a) => sum + a.costUsd, 0),
    tokens: list.reduce((sum, a) => sum + a.tokens, 0),
    time: end - start,
  }
}
