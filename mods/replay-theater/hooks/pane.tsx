import { buttons } from './buttons'
import type { PaneHandlers } from './buttons'
import { diffSvg } from './diff-svg'
import { motion } from './pane-motion'
import type { Ui } from './facts'
import { baseName, overviewSvg, totals } from './pane-svg'
import { headTree, stepTree } from './pane-text'
import type { PaneModel } from './pane-svg'
import type { ReplayStep } from '../types'
import { terminalView } from './terminal'
import { words } from './words'

// `isHomed`: the hub's way back heads the pane with the page's name, so the page does not say it again.
export type PaneSite = { surface: string; columns: number; inBand: boolean; maxRows: number; isHomed?: boolean }

const PANE_GUTTER_COLUMNS = 3
// A desktop pane gives about 9 px a column (kit/ui.ts PANE_PX_PER_CELL); at the reply column's 7.6 every drawing
// took some 84% of the pane.
const PANE_PX_PER_COLUMN = 9
// With no room for the pane the replay draws in the band, in the reply column: fewer px a column there.
const BAND_PX_PER_COLUMN = 7.6
const PANE_PX = { min: 280, max: 720 }

function altOf(model: PaneModel): string {
  const sum = totals(model.steps)
  const step = model.steps[model.index]

  const w = words()

  return `${w.editsInFiles(model.steps.length, sum.files)}; ${w.nowOn(model.index + 1, step === undefined ? '' : baseName(step.file))}`
}

// A step's drawings follow the edit itself: its tool call, or the file and which edit of that file it is.
function stepKey(steps: ReplayStep[], index: number): string {
  const step = steps[index]
  if (step === undefined) return 'none'
  if (step.toolUseId !== undefined) return step.toolUseId
  const before = steps.slice(0, index).filter(other => other.file === step.file).length

  return `${step.file}#${before}`
}

// The turn's words, the list of its edits, the step's words, its change, the buttons. Words are native text; the
// list and the change are the drawings, keyed by the edit they show.
function desktopView(ui: Ui, model: PaneModel, on: PaneHandlers) {
  const { Box, Svg } = ui
  const overview = overviewSvg(model)
  const step = model.steps[model.index] as ReplayStep
  const id = stepKey(model.steps, model.index)
  const diff = diffSvg({ lines: step.diff, width: model.width, theme: model.theme })
  // No ticking time is drawn in the list, so its own source says whether it changed.
  const overviewPic = motion.pic('rt-overview', { source: overview.source, alt: altOf(model), width: model.width, height: overview.height })
  const diffPic = motion.pic(`rt-diff-${id}`, { source: diff.source, alt: words().diffAlt, width: model.width, height: diff.height })

  return (
    <Box key="rt-pane" flexDirection="column" rowGap={2} paddingX={1} paddingY={1}>
      <Box key="rt-turn" flexDirection="column" rowGap={1}>
        {headTree(ui, model)}
        <Svg key="rt-overview" {...overviewPic} />
      </Box>
      <Box key={`rt-edit-${id}`} flexDirection="column" rowGap={1}>
        {stepTree(ui, model, { step, ...(on.files ? { files: on.files } : {}) })}
        <Svg key={`rt-diff-${id}`} {...diffPic} />
      </Box>
      {buttons(ui, model, on)}
    </Box>
  )
}

// The lead and one sentence under it, as native text; the pane's own title already says whose it is.
function emptyView(ui: Ui, spec: { surface: string; on: PaneHandlers; isHomed?: boolean }) {
  const { Box, Text, Button } = ui
  const w = words()
  const isTerminal = spec.surface === 'terminal' || !('Svg' in ui)
  const close = <Button key="rt-close" plain dimColor hotkey="c" label={w.close} onPress={spec.on.onClose} />
  const sessions = <Button key="rt-sessions" variant="secondary" hotkey="s" label={w.pastSessions} onPress={spec.on.onSessions} />

  return (
    <Box key="rt-empty" flexDirection="column" gap={1} paddingX={1} paddingY={isTerminal ? 0 : 1}>
      {isTerminal && spec.isHomed !== true ? <Text bold dimColor>{w.title}</Text> : null}
      <Box flexDirection="column">
        {isTerminal ? <Text bold>{w.emptyLead}</Text> : <Text size="heading" weight="semibold">{w.emptyLead}</Text>}
        <Text dimColor>{w.emptyRest}</Text>
      </Box>
      <Box flexDirection="row" columnGap={2}>
        {sessions}
        <Box flexGrow={1} />
        {close}
      </Box>
    </Box>
  )
}

/** The drawings' width where the replay is: a pane, or the band in the reply column. */
export function paneWidth(site: { columns: number; inBand: boolean }): number {
  const perColumn = site.inBand ? BAND_PX_PER_COLUMN : PANE_PX_PER_COLUMN

  return Math.max(PANE_PX.min, Math.min(PANE_PX.max, Math.floor((site.columns - PANE_GUTTER_COLUMNS) * perColumn)))
}

// Changes made by commands are said plainly above the replay, or above "no edits" when they were all there was.
export function replayView(ui: Ui, model: Omit<PaneModel, 'width'>, site: PaneSite & { on: PaneHandlers }) {
  const view = stepsView(ui, model, site)
  const count = model.byCommands ?? 0
  if (count === 0) return view
  const { Box, Text } = ui

  return (
    <Box key="rt-with-commands" flexDirection="column" gap={1}>
      <Box key="rt-commands" paddingX={1}>
        <Text color="warning" wrap="wrap">{words().byCommands(count)}</Text>
      </Box>
      {view}
    </Box>
  )
}

function stepsView(ui: Ui, model: Omit<PaneModel, 'width'>, site: PaneSite & { on: PaneHandlers }) {
  const width = paneWidth(site)
  if (model.steps.length === 0) return emptyView(ui, { surface: site.surface, on: site.on, isHomed: site.isHomed })
  const index = Math.max(0, Math.min(model.index, model.steps.length - 1))
  const full = { ...model, index, width }
  if (site.surface === 'terminal' || site.inBand || !('Svg' in ui)) {
    return terminalView(ui, full, { isCompact: site.inBand, maxRows: site.maxRows, on: site.on })
  }

  return desktopView(ui, full, site.on)
}
