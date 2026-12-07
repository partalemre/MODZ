import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeKey } from 'claude-code'

import type { CrabMood } from '../types'
import { bandCrabSvg } from './band-svg'
import { homeKind } from './home-dress'
import type { Family } from './species'
import { onOpen, showPane } from './band-pane'
import { isWorldAsked, stripIo } from './band-io'
import { t } from './i18n'
import type { JobView } from './job'
import { deriveJob, percentText } from './job'
import { isIdleMood, restingCrab } from './mood'
import { FACES } from './mood-svg'
import { pinned } from './pin'
import { sayShown, stripOf } from './strip'

// State refs live in each file that reads them: the scan follows literals, not imports.
const agents = atom({ plugin: 'savvy-progress', key: 'agents' } as const, [])
const flow = atom({ plugin: 'savvy-progress', key: 'flow' } as const, null)
const job = atom({ plugin: 'savvy-progress', key: 'job' } as const, null)
const tasks = atom({ plugin: 'savvy-progress', key: 'tasks' } as const, [])
const crab = atom({ plugin: 'savvy-progress', key: 'crab' } as const, restingCrab(0))

type On = Parameters<Register>[0]
type Ui = Record<string, any>

const DEFAULT_COLS = 100
// Terminal cells: the dot and its space, the two buttons, the gaps between the row's parts.
const TERM = { dot: 2, buttons: 20, gaps: 6, titleMin: 8, meterMin: 8, meterMax: 40, segMin: 3 } as const

// The meter's unit colours on the terminal: done quiet, a failure red, the live ones in Claude's own accent.
type Cell = { key: ThemeKey | null; glyph: string }
const CELL: Record<string, Cell> = {
  ok: { key: 'subtle', glyph: '━' },
  danger: { key: 'error', glyph: '━' },
  run: { key: 'claude', glyph: '━' },
  wait: { key: null, glyph: '─' },
}

const unitKind = (view: JobView, i: number): string => {
  if (i < view.done - view.failed) return 'ok'
  if (i < view.done) return 'danger'
  return i < view.done + view.active ? 'run' : 'wait'
}

// The state's words: live in the brand colour, failed in red, finished in the quiet ink (no grey of its own).
const stateInk = (view: JobView): { color: ThemeKey } | { dimColor: true } => {
  if (!view.isFinished) return { color: 'claude' }
  return view.failed ? { color: 'error' } : { dimColor: true }
}

// Hides the band until the next request launches agents or reports progress.
async function dismiss($: EngineInterface): Promise<void> {
  await update($, flow, () => null)
  await update($, job, prev => (prev ? { ...prev, isSealed: true, isHidden: true } : prev))
}

function buttons(ui: Ui, $: EngineInterface, view: JobView) {
  const { Button, Text } = ui
  // The count changes as agents start, so it is the Text beside the button; the label stays the same (kit/press.tsx).
  // A job of agents alone already counts them in its state: the count beside the button would say it twice.
  return [
    view.source === 'agents' ? null : <Text key="savvy-agents-count" dimColor>{t().crew(view.crew)}</Text>,
    <Button key="savvy-agents" label={t().pane} plain onPress={() => showPane($)} />,
    <Button key="savvy-dismiss" label="✕" plain role="dismiss" onPress={() => dismiss($)} />,
  ]
}

/** `mood` is the home crab's while it sits in the row: only with `crabInBand` on and the session idle. */
type BandInput = { view: JobView; cols: number; mood?: CrabMood; kind?: Family }

// The job in words, as the app's own text: the title on top, wrapping to the column, never cut; under it one short
// status in the state's colour (for helpers, the Agents page's own first line). Every number is said there with its
// words, so no meter or bare percent.

function desktopBand(ui: Ui, $: EngineInterface, { view, mood, kind }: BandInput) {
  const { Box, Svg, Text } = ui
  const face = mood === undefined ? null : bandCrabSvg(mood, kind)

  return (
    <Box key="savvy-band" flexDirection="row" alignItems="center" columnGap={2}>
      <Box key="savvy-band-words" flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0}>
        <Text bold>{view.title}</Text>
        <Box key="savvy-band-state" flexDirection="row" alignItems="center" columnGap={1}>
          {face === null ? null : <Svg key="savvy-band-crab" source={face.source} alt="" width={face.width} height={face.height} />}
          <Text size="footnote" {...stateInk(view)}>{view.label}</Text>
        </Box>
      </Box>
      {buttons(ui, $, view)}
    </Box>
  )
}

// One run of cells per unit, a space between units while each gets a few cells; else one solid run.
const termCells = (view: JobView, width: number): Cell[] => {
  const units = Math.max(1, view.units)
  const per = Math.floor((width - (units - 1)) / units)
  const gap: Cell = { key: null, glyph: ' ' }
  if (view.units > 0 && per >= TERM.segMin) {
    return Array.from({ length: units }, (_, i) => [...(i ? [gap] : []), ...Array<Cell>(per).fill(CELL[unitKind(view, i)] ?? gap)]).flat()
  }
  if (view.units < 1) return Array<Cell>(width).fill(CELL.wait ?? gap)
  return Array.from({ length: width }, (_, i) => CELL[unitKind(view, Math.floor((i * units) / width))] ?? gap)
}

function meterText(ui: Ui, cells: Cell[]) {
  const { Text } = ui
  const runs: { key: ThemeKey | null; text: string }[] = []
  for (const cell of cells) {
    const last = runs.at(-1)
    if (last && last.key === cell.key) last.text += cell.glyph
    else runs.push({ key: cell.key, text: cell.glyph })
  }
  return <Text>{runs.map((run, i) => (run.key ? <Text key={`m${i}`} color={run.key}>{run.text}</Text> : <Text key={`m${i}`} dimColor>{run.text}</Text>))}</Text>
}

// Widths in cells: the meter gives way to its minimum first, then the title, then the meter goes.
const termPlan = (view: JobView, cols: number): { titleW: number; meterW: number } => {
  const avail = cols - TERM.dot - view.label.length - percentText(view).length - TERM.buttons - TERM.gaps
  const natural = view.title.length
  if (avail - natural >= TERM.meterMin) return { titleW: natural, meterW: Math.min(TERM.meterMax, avail - natural) }
  const titleW = Math.max(TERM.titleMin, avail - TERM.meterMin)
  const meterW = avail - titleW
  return meterW >= TERM.meterMin ? { titleW, meterW } : { titleW: Math.max(TERM.titleMin, avail + 1), meterW: 0 }
}

function terminalBand(ui: Ui, $: EngineInterface, { view, cols, mood }: BandInput) {
  const { Box, Text } = ui
  const face = mood ? FACES[mood] : ''
  const plan = termPlan(view, (cols || DEFAULT_COLS) - (face ? face.length + 1 : 0))
  return (
    <Box key="savvy-band" flexDirection="row" columnGap={1}>
      <Box width={plan.titleW + TERM.dot} flexShrink={0}>
        <Text {...stateInk(view)}>● </Text>
        <Text bold wrap="truncate-end">{view.title}</Text>
      </Box>
      <Text {...stateInk(view)}>{view.label}</Text>
      {plan.meterW > 0 && meterText(ui, termCells(view, plan.meterW))}
      <Text bold>{percentText(view)}</Text>
      {face !== '' && <Text dimColor>{face}</Text>}
      {buttons(ui, $, view)}
    </Box>
  )
}

async function viewOf($: EngineInterface): Promise<JobView | null> {
  return deriveJob({ flow: await read($, flow), agents: await read($, agents), job: await read($, job), tasks: await read($, tasks) })
}

// The band contract: the engine's and other plugins' rows are drawn first and kept;
// progress stacks above them, and a survey gets the band to itself.
// The home crab's mood for the row, or none: it sits there only when asked for and while idle.
async function bandMood($: EngineInterface, isCrabInBand: boolean): Promise<CrabMood | undefined> {
  if (!isCrabInBand) return undefined
  const { mood } = await read($, crab)
  return isIdleMood(mood) ? mood : undefined
}

export type BandOptions = { isCrabInBand: boolean }

export function onBand(on: On, opts: BandOptions): void {
  onOpen(on)

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const theirs = await next(e)
    const ui = $.ui.resolve(e) as Ui
    const { Box } = ui
    const isDesktop = e.surface !== 'terminal' && 'Svg' in ui
    // With the world behind the chat the band stays empty: the scene stands on the message box's edge (foot-hook.tsx),
    // and its helpers are its crabs.
    if (isDesktop && (await isWorldAsked($))) {
      await sayShown(stripIo($), null)
      return theirs
    }
    const view = await viewOf($)
    const kind = homeKind(await read($, agents))
    const input = view === null ? null : { view, cols: e.props.bodyColumns, mood: await bandMood($, opts.isCrabInBand), ...(kind === undefined ? {} : { kind }) }
    const job = input === null ? null : isDesktop ? desktopBand(ui, $, input) : terminalBand(ui, $, input)
    const strip = await stripOf(stripIo($), ui, { isDesktop, cols: e.props.bodyColumns, isCrewSaid: job !== null })
    return (
      <Box flexDirection="column">
        {job === null ? null : pinned(e, job)}
        {pinned(e, strip)}
        {theirs}
      </Box>
    )
  })
}
