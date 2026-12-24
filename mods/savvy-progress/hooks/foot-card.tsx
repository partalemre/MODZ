// The foot scene's one card (hooks/foot-client.tsx draws it for the crab or step under the pointer): its lines in a
// rounded frame on the window's ground, as wide as its words want, a notch under it pointing at its crab. It is whole
// on the draw that opens it: stepped in over the timer's frames it showed three positions in a fifth of a second, each
// a resend of the whole tree, and the owner saw it open at "about 5 fps" (2026-12-07). Loaded with the scene's Client,
// as its own import (hooks/foot-ink.tsx says why that holds).
import { cellWidth } from './foot-grain'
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

type Said = { line: FootLine; key: string; rows: number; labels: number }

// One line of a card: the name bold with its model and thinking level quiet after it; the trade as a small word in its
// colour; a fact as a quiet label in the labels' column and its words beside it, wrapped under themselves.
function said(ui: Ui, { line, key, rows, labels }: Said) {
  const { Box, Text } = ui
  if (line.label === undefined) {
    return (
      <Text key={key} bold={line.isBold === true} color={line.tone} maxLines={rows}>
        {line.text}
        {line.meta === undefined ? null : <Text dimColor bold={false}>{`  ${line.meta}`}</Text>}
      </Text>
    )
  }

  return (
    <Box key={key} flexDirection="row">
      <Box width={labels} flexShrink={0}><Text dimColor>{line.label}</Text></Box>
      <Box flexShrink={1}>
        <Text maxLines={rows}>
          {line.isLive === true ? <Text color={INK.run}>{'● '}</Text> : null}
          {line.text}
        </Text>
      </Box>
    </Box>
  )
}

// The notch under the card, over its crab's middle and never past the card's own rounded corners.
function notch(ui: Ui, rows: number, at: { x: number; bottom: number; left: number; wide: number }) {
  const x = Math.max((at.left + 2) * cellWidth(), Math.min((at.left + at.wide - 2) * cellWidth(), at.x))

  return NOTCH.map((bar, i) => ink(ui, rows, { key: `n${i}`, x: x - bar.w / 2, lift: at.bottom - bar.down, w: bar.w, h: bar.h, c: 'subtle' }))
}

/** The spot with a card that fits the region: lines the room over the crab does not hold are left out of its middle, a
 *  mark in their place, the first (the name) and the presses at its end kept longest. Undefined where not one line
 *  fits: the surface would cut the card's top off. */
export function fitSpot(spot: Spot, room: Room): Spot | undefined {
  const fits = Math.floor(room.rows - spot.over / FOOT_CELL.h) - CARD_FRAME.rows
  if (spot.lines.length <= fits) return spot
  if (fits < 1) return undefined
  if (fits === 1) return { ...spot, lines: spot.lines.slice(0, 1) }
  const presses = Math.min(spot.lines.filter(line => line.action !== undefined).length, fits - 2)

  return { ...spot, lines: [...spot.lines.slice(0, fits - presses - 1), { text: '…' }, ...spot.lines.slice(spot.lines.length - presses)] }
}

/** Where the card stands in the region, in cells: its left, width and bottom, and the rows each of its lines takes. */
export type CardBox = { left: number; wide: number; bottom: number; rows: number[] }

export function cardBox(spot: Spot, at: Room): CardBox {
  const labels = labelCols(spot.lines)
  // As wide as its longest line wants, so a short card is not a wide empty box; never wider than CARD_COLS.
  const natural = Math.max(CARD_MIN_COLS, ...spot.lines.map(line => cellsOf(line) + (line.label === undefined ? 0 : labels))) + CARD_FRAME.cols
  const wide = Math.min(CARD_COLS, at.cols, natural)

  return { left: Math.max(0, Math.min(at.cols - wide, spot.x / cellWidth() - wide / 2)), wide, bottom: cells(spot.over / FOOT_CELL.h), rows: cardRows(spot, wide, at) }
}

/** What a press at (x, y), cells from the region's top left, lands on: a line that is an action (its `action`), the
 *  card elsewhere (`card`), or nothing of it. */
export function pressOnCard(spot: Spot, at: Room, x: number, y: number): string | undefined {
  const box = cardBox(spot, at)
  const lines = box.rows.reduce((sum, rows) => sum + rows, 0)
  const bottom = at.rows - box.bottom
  const top = bottom - lines - CARD_FRAME.rows
  if (x < box.left || x > box.left + box.wide || y < top || y > bottom) return undefined
  let lineTop = top + 1
  for (const [i, line] of spot.lines.entries()) {
    const lineBottom = lineTop + (box.rows[i] ?? 1)
    if (y >= lineTop && y < lineBottom) return line.action ?? 'card'
    lineTop = lineBottom
  }

  return 'card'
}

// The one card, over the crab or step under the pointer and as wide as fits; framed in the live colour while a press
// holds it open.
export function card(ui: Ui, spot: Spot, at: Room & { isPinned?: boolean }) {
  const { Box } = ui
  const labels = labelCols(spot.lines)
  const { left, wide, bottom, rows } = cardBox(spot, at)
  return [
    <Box key="card" position="absolute" left={left} bottom={bottom} width={wide} flexDirection="column" borderStyle="round" borderColor={at.isPinned === true ? 'claude' : 'subtle'} backgroundColor="inverseText" paddingX={1}>
      {spot.lines.map((line, i) => said(ui, { line, key: `l${i}`, rows: rows[i] ?? 1, labels }))}
    </Box>,
    ...notch(ui, at.rows, { x: spot.x, bottom: spot.over, left, wide }),
  ]
}
