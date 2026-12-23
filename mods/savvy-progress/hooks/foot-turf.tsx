// The scene's own turf along the message box's edge (hooks/foot-hook.tsx), as wide as the box to the column: the
// scene's Clients are laid out in bands of columns so that a window being resized does not have each of them told and
// drawn again at every step (sceneBand), and this fills the ends. Quiet earth, not green: green is the trees'.
import { FOOT_ROWS, GROUND } from './foot-lay'
import { FOOT_CELL, cells } from './foot-ink'

type Ui = Record<string, any>
const TURF = { c: 'rgba(122,116,128,0.55)' }

export function turf(ui: Ui, cols: number) {
  const { Box } = ui

  return <Box key="turf" position="absolute" left={0} bottom={0} width={cols} height={cells(GROUND / FOOT_CELL.h)} backgroundColor={TURF.c} />
}

/** The scene is never laid out narrower than this, in columns; a narrower pane cuts it. */
export const COLS_MIN = 30
const BAND = 6

/** The columns the scene's Clients are laid out in for a box `cols` wide, and how far in they start: the same over a
 *  band of widths, so dragging the window's edge sends them something new once in six columns, not at each one. */
export function sceneBand(cols: number): { cols: number; from: number } {
  const wide = Math.max(COLS_MIN, COLS_MIN + Math.floor((cols - COLS_MIN) / BAND) * BAND)

  return { cols: wide, from: Math.floor(Math.max(0, cols - wide) / 2) }
}
