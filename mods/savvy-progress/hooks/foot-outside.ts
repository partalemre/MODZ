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

/** "ChatGPT (Sol)" for one Claude started, "ChatGPT" for one the person runs in the app himself. */
export function liveName(run: Pick<LiveRun, 'worker' | 'startedBy'>): string {
  const words = t().outside.live

  return run.startedBy === 'claude' ? `${words.names[run.worker]} (${words.nicks[run.worker]})` : words.names[run.worker]
}

/** What it does right now, in plain words: its own latest line, or how it is if it said nothing yet. */
export function liveNow(run: LiveRun): string {
  const words = t().outside.live
  if (run.state === 'done') return words.done
  if (run.state === 'quiet') return words.quiet

  return run.now === '' ? words.unknown : run.now
}

/** Where to look for it: Codex started by a command shows in no app; the person's own Codex chat is in the app;
 *  Antigravity's in its chat. Another project's folder is named after it. */
export function liveWhere(run: LiveFigure): string {
  const words = t().outside
  const place = run.worker === 'gemini' ? words.where.agy(run.title) : run.startedBy === 'claude' ? words.live.where.exec : words.live.where.codexApp

  return run.isThisProject || run.folder === '' ? place : `${place} · ${words.live.otherProject(run.folder)}`
}

const timeOf = (run: LiveRun, now: number): string => {
  const span = minutesText((run.endedAt ?? now) - run.startedAt)

  return run.tokens === undefined ? span : `${span} · ${t().outside.live.tokens(fmtTokens(run.tokens))}`
}

/** A figure's card: name and model, who started it, its task, what it does now, its time, where it runs. */
export function liveLines(run: LiveFigure, at: { now: number; more: number }): FootLine[] {
  const card = t().stripCard
  const words = t().outside.live
  const model = run.model === undefined ? '' : workerModelName(run.model)

  return [
    { text: liveName(run), isBold: true, ...(model === '' ? {} : { meta: model }) },
    { label: words.byLabel, text: words.by[run.origin] },
    ...(run.task === '' ? [] : [{ label: card.task, text: run.task }]),
    { label: card.doing, text: liveNow(run), isLive: run.state === 'working' },
    { label: card.time, text: timeOf(run, at.now) },
    { label: card.where, text: liveWhere(run) },
    ...(at.more > 0 ? [{ text: words.more(at.more) }] : []),
    { text: words.open, tone: 'suggestion', action: OPEN_AGENTS },
  ]
}

/** The figures the scene draws for the runs no courier of this chat stands for; the last one's card counts the rest. */
export function outsideCrabs(join: LiveJoin | undefined, now: number): FootCrab[] {
  const figures = join?.figures ?? []

  return figures.map((run, i) => ({
    id: `x-${run.worker}-${run.id}`,
    size: OUTSIDE_SIZE,
    rects: outsideRects(run.worker, { id: run.id, isDone: run.state === 'done' }),
    lines: liveLines(run, { now, more: i === figures.length - 1 ? (join?.more ?? 0) : 0 }),
    isMoving: run.state === 'working',
    isNew: false,
    isLeaving: run.state === 'done',
    landsIn: 0,
  }))
}

/** A courier's card with its run's words: what the worker itself does right now, in place of the courier's guess. */
export function enrichedLines(lines: readonly FootLine[], run: LiveRun | undefined): FootLine[] {
  if (run === undefined) return [...lines]
  const doing = t().stripCard.doing

  return lines.map(line => (line.label === doing ? { ...line, text: liveNow(run), isLive: run.state === 'working' } : line))
}
