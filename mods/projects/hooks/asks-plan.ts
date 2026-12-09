import type { SubStep, TaskStatus } from '../types'

// A chat's step lists replayed call by call, with the times the calls were made. The rules are plan-steps' own
// (mods/plan-steps/hooks/tasks.ts fromDeskPlan/replayDesk, progress.ts isNewList), and a helper's step follows
// savvy-progress (mods/savvy-progress/hooks/agents.ts MOVE_GRACE_MS); a mod cannot import another's hooks, so the
// few lines are copied here. A list belongs to the ask whose turn built it; later turns that only move it on change
// that ask's list, so a list's steps keep their places as the chat grows.

export const DESK_PLAN = 'mcp__ccd_turn__update_plan'
export const DESK_WRAP_UP = 'mcp__ccd_turn__wrap_up'
const TODO = 'TodoWrite'
const TASK_CREATE = 'TaskCreate'
const TASK_UPDATE = 'TaskUpdate'
const LIST_CALLS = new Set([DESK_PLAN, DESK_WRAP_UP, TODO, TASK_CREATE, TASK_UPDATE])
// savvy-progress MOVE_GRACE_MS: a helper launched just before the plan moves on serves the step it moved to.
const MOVE_GRACE_MS = 2 * 60_000
const SUBS_MAX = 12
const KEEP_SHARE = 0.5

// `spansWait`: the step was under way while the chat waited for the owner, so its time is not work time and is unknown.
export type Track = { subject: string; status: TaskStatus; startedMs: number | null; finishedMs: number | null; spansWait: boolean; tools: number; subs: SubStep[]; moreSubs: number }
export type TrackList = { owner: number; intro: string; isDesk: boolean; steps: Track[] }
type Tie = { toolUseId: string; atMs: number; step: Track | null }
export type PlanState = { lists: TrackList[]; ties: Tie[]; isWrapPending: boolean }
type Item = { subject: string; status: TaskStatus }
type Input = Record<string, unknown>

export const isListCall = (name: string): boolean => LIST_CALLS.has(name)
export const emptyPlan = (): PlanState => ({ lists: [], ties: [], isWrapPending: false })

const statusOf = (value: unknown): TaskStatus => (value === 'completed' || value === 'in_progress' ? value : 'pending')
const fresh = (subject: string): Track => ({ subject, status: 'pending', startedMs: null, finishedMs: null, spansWait: false, tools: 0, subs: [], moreSubs: 0 })
const currentList = (state: PlanState): TrackList | undefined => state.lists.at(-1)

// plan-steps progress.ts `moved`: a step begun again keeps its first start; one sent back to pending loses it.
function move(track: Track, status: TaskStatus, atMs: number): void {
  if (track.status === status) return
  if (status === 'in_progress') {
    if (track.startedMs === null) track.spansWait = false
    track.startedMs = track.startedMs ?? atMs
    track.finishedMs = null
  } else if (status === 'completed') {
    track.finishedMs = atMs
  } else {
    track.startedMs = null
    track.finishedMs = null
  }
  track.status = status
}

/** The step under way; of several, the one begun last (plan-steps progress.ts currentIndex). */
export function stepUnderWay(state: PlanState): Track | undefined {
  const steps = currentList(state)?.steps ?? []

  return steps.filter(step => step.status === 'in_progress').sort((a, b) => (b.startedMs ?? 0) - (a.startedMs ?? 0))[0]
}

// plan-steps progress.ts isNewList: the list was replaced, not moved on.
function isNewList(before: readonly Track[], after: readonly Item[]): boolean {
  const titles = new Set(after.map(item => item.subject.trim()))
  const kept = before.filter(step => titles.has(step.subject.trim())).length
  if (kept === before.length) return false

  return before.every(step => step.status === 'completed') || kept < before.length * KEEP_SHARE
}

function setWhole(state: PlanState, spec: { items: Item[]; scope: unknown; intro: unknown; isDesk: boolean; owner: number; atMs: number }): void {
  const list = currentList(state)
  const isNew = list === undefined || spec.scope === 'new_task' || list.steps.every(step => step.status === 'completed') || isNewList(list.steps, spec.items)
  const target = isNew || list === undefined ? { owner: spec.owner, intro: '', isDesk: spec.isDesk, steps: [] } : list
  if (isNew) state.lists.push(target)
  const unused = [...target.steps]
  target.steps = spec.items.map(item => {
    const at = unused.findIndex(step => step.subject === item.subject)
    const track = at >= 0 ? (unused.splice(at, 1)[0] as Track) : fresh(item.subject)
    move(track, item.status, spec.atMs)

    return track
  })
  if (typeof spec.intro === 'string' && spec.intro.trim() !== '') target.intro = spec.intro.trim()
}

const itemsOf = (value: unknown, field: string): Item[] => (Array.isArray(value) ? value : [])
  .map((one: Record<string, unknown>) => ({ subject: String(one?.[field] ?? '').trim(), status: statusOf(one?.status) }))
  .filter(item => item.subject !== '')

// tasks.ts fromDeskPlan without `items`: `advance` finishes the step under way and starts the next pending after it;
// `done`/`start` are 1-based, and a `start` sends the step that was under way back to pending.
function moveDesk(steps: Track[], input: Input, atMs: number): void {
  if (input.advance === true) {
    const current = steps.findIndex(step => step.status === 'in_progress')
    const next = steps.findIndex((step, index) => index > current && step.status === 'pending')
    if (current >= 0) move(steps[current] as Track, 'completed', atMs)
    if (next >= 0) move(steps[next] as Track, 'in_progress', atMs)

    return
  }
  const done = new Set(Array.isArray(input.done) ? input.done.filter(Number.isInteger).map(n => (n as number) - 1) : [])
  const start = Number.isInteger(input.start) ? (input.start as number) - 1 : -1
  steps.forEach((step, index) => {
    if (done.has(index)) move(step, 'completed', atMs)
    else if (index === start) move(step, 'in_progress', atMs)
    else if (start !== -1 && step.status === 'in_progress') move(step, 'pending', atMs)
  })
}

function createTask(state: PlanState, input: Input, at: { owner: number; atMs: number }): void {
  const list = currentList(state)
  const subject = String(input.subject ?? '').trim()
  if (subject === '') return
  if (list === undefined || list.isDesk || list.steps.every(step => step.status === 'completed')) state.lists.push({ owner: at.owner, intro: '', isDesk: false, steps: [fresh(subject)] })
  else list.steps.push(fresh(subject))
}

// leftoff.ts reads TaskUpdate's id as its place in the list, as the tool numbers new tasks.
function updateTask(state: PlanState, input: Input, atMs: number): void {
  const step = currentList(state)?.steps[Number(input.taskId) - 1]
  if (step !== undefined && input.status !== undefined && input.status !== 'deleted') move(step, statusOf(input.status), atMs)
}

// savvy-progress agents.ts servedStep: within the grace a helper whose step was ticked off, or whose list was
// replaced, serves the step now under way.
function rehome(state: PlanState, atMs: number): void {
  const current = stepUnderWay(state)
  const steps = currentList(state)?.steps ?? []
  for (const tie of state.ties) {
    if (tie.step === null || current === undefined || tie.step === current || atMs - tie.atMs > MOVE_GRACE_MS) continue
    if (tie.step.status === 'completed' || !steps.includes(tie.step)) tie.step = current
  }
}

/** One list call applied; `owner` is the ask whose turn made it. */
export function applyListCall(state: PlanState, call: { name: string; input: Input; owner: number; atMs: number }): void {
  const { name, input, owner, atMs } = call
  state.isWrapPending = name === DESK_WRAP_UP
  if (name === DESK_PLAN && Array.isArray(input.items)) setWhole(state, { items: itemsOf(input.items, 'content'), scope: input.scope, intro: input.intro, isDesk: true, owner, atMs })
  else if (name === DESK_PLAN) moveDesk(currentList(state)?.steps ?? [], input, atMs)
  else if (name === TODO) setWhole(state, { items: itemsOf(input.todos, 'content'), scope: undefined, intro: undefined, isDesk: false, owner, atMs })
  else if (name === TASK_CREATE) createTask(state, input, { owner, atMs })
  else if (name === TASK_UPDATE) updateTask(state, input, atMs)
  rehome(state, atMs)
}

/** A call that is not a list call, counted on the step under way. */
export function addWork(state: PlanState, sub: SubStep): void {
  const step = stepUnderWay(state)
  if (step === undefined) return
  step.tools += 1
  if (step.subs.length < SUBS_MAX) step.subs.push(sub)
  else step.moreSubs += 1
}

export function addHelper(state: PlanState, toolUseId: string, atMs: number): void {
  state.ties.push({ toolUseId, atMs, step: stepUnderWay(state) ?? null })
}

// tasks.ts replayDesk/isLastStepLeft: the app ticks its list off when the turn ends: all of it after a closing
// wrap-up, else the last step when only it is left.
export function endTurn(state: PlanState, endMs: number): void {
  const list = currentList(state)
  if (list !== undefined && list.isDesk) {
    const last = list.steps.at(-1)
    const isLastLeft = last?.status === 'in_progress' && list.steps.slice(0, -1).every(step => step.status === 'completed')
    if (state.isWrapPending) for (const step of list.steps) move(step, 'completed', endMs)
    else if (isLastLeft && last !== undefined) move(last, 'completed', endMs)
  }
  state.isWrapPending = false
}

/** His new message: a step still under way waited for him, and the chat was idle meanwhile, so its time is unknown. */
export function waitForHim(state: PlanState): void {
  for (const list of state.lists) for (const step of list.steps) if (step.status === 'in_progress') step.spansWait = true
}

/** The helper calls tied to each step, by step. */
export function helpersByStep(state: PlanState): Map<Track, string[]> {
  const byStep = new Map<Track, string[]>()
  for (const tie of state.ties) if (tie.step !== null) byStep.set(tie.step, [...(byStep.get(tie.step) ?? []), tie.toolUseId])

  return byStep
}
