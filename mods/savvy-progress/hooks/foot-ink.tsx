// The foot scene's one way to paint (hooks/foot-hook.tsx and its Clients): a box of colour given in points, `x` along
// the scene and `lift` over the message box's edge to its foot, laid in the surface's cells. Every Client of the scene
// imports it: the engine loads a surface module's own imports with it (tried on the CLI and the desktop engine with a
// test mount, 2026-12-07), so these few lines are no longer written again in each.
import { cellWidth, FOOT_CELL, screenScale, snap } from './foot-grain'

export { FOOT_CELL } from './foot-grain'

type Ui = Record<string, any>

/** The kinds of work's inks the scene uses (theme.ts): done, under way, and the path walked. */
export const INK = { ok: '#6FC593', okDeep: '#1F6C42', run: '#B19CF3' }

/** A place in cells to a thousandth, at most a fiftieth of a screen pixel and well inside ASIDE: a drawing may be
 *  100000 characters at most, and a long fraction on each of a box's four sides is a third of a box. */
export const cells = (n: number): number => Math.round(n * 1000) / 1000

// The scene's corner may itself lie a half pixel off the screen's grid (a row of 17 points is 21¼ pixels at 125 %),
// where each edge would be rounded this way or that by the last digit. An eighth of a pixel aside, every edge of the
// scene is rounded the same way.
const ASIDE = 0.125

export type InkBox = { key: string; x: number; lift: number; w: number; h: number; c: string }

/** One box of colour in a region `rows` tall, each of its edges on a pixel of the screen. The two edges are placed,
 *  not the size: boxes that meet still meet, whatever the screen. */
export function ink(ui: Ui, rows: number, box: InkBox) {
  const { Box } = ui
  const scale = screenScale()
  const wide = cellWidth()
  const [left, foot] = [snap(box.x, scale), snap(box.lift, scale)]
  const across = Math.max(1 / scale, snap(box.x + box.w, scale) - left)
  const tall = Math.max(1 / scale, snap(box.lift + box.h, scale) - foot)
  const aside = ASIDE / scale

  return <Box key={box.key} position="absolute" left={cells((left + aside) / wide)} top={cells(rows - (foot + tall - aside) / FOOT_CELL.h)} width={cells(across / wide)} height={cells(tall / FOOT_CELL.h)} backgroundColor={box.c} />
}
