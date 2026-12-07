// The foot scene's one way to paint (hooks/foot-hook.tsx and its Clients): a box of colour given in points, `x` along
// the scene and `lift` over the message box's edge to its foot, laid in the surface's cells. Every Client of the scene
// imports it: the engine loads a surface module's own imports with it (tried on the CLI and the desktop engine with a
// test mount, 2026-12-07), so these few lines are no longer written again in each.

type Ui = Record<string, any>

/** The desktop's monospaced cell, in points of the page (measured in the app, 2026-12-07). */
export const FOOT_CELL = { w: 8.4, h: 17 }
/** The kinds of work's inks the scene uses (theme.ts): done, under way, and the path walked. */
export const INK = { ok: '#6FC593', okDeep: '#1F6E43', run: '#B19CF3' }
/** The least a box is drawn, in points: half a point, a device pixel on the window's 2x screen. */
export const HALF = 0.5

/** A place in cells to a thousandth: a Client's drawn tree may be 100000 characters at most, and a long fraction on
 *  each of a box's four sides is a third of a box. */
export const cells = (n: number): number => Math.round(n * 1000) / 1000
/** A length in points on a half point: on the window's 2x screen every edge then falls on a device pixel. */
export const half = (n: number): number => Math.round(n * 2) / 2

export type InkBox = { key: string; x: number; lift: number; w: number; h: number; c: string }

/** One box of colour in a region `rows` tall, each of its edges on a half point. */
export function ink(ui: Ui, rows: number, box: InkBox) {
  const { Box } = ui
  const [x, lift, wide, high] = [half(box.x), half(box.lift), Math.max(HALF, half(box.w)), Math.max(HALF, half(box.h))]

  return <Box key={box.key} position="absolute" left={cells(x / FOOT_CELL.w)} top={cells(rows - (lift + high) / FOOT_CELL.h)} width={cells(wide / FOOT_CELL.w)} height={cells(high / FOOT_CELL.h)} backgroundColor={box.c} />
}
