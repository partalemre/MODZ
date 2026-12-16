import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { AgentRun } from '../types'
import type { StepInput } from './agents'
import { addRun, endRun, heard, movedOn, ownTasks, patchRun, planStepOf, stepReport, stepUsage, textKey, wake } from './agents'
import { isNewFlow, mergeFlow } from './flow'
import { tokensOf } from './pricing'
import { NO_TALLY } from './strip-svg'
import { withReason } from './history'
import { readingOf, trackLimit } from './limit'
import type { LimitReading } from './limit'
import type { ProgressInput } from './flow'
import { deriveJob, joinJob, sealJob } from './job'
import { MAIN_ID, mainAwake, titleOf } from './main-run'
import { STEP_TOOL, TOOL } from './state'
import { currentLang, t } from './i18n'
import type { Lang } from './i18n'
import { TASK_TOOLS, applyTaskTool, openTasks } from './tasks'
import { isSame } from './same'
import { reconcile } from './roster'
import { isOpen, isWorking } from './crew-state'
import { onWakes, noticed } from './wakes'
import { savvyTierOf } from './tiers'
import { moveCrew, withoutGone, writeAgents } from './crew-view'
import { trackCall } from './call-writes'
import { settleOutside } from './outside-spec'
import { isShell, launchOf } from './outside'
import { claimsWith, isNamedByOutput } from './outside-join'
import type { Claim } from './outside-join'

// State refs live in each file that reads them: the scan follows literals, not imports.
// shortcut: kept in session state, so an engine restart starts tokens and time over; cost is the engine's own total.
const tally = atom({ plugin: 'savvy-progress', key: 'tally' } as const, NO_TALLY)
const agents = atom({ plugin: 'savvy-progress', key: 'agents' } as const, [])
const flow = atom({ plugin: 'savvy-progress', key: 'flow' } as const, null)
const job = atom({ plugin: 'savvy-progress', key: 'job' } as const, null)
const now = atom({ plugin: 'savvy-progress', key: 'now' } as const, 0)
const tasks = atom({ plugin: 'savvy-progress', key: 'tasks' } as const, [])
const outsideClaims = atom({ plugin: 'savvy-progress', key: 'outsideClaims' } as const, [])
// Calls that draw no row in the conversation (the app's own lists, this mod's progress): helpers cannot stand there.
const NO_ROW = /^mcp__(ccd_|savvy-progress__)/
const limit = atom({ plugin: 'savvy-progress', key: 'limit' } as const, null)

type On = Parameters<Register>[0]

// The effort an Agent call asked for, held from the call until its spawn picks it up.
// Lost on a reload, harmlessly: the first model request reports the effort again.
const launchEffort = new Map<string, string>()

// What the person asked, held from the prompt until the main loop's first model request names its row after it.
// Lost on a reload, harmlessly: the row then keeps the title it had.
let asked: string | undefined

// Added to the end of each savvy worker's brief. Their system prompt words step reporting
// as a condition and they skip it even with the tool listed; the same request in the brief is followed.
const STEP_BRIEF = `

Progress reporting: before any other work, call \`${STEP_TOOL}\` with \`total\` (your plan in 3-8 steps) and \`done: 0\`; call it again with \`done\` and a few-word \`note\` as each step finishes. It only draws a progress bar.`

// A helper's task list, notes and tool-call descriptions are what its row shows; written in English they leave a Turkish reader out.
const NOTES_IN: Record<Lang, string> = {
  en: '',
  tr: '\n\nWrite your task-list items, progress notes and the description of every tool call in Turkish, in plain words: the person follows them on screen.',
  ru: '\n\nWrite your task-list items, progress notes and the description of every tool call in Russian, in plain words: the person follows them on screen.',
}

async function stamp($: EngineInterface): Promise<number> {
  const at = await $.clock.now()
  await update($, now, () => at)
  return at
}

// The orchestrator's report and the workers' own steps.
function onReports(on: On): void {
  on('tool.call', { tool: TOOL }, async ($, e) => {
    // The flow is the main session's: a call from a worker's loop carries its agentId
    // and changes nothing, or any subagent could rename, finish or reset the flow.
    if (e.agentId) return { result: 'ignored: only the main session reports the flow' }
    const input = e as unknown as ProgressInput
    const prev = await read($, flow)
    // A new flow keeps the list whole (the chat's count never shrinks): it knows its own helpers by when it began.
    const startedAt = isNewFlow(prev, input) ? await $.clock.now() : prev?.startedAt
    const next = await update($, flow, p => ({ ...mergeFlow(p, input), ...(startedAt === undefined ? {} : { startedAt }) }))
    const view = deriveJob({ flow: next, agents: [], job: null, tasks: [] })
    return { result: `ok: ${view?.label ?? ''}` }
  })

  // A worker's own progress: the call runs in the worker's loop, so agentId names it.
  on('tool.call', { tool: STEP_TOOL }, async ($, e) => {
    const agentId = e.agentId
    if (!agentId) return { result: 'ignored: only subagents report steps' }
    const input = e as unknown as StepInput
    const at = await $.clock.now()
    const list = await writeAgents($, all => patchRun(all, agentId, a => heard(stepReport(a, input), at)))
    // A dropped update must not read as a success.
    return { result: list.some(a => a.agentId === agentId) ? 'ok' : `ignored: no panel row for agent ${agentId}` }
  })
}

// The plan as the plan-steps mod keeps it; it throws where that mod is not loaded.
const planOf = async ($: EngineInterface): Promise<unknown> => (await $.state.get({ plugin: 'plan-steps', key: 'tasks' })).value

// Launches: the Agent call's effort, the spawn itself, and where one request ends.
function onLaunches(on: On): void {
  on('tool.call', { tool: 'Agent' }, async ($, e, next) => {
    if (typeof e.effort === 'string' && e.tool_use_id) launchEffort.set(e.tool_use_id, e.effort)
    try {
      return await next(e)
    } finally {
      launchEffort.delete(e.tool_use_id ?? '')
    }
  })

  on('agent.spawn', async ($, e, next) => {
    const isUnbriefed = savvyTierOf(e.subagentType) !== null && !e.prompt.includes(STEP_TOOL)
    const brief = (isUnbriefed ? STEP_BRIEF : '') + NOTES_IN[currentLang()]
    const started = await next(brief === '' ? e : { ...e, prompt: e.prompt + brief })
    if (started.deny !== undefined) return started
    const at = await stamp($)
    const id = started.agentId ?? e.tool_use_id
    const spawn = { id, agentId: started.agentId, toolUseId: e.tool_use_id, parentId: e.parentAgentId, at }
    const who = { type: e.subagentType, description: e.description, brief: e.prompt, model: started.model, effort: launchEffort.get(e.tool_use_id) }
    // The plan belongs to the main loop, so only its own launches are part of a step of it.
    const plan = e.parentAgentId ? undefined : await planOf($).catch(() => undefined)
    // A helper is born on the row that started it, in the same write; from there it follows the conversation down.
    const row = e.parentAgentId || !e.tool_use_id ? undefined : e.tool_use_id
    await writeAgents($, list => addRun(list, { ...spawn, ...who, planStep: planStepOf(plan) }), row)
    // Only the main loop's launches make up the request's job; nested ones show in the panel.
    if (!e.parentAgentId) {
      // The main row's own title, unless it only has the stand-in name (a slash command, an empty prompt).
      const main = (await read($, agents)).find(a => a.isMain === true && isOpen(a))?.description
      const asked = main === t().mainTask ? undefined : main
      await update($, job, prev => joinJob(prev, id, at, asked))
    }
    return started
  })

  // The plan moved on: helpers sent out just before, still on the step ticked off, serve the one under way.
  on('state.set', { plugin: 'plan-steps', key: 'tasks' }, async ($, e, next) => {
    const result = await next(e)
    const at = await $.clock.now()
    const list = await read($, agents)
    if (movedOn(list, e.value, at) !== list) await writeAgents($, runs => movedOn(runs, e.value, at))
    return result
  })

  // A new request (anything but a background task's notice) closes a job with nothing running.
  on('prompt.submit', async ($, e, next) => {
    const result = await next(e)
    if (e.origin.kind === 'task-notification') {
      await noticed($, e.text)
      return result
    }
    asked = titleOf(e.text)
    const list = await read($, agents)
    // Each write redraws its readers, so one that would change nothing is left out.
    const before = await read($, job)
    const kept = isSame(sealJob(before, list), before) ? before : await update($, job, prev => sealJob(prev, list))
    const open = await read($, tasks)
    if ((!kept || kept.isSealed) && !isSame(openTasks(open), open)) await update($, tasks, openTasks)
    if ((await read($, flow))?.isFinished) await update($, flow, f => (f?.isFinished ? null : f))
    return result
  })
}

// A command of this chat's that starts an outside worker (`codex exec`, `agy is`, Dimi's runner), by the main loop or a helper: kept so
// the scene knows the run it started is this chat's (outside-join.ts). Antigravity's conversation id and Dimi's
// record come with the output, so the claim is written as the call opens and given the id as it closes.
async function claimLaunch($: EngineInterface, claim: Claim): Promise<void> {
  try {
    const same = (one: Claim): boolean => one.at === claim.at && one.by === claim.by && one.worker === claim.worker
    await update($, outsideClaims, list => (list.some(same) ? list.map(one => (same(one) ? claim : one)) : claimsWith(list, claim)))
  } catch (error) {
    $.ui.log(`savvy-progress: an outside worker's start was not noted (${String(error)})`, { to: 'debug' })
  }
}

// What each loop is doing: its tool calls and task lists.
function onActivity(on: On): void {
  on('tool.call', async ($, e, next) => {
    const call = e as unknown as Record<string, unknown>
    const name = String(e.tool)
    const agentId = e.agentId
    // The main loop's calls go on its own row, which exists once its turn made a model request.
    const who = agentId ?? MAIN_ID
    const id = typeof call.tool_use_id === 'string' ? call.tool_use_id : undefined
    // A mod's own background calls (transceiver polling ArtifactData) are no loop's work.
    const isModelCall = next.origin.plugin === 'engine'
    const list = await read($, agents)
    // While helpers work, each new row of the main loop's own work becomes the place they stand.
    const isNewRow = isModelCall && agentId === undefined && id !== undefined && !NO_ROW.test(name)
    if (isNewRow && list.some(a => a.isMain !== true && isWorking(a))) await moveCrew($, id)
    const isTracked = isModelCall && name !== STEP_TOOL && list.some(a => a.agentId === who)
    // A call wakes no one: a new turn starts with its request (turn.step), and a call a stopped helper's reply still
    // names after the stop is no new turn.
    const at = await $.clock.now()
    const closeCall = isTracked ? trackCall($, who, { call, at, id }) : undefined
    const command = isModelCall && isShell(name) && typeof call.command === 'string' ? call.command : ''
    const launch = command === '' ? undefined : launchOf(command)
    if (launch !== undefined) await claimLaunch($, { ...launch, at, by: who })
    const result = await next(e)
    await closeCall?.(result)
    const named = launch !== undefined && isNamedByOutput(launch.worker) ? launchOf(command, result.result) : undefined
    if (named?.conversationId !== undefined) await claimLaunch($, { ...named, at, by: who })
    // A courier's command that left its worker's model out: read it from the worker's own files, once its call is stored.
    if (isTracked && name === 'Bash') await settleOutside($, who)
    if (!TASK_TOOLS.includes(name) || result.deny !== undefined || result.isError) return result
    // A helper's own list went with its call's close; one not tracked here (none of its rows yet) is written alone.
    if (agentId && !isTracked) await writeAgents($, all => patchRun(all, agentId, a => ownTasks(a, call, result.result)))
    else if (!agentId) await update($, tasks, all => applyTaskTool(all, call, result.result))
    return result
  }).catch(($, e, next) => next(e))
}

// Each loop's model requests and its end.
// Every turn's tokens count, a subagent's too; the main loop's turns also count the time and the turn's cost.
// Called from the one turn.complete hook below: the engine allows one per event without a matcher.
async function countTurn($: EngineInterface, e: { agentId?: string; usage?: Parameters<typeof tokensOf>[0]; durationMs?: number }): Promise<void> {
  const isMain = e.agentId === undefined
  const cost = isMain ? ((await $.session.usage().catch(() => undefined))?.cost?.usd ?? 0) : 0
  await update($, tally, x => {
    const was = { ...NO_TALLY, ...x }
    // Tokens are counted as each step comes back (onSteps), so the strip moves during a long turn, not only after it.
    if (!isMain) return was
    return { ...was, busyMs: was.busyMs + (e.durationMs ?? 0), turns: was.turns + 1, lastCost: was.costBefore > 0 ? Math.max(0, cost - was.costBefore) : 0, costBefore: cost, turnAt: 0 }
  })
}

// The engine's own agent list folded in at each new turn of the main loop, besides the beat: a helper that ended while
// this mod missed it (a compaction, an engine restart, a notice hours late) stops being drawn as at work at once.
async function foldRoster($: EngineInterface, at: number): Promise<void> {
  const listed = await $.agent.list().catch(() => null)
  const roster = listed && (await withoutGone($, listed))
  const list = await read($, agents)
  if (roster && reconcile(list, roster, at) !== list) await writeAgents($, runs => reconcile(runs, roster, at))
}

function onSteps(on: On): void {
  // Each model request of a subagent: live context, tokens and cost.
  on('turn.step', async function* ($, e, next) {
    const agentId = e.agentId ?? MAIN_ID
    const sent = await $.clock.now()
    // The main loop's row opens with its turn's first request: named after a new prompt, reopened for a turn that woke on its own.
    if (!e.agentId && e.index === 0) {
      const title = asked
      asked = undefined
      await writeAgents($, list => mainAwake(list, { title, at: sent }))
      await update($, tally, x => ({ ...NO_TALLY, ...x, turnAt: sent }))
      await foldRoster($, sent)
    }
    // A request in flight is heard from as it goes out: a long stream is not a quiet agent. A helper that had answered
    // or stopped is at work again from this request on, not from its reply.
    await writeAgents($, list => patchRun(list, agentId, a => ({ ...heard(wake(a, sent), sent), stepAt: sent })))
    let result
    try {
      result = yield* next(e)
    } catch (error) {
      // A request that failed is no longer in flight: left set, the helper would read as at work for good.
      await writeAgents($, list => patchRun(list, agentId, a => ({ ...a, stepAt: undefined })))
      throw error
    }
    const usage = result.usage
    const facts = usage && { model: usage.model || e.model, effort: e.effort, usage }
    const at = await $.clock.now()
    if (usage) await update($, tally, x => ({ ...NO_TALLY, ...x, tokens: (x?.tokens ?? 0) + tokensOf(usage) }))
    // What it wrote before this step's calls is their reason, in its own words.
    const step = { answer: result.answer, calls: result.toolUses.length, sentAt: sent }
    // The main loop wrote: while helpers work, its newest words are where they stand, until its next call.
    const wrote = e.agentId ? '' : textKey(result.answer)
    const row = wrote !== '' && (await read($, agents)).some(a => a.isMain !== true && isWorking(a)) ? wrote : undefined
    // A helper's reply with no calls ends its turn, in the same write. A turn a background task's notice woke brings no
    // `turn.complete`, so without this the helper stood as at work long after its answer.
    const isAnswer = e.agentId !== undefined && result.stopReason === 'end_turn' && result.toolUses.length === 0
    const stepped = (a: AgentRun): AgentRun => heard({ ...withReason(facts ? stepUsage(a, facts) : a, step), stepAt: undefined }, at)
    await writeAgents($, list => patchRun(list, agentId, a => (isAnswer ? endRun(stepped(a), { reason: 'answer', at, answer: result.answer }) : stepped(a))), row)
    return result
  })

  on('turn.complete', async ($, e, next) => {
    const agentId = e.agentId ?? MAIN_ID
    const at = await stamp($)
    await writeAgents($, list => patchRun(list, agentId, a => endRun(a, { reason: e.reason, at, answer: e.answer, usage: e.usage })))
    await countTurn($, e).catch(cause => $.ui.log(`savvy-progress: could not count the turn: ${String(cause)}`, { to: 'debug' }))
    return next(e)
  })
}

// A measure that moved nothing is not written: every write redraws the band and the pane.
async function follow($: EngineInterface, reading: LimitReading | null): Promise<void> {
  if (!reading) return
  const prev = await read($, limit)
  if (!isSame(trackLimit(prev, reading), prev)) await update($, limit, p => trackLimit(p, reading))
}

// Each measure moves the 5h window and the session's dollars, for each agent's share of the limit.
function onLimit(on: On): void {
  on('session.measure', async ($, e, next) => {
    await follow($, readingOf(e.rateLimits, e.cost?.usd))
    return next(e)
  })
}

export function onEvents(on: On): void {
  onLimit(on)
  onReports(on)
  onLaunches(on)
  onActivity(on)
  onSteps(on)
  onWakes(on)
}
