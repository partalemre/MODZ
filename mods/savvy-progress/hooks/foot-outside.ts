import type { OutsideHelper } from '../types'
import type { FootCrab, FootLine } from './foot-client'
import { fmtTokens } from './format'
import { t } from './i18n'
import { OUTSIDE_SIZE, outsideRects } from './outside-figure'
import type { LiveFigure, LiveJoin } from './outside-join'
import type { LiveRun } from './outside-live'
import { workerModelName } from './outside'
import { minutesText } from './strip-crew'

// The outside workers on the foot scene: each run the scene draws is a figure of its own beside the helpers
// (outside-figure.ts), and its card says, in words anyone reads, who it is, who started it, what it was asked, what it
// does right now, how long it has worked and where to look for it. The card's last line opens the Agents panel.

/** The press its card's last line posts (foot-client.tsx), heard in foot-hook.tsx. */
export const OPEN_AGENTS = 'open-agents'
/** The press that opens Dimi's step log, on its card while a mod that shows one is in the hub. */
export const OPEN_LOG = 'open-dimi-log'
// A card lists this many of an outside worker's own sub-agents; the rest are counted.
const CARD_HELPERS = 3

/** "ChatGPT (Sol)" for one Claude started, "ChatGPT" for one the person runs in the app himself; Dimi has one name. */
export function liveName(run: Pick<LiveRun, 'worker' | 'startedBy'>): string {
  const words = t().outside.live

  return run.startedBy === 'claude' && words.nicks[run.worker] !== words.names[run.worker] ? `${words.names[run.worker]} (${words.nicks[run.worker]})` : words.names[run.worker]
}

/** What it does right now, in plain words: its own latest line, or how it is if it said nothing yet. */
export function liveNow(run: LiveRun): string {
  const words = t().outside.live
  if (run.state === 'done') return run.ending === undefined ? words.done : words.dimi.endings[run.ending]
  if (run.state === 'quiet') return run.worker === 'dimi' ? words.dimi.quiet : words.quiet

  return run.now === '' ? words.unknown : run.now
}

/** Where to look for it: Codex started by a command shows in no app; the person's own Codex chat is in the app;
 *  Antigravity's in its chat. Another project's folder is named after it. */
export function liveWhere(run: LiveFigure): string {
  const words = t().outside
  const dimi = words.live.dimi
  const ofDimi = [dimi.where[run.source ?? 'worker'], run.mode === undefined ? '' : dimi.modes[run.mode]].filter(Boolean).join(' · ')
  const place = run.worker === 'dimi' ? ofDimi : run.worker === 'gemini' ? words.where.agy(run.title) : run.startedBy === 'claude' ? words.live.where.exec : words.live.where.codexApp

  return run.isThisProject || run.folder === '' ? place : `${place} · ${words.live.otherProject(run.folder)}`
}

/** Who started it; '' for Dimi's agent in the browser, whose record names no one. */
export const liveBy = (run: LiveFigure): string => (run.source === 'web' && run.origin === 'chat' ? '' : t().outside.live.by[run.origin])

/** Its own sub-agents, those at work first. */
export const helpersOf = (run: LiveRun): OutsideHelper[] => [...(run.helpers ?? [])].sort((one, two) => Number(two.state === 'working') - Number(one.state === 'working'))

const workingOf = (run: LiveRun): number => (run.helpers ?? []).filter(helper => helper.state === 'working').length

/** "2 alt ajan çalışıyor, 1 bitti"; '' when it started none. */
export function helpersSay(run: LiveRun): string {
  const count = run.helpers?.length ?? 0

  return count === 0 ? '' : t().outside.live.dimi.crew(workingOf(run), count - workingOf(run))
}

/** A sub-agent beside its name: its type, its task, its steps, and how it ended when it did not finish. */
export function helperText(helper: OutsideHelper): string {
  const words = t().outside.live.dimi
  const ending = helper.state === 'failed' || helper.state === 'cut' ? words.endings[helper.state] : ''

  return [helper.type, helper.task, words.steps(helper.steps), ending].filter(Boolean).join(' · ')
}

// A card's lines on them: how many, the first few by name, and how many more.
function helperLines(run: LiveRun): FootLine[] {
  const all = helpersOf(run)
  if (all.length === 0) return []
  const more = all.length - CARD_HELPERS

  return [
    { text: helpersSay(run) },
    ...all.slice(0, CARD_HELPERS).map(helper => ({ label: helper.name, text: helperText(helper) })),
    ...(more > 0 ? [{ text: t().outside.live.dimi.moreHelpers(more) }] : []),
  ]
}

const logLines = (run: LiveRun, hasLog: boolean): FootLine[] => (run.worker === 'dimi' && hasLog ? [{ text: t().outside.live.dimi.openLog, tone: 'suggestion', action: OPEN_LOG }] : [])

const timeOf = (run: LiveRun, now: number): string => {
  const span = minutesText((run.endedAt ?? now) - run.startedAt)

  return run.tokens === undefined ? span : `${span} · ${t().outside.live.tokens(fmtTokens(run.tokens))}`
}

/** A figure's card: name and model, who started it, its task, what it does now, its sub-agents, its time, where it runs. */
export function liveLines(run: LiveFigure, at: { now: number; more: number; hasLog?: boolean }): FootLine[] {
  const card = t().stripCard
  const words = t().outside.live
  const model = run.model === undefined ? '' : workerModelName(run.model)

  return [
    { text: liveName(run), isBold: true, ...(model === '' ? {} : { meta: model }) },
    ...(liveBy(run) === '' ? [] : [{ label: words.byLabel, text: liveBy(run) }]),
    ...(run.task === '' ? [] : [{ label: card.task, text: run.task }]),
    { label: card.doing, text: liveNow(run), isLive: run.state === 'working' },
    ...helperLines(run),
    { label: card.time, text: timeOf(run, at.now) },
    { label: card.where, text: liveWhere(run) },
    ...(at.more > 0 ? [{ text: words.more(at.more) }] : []),
    ...logLines(run, at.hasLog === true),
    { text: words.open, tone: 'suggestion', action: OPEN_AGENTS },
  ]
}

/** A run's figure: the worker's own (outside-figure.ts), its sub-agents at work counted on it. A courier of this chat that
 *  stands for a run is drawn so too: whose work it carries shows while it works, not only once it has left. */
export const runRects = (run: LiveRun) => outsideRects(run.worker, { id: run.id, isDone: run.state === 'done' && run.ending === undefined, helpers: workingOf(run) })

/** The figures the scene draws for the runs no courier of this chat stands for; the last one's card counts the rest. */
export function outsideCrabs(join: LiveJoin | undefined, now: number): FootCrab[] {
  const figures = join?.figures ?? []

  return figures.map((run, i) => ({
    id: `x-${run.worker}-${run.id}`,
    size: OUTSIDE_SIZE,
    rects: runRects(run),
    lines: liveLines(run, { now, more: i === figures.length - 1 ? (join?.more ?? 0) : 0, hasLog: join?.hasLog === true }),
    isMoving: run.state === 'working',
    isNew: false,
    isLeaving: run.state === 'done',
    landsIn: 0,
  }))
}

/** A courier's card with its run's words: what the worker itself does right now, in place of the courier's guess, and
 *  the sub-agents it started. */
export function enrichedLines(lines: readonly FootLine[], { run, hasLog }: { run: LiveRun | undefined; hasLog: boolean }): FootLine[] {
  if (run === undefined) return [...lines]
  const doing = t().stripCard.doing

  return [...lines.flatMap(line => (line.label === doing ? [{ ...line, text: liveNow(run), isLive: run.state === 'working' }, ...helperLines(run)] : [line])), ...logLines(run, hasLog)]
}
