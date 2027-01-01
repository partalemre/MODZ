import type { Plan, Step } from './match'
import { anchorIndex, currentIndex, durationOf, etaOf, formatDuration, isTickedUnseen, progressOf, windowOf } from './progress'
import type { Tracks } from './progress'
import type { StepTrack } from '../types'
import { hasRunningAgent, planState, stateNote } from './freshness'
import type { PlanState } from './freshness'
import { deskPlan, helperTask, motion } from './plan-page'
import type { OutsideMap, SceneAt } from './plan-page'
import type { Crew } from './plan-crew'
import { filesText } from './plan-files'
import type { Theme } from './ui/theme'
import { words } from './words'

// The resolved element table of the surface that draws the pane.
export type Ui = Record<string, any>

// `touchedAt`: when this process last saw the plan move, below 0 if never, null where it cannot be known (the hub's
// page, another plugin): then no note and no claim that the plan is under way. `outside`: plan-page.tsx OutsideMap; `crew`: plan-crew.ts Crew; `scene`: plan-page.tsx SceneAt.
export type PaneView = { plan: Plan | null; tracks: Tracks; now: number; theme: Theme; touchedAt: number | null; outside?: OutsideMap; crew?: Crew; scene?: SceneAt }
export type Layout = { columns: number; rows: number; surface: string }


const GLYPH_CELLS = 2
const PAD = 1
const BAR_MIN = 8
const CHROME_ROWS = 3
const AGENTS_SHOWN = 3
const MIN_STEP_ROWS = 3
const TITLE_MAX = 160

function header(ui: Ui, left: string, right: string) {
  const { Box, Text } = ui

  return (
    <Box key="head" flexDirection="row" justifyContent="space-between">
      <Text bold wrap="truncate-end">{left}</Text>
      <Box flexShrink={1} marginLeft={2}>
        <Text dimColor wrap="truncate-start">{right}</Text>
      </Box>
    </Box>
  )
}

// The bar turns green only once every step is done; a done step's own tick is green at once (rule C).
function bar(ui: Ui, view: { percent: number; columns: number; eta: string }) {
  const { Box, Text } = ui
  const width = Math.max(BAR_MIN, view.columns - 2 * PAD - (view.eta === '' ? 0 : view.eta.length + 2))
  const filled = Math.round((width * view.percent) / 100)

  return (
    <Box key="bar" flexDirection="row">
      <Text color={view.percent >= 100 ? 'success' : undefined}>{'━'.repeat(filled)}</Text>
      <Text dimColor>{'━'.repeat(width - filled)}</Text>
      {view.eta !== '' && <Text dimColor>{`  ${view.eta}`}</Text>}
    </Box>
  )
}

type RowLook = { glyph: string; glyphColor?: string; isDim: boolean; isBold: boolean; right: string; rightColor?: string }

function checksText(step: Step): string {
  return step.checksTotal > 0 ? `${step.checksDone}/${step.checksTotal}` : ''
}

// `isLive`: the plan is known to run; only then does the step under way take the live colour (DESIGN.md §0.1).
function lookOf(step: Step, context: { track: StepTrack | undefined; now: number; isCurrent: boolean; isLive: boolean }): RowLook {
  const elapsed = durationOf(context.track, context.now)
  const time = elapsed === null ? '' : formatDuration(elapsed)
  if (step.status === 'completed') return { glyph: '✓', glyphColor: 'success', isDim: true, isBold: false, right: isTickedUnseen(context.track) ? words().tickedAtOnce : time }
  if (step.status === 'in_progress') {
    const right = context.isCurrent ? time : [checksText(step), time].filter(Boolean).join(' · ')

    const live = context.isLive ? 'claude' : undefined

    return { glyph: '◐', glyphColor: live, isDim: !context.isCurrent, isBold: context.isCurrent, right, rightColor: context.isCurrent ? live : undefined }
  }

  return { glyph: '○', isDim: false, isBold: false, right: checksText(step) }
}

function stepRow(ui: Ui, step: Step, look: RowLook) {
  const { Box, Text } = ui

  return (
    <Box key={`step-${step.key}`} flexDirection="row">
      <Box width={GLYPH_CELLS} flexShrink={0}>
        <Text color={look.glyphColor} dimColor={look.glyphColor === undefined && look.isDim}>{look.glyph}</Text>
      </Box>
      <Box flexGrow={1} flexShrink={1}>
        <Text wrap="truncate-end" bold={look.isBold} dimColor={look.isDim}>{step.title.slice(0, TITLE_MAX)}</Text>
      </Box>
      {look.right !== '' && (
        <Box flexShrink={0} marginLeft={1}>
          <Text color={look.rightColor} dimColor={look.rightColor === undefined}>{look.right}</Text>
        </Box>
      )}
    </Box>
  )
}

export function detailLines(step: Step, track: StepTrack | undefined, outside: OutsideMap = {}): { summary: string; agents: string[] } {
  const done = track?.agents.filter(agent => !agent.isRunning).length ?? 0
  const parts = [
    step.checksTotal > 0 ? words().checks(step.checksDone, step.checksTotal) : '',
    filesText(track?.files ?? []),
    done > 0 ? words().agentsDone(done) : '',
  ]
  const running = (track?.agents ?? []).filter(agent => agent.isRunning).map(agent => helperTask(agent, outside))

  return { summary: parts.filter(Boolean).join(' · '), agents: running.slice(0, AGENTS_SHOWN) }
}

function details(ui: Ui, lines: { summary: string; agents: string[] }) {
  const { Box, Text } = ui

  return [
    lines.summary !== '' && (
      <Box key="detail-summary" flexDirection="row" paddingLeft={GLYPH_CELLS}>
        <Text dimColor wrap="truncate-end">{`› ${lines.summary}`}</Text>
      </Box>
    ),
    ...lines.agents.map((agent, index) => (
      <Box key={`detail-agent-${index}`} flexDirection="row" paddingLeft={GLYPH_CELLS}>
        <Text color="claude">{'● '}</Text>
        <Text dimColor wrap="truncate-end">{agent}</Text>
      </Box>
    )),
  ]
}

function more(ui: Ui, key: string, text: string) {
  const { Box, Text } = ui

  return (
    <Box key={key}>
      <Text dimColor>{`  ${text}`}</Text>
    </Box>
  )
}

function detailCount(lines: { summary: string; agents: string[] }): number {
  return (lines.summary === '' ? 0 : 1) + lines.agents.length
}

function stepList(ui: Ui, view: PaneView & { plan: Plan }, rows: number) {
  const { steps } = view.plan
  const isLive = isLiveView(view)
  const current = currentIndex(steps, view.tracks)
  const currentStep = steps[current]
  const lines = currentStep === undefined ? { summary: '', agents: [] } : detailLines(currentStep, view.tracks[currentStep.key], view.outside)
  const room = Math.max(MIN_STEP_ROWS, rows - CHROME_ROWS - detailCount(lines))
  const shown = windowOf(steps.length, anchorIndex(steps, view.tracks), room)
  const out: unknown[] = []
  if (shown.start > 0) out.push(more(ui, 'more-above', `✓ ${words().moreSteps(shown.start)}`))
  steps.slice(shown.start, shown.end).forEach((step, offset) => {
    const isCurrent = shown.start + offset === current
    out.push(stepRow(ui, step, lookOf(step, { track: view.tracks[step.key], now: view.now, isCurrent, isLive })))
    if (isCurrent) out.push(...details(ui, lines))
  })
  if (shown.end < steps.length) out.push(more(ui, 'more-below', `+${words().moreSteps(steps.length - shown.end)}`))

  return out
}

export function headline(plan: Plan): string {
  const progress = progressOf(plan)

  return `Plan · ${words().headline(progress.done, progress.total)}`
}

function emptyPane(ui: Ui) {
  const { Box, Text } = ui

  return (
    <Box flexDirection="column" paddingX={PAD}>
      <Text bold>{'Plan'}</Text>
      <Box key="empty" flexDirection="row" flexWrap="wrap">
        <Text wrap="wrap">
          <Text bold>{words().emptyLead}</Text>
          <Text dimColor>{` · ${words().emptyHow}`}</Text>
        </Text>
      </Box>
    </Box>
  )
}

// No plan yet: one line saying so and one saying when steps will show, as text the person can read and copy.
function deskEmpty(ui: Ui) {
  const { Box, Text } = ui

  return (
    <Box flexDirection="column" paddingX={1} paddingY={1} rowGap={1}>
      <Text size="heading" weight="semibold">{words().emptyLead}</Text>
      <Text dimColor>{words().emptyHow}</Text>
    </Box>
  )
}

function desktopPane(ui: Ui, view: PaneView, columns: number) {
  const plan = view.plan
  if (plan === null || plan.steps.length === 0) return deskEmpty(ui)

  const state = stateOf({ ...view, plan })
  const isWaiting = state === 'stale'
  const shown = { plan, tracks: view.tracks, now: view.now, theme: view.theme, outside: view.outside ?? {}, crew: view.crew, scene: view.scene, columns }

  return deskPlan(ui, { ...shown, note: isWaiting ? quietNote(view) : noteOf(view), isLive: state === 'live', isWaiting })
}

// Beside the source of a quiet plan whose head already says it waits: only when it last moved, if that is known.
function quietNote(view: PaneView): string {
  const touchedAt = view.touchedAt ?? -1

  return touchedAt < 0 ? '' : words().quietSince(formatDuration(view.now - touchedAt))
}

// How alive the plan is, null when that cannot be known here; a helper still at work is known to run anywhere.
function stateOf(view: PaneView & { plan: Plan }): PlanState | null {
  const isBusy = hasRunningAgent(view.tracks)
  if (view.touchedAt === null && !isBusy) return null

  return planState(view.plan, { now: view.now, touchedAt: view.touchedAt ?? view.now, isBusy })
}

const isLiveView = (view: PaneView & { plan: Plan }): boolean => stateOf(view) === 'live'

// "not started" or "waiting · 45m ago" for a plan that is not under way, else nothing (also when that is unknown).
function noteOf(view: PaneView): string {
  if (view.touchedAt === null) return ''
  const at = { now: view.now, touchedAt: view.touchedAt, isBusy: hasRunningAgent(view.tracks) }

  return stateNote(planState(view.plan, at), at)
}

export { motion }

export function planPane(ui: Ui, view: PaneView, layout: Layout) {
  if (layout.surface !== 'terminal' && 'Svg' in ui) return desktopPane(ui, view, layout.columns)
  const { Box, Text } = ui
  const plan = view.plan
  if (plan === null || plan.steps.length === 0) return emptyPane(ui)
  const eta = etaOf(plan, view.tracks)

  return (
    <Box flexDirection="column" paddingX={PAD}>
      {header(ui, headline(plan), [plan.source, noteOf(view)].filter(Boolean).join(' · '))}
      {bar(ui, { percent: progressOf(plan).percent, columns: layout.columns, eta: eta === null || noteOf(view) !== '' ? '' : words().left(formatDuration(eta)) })}
      <Text>{' '}</Text>
      {stepList(ui, { ...view, plan }, layout.rows)}
    </Box>
  )
}
