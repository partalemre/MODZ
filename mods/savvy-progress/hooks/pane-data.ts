import type { AgentRun, AgentType, Flow, HomeCrab, Job, LimitTrack, OtherChat, Panel, TrackedTask } from '../types'
import { isRunning, totals } from './agents'
import type { Totals } from './agents'
import type { Planned } from './flow'
import { plannedOf } from './flow'
import { fmtCost, fmtTime, fmtTokens } from './format'
import { t } from './i18n'
import { attentionOf } from './insight'
import type { Attention } from './insight'
import { deriveJob } from './job'
import type { JobView } from './job'
import { shareNumber, shareOf } from './limit'
import { crewOf, isMain } from './main-run'
import type { HomeMark } from './mood-svg'
import type { CrewCount } from './strings'

// Everything the panel draws from, built once per draw from the state pane.tsx reads, and the
// head's words.

export type PaneData = {
  list: AgentRun[]
  running: AgentRun[]
  finished: AgentRun[]
  planned: Planned[]
  sum: Totals
  view: JobView | null
  at: number
  /** The clock the desktop's drawings read (`drawnClockOf`). */
  drawnAt: number
  panel: Panel
  limit: LimitTrack | null
  attention: Attention | null
  types: AgentType[]
  home: HomeMark
  /** The other sessions on this machine, waiting first. */
  chats: OtherChat[]
}

// With no job of its own (none yet, or dismissed), the header describes the crew as a whole.
const crewView = (list: AgentRun[]): JobView | null =>
  deriveJob({ flow: null, agents: list, job: { agentIds: list.map(a => a.id), startedAt: 0, isSealed: true, isHidden: false }, tasks: [] })

/** The values pane.tsx read from state, as they are stored. */
export type PaneState = {
  list: AgentRun[]
  flow: Flow | null
  job: Job | null
  tasks: TrackedTask[]
  now: number
  panel: Panel
  limit: LimitTrack | null
  types: AgentType[]
  crab: HomeCrab
  chats: OtherChat[]
}

// The home crab stands still: it is the page's host, not a loop to watch.
const homeOf = (crab: HomeCrab): HomeMark => ({ mood: crab.mood })

// The desktop's drawings read the clock in steps, and at each start, call or end as it lands, so the once-a-second
// tick does not rebuild their frames; the native text beside them keeps the seconds.
const DRAWN_STEP_MS = 10_000

const lastEventOf = (a: AgentRun): number =>
  Math.max(a.startedAt, a.endedAt ?? 0, ...(a.history ?? []).map(e => Math.max(e.at, e.endAt ?? 0)))

export const drawnClockOf = (list: AgentRun[], at: number): number =>
  Math.max(Math.floor(at / DRAWN_STEP_MS) * DRAWN_STEP_MS, ...list.map(lastEventOf))

export function paneDataOf(state: PaneState): PaneData {
  const { list } = state
  const at = Math.max(state.now, ...list.map(a => a.startedAt), 0)
  const view = deriveJob({ flow: state.flow, agents: list, job: state.job, tasks: state.tasks }) ?? crewView(list)
  const ended = (a: AgentRun) => a.endedAt ?? a.startedAt
  // The newest first, under the session's own loop.
  const live = list.filter(isRunning).reverse()
  const running = [...live.filter(isMain), ...live.filter(a => !isMain(a))]
  return {
    list,
    running,
    finished: list.filter(a => !isRunning(a)).sort((a, b) => ended(b) - ended(a)),
    planned: plannedOf(state.flow, list),
    sum: totals(list, at),
    view,
    at,
    drawnAt: drawnClockOf(list, at),
    panel: state.panel,
    limit: state.limit,
    attention: attentionOf(list, at),
    types: state.types,
    home: homeOf(state.crab),
    chats: state.chats,
  }
}

export type Head = { title: string; why?: string; spent: string }

/** The helpers by state: the session's own loop is Claude itself, never counted as one. */
export const crewCountOf = (crew: AgentRun[]): CrewCount => ({
  total: crew.length,
  running: crew.filter(isRunning).length,
  done: crew.filter(a => a.status === 'done').length,
  failed: crew.filter(a => a.status === 'failed').length,
})

// What the helpers used, each number with its word; with no helper, what this chat's own loop used.
const spentOf = (d: PaneData, crew: AgentRun[]): string => {
  const s = t()
  const whose = crew.length > 0 ? crew : d.list
  if (whose.length === 0) return ''
  const sum = totals(whose, d.at)
  const share = shareOf(sum.cost, d.limit)
  const parts = [
    `${s.time.toLocaleLowerCase()} ${fmtTime(sum.time)}`,
    `${s.cost.toLocaleLowerCase()} ≈${fmtCost(sum.cost)}`,
    `${fmtTokens(sum.tokens)} ${s.tokensWord}`,
    share === null ? '' : s.shareUsed(`≈${s.pct(shareNumber(share))}`),
  ]
  return `${s.spentBy(crew.length > 0)}: ${parts.filter(Boolean).join(' · ')}`
}

/** The page's first lines: who works and what is done, said once; the plan step they serve; what they used. */
export function headOf(d: PaneData): Head {
  const s = t()
  const crew = crewOf(d.list)
  const title = crew.length > 0 ? s.crewSay(crewCountOf(crew)) : s.soloSay(d.running.length > 0)
  return { title, ...whyOf(d), spent: spentOf(d, crew) }
}

// The plan step the helpers at work serve, said once for them all; none when they serve no step or several.
const whyOf = (d: PaneData): { why?: string } => {
  const steps = new Set(d.running.filter(a => a.isMain !== true).map(a => a.planStep?.subject))
  const step = d.running.find(a => a.isMain !== true && a.planStep !== undefined)?.planStep
  return step !== undefined && steps.size === 1 ? { why: t().headerWhy(step.at, step.of, step.subject) } : {}
}
