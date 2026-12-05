import type { StepTrack } from '../types'
import { paneMotion } from './kit/moving'
import type { Plan, Step } from './match'
import { anchorIndex, currentIndex, durationOf, etaOf, formatDuration, isTickedUnseen, windowOf } from './progress'
import type { Tracks } from './progress'
import { RAIL, railSvg } from './plan-rail'
import type { RailPiece } from './plan-rail'
import { filesText } from './plan-files'
import type { DotState } from './ui/steps'
import type { Theme } from './ui/theme'
import { words } from './words'

// The Plan page on the desktop. Its first line answers "where are we": the step under way (or the next one), big.
// Under it the steps run down a path: done ones with their tick and when they finished, the one under way with who
// works on it, the ones still to come. Every word is native text that wraps to the column; the path beside it is one
// small drawing per step, and only a step whose state changed moves (its tick draws itself once).

export type Ui = Record<string, any>
export type DeskView = { plan: Plan; tracks: Tracks; now: number; theme: Theme; note: string }

// The pane's drawings on the desktop (kit/moving.ts): reset as the pane opens, so they enter each time.
export const motion = paneMotion()

// The column the path takes (about 9 px a column on the desktop), its mark centred in the first.
const RAIL_COLS = 3
const ROOM_STEPS = 12

type Entry = { key: string; state: DotState; isDone: boolean; step?: Step; more?: string }

// The steps in view, with a line standing in for those above and below the window.
function entriesOf(view: DeskView): Entry[] {
  const { steps } = view.plan
  const current = currentIndex(steps, view.tracks)
  const shown = windowOf(steps.length, anchorIndex(steps, view.tracks), ROOM_STEPS)
  const stateOf = (step: Step, index: number): DotState => {
    if (index === current) return 'current'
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

/** The first line: the step under way, else the next one to do, else that every step is done. */
export function headOf(plan: Plan, tracks: Tracks): string {
  const say = words()
  const { steps } = plan
  const current = currentIndex(steps, tracks)
  if (current >= 0) return say.stepHead(current + 1, steps.length, steps[current]?.title ?? '')
  const next = steps.findIndex(step => step.status !== 'completed')
  if (next < 0) return say.drawnCount(steps.length, steps.length)
  return say.nextHead(next + 1, steps.length, steps[next]?.title ?? '')
}

// Where the plan comes from, and a quiet plan's state or an honest estimate of the time left.
function metaOf(view: DeskView): string {
  const eta = etaOf(view.plan, view.tracks)
  const right = view.note !== '' ? view.note : eta === null ? '' : words().left(formatDuration(eta))
  return [words().from(view.plan.source), right].filter(Boolean).join(' · ')
}

// Under a done step: when it finished, or that it was ticked with others and its work never seen.
function doneLine(track: StepTrack | undefined, now: number): string {
  if (isTickedUnseen(track)) return words().tickedAtOnce
  return track?.finishedAt ? words().doneAgo(formatDuration(Math.max(0, now - track.finishedAt))) : ''
}

// A courier hands its task to a worker outside Claude, named by its prefix ("Sol: …"); the page names that worker
// the way the Agents page does (savvy-progress hooks/outside.ts), so it never reads as a Claude helper.
const BADGES: Record<string, string> = { sol: 'ChatGPT · Sol', neon: 'Gemini · Neon' }
export const helperTask = (description: string): string =>
  description.replace(/^\s*(Sol|Neon)\s*:\s*/i, (_, prefix: string) => `↗ ${BADGES[prefix.toLowerCase()]}: `)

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
  const who = whoOf(running.map(agent => helperTask(agent.description)), view.note === '')
  const meta = [
    step.checksTotal > 0 ? say.checks(step.checksDone, step.checksTotal) : '',
    elapsed === null ? '' : say.runningFor(formatDuration(elapsed)),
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
  const when = doneLine(view.tracks[step.key], view.now)
  return [<Text key="title" dimColor>{step.title}</Text>, when !== '' ? <Text key="when" dimColor size="footnote">{when}</Text> : null]
}

// One step: its piece of the path, clipped to the row's height, and its words beside it.
function rowOf(ui: Ui, entries: Entry[], index: number, view: DeskView) {
  const { Box, Svg } = ui
  const entry = entries[index] as Entry
  const isLast = index === entries.length - 1
  const piece: RailPiece = {
    state: entry.state,
    isLive: view.note === '',
    hasAbove: index > 0,
    hasBelow: !isLast,
    isAboveWalked: entries[index - 1]?.isDone === true,
    isBelowWalked: entry.isDone,
    theme: view.theme,
  }
  const { theme: _theme, ...shows } = piece
  const alt = entry.more ?? `${entry.step?.title ?? ''}`
  return (
    <Box key={`step-${entry.key}`} flexDirection="row">
      <Box position="absolute" top={0} bottom={0} left={0} width={RAIL_COLS} overflow="hidden">
        <Svg key="rail" {...motion.pic(`rail-${entry.key}`, { source: railSvg(piece), alt, width: RAIL.w, height: RAIL.h }, { shows })} />
      </Box>
      <Box flexDirection="column" flexGrow={1} flexShrink={1} marginLeft={RAIL_COLS} paddingBottom={isLast ? 0 : 1}>
        {wordsOf(ui, entry, view)}
      </Box>
    </Box>
  )
}

export function deskPlan(ui: Ui, view: DeskView) {
  const { Box, Text } = ui
  const entries = entriesOf(view)
  const meta = metaOf(view)
  return (
    <Box flexDirection="column" paddingX={1} paddingY={1} rowGap={2}>
      <Box key="head" flexDirection="column" rowGap={1}>
        <Text size="heading" weight="semibold">{headOf(view.plan, view.tracks)}</Text>
        {meta !== '' && <Text dimColor>{meta}</Text>}
      </Box>
      <Box key="path" flexDirection="column">
        {entries.map((_, index) => rowOf(ui, entries, index, view))}
      </Box>
    </Box>
  )
}
