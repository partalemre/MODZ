import type { StepTrack } from '../types'
import type { Plan, Step } from './match'
import { anchorIndex, currentIndex, durationOf, etaOf, formatDuration, isTickedUnseen, windowOf } from './progress'
import type { Tracks } from './progress'
import { filesText } from './plan-files'
import { cueKeeper } from './hero-cues'
import { heroSvg } from './plan-hero'
import type { HeroHelper } from './plan-hero'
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
export type DeskView = { plan: Plan; tracks: Tracks; now: number; theme: Theme; note: string; columns: number }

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
const HERO_W = { min: 200, max: 720 } as const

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

// A step's small mark: its tick, the live dot, a hollow ring. A still image: the journey above carries the motion.
function markOf(ui: Ui, entry: Entry, view: DeskView) {
  const { Box, Svg } = ui
  if (entry.more !== undefined) return <Box key="mark" width={MARK_COLS} flexShrink={0} />
  // The step under way: one clay dot, still; its ring moves in the journey above.
  const dot = entry.state === 'current' ? `<circle cx="${MARK.cx}" cy="${MARK.cy}" r="3.5" class="f-edit"/>` : stepDot({ cx: MARK.cx, cy: MARK.cy, state: entry.state })
  const source = svgDoc({ width: MARK.w, height: MARK.h, theme: view.theme }, dot)
  return (
    <Box key="mark" width={MARK_COLS} flexShrink={0}>
      <Svg key="mark" source={source} alt={entry.state} width={MARK.w} height={MARK.h} />
    </Box>
  )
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
      </Box>
    </Box>
  )
}

// The helpers on the step under way, as the journey shows them: a courier by the outside worker it went to.
function helpersOf(view: DeskView, index: number): HeroHelper[] {
  const step = view.plan.steps[index]
  const running = step === undefined ? [] : (view.tracks[step.key]?.agents ?? []).filter(agent => agent.isRunning)
  return running.map(agent => {
    const outside = /^\s*(sol|neon)\s*:/i.exec(agent.description)?.[1]?.toLowerCase()
    return { task: helperTask(agent.description), outside: outside === 'sol' || outside === 'neon' ? outside : null }
  })
}

// The journey on top, as wide as the column; its cues say what moved since the last draw.
function heroOf(ui: Ui, view: DeskView) {
  const { Svg } = ui
  const { steps } = view.plan
  const current = currentIndex(steps, view.tracks)
  const next = steps.findIndex(step => step.status !== 'completed')
  const stand = current >= 0 ? current : next < 0 ? steps.length : next
  const width = Math.round(Math.min(HERO_W.max, Math.max(HERO_W.min, (view.columns - 2 * PAGE_PAD) * PX_PER_COL)))
  const helpers = current >= 0 && view.note === '' ? helpersOf(view, current) : []
  const done = steps.map(step => step.status === 'completed')
  const seen = { plan: `${view.plan.source}:${steps[0]?.key ?? ''}:${steps.length}`, stand, done, helpers: helpers.length }
  const isLive = view.note === ''
  const sig = JSON.stringify([width, view.theme, isLive, steps.map(step => [step.title, step.status]), helpers])
  const say = words()
  const spec = { width, steps: steps.map((step, i) => ({ title: step.title, isDone: done[i] === true })), stand, isLive, helpers, theme: view.theme, alt: headOf(view.plan, view.tracks), tip: (at: number, title: string) => `${say.stepTitle(at)}: ${title}` }
  const hero = heroSvg(spec, heroCues.cuesOf(sig, seen))
  return <Svg key="journey" source={hero.source} alt={hero.alt} width={hero.width} height={hero.height} isInteractive />
}

export function deskPlan(ui: Ui, view: DeskView) {
  const { Box, Text } = ui
  const entries = entriesOf(view)
  const meta = metaOf(view)
  return (
    <Box flexDirection="column" paddingX={PAGE_PAD} paddingBottom={1} rowGap={2}>
      <Box key="hero" flexDirection="column">{heroOf(ui, view)}</Box>
      <Box key="head" flexDirection="column" rowGap={1}>
        <Text size="heading" weight="semibold">{headOf(view.plan, view.tracks)}</Text>
        {meta !== '' && <Text dimColor>{meta}</Text>}
      </Box>
      <Box key="path" flexDirection="column" rowGap={1}>
        {entries.map(entry => rowOf(ui, entry, view))}
      </Box>
    </Box>
  )
}
