// The foot scene's one card (hooks/foot-client.tsx draws it for the crab or step under the pointer): its lines in a
// rounded frame on the window's ground, as wide as its words want, a notch under it pointing at its crab, coming in
// over its first frames. Loaded with the scene's Client, as its own import (hooks/foot-ink.tsx says why that holds).
import { FOOT_CELL, INK, cells, ink } from './foot-ink'
import type { FootLine } from './foot-client'
import type { Spot } from './foot-lay'

type Ui = Record<string, any>
/** What a drawing is laid out in: the region's columns and rows now. */
export type Room = { cols: number; rows: number }

// A card is wide enough that a task's words seldom wrap, and no line of it takes more than two rows: with the name,
// the job, the task, what it does, its time and its cost it still fits under the region's top.
const CARD_COLS = 56
const CARD_LINE_ROWS = 2
// A card is never narrower than this, so a step's two words still read as a card.
const CARD_MIN_COLS = 24
// What the card's frame and padding take: rows over and under, columns left and right.
const CARD_FRAME = { rows: 2, cols: 4 }
// The notch under the card, pointing down at its crab: two bars of the border's ink, in points.
const NOTCH = [{ w: 9, h: 2.5, down: 2.5 }, { w: 4, h: 2.5, down: 5 }] as const
// A card comes in over a few frames: a little low and quiet, then where it stays (DESIGN §5: in by rising, 200 ms).
// The surface has no fade for a Box, so the words come up from quiet to full.
const ENTER = [{ drop: 0.6, isQuiet: true }, { drop: 0.25, isQuiet: false }, { drop: 0, isQuiet: false }] as const
export const ENTER_TICKS = 2
/** Ticks after a card opens until it stands where it stays. */
export const SETTLED = ENTER.length * ENTER_TICKS
const SETTLED_FRAME = { drop: 0, isQuiet: false }

// The labels' column: as wide as the longest label and two cells, so the facts line up under each other.
const labelCols = (lines: readonly FootLine[]): number => Math.max(0, ...lines.map(line => (line.label === undefined ? 0 : [...line.label].length + 2)))
// How many cells a line's words take, and how many it has: a labelled line's words sit right of the labels' column.
const cellsOf = (line: FootLine): number => [...line.text].length + (line.isLive === true ? 2 : 0) + (line.meta === undefined ? 0 : [...line.meta].length + 2)

// Rows for each line of a card: one, and a second for a line too long for the card while the room over the crab
// lasts, so the card's top never leaves the scene's region.
function cardRows(spot: Spot, wide: number, room: Room): number[] {
  let spare = Math.floor(room.rows - spot.over / FOOT_CELL.h) - CARD_FRAME.rows - spot.lines.length
  const labels = labelCols(spot.lines)

  return spot.lines.map(line => {
    const isLong = cellsOf(line) > wide - CARD_FRAME.cols - (line.label === undefined ? 0 : labels)
    if (!isLong || spare <= 0) return 1
    spare -= 1

    return CARD_LINE_ROWS
  })
}

type Said = { line: FootLine; key: string; rows: number; labels: number; isQuiet: boolean }

// One line of a card: the name bold with its model and thinking level quiet after it; the trade as a small word in its
// colour; a fact as a quiet label in the labels' column and its words beside it, wrapped under themselves.
function said(ui: Ui, { line, key, rows, labels, isQuiet }: Said) {
  const { Box, Text } = ui
  if (line.label === undefined) {
    return (
      <Text key={key} bold={line.isBold === true && !isQuiet} dimColor={isQuiet} color={isQuiet ? undefined : line.tone} maxLines={rows}>
        {line.text}
        {line.meta === undefined ? null : <Text dimColor bold={false}>{`  ${line.meta}`}</Text>}
      </Text>
    )
  }

  return (
    <Box key={key} flexDirection="row">
      <Box width={labels} flexShrink={0}><Text dimColor>{line.label}</Text></Box>
      <Box flexShrink={1}>
        <Text dimColor={isQuiet} maxLines={rows}>
          {line.isLive === true ? <Text color={INK.run}>{'● '}</Text> : null}
          {line.text}
        </Text>
      </Box>
    </Box>
  )
}

// The notch under the card, over its crab's middle and never past the card's own rounded corners.
function notch(ui: Ui, rows: number, at: { x: number; bottom: number; left: number; wide: number }) {
  const x = Math.max((at.left + 2) * FOOT_CELL.w, Math.min((at.left + at.wide - 2) * FOOT_CELL.w, at.x))

  return NOTCH.map((bar, i) => ink(ui, rows, { key: `n${i}`, x: x - bar.w / 2, lift: at.bottom - bar.down, w: bar.w, h: bar.h, c: 'subtle' }))
}

// The one card, over the crab or step under the pointer and as wide as fits, coming in over its first frames.
export function card(ui: Ui, spot: Spot, at: Room & { enter: number }) {
  const { Box } = ui
  const labels = labelCols(spot.lines)
  // As wide as its longest line wants, so a short card is not a wide empty box; never wider than CARD_COLS.
  const natural = Math.max(CARD_MIN_COLS, ...spot.lines.map(line => cellsOf(line) + (line.label === undefined ? 0 : labels))) + CARD_FRAME.cols
  const wide = Math.min(CARD_COLS, at.cols, natural)
  const left = Math.max(0, Math.min(at.cols - wide, spot.x / FOOT_CELL.w - wide / 2))
  const rows = cardRows(spot, wide, at)
  const frame = ENTER[Math.min(ENTER.length - 1, Math.floor(at.enter / ENTER_TICKS))] ?? SETTLED_FRAME
  const bottom = spot.over - frame.drop * FOOT_CELL.h

  return [
    <Box key="card" position="absolute" left={left} bottom={cells(bottom / FOOT_CELL.h)} width={wide} flexDirection="column" borderStyle="round" borderColor="subtle" backgroundColor="inverseText" paddingX={1}>
      {spot.lines.map((line, i) => said(ui, { line, key: `l${i}`, rows: rows[i] ?? 1, labels, isQuiet: frame.isQuiet }))}
    </Box>,
    ...notch(ui, at.rows, { x: spot.x, bottom, left, wide }),
  ]
}
