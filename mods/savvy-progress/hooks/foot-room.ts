// The room the foot scene has over the message box (hooks/foot-hook.tsx): as wide as the box and right over it. The
// app limits the box in points and counts a float in cells of its code font, so the same box is another number of
// columns on another system. A Client once read the box's edges in the app; on a machine where Clients do not load it
// read nothing and wrote its error over the box (owner, 2026-12-24), and the app's own measures say the same.
import { COLS_MIN } from './foot-turf'

/** `cols`, `right`: the scene's width and how far in from its cell it ends, in columns; `rows`: how far up a card may
 *  reach, 0 if not told. */
export type FootRoom = { cols: number; right: number; rows: number }

// The message box in columns: the widest it gets, and what the pane keeps clear of it, both sides together. On macOS
// 122 and 8 (measured in the app 2026-12-07); on Windows, over cells of 7.15 pt, 768 pt and 64 pt (three screenshots at
// 100 and 150 %, 2026-12-23 and 2026-12-24). A system nobody measured gets the lesser: a scene too narrow looks whole,
// one too wide does not.
type Box = { most: number; margin: number }
const WINDOWS: Box = { most: 768 / 7.15, margin: 64 / 7.15 }
const BOXES: Record<string, Box> = { macos: { most: 122, margin: 8 }, windows: WINDOWS }
// The cell the scene floats from starts this far right of the box's edge (columns, 2026-12-07).
const RIGHT = 1.3

/** The scene's room in a chat pane of these float limits: whole columns, in the middle of what the box has over. */
export function footRoom(pane: { floatColumns?: number; floatRows?: number }, platform: string | undefined): FootRoom {
  const { most, margin } = BOXES[platform ?? ''] ?? WINDOWS
  const reach = Math.max(COLS_MIN, Math.floor(pane.floatColumns ?? 0))
  const wide = Math.min(most, reach - margin)
  const cols = Math.max(COLS_MIN, Math.floor(wide))

  return { cols, right: RIGHT + Math.max(0, wide - cols) / 2, rows: Math.floor(pane.floatRows ?? 0) }
}
