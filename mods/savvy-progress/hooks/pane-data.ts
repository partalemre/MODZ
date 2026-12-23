import type { AgentRun, AgentType, CrewKind, CrewTally, Flow, HomeCrab, LimitTrack, OtherChat, OutsideClaim, OutsideRun, OutsideWorker, Panel, PlanStep } from '../types'
import { totals } from './agents'
import { isOpen, kindOf } from './crew-state'
import type { Planned } from './flow'
import { plannedOf } from './flow'
import { fmtCost, fmtTime, fmtTokens } from './format'
import { t } from './i18n'
import { attentionOf } from './insight'
import type { Attention } from './insight'
import { shareNumber, shareOf } from './limit'
import { crewOf, isMain } from './main-run'
import { isPriced } from './pricing'
import { homeKind } from './home-dress'
import { joinLive } from './outside-join'
import type { Courier, LiveFigure } from './outside-join'
import type { LiveRun } from './outside-live'
import type { HomeMark } from './mood-svg'
import type { CrewCount } from './strings'

// Everything the panel draws from, built once per draw from the state pane.tsx reads, and the
// head's words.

export type PaneData = {
  list: AgentRun[]
  running: AgentRun[]
  finished: AgentRun[]
  planned: Planned[]
  at: number
  panel: Panel
  limit: LimitTrack | null
  attention: Attention | null
  types: AgentType[]
  home: HomeMark
  /** The other sessions on this machine, waiting first. */
  chats: OtherChat[]
  /** Helpers dropped from a long list, still counted in the chat's total. */
  gone?: CrewTally
  /** The outside workers at work on this machine that no courier of this chat stands for (outside-join.ts). */
  outside?: LiveFigure[]
  /** The jobs Dimi finished lately, the newest first. */
  recent?: readonly OutsideRun[]
  /** The run each open courier's worker keeps a record of, by the courier's id. */
  workerRuns?: Record<string, LiveRun>
}

/** The values pane.tsx read from state, as they are stored. */
export type PaneState = {
  list: AgentRun[]
  flow: Flow | null
  now: number
  panel: Panel
  limit: LimitTrack | null
  types: AgentType[]
  crab: HomeCrab
  chats: OtherChat[]
  gone?: CrewTally
  outside?: { runs: readonly OutsideRun[]; root: string; claims: readonly OutsideClaim[]; recent?: readonly OutsideRun[] }
}

// The home crab stands still: it is the page's host, not a loop to watch.
const homeOf = (crab: HomeCrab, list: readonly AgentRun[]): HomeMark => {
  const kind = homeKind(list)

  return kind === undefined ? { mood: crab.mood } : { mood: crab.mood, kind }
}

// Every outside run no open courier of this chat stands for: the pane lists them all (a courier's row says its own).
const outsideOf = (state: PaneState): Pick<PaneData, 'outside' | 'workerRuns' | 'recent'> => {
  const couriers = state.list.flatMap((a): Courier[] => (a.outside === undefined || !isOpen(a) ? [] : [{ id: a.id, worker: a.outside.worker, ...(a.outside.conversationId === undefined ? {} : { conversationId: a.outside.conversationId }) }]))
  const live = state.outside

  if (live === undefined) return { outside: [] }
  const { figures, enrich } = joinLive(live.runs, { claims: live.claims, couriers, root: live.root, max: Number.POSITIVE_INFINITY })

  return { outside: figures, workerRuns: enrich, recent: live.recent ?? [] }
}

export function paneDataOf(state: PaneState): PaneData {
  const { list } = state
  const at = Math.max(state.now, ...list.map(a => a.startedAt), 0)
  const ended = (a: AgentRun) => a.endedAt ?? a.startedAt
  // The newest first, under the session's own loop.
  // Open: working, waiting or silent. One whose loop is over is among the finished, whatever its last word was.
  const live = list.filter(isOpen).reverse()
  const running = [...live.filter(isMain), ...live.filter(a => !isMain(a))]
  return {
    list,
    running,
    finished: list.filter(a => !isOpen(a)).sort((a, b) => ended(b) - ended(a)),
    planned: plannedOf(state.flow, list),
    at,
    panel: state.panel,
    limit: state.limit,
    attention: attentionOf(list, at),
    types: state.types,
    home: homeOf(state.crab, list),
    chats: state.chats,
    ...outsideOf(state),
    ...(state.gone === undefined ? {} : { gone: state.gone }),
  }
}

/** `spent`: whose sum it is ("Bu ajanlar"), then each number with its word as a label and a value. */
export type Spent = { lead: string; facts: [label: string, value: string][] }

export type Head = { title: string; handed?: string; why?: string; spent: Spent | null }

const NO_GONE: CrewTally = { done: 0, failed: 0, stopped: 0, ended: 0 }

/**
 * The helpers by the state stored with each (crew-state.ts), plus those dropped from a long list (`gone`): the
 * session's own loop is Claude itself, never counted as one. Every helper falls in exactly one bucket, so the
 * buckets always add up to the total.
 */
export const crewCountOf = (crew: AgentRun[], gone: CrewTally = NO_GONE): CrewCount => {
  const count = (kind: CrewKind): number => crew.filter(a => kindOf(a) === kind).length
  return {
    total: crew.length + gone.done + gone.failed + gone.stopped + gone.ended,
    running: count('working'),
    waiting: count('waiting'),
    quiet: count('silent'),
    done: count('done') + gone.done,
    failed: count('failed') + gone.failed,
    stopped: count('stopped') + gone.stopped,
    ended: count('ended') + gone.ended,
  }
}

// What the helpers used, each number with its word; with no helper, what this chat's own loop used.
const spentOf = (d: PaneData, crew: AgentRun[]): Spent | null => {
  const s = t()
  const whose = crew.length > 0 ? crew : d.list
  if (whose.length === 0) return null
  const sum = totals(whose, d.at)
  // With no priced model among them there is no cost to say, and so no share of the allowance (pricing.ts).
  const isPricedSum = whose.some(a => isPriced(a.model))
  // One with no price that used tokens adds nothing to the sum, so the sum and its share are the least they can be.
  // Said once: "at least $X" in place of "≈$X", never both hedges.
  const isLeast = whose.some(a => !isPriced(a.model) && a.tokens > 0)
  const hedged = (text: string) => (isLeast ? s.atLeast(text) : `≈${text}`)
  const share = isPricedSum ? shareOf(sum.cost, d.limit) : null
  const facts: [string, string][] = [[s.time.toLocaleLowerCase(), fmtTime(sum.time)]]
  if (isPricedSum) facts.push([s.cost.toLocaleLowerCase(), hedged(fmtCost(sum.cost))])
  facts.push([s.tokensWord, fmtTokens(sum.tokens)])
  if (share !== null) facts.push(['', s.shareUsed(hedged(s.pct(shareNumber(share))))])
  return { lead: s.spentBy(crew.length > 0), facts }
}

/** The page's first lines: who works and what is done, said once; the plan step they serve; what they used. */
export function headOf(d: PaneData): Head {
  const s = t()
  const crew = crewOf(d.list)
  const title = crew.length > 0 ? s.inChat(s.crewSay(crewCountOf(crew, d.gone))) : s.soloSay(d.running.length > 0)
  return { title, ...handedOf(crew), ...whyOf(d), spent: spentOf(d, crew) }
}

const WORKERS: OutsideWorker[] = ['chatgpt', 'gemini', 'dimi']

// Who among the helpers handed the work outside Claude, counted by worker: "Bunlardan 1'i işi ChatGPT'ye verdi".
const handedOf = (crew: AgentRun[]): { handed?: string } => {
  const counts = WORKERS.map((worker): [number, OutsideWorker] => [crew.filter(a => a.outside?.worker === worker).length, worker]).filter(([n]) => n > 0)
  return counts.length > 0 ? { handed: t().outside.handed(counts) } : {}
}

// The plan step the helpers at work serve, said once for them all; none when they serve no step or several.
export const headStepOf = (d: Pick<PaneData, 'running'>): PlanStep | undefined => {
  const steps = new Set(d.running.filter(a => a.isMain !== true).map(a => a.planStep?.subject))
  const step = d.running.find(a => a.isMain !== true && a.planStep !== undefined)?.planStep
  return steps.size === 1 ? step : undefined
}
const whyOf = (d: PaneData): { why?: string } => {
  const step = headStepOf(d)
  return step !== undefined ? { why: t().headerWhy(step.at, step.of, step.subject) } : {}
}
