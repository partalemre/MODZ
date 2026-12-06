import { atom, read, update } from 'claude-code'
import type { EngineInterface, On, Register } from 'claude-code'

import { hasRunningAgent, isShown, planState, STALE_MS } from './freshness'
import { withoutRestored } from './carry'
import { leavePlan, wireCarry } from './carry-hooks'
import { wireFinish } from './finish-hooks'
import { HUB_PANE, hubOf, isShowing } from './hub'
import type { CurrentStep, HubShown } from './hub'
import { resolvePlan } from './match'
import type { Plan } from './match'
import { noteCall, resetNudge, wireNudge } from './nudge'
import { wirePane } from './pane-hook'
import { baseName } from './parse'
import { addAgent, addFile, currentIndex, freshTracks, isNewList, observe, progressOf, settleAgents } from './progress'
import { approvedDoc, fileDoc, isReplacing, mayHoldPlan, statusText } from './plan'
import { createdId, createTask, finished, fromDeskPlan, fromTodos, isLastStepLeft, replayDesk, updateTask } from './tasks'
import type { HubCard, PlanDoc, PlanTask, StepTrack } from '../types'
import { setLang } from './kit/lang'
import { words } from './words'

// The engine reads each module's use of the mod's values from that module's own source.
const docAtom = atom({ plugin: 'plan-steps', key: 'doc' } as const, null)
const tasksAtom = atom({ plugin: 'plan-steps', key: 'tasks' } as const, [])
const tracksAtom = atom({ plugin: 'plan-steps', key: 'tracks' } as const, {})

const EDIT_TOOLS = ['Edit', 'Write', 'MultiEdit', 'NotebookEdit']
const FILE_TOOLS = ['Read', ...EDIT_TOOLS]
const LIVE_AGENT = ['async_launched', 'teammate_spawned']
const DESK_PLAN = 'mcp__ccd_turn__update_plan'
const DESK_WRAP_UP = 'mcp__ccd_turn__wrap_up'
const hubRef = { plugin: 'plan-steps', key: 'hub' } as const

type Timer = { cancel: () => void }

// Session-local facts. `isSettled`: a finished plan's status line was cleared. `touchedAt`: the last
// time the plan or the step under way moved; `quiet` re-checks the status line once that goes stale.
const flags = { cwd: '', isWrapUpPending: false, isDeskList: false, isStatusLine: false, isSettled: false, touchedAt: -1, quiet: null as Timer | null, status: null as string | undefined | null }

// Every sync recomputes the status line; it is sent only when its words change.
function showStatus($: EngineInterface, text: string | undefined): void {
  if (text === flags.status) return
  flags.status = text
  $.ui.status(text)
}

type Ran = { deny?: unknown; isError?: unknown; result?: unknown }
type Call = { tool: string; tool_use_id: string; agentId?: string } & Record<string, unknown>

function isOk(ran: Ran): boolean {
  return ran.deny === undefined && ran.isError !== true
}

function relative(path: string): string {
  return flags.cwd !== '' && path.startsWith(`${flags.cwd}/`) ? path.slice(flags.cwd.length + 1) : path
}

async function currentPlan($: EngineInterface): Promise<Plan | null> {
  return resolvePlan(await read($, tasksAtom), await read($, docAtom))
}

// The step under way and when it began, for the hub's own face.
function currentStep(plan: Plan, tracks: Record<string, StepTrack>): CurrentStep | null {
  const step = plan.steps[currentIndex(plan.steps, tracks)]

  return step === undefined ? null : { title: step.title, startedAt: tracks[step.key]?.startedAt ?? null }
}

// The MODZ main panel's card (DESIGN.md §9), written only when what it shows changes.
async function writeHub($: EngineInterface, shown: HubShown): Promise<void> {
  if (isShowing((await $.state.get(hubRef)).value, shown)) return
  const card: HubCard = { pane: HUB_PANE, ...shown, at: await $.clock.now() }
  await $.state.set(hubRef, card)
}

// Re-reads the plan, stamps status changes with the time, and refreshes the status line: only a
// plan under way (or just finished) is on it; one not started or gone stale stays in the pane.
async function sync($: EngineInterface): Promise<void> {
  const plan = await currentPlan($)
  const now = await $.clock.now()
  const tracks = await update($, tracksAtom, before => (plan === null ? before : observe(before, plan.steps, now)))
  const progress = plan === null ? null : progressOf(plan)
  const state = planState(plan, { now, touchedAt: flags.touchedAt, isBusy: hasRunningAgent(tracks) })
  if (progress === null || progress.done < progress.total) flags.isSettled = false
  // The session strip already shows the plan; the footer line repeats it only when asked.
  showStatus($, !flags.isStatusLine || flags.isSettled || !isShown(state) ? undefined : statusText(plan, tracks))
  await writeHub($, hubOf(progress, state, plan === null ? null : currentStep(plan, tracks)))
}

// The plan moved: it is fresh again, and goes quiet if nothing moves it for STALE_MS.
async function touch($: EngineInterface): Promise<void> {
  flags.touchedAt = await $.clock.now()
  flags.quiet?.cancel()
  flags.quiet = $.clock.after(STALE_MS, () => void sync($))
}

// A list that replaces the plan drops the old steps' times and files, so a new step of an old title starts clean.
async function setTasks($: EngineInterface, change: (tasks: PlanTask[]) => PlanTask[]): Promise<void> {
  const before = await read($, tasksAtom)
  const after = await update($, tasksAtom, change)
  if (isNewList(before, after)) await update($, tracksAtom, freshTracks)
  resetNudge()
  await touch($)
  await sync($)
}

async function offerDoc($: EngineInterface, doc: PlanDoc | null, isRead = false): Promise<void> {
  if (doc === null || !isReplacing(await read($, docAtom), doc, isRead)) return
  await update($, docAtom, () => doc)
  await touch($)
  await sync($)
}

// Edits and agents count toward the step under way, if one is.
async function onCurrent($: EngineInterface, change: (track: StepTrack) => StepTrack): Promise<void> {
  const plan = await currentPlan($)
  if (plan === null) return
  let isMoved = false
  await update($, tracksAtom, tracks => {
    const step = plan.steps[currentIndex(plan.steps, tracks)]
    const track = step === undefined ? undefined : tracks[step.key]
    if (step === undefined || track === undefined) return tracks
    isMoved = true

    return { ...tracks, [step.key]: change(track) }
  })
  if (isMoved) await revive($)
}

// Work on the step under way keeps the plan fresh; a plan that had gone stale comes back.
async function revive($: EngineInterface): Promise<void> {
  const wasStale = (await $.clock.now()) - flags.touchedAt >= STALE_MS
  await touch($)
  if (wasStale) await sync($)
}

async function afterFile($: EngineInterface, call: Call): Promise<void> {
  const path = call.file_path ?? call.notebook_path
  if (typeof path !== 'string') return
  if (EDIT_TOOLS.includes(call.tool)) await onCurrent($, track => addFile(track, relative(path)))
  // A helper reading a plan (another chat's, one it reviews) does not make it this chat's plan; one it writes does.
  const isHelperRead = call.agentId !== undefined && !EDIT_TOOLS.includes(call.tool)
  if (isHelperRead || !mayHoldPlan(path)) return
  try {
    await offerDoc($, fileDoc(path, await $.fs.read(path)), !EDIT_TOOLS.includes(call.tool))
  } catch (error) {
    $.ui.log(`plan-steps: could not read ${baseName(path)} (${error instanceof Error ? error.message : 'unknown'})`, { to: 'debug' })
  }
}

// The desktop list as the main conversation's earlier update_plan and wrap_up calls built it; [] if unreadable.
async function deskTasks($: EngineInterface, skipId?: unknown, isTurnOver = false): Promise<PlanTask[]> {
  try {
    const uses = (await $.session.messages()).flatMap(message => (message.role === 'assistant' ? (message.toolUses ?? []) : []))
    const calls = uses.filter(use => (use.tool === DESK_PLAN || use.tool === DESK_WRAP_UP) && use.tool_use_id !== skipId && use.isError !== true)

    return replayDesk(calls.map(use => ({ isWrapUp: use.tool === DESK_WRAP_UP, plan: use.input })), { isTurnOver })
  } catch (error) {
    $.ui.log(`plan-steps: transcript not readable (${error instanceof Error ? error.message : 'unknown'})`, { to: 'debug' })

    return []
  }
}

// The task list is the main loop's own (TodoWrite); TaskCreate/TaskUpdate share one list across loops.
async function afterTasks($: EngineInterface, call: Call, ran: Ran): Promise<void> {
  const isMainLoop = call.agentId === undefined
  if (call.tool === 'TodoWrite' && isMainLoop) {
    flags.isDeskList = false
    await setTasks($, () => fromTodos(call.todos))
  }
  if (call.tool === DESK_PLAN && isMainLoop) {
    flags.isDeskList = true
    const before = await deskTasks($, call.tool_use_id)
    await setTasks($, tasks => fromDeskPlan(before.length > 0 ? before : tasks, call))
  }
  // The app ticks its list off when the turn ends after a wrap-up (turn.complete below), not at the call itself.
  if (call.tool === DESK_WRAP_UP && isMainLoop) flags.isWrapUpPending = true
  if (call.tool === 'TaskCreate') {
    const subject = String(call.subject ?? '')
    await setTasks($, tasks => createTask(withoutRestored(tasks), { id: createdId(ran.result, withoutRestored(tasks)), subject }))
  }
  if (call.tool === 'TaskUpdate') await setTasks($, tasks => updateTask(tasks, { taskId: call.taskId, subject: call.subject, status: call.status }))
}

async function startAgent($: EngineInterface, call: Call): Promise<void> {
  const description = String(call.description ?? call.subagent_type ?? words().subagent)
  await onCurrent($, track => addAgent(track, { key: call.tool_use_id, description, isRunning: true, agentId: null }))
}

// A background agent runs on after its call returns; its loop's turn.complete ends it.
async function endAgent($: EngineInterface, call: Call, ran: Ran): Promise<void> {
  const record = ran.result as { agentId?: unknown; agent_id?: unknown; status?: unknown } | undefined
  const id = record?.agentId ?? record?.agent_id
  const isLive = isOk(ran) && LIVE_AGENT.includes(String(record?.status))
  const patch = { isRunning: isLive, agentId: typeof id === 'string' ? id : null }
  await update($, tracksAtom, tracks => settleAgents(tracks, agent => agent.key === call.tool_use_id, patch))
}

async function onToolCall<R extends Ran>($: EngineInterface, call: Call, run: () => Promise<R>): Promise<R> {
  if (call.tool === 'Agent') await startAgent($, call)
  await noteCall($, call)
  const ran = await run()
  if (call.tool === 'Agent') await endAgent($, call, ran)
  if (!isOk(ran)) return ran
  if (FILE_TOOLS.includes(call.tool)) await afterFile($, call)
  else if (call.tool === 'ExitPlanMode') await offerDoc($, approvedDoc(ran.result))
  else await afterTasks($, call, ran)

  return ran
}

// The document goes first: emptied while the document stood, the task list would leave the kept plan (carry-hooks.ts)
// as the bare document, every step back to not started, and /clear would bring that back.
async function reset($: EngineInterface): Promise<void> {
  await update($, docAtom, () => null)
  await update($, tasksAtom, () => [])
  await update($, tracksAtom, () => ({}))
  flags.isSettled = false
  flags.quiet?.cancel()
  flags.quiet = null
  showStatus($, undefined)
  await writeHub($, hubOf(null, 'none'))
}

function lifecycle(on: On): void {
  on('session.start', async ($, e, next) => {
    // The interface language (kit/lang.ts). Spelled out: the engine admits an env read by a literal name only.
    setLang(await $.env.get('MODZ_LANG').catch(() => undefined))
    flags.cwd = e.cwd.replace(/\/$/, '')
    flags.status = null
    // A resumed or restarted session holds its desktop list only in the transcript. When it last moved is unknown,
    // so it is not said to run (a days-old plan would read live); the next move of the step brings it back.
    if ((await read($, tasksAtom)).length === 0 && (await $.session.turns().catch(() => 0)) > 0) {
      const rebuilt = await deskTasks($, undefined, true)
      if (rebuilt.length > 0) await update($, tasksAtom, () => rebuilt)
    }
    const plan = await currentPlan($)
    const state = planState(plan, { now: await $.clock.now(), touchedAt: flags.touchedAt })
    await writeHub($, hubOf(plan === null ? null : progressOf(plan), state, plan === null ? null : currentStep(plan, await read($, tracksAtom))))
    try {
      await $.command.register({ name: 'steps', description: words().command })
    } catch {
      $.ui.log('plan-steps: could not register /steps', { to: 'debug' })
    }

    return next(e)
  })

  on('session.end', async ($, e, next) => {
    // A /resume goes on as another chat: the left one's plan must not be kept under the arriving id.
    if (e.reason === 'clear' || e.reason === 'resume') await reset($)
    if (e.reason !== 'clear') await leavePlan($, e.sessionId)

    return next(e)
  }).catch(($, e, next) => next(e))
}

function tracking(on: On): void {
  on('tool.call', ($, e, next) => onToolCall($, e as unknown as Call, () => next(e))).catch(($, e, next) => next(e))

  on('turn.complete', async ($, e, next) => {
    const agentId = e.agentId
    if (agentId !== undefined) {
      await update($, tracksAtom, tracks => settleAgents(tracks, agent => agent.agentId === agentId, { isRunning: false }))
    }
    const isWrapped = agentId === undefined && flags.isWrapUpPending
    if (agentId === undefined) flags.isWrapUpPending = false
    const tasks = await read($, tasksAtom)
    // The app also ticks off the desktop list's last step left under way when the turn ends normally ("leave the
    // last step in_progress"); kept open, the finish guard sent "continue the plan" for a step already done.
    const isLastLeft = flags.isDeskList && isLastStepLeft(tasks)
    if ((isWrapped || isLastLeft) && agentId === undefined && e.reason === 'answer' && tasks.length > 0) await setTasks($, finished)

    return next(e)
  }).catch(($, e, next) => next(e))

  // A finished plan keeps its line until the person moves on.
  on('prompt.submit', async ($, e, next) => {
    flags.isWrapUpPending = false
    flags.isSettled = (await currentPlan($))?.steps.every(step => step.status === 'completed') ?? false
    if (flags.isSettled) await sync($)

    return next(e)
  }).catch(($, e, next) => next(e))

  // A plan brought back from disk (carry-hooks.ts) is the plan again: its steps, line and hub card.
  on('state.set', { plugin: 'plan-steps', key: 'carried' }, async ($, e, next) => {
    const done = await next(e)
    if (e.value !== null) await sync($)

    return done
  }).catch(($, e, next) => next(e))
}

export const register: Register = (on, options) => {
  flags.isStatusLine = options.statusLine === true
  lifecycle(on)
  tracking(on)
  wireCarry(on)
  wireFinish(on, { touchedAt: () => flags.touchedAt, isStrict: options.holdFinish === true })
  wirePane(on, { touchedAt: () => flags.touchedAt })
  wireNudge(on)
}
