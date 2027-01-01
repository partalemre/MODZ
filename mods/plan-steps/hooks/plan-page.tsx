import type { StepTrack } from '../types'
import type { Plan, Step } from './match'
import { anchorIndex, currentIndex, durationOf, etaOf, formatDuration, isTickedUnseen, windowOf } from './progress'
import type { Tracks } from './progress'
import { filesText } from './plan-files'
import { cueKeeper } from './hero-cues'
import { heroSvg } from './plan-hero'
import type { HeroHelper, HeroScene } from './plan-hero'
import { NO_CREW, plainHelper } from './plan-crew'
import type { Crew } from './plan-crew'
import { stepDot } from './ui/steps'
import type { DotState } from './ui/steps'
import { svgDoc } from './ui/theme'
import type { Theme } from './ui/theme'
import { words } from './words'

// The Plan page on the desktop. On top a picture of the plan as a journey (plan-hero.ts): the stones walked, the
// crab and its helpers at the step under way, the flag at the end. Its first line of words answers "where are we":
// the step under way (or the next one), big. Under it the steps as a quiet list: done ones dim with when they
// finished, the one under way in a soft card with who works on it, the ones still to come plain. Every word is native
// text that wraps to the column; the only pictures are the journey and one small mark a step.

export type Ui = Record<string, any>
// A courier's worker as savvy-progress recognised it, by the Agent call's tool_use_id: `task` is its description
// without the "Sol:"/"Neon:"/"Dimi:" prefix. Read from its published `agents`; without that mod there are none.
export type OutsideMap = Record<string, { worker: 'chatgpt' | 'gemini' | 'dimi'; task: string }>
/** The shore to draw the journey on at a width, told by the MODZ panel where the same shore lies behind the chat. */
export type SceneAt = (width: number, isLive: boolean) => HeroScene
// `note`: a quiet plan's state, or '' (also when that is unknown); `isLive`: the plan is known to be under way;
// `isWaiting`: known to have gone quiet. Neither: unknown, and then nothing claims either (no live colour, no "waiting").
export type DeskView = { plan: Plan; tracks: Tracks; now: number; theme: Theme; note: string; isLive: boolean; isWaiting?: boolean; outside: OutsideMap; crew?: Crew; scene?: SceneAt; columns: number }

// The journey's cues (hero-cues.ts), forgotten as the pane opens: it is shown settled, then moves on changes.
const heroCues = cueKeeper()
export const motion = { reset: () => heroCues.reset() }

// A step's mark takes this many columns; the page's text is inset one column each side.
const MARK_COLS = 3
const MARK = { w: 16, h: 20, cx: 8, cy: 10 } as const
const PAGE_PAD = 1
const ROOM_STEPS = 12
// About 9 px a column on the desktop (savvy-progress strip-chips.ts: 8.8); a little under, so the picture never
// runs past the pane's right edge. Below the floor the stones are too close to tell apart, above it they float.
const PX_PER_COL = 8.5
// Over the panel's shore the picture is as wide as the village on the panel's first page (modz village.ts), and like it
// scales itself into whatever frame it gets, so the two share their edges and no hover parts from its stone.
const SHORE_PX_PER_COL = 9
const fitted = (source: string): string => source.replace(/ width="\d+" height="\d+" viewBox/, ' width="100%" viewBox')
const HERO_W = { min: 200, max: 720 } as const

type Entry = { key: string; state: DotState; isDone: boolean; step?: Step; more?: string }

// The steps in view, with a line standing in for those above and below the window.
function entriesOf(view: DeskView): Entry[] {
  const { steps } = view.plan
  const current = currentIndex(steps, view.tracks)
  const shown = windowOf(steps.length, anchorIndex(steps, view.tracks), ROOM_STEPS)
  // Every step in progress is under way now (helpers work several at once), not only the latest one started.
  const stateOf = (step: Step, index: number): DotState => {
    if (index === current || step.status === 'in_progress') return 'current'
    return step.status === 'completed' ? 'done' : 'next'
  }
  const rows: Entry[] = steps.slice(shown.start, shown.end).map((step, offset) => {
    const state = stateOf(step, shown.start + offset)
    return { key: step.key, state, isDone: state === 'done', step }
  })
  const above: Entry[] = shown.start > 0 ? [{ key: 'more-above', state: 'done', isDone: true, more: words().earlierSteps(shown.start) }] : []
  const below: Entry[] = shown.end < steps.length ? [{ key: 'more-below', state: 'next', isDone: false, more: words().moreSteps(steps.length - shown.end) }] : []
  return [...above, ...rows, ...below]
}

/** The first line: the step under way (or how many are), or where a quiet plan waits, else the next one to do, else
 * that every step is done. */
export function headOf(plan: Plan, tracks: Tracks, isWaiting = false): string {
  const say = words()
  const { steps } = plan
  const current = currentIndex(steps, tracks)
  const underWay = steps.filter(step => step.status === 'in_progress').length
  if (current >= 0 && isWaiting) return say.waitHead(current + 1, steps.length)
  if (underWay > 1) return say.stepsHead(underWay, steps.length)
  if (current >= 0) return say.stepHead(current + 1, steps.length)
  const next = steps.findIndex(step => step.status !== 'completed')
  if (next < 0) return say.drawnCount(steps.length, steps.length)
  return say.nextHead(next + 1, steps.length)
}

// Where the plan comes from, and a quiet plan's state or an honest estimate of the time left. How many are done is
// left out only where the head's step number already says it: "Step 6/8" over five done steps in order. Steps done
// out of order, or several under way at once, still get their count.
function metaOf(view: DeskView): string {
  const eta = etaOf(view.plan, view.tracks)
  const right = view.note !== '' ? view.note : eta === null ? '' : words().left(formatDuration(eta))
  const { steps } = view.plan
  const done = steps.filter(step => step.status === 'completed').length
  const isSeveral = steps.filter(step => step.status === 'in_progress').length > 1
  const current = currentIndex(steps, view.tracks)
  const named = current >= 0 ? current : steps.findIndex(step => step.status !== 'completed')
  const isSaid = !isSeveral && named === done
  const count = done > 0 && done < steps.length && !isSaid ? words().drawnCount(done, steps.length) : ''
  return [words().from(view.plan.source), count, right].filter(Boolean).join(' · ')
}

// How many done steps ticked unseen run in a row through each step, counted at the last of the run (else 0), so the
// note is said once under the group and not under every step of it.
function tickedRuns(steps: Step[], tracks: Tracks): Map<string, number> {
  const runs = new Map<string, number>()
  let run = 0
  steps.forEach((step, index) => {
    run = step.status === 'completed' && isTickedUnseen(tracks[step.key]) ? run + 1 : 0
    const isLast = run > 0 && !(steps[index + 1]?.status === 'completed' && isTickedUnseen(tracks[steps[index + 1]?.key ?? '']))
    if (isLast) runs.set(step.key, run)
  })
  return runs
}

// Under a done step: when it finished, or (under the last of them) that it was ticked with others, work unseen.
function doneLine(step: Step, view: DeskView): string {
  const track = view.tracks[step.key]
  if (isTickedUnseen(track)) {
    const run = tickedRuns(view.plan.steps, view.tracks).get(step.key) ?? 0
    if (run === 0) return ''
    return run === 1 ? words().tickedAtOnce : words().tickedTogether(run)
  }
  return track?.finishedAt ? words().doneAgo(formatDuration(Math.max(0, view.now - track.finishedAt))) : ''
}

/** savvy-progress' published `agents`, read for the couriers it recognised (hooks/outside.ts there). */
export function outsideOfAgents(agents: unknown): OutsideMap {
  const map: OutsideMap = {}
  for (const run of Array.isArray(agents) ? agents : []) {
    const o = (run as { toolUseId?: unknown; outside?: { worker?: unknown; task?: unknown } } | null)
    const worker = o?.outside?.worker
    if (typeof o?.toolUseId === 'string' && (worker === 'chatgpt' || worker === 'gemini' || worker === 'dimi')) map[o.toolUseId] = { worker, task: String(o.outside?.task ?? '') }
  }
  return map
}

// A courier hands its task to a worker outside Claude; the page names that worker the way the Agents page does, so
// it never reads as a Claude helper. Only what savvy-progress recognised counts, never a prefix by itself.
export function helperTask(agent: { key: string; description: string }, outside: OutsideMap): string {
  const o = outside[agent.key]
  return o === undefined ? agent.description : `↗ ${words().outsideBadges[o.worker]}: ${o.task || agent.description}`
}

// Who works on the step: one helper in one sentence, several under one line, else Claude itself while it is live.
function whoOf(helpers: string[], isLive: boolean): string[] {
  const say = words()
  if (helpers.length === 1) return [say.helperOn(helpers[0] as string)]
  if (helpers.length > 1) return [say.helpersOn(helpers.length), ...helpers.map(task => `•  ${task}`)]
  return isLive ? [say.claudeOn] : []
}

// Under the step under way: who works on it, one sentence each, then its checks, time, files and finished helpers.
function currentLines(ui: Ui, step: Step, view: DeskView) {
  const { Text } = ui
  const say = words()
  const track = view.tracks[step.key]
  const running = (track?.agents ?? []).filter(agent => agent.isRunning)
  const done = (track?.agents ?? []).length - running.length
  const elapsed = durationOf(track, view.now)
  const who = whoOf(running.map(agent => helperTask(agent, view.outside)), view.isLive)
  const meta = [
    step.checksTotal > 0 ? say.checks(step.checksDone, step.checksTotal) : '',
    elapsed === null || view.isWaiting === true ? '' : say.runningFor(formatDuration(elapsed)),
    done > 0 ? say.agentsDone(done) : '',
  ].filter(Boolean)
  const files = filesText(track?.files ?? [])
  return [
    ...who.map((line, n) => <Text key={`who-${n}`}>{line}</Text>),
    meta.length > 0 ? <Text key="meta" dimColor>{meta.join(' · ')}</Text> : null,
    files !== '' ? <Text key="files" dimColor>{files}</Text> : null,
  ]
}

function wordsOf(ui: Ui, entry: Entry, view: DeskView) {
  const { Text } = ui
  if (entry.more !== undefined) return [<Text key="more" dimColor>{entry.more}</Text>]
  const step = entry.step as Step
  if (entry.state === 'current') return [<Text key="title" weight="semibold">{step.title}</Text>, ...currentLines(ui, step, view)]
  if (entry.state === 'next') return [<Text key="title">{step.title}</Text>]
  const when = doneLine(step, view)
  return [<Text key="title" dimColor>{step.title}</Text>, when !== '' ? <Text key="when" dimColor size="footnote">{when}</Text> : null]
}

// A step's small mark: its tick, the live dot, a hollow ring. A still image: the journey above carries the motion.
function markOf(ui: Ui, entry: Entry, view: DeskView) {
  const { Box, Svg } = ui
  if (entry.more !== undefined) return <Box key="mark" width={MARK_COLS} flexShrink={0} />
  // The step under way: one clay dot, still, while it is known to run (its ring moves in the journey above); else grey.
  const isClay = entry.state === 'current' && view.isLive
  const dot = isClay ? `<circle cx="${MARK.cx}" cy="${MARK.cy}" r="3.5" class="f-edit"/>` : stepDot({ cx: MARK.cx, cy: MARK.cy, state: entry.state, isLive: false })
  const source = svgDoc({ width: MARK.w, height: MARK.h, theme: view.theme }, dot)
  return (
    <Box key="mark" width={MARK_COLS} flexShrink={0}>
      <Svg key="mark" source={source} alt={entry.state} width={MARK.w} height={MARK.h} />
    </Box>
  )
}

// Under a done step, always shown and quiet: how many helpers worked on it, their tasks, and the files it touched, as
// one line wrapped to two rows at most. Nothing waits for a hover: a reveal in the list moved every step below it
// (owner, 2026-12-07).
const DONE_ROWS = 2

function helpersLine(ui: Ui, entry: Entry, view: DeskView) {
  const { Text } = ui
  if (entry.state !== 'done' || entry.step === undefined) return null
  const track = view.tracks[entry.step.key]
  const helpers = (track?.agents ?? []).filter(agent => !agent.isRunning).map(agent => helperTask(agent, view.outside))
  const files = filesText(track?.files ?? [])
  const said = [helpers.length === 0 ? '' : `${words().agentsDone(helpers.length)}: ${helpers.join(', ')}`, files].filter(Boolean).join(' · ')

  return said === '' ? null : <Text key="done-line" dimColor maxLines={DONE_ROWS}>{said}</Text>
}

// One step: its mark and its words beside it. The step under way sits in a soft card, the one place that stands out.
function rowOf(ui: Ui, entry: Entry, view: DeskView) {
  const { Box } = ui
  const isCurrent = entry.state === 'current' && entry.more === undefined
  return (
    <Box key={`step-${entry.key}`} flexDirection="row" alignItems="flex-start" {...(isCurrent ? { borderStyle: 'round', borderDimColor: true, paddingX: 1, paddingY: 1, marginX: -1 } : {})}>
      {markOf(ui, entry, view)}
      <Box flexDirection="column" flexGrow={1} flexShrink={1}>
        {wordsOf(ui, entry, view)}
        {helpersLine(ui, entry, view)}
      </Box>
    </Box>
  )
}

// The helpers on the step under way, as the journey shows them: each as savvy-progress dresses it (a courier in its
// outside worker's colour), or a plain crab when that mod has no record of it.
function helpersOf(view: DeskView, index: number): HeroHelper[] {
  const step = view.plan.steps[index]
  const running = step === undefined ? [] : (view.tracks[step.key]?.agents ?? []).filter(agent => agent.isRunning)
  // Only a courier savvy-progress recognised is an outside worker, never a description's prefix by itself.
  return running.map((agent, k) => ({ task: helperTask(agent, view.outside), dress: view.crew?.byKey[agent.key] ?? plainHelper(k) }))
}

// The journey on top, as wide as the column; its cues say what moved since the last draw.
function heroOf(ui: Ui, view: DeskView) {
  const { Svg } = ui
  const { steps } = view.plan
  const current = currentIndex(steps, view.tracks)
  const next = steps.findIndex(step => step.status !== 'completed')
  const stand = current >= 0 ? current : next < 0 ? steps.length : next
  const width = Math.round(Math.min(HERO_W.max, Math.max(HERO_W.min, (view.columns - 2 * PAGE_PAD) * (view.scene === undefined ? PX_PER_COL : SHORE_PX_PER_COL))))
  const helpers = current >= 0 ? helpersOf(view, current) : []
  const done = steps.map(step => step.status === 'completed')
  const seen = { plan: `${view.plan.source}:${steps[0]?.key ?? ''}:${steps.length}`, stand, done, helpers: helpers.length }
  // Live only when known to be (pane.tsx): an unknown last move claims nothing, so the ring does not spread.
  const { isLive } = view
  const lead = (view.crew ?? NO_CREW).lead
  const scene = view.scene?.(width, isLive)
  const sig = JSON.stringify([scene, width, view.theme, isLive, steps.map(step => [step.title, step.status]), lead, helpers])
  const say = words()
  const spec = { width, steps: steps.map((step, i) => ({ title: step.title, isDone: done[i] === true })), stand, isLive, lead, helpers, theme: view.theme, ...(scene === undefined ? {} : { scene }), alt: headOf(view.plan, view.tracks, view.isWaiting), tip: (at: number, title: string) => `${say.stepTitle(at)}: ${title}` }
  const hero = heroSvg(spec, heroCues.cuesOf(sig, seen))
  return <Svg key="journey" source={scene === undefined ? hero.source : fitted(hero.source)} alt={hero.alt} width={hero.width} height={hero.height} isInteractive />
}

export function deskPlan(ui: Ui, view: DeskView) {
  const { Box, Text } = ui
  const entries = entriesOf(view)
  const meta = metaOf(view)
  return (
    <Box flexDirection="column" paddingX={PAGE_PAD} paddingBottom={1} rowGap={2}>
      <Box key="hero" flexDirection="column">{heroOf(ui, view)}</Box>
      <Box key="head" flexDirection="column" rowGap={1}>
        <Text size="heading" weight="semibold">{headOf(view.plan, view.tracks, view.isWaiting)}</Text>
        {meta !== '' && <Text dimColor>{meta}</Text>}
      </Box>
      <Box key="path" flexDirection="column" rowGap={1}>
        {entries.map(entry => rowOf(ui, entry, view))}
      </Box>
    </Box>
  )
}
