import { etaMinutes, etaText, percentOf, ratioOf, spendText, stepText } from './budget'
import { fullCardSvg, stoppedRowSvg, warnRowSvg } from './svg-rows'
import type { SvgDoc } from './svg'
import { words } from './words'
import type { Budget } from '../types'

// The notices of this mod in the shared MODZ family: a band row above `theirs` (never swallowed)
// with a ✕, and the full-budget card above the question. Svg on the desktop, text on the terminal.
type Ui = Record<string, any>

// About 8 px a reported column on the desktop; a card's border and padding take 6 of them,
// the ✕ beside a band row about as many.
const PX_PER_COLUMN = 8
const CARD_CHROME = 6
const DISMISS_RESERVE = 6
// The full card is one Svg with its frame drawn in: as wide as a Box card's content plus the
// 16 px padding each side and the 1 px border that Box would add.
const BOX_FRAME_PX = 34
const CARD_MAX_PX = 560
const CARD_MIN_PX = 300
const ROW_MIN_PX = 240
const TERMINAL_CELLS = 10
const TERMINAL_MARK = 8

const rowRoom = (columns: number): number => Math.max(ROW_MIN_PX, (columns - DISMISS_RESERVE) * PX_PER_COLUMN)

export const isDesktop = (ui: Ui, surface: string): boolean => surface !== 'terminal' && 'Svg' in ui

const svgOf = (ui: Ui, drawn: SvgDoc) => {
  const { Svg } = ui

  return <Svg source={drawn.source} alt={drawn.alt} width={drawn.width} height={drawn.height} />
}

export function noticeAbove(ui: Ui, row: unknown, spec: { theirs: unknown; dismiss: () => void }) {
  const { Box, Button } = ui

  return (
    <Box flexDirection="column">
      <Box flexDirection="row" alignItems="center" columnGap={1}>
        {row}
        <Button key="sb-dismiss" plain dimColor role="dismiss" onPress={spec.dismiss}>{'✕'}</Button>
      </Box>
      {spec.theirs}
    </Box>
  )
}

function cellAt(index: number, filled: number): string {
  if (index === TERMINAL_MARK) return '┃'

  return index < filled ? '━' : '─'
}

// The terminal's meter: spent in warning, the budget as a ┃ tidemark, room past it dim.
function terminalMeter(ui: Ui, ratio: number) {
  const { Text } = ui
  const filled = Math.min(TERMINAL_CELLS, Math.max(1, Math.round(ratio * TERMINAL_MARK)))
  const cells = Array.from({ length: TERMINAL_CELLS }, (_, index) => cellAt(index, filled))

  return (
    <Text>
      <Text color="warning">{cells.slice(0, filled).join('')}</Text>
      <Text dimColor>{cells.slice(filled).join('')}</Text>
    </Text>
  )
}

export function warnRow(ui: Ui, spec: { budget: Budget; nowMs: number; surface: string; columns: number }) {
  const { Box, Text } = ui
  const { budget } = spec
  const eta = etaText(etaMinutes(budget, spec.nowMs))
  if (isDesktop(ui, spec.surface)) return svgOf(ui, warnRowSvg({ percent: percentOf(budget), spend: spendText(budget), eta, ratio: ratioOf(budget), room: rowRoom(spec.columns) }))
  const text = [words().rowTitle(percentOf(budget)), spendText(budget), eta].filter(part => part !== '').join(' · ')

  return (
    <Box flexDirection="row" columnGap={1}>
      <Text color="warning">!</Text>
      {terminalMeter(ui, ratioOf(budget))}
      {/* One accent a line (rule A): the mark and the meter say warning, the words stay in the default ink. */}
      <Text wrap="truncate">{text}</Text>
    </Box>
  )
}

export function stoppedRow(ui: Ui, spec: { text: string; spend: string; surface: string; columns: number }) {
  const { Box, Text } = ui
  if (isDesktop(ui, spec.surface)) return svgOf(ui, stoppedRowSvg(spec.spend, rowRoom(spec.columns)))

  return (
    <Box flexDirection="row" columnGap={1}>
      <Text color="error">■</Text>
      <Text wrap="truncate">{spec.text}</Text>
    </Box>
  )
}

// Above the question's own options ("Dur", "Devam et (+$1)"): what is full, and what going on costs.
export function fullCard(ui: Ui, spec: { budget: Budget; columns: number; surface: string; theirs: unknown }) {
  const { Box, Text } = ui
  const { budget } = spec
  const width = Math.max(CARD_MIN_PX, Math.min(CARD_MAX_PX, (spec.columns - CARD_CHROME) * PX_PER_COLUMN + BOX_FRAME_PX))
  const card = isDesktop(ui, spec.surface) ? (
    svgOf(ui, fullCardSvg({ spend: spendText(budget), percent: percentOf(budget), step: stepText(budget), width }))
  ) : (
    <Box flexDirection="column" borderStyle="round" borderColor="warning" paddingX={1}>
      <Text dimColor>{words().eyebrow}</Text>
      <Text bold>{words().fullLine(spendText(budget), percentOf(budget))}</Text>
      <Text dimColor>{words().held(stepText(budget))}</Text>
    </Box>
  )

  return (
    <Box flexDirection="column" rowGap={1}>
      {card}
      {spec.theirs}
    </Box>
  )
}

// A notice whose timer was lost (a hot reload drops timers) must not hold the line forever.
export function isLive(notice: unknown, nowMs: number): boolean {
  if (notice === undefined || notice === null) return false
  const expiresAt = (notice as { expiresAt?: unknown }).expiresAt

  return typeof expiresAt !== 'number' || expiresAt <= 0 || expiresAt > nowMs
}
