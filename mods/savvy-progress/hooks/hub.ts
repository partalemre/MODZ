import type { AgentRun, Flow, HubCard, HubLive, HubTone, Job, OtherChat, TrackedTask } from '../types'
import { quietOf, waitingOf } from './chats'
import { clip, fmtCost } from './format'
import { t } from './i18n'
import { deriveJob } from './job'
import type { JobView } from './job'
import { crewOf, isMain } from './main-run'
import { outsideWords } from './outside'
import { isSame } from './same'
import { HUB_PANE } from './state'
import { isWorking } from './crew-state'

// The MODZ data path (DESIGN.md §9), its pure half: whether the hub's open request names this
// pane, and what this mod's one-line card says. The hooks live where `$` is: band.tsx opens the
// pane, register.tsx keeps the card.

const SEP = ' · '

/** Whether a `modz.open` request names this mod's pane. */
export const isOwnOpen = (value: unknown): boolean =>
  typeof value === 'object' && value !== null && (value as { pane?: unknown }).pane === HUB_PANE

export const toneOf = (view: JobView | null): HubTone => {
  if (!view) return 'idle'
  if (!view.isFinished) return 'live'
  return view.failed ? 'warn' : 'ok'
}

/**
 * Each number once, with its verb: "1 ajan çalışıyor · 2 bitti · 1 hata" while agents run on their own, "Görevler 3/4 ·
 * 2 ajan çalışıyor" under a task list or a report, the band's label alone once all are done, "" with no job; then
 * "1 sohbet bekliyor" while another chat on this machine waits on the person, else "2 sohbet çalışıyor". The hub
 * wraps the words, so nothing is cut.
 */
export const hubDetailOf = (view: JobView | null, running: number, others: { waiting?: number; working?: number } = {}): string => {
  const { waiting = 0, working = 0 } = others
  const jobPart = view ? jobWords(view, running) : ''
  const works = working > 0 ? t().chats.hubWorks(working) : ''
  const waits = waiting > 0 ? t().chats.hubWaits(waiting) : works

  return [jobPart, waits].filter(Boolean).join(SEP)
}

function jobWords(view: JobView, running: number): string {
  if (view.isFinished) return view.label
  if (view.source !== 'agents') return running > 0 ? `${view.label}${SEP}${t().hubCrew(running, 0)}` : view.label
  const ended = view.done - view.failed
  const failed = view.failed > 0 ? `${SEP}${t().errors(view.failed)}` : ''

  return `${t().hubCrew(view.active, ended)}${failed}`
}

/** Everything the card is drawn from, as it is stored. */
export type HubSources = { flow: Flow | null; agents: AgentRun[]; job: Job | null; tasks: TrackedTask[]; chats: OtherChat[] }

// How many running agents the hub lists by name before it counts the rest, and how long a name may be.
const LIVE_LINES = 3
const LABEL_MAX = 160
// The least of a courier's task kept after its badge and state.
const LABEL_MIN = 40
// A cost under half a cent would read "$0.00": it is left out until there is one to show.
const COST_MIN = 0.005

// A courier's line names its outside worker first, and says so when the worker may be waiting on the person:
// the hub's value beside a line is too short for either. The state is its short form (what to do about it is the
// Agents page's), so the line has one colon; the task is what gets cut, never the badge or the state.
const lineLabel = (a: AgentRun): string => {
  const task = (isMain(a) && a.lastPlain) || a.description || a.type
  const view = outsideWords(a, t())
  if (view === undefined) return clip(task, LABEL_MAX)
  const head = view.tone === 'wait' ? `↗ ${view.badge} · ${view.short}: ` : `↗ ${view.badge}: `
  return `${head}${clip(task, Math.max(LABEL_MIN, LABEL_MAX - head.length))}`
}

/**
 * The running agents as the hub lists them (DESIGN.md §9): what each works on, when it started (the hub tells the
 * time itself, so a running clock costs no write) and its cost once it has one; a few by name, the rest counted.
 */
export const hubLiveOf = (agents: AgentRun[]): HubLive | undefined => {
  // The main loop leads: what this chat itself does now is the first thing asked of the hub.
  // At work only: the state every surface reads (crew-state.ts), so the hub never counts a silent or waiting one.
  const running = [...agents.filter(a => isWorking(a) && isMain(a)), ...crewOf(agents).filter(isWorking)]
  if (running.length === 0) return undefined
  const lines = running.slice(0, LIVE_LINES).map(a => ({
    // The main loop's line says what it does now, in plain words; an agent's line, the task it was handed.
    label: lineLabel(a),
    since: a.startedAt,
    ...(a.costUsd >= COST_MIN ? { value: fmtCost(a.costUsd) } : {}),
  }))
  return running.length > LIVE_LINES ? { lines, more: running.length - LIVE_LINES } : { lines }
}

/** What the card shows: its words, its tone and the running agents; `at` is not part of it. */
export type HubShown = Pick<HubCard, 'detail' | 'tone' | 'live'>

export const hubCardOf = (src: HubSources): HubShown => {
  const view = deriveJob({ flow: src.flow, agents: src.agents, job: src.job, tasks: src.tasks })
  const others = { waiting: waitingOf(src.chats).length, working: quietOf(src.chats).filter(chat => chat.state === 'working').length }
  const live = hubLiveOf(src.agents)
  const tone = !view && (others.working > 0 || live !== undefined) ? 'live' : toneOf(view)
  return { detail: hubDetailOf(view, crewOf(src.agents).filter(isWorking).length, others), tone, ...(live ? { live } : {}) }
}

/** Whether the stored card already shows this, so it is not written again. */
export const isShowing = (card: HubCard, shown: HubShown): boolean =>
  card.detail === shown.detail && card.tone === shown.tone && isSame(card.live, shown.live)
