import type { AgentRun, Flow, Job, TrackedTask } from '../types'
import { plannedOf, UNTITLED } from './flow'
import { norm } from './format'
import { t } from './i18n'
import { crewCountOf } from './pane-data'
import { isWorking, kindOf } from './crew-state'
import { countTasks } from './tasks'

// What the band shows, derived only from what was observed: the orchestrator's own report,
// else the main loop's task list, else the agents it launched for this request.

const NEAR_DONE = 0.99
const PERCENT = 100

export type JobSource = 'report' | 'tasks' | 'agents'

export type JobView = {
  source: JobSource
  title: string
  /** The pill: phase and count. */
  label: string
  /** Share done, running agents' own reports included; null while nothing is measurable. */
  ratio: number | null
  /** The ratio leans on running agents' self-reports. */
  isEstimate: boolean
  /** Share handed out, done or not: where the faint layer ends. */
  launched: number
  /** Unit boundaries to tick on the track (tasks or agents). */
  units: number
  /** Whole units finished, failed ones included: the meter's settled segments. */
  done: number
  /** Units handed out and not finished yet: the meter's running segments. */
  active: number
  isFinished: boolean
  isWorking: boolean
  crew: number
  /** Agents of this request that ended without an answer. */
  failed: number
}

// Each helper is counted by the state stored with it (crew-state.ts): no clock of its own here.
export type JobInput = { flow: Flow | null; agents: AgentRun[]; job: Job | null; tasks: TrackedTask[] }

type Credit = { sum: number; isEstimate: boolean }

// At work on the request's task: working, or silent but not known to be over. One that answered and only waits on its
// own background work has done its part: the band counts it as a finished unit, the sentence says it waits.
const isBusy = (a: AgentRun): boolean => kindOf(a) === 'working' || kindOf(a) === 'silent'

// A running agent's own share of its work when it says so: its `step` reports, else its task list.
export const partialOf = (a: AgentRun): number | null => {
  if (!isBusy(a)) return null
  if (a.stepTotal) return Math.min(1, (a.stepDone ?? 0) / a.stepTotal)
  const own = countTasks(a.todos ?? [])
  return own.total ? own.done / own.total : null
}

const creditOf = (list: AgentRun[]): Credit => {
  const parts = list.map(partialOf).filter((p): p is number => p !== null && p > 0)
  return { sum: parts.reduce((sum, p) => sum + p, 0), isEstimate: parts.length > 0 }
}

const NO_CREDIT: Credit = { sum: 0, isEstimate: false }

// Nothing measurable reads as null ("—"), never as 0%; a running job never reaches 100% on credit.
type Progress = { done: number; credit: Credit; total: number; isFinished: boolean }

const ratioOf = ({ done, credit, total, isFinished }: Progress): number | null => {
  if (isFinished) return 1
  if (!total) return null
  const ratio = Math.min(NEAR_DONE, (done + credit.sum) / total)
  return ratio > 0 ? ratio : null
}

const helpersOf = (list: AgentRun[]): AgentRun[] => list.filter(a => a.isMain !== true)

// The helpers a flow handed out: the list keeps the whole chat's, so one from before the flow is not its own.
const sinceFlow = (f: Flow, list: AgentRun[]): AgentRun[] => list.filter(a => a.startedAt >= (f.startedAt ?? 0))

export const jobAgents = (input: JobInput): AgentRun[] => {
  const { job } = input
  if (!job || job.isHidden) return []
  return input.agents.filter(a => job.agentIds.includes(a.id))
}

// The request the job serves, when it is known; else its first helper and how many more.
const agentsTitle = (list: AgentRun[], asked?: string): string => {
  if (asked) return asked
  const first = list[0]
  const name = first ? first.description || first.type : t().agents
  // The other helpers in words, never a bare "+4": the status under the title counts them all by state.
  return list.length > 1 ? t().andMore(name, list.length - 1) : name
}

const reportLabel = (f: Flow, running: number): string => {
  const s = t()
  if (f.isFinished) return s.done
  if (f.phase === 'plan') return s.plan
  if (f.phase === 'design') return s.design
  const word = f.phase === 'review' ? s.review : s.tasks
  if (f.total) return `${word} ${f.done}/${f.total}`
  return running ? `${word} · ${running} ${s.busy}` : word
}

function reportView(f: Flow, list: AgentRun[], input: JobInput): JobView {
  const running = list.filter(isBusy)
  const credit = f.total ? creditOf(running) : NO_CREDIT
  const handed = new Set(list.map(a => norm(a.description))).size
  const launched = f.total ? Math.min(f.total, Math.max(f.done + running.length, handed)) / f.total : 0
  const done = f.isFinished ? f.total : Math.min(f.done, f.total)
  return {
    source: 'report',
    // A report that never named its job is titled by its helpers, never by the flow's internal name.
    title: f.title === UNTITLED ? agentsTitle(list, input.job?.asked) : f.title,
    label: reportLabel(f, running.filter(isWorking).length),
    ratio: ratioOf({ done: f.done, credit, total: f.total, isFinished: f.isFinished }),
    isEstimate: credit.isEstimate && !f.isFinished,
    launched: f.isFinished ? 1 : launched,
    units: f.total,
    done,
    active: f.isFinished ? 0 : Math.max(0, Math.round(launched * f.total) - done),
    isFinished: f.isFinished,
    isWorking: running.length > 0,
    // This job's helpers (every one known when no job tracks them), never the main loop's own row or earlier jobs'.
    crew: helpersOf(input.job ? list : sinceFlow(f, input.agents)).length + plannedOf(f, input.agents).length,
    failed: 0,
  }
}

function tasksView(tasks: TrackedTask[], list: AgentRun[], asked?: string): JobView {
  const count = countTasks(tasks)
  const running = list.filter(isBusy).length
  const isFinished = count.done === count.total && running === 0
  return {
    source: 'tasks',
    title: agentsTitle(list, asked),
    label: isFinished ? t().done : `${t().tasks} ${count.done}/${count.total}`,
    ratio: ratioOf({ done: count.done, credit: NO_CREDIT, total: count.total, isFinished }),
    isEstimate: false,
    launched: isFinished ? 1 : (count.done + count.active) / count.total,
    units: count.total,
    done: count.done,
    active: isFinished ? 0 : count.active,
    isFinished,
    isWorking: running > 0,
    crew: list.length,
    failed: 0,
  }
}

function agentsView(list: AgentRun[], asked?: string): JobView {
  const s = t()
  const running = list.filter(isBusy)
  const ended = list.length - running.length
  const count = crewCountOf(list)
  const isFinished = running.length === 0
  const credit = creditOf(running)
  // A helper the person stopped is no failure: only those that ended on an error are counted as failed.
  const done = count.failed > 0 ? `${s.done} · ${s.errors(count.failed)}` : s.done
  return {
    source: 'agents',
    title: agentsTitle(list, asked),
    // The same sentence as the Agents page's first line, so the band and the page count the helpers alike.
    // This request's helpers, said as such: the Agents page counts the whole chat's.
    // Finished with some still waiting on their own work: the count says so rather than a bare "Bitti".
    label: isFinished && !count.waiting ? done : s.inAsk(s.crewSay(count)),
    ratio: ratioOf({ done: ended, credit, total: list.length, isFinished }),
    isEstimate: credit.isEstimate && !isFinished,
    launched: 1,
    units: list.length,
    done: ended,
    active: running.length,
    isFinished,
    isWorking: !isFinished,
    crew: list.length,
    failed: count.failed,
  }
}

export function deriveJob(input: JobInput): JobView | null {
  const list = jobAgents(input)
  if (input.flow) return reportView(input.flow, list, input)
  if (!list.length) return null
  const asked = input.job?.asked
  return input.tasks.length ? tasksView(input.tasks, list, asked) : agentsView(list, asked)
}

/** "%50", "~%40" while it leans on self-reports, "—" while nothing is measurable. */
export const percentText = (view: JobView): string => {
  if (view.ratio === null) return '—'
  const n = Math.max(1, Math.round(view.ratio * PERCENT))
  return `${view.isEstimate ? '~' : ''}${t().pct(n)}`
}

// A launch from the main loop joins the request's job, or opens a new one after a new request, named after it.
export const joinJob = (prev: Job | null, id: string, at: number, asked?: string): Job => {
  if (!prev || prev.isSealed) return { agentIds: [id], startedAt: at, isSealed: false, isHidden: false, ...(asked ? { asked } : {}) }
  return { ...prev, agentIds: [...prev.agentIds.filter(other => other !== id), id] }
}

// A new request: a job with no helper at work (working, or silent but not known over) is over and the next launch
// starts a new one, but its band stays up as the last result until ✕ or that new job replaces it. A helper that only
// waits (its answer given, its own background work open) holds no request open: the next one is counted on its own.
export const sealJob = (prev: Job | null, list: AgentRun[]): Job | null => {
  if (!prev) return null
  return list.some(a => prev.agentIds.includes(a.id) && isBusy(a)) ? prev : { ...prev, isSealed: true }
}
