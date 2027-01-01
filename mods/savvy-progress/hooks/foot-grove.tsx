// What lies and grows on the foot scene's sand, in three rows: far up the sand small and close to what lies on the
// backdrop's beach, near the plan's road bigger. The pictures are the backdrop's own (shore-things.ts). Nothing stands
// where a crab, a mark of the plan, the flag or a landmark does, so none ever hides one or is taken for one; elsewhere
// they stand where a seeded number puts them, never in a rhythm.
import type { GroundProps } from './foot-far'
import { cellWidth, dotOf, snap } from './foot-grain'
import { ink } from './foot-ink'
import { FOOT_ROWS, GROUND } from './foot-lay'
import { EDGE, clearOf, landmarkSpans, landmarks } from './foot-place'
import { meets, seeded, spriteBoxes } from './foot-sprite'
import type { SpriteBox } from './foot-sprite'
import { LETTERS, LOW, lying } from './shore-things'
import type { Low } from './shore-things'
import type { Inks } from './shore-ink'

type Ui = Record<string, any>

/** The letters of the shore's pictures as the inks of the hour. */
export const lettersIn = (inks: Inks): Record<string, string> => Object.fromEntries(Object.entries(LETTERS).map(([letter, name]) => [letter, inks[name]]))

/** `lift`: how far up the sand a row lies, give or take `stray`; `gap`: how far apart its things are on average; `dot`:
 *  the points a pixel of them takes. */
const ROWS = {
  far: { lift: 20, stray: 5, gap: 46, dot: 1, things: ['ripple', 'tuft', 'pebbles', 'sprig', 'ripple', 'rock', 'star', 'drift'], salt: 0 },
  mid: { lift: 9, stray: 6, gap: 54, dot: 1.5, things: ['tuft', 'shell', 'ripple', 'flower', 'pebbles', 'sprig', 'rock', 'star'], salt: 1 },
  near: { lift: GROUND, stray: 2, gap: 40, dot: 2, things: ['tuft', 'sprig', 'conch', 'tuft', 'flower', 'rock', 'shell', 'tuft', 'drift', 'star'], salt: 2 },
} as const satisfies Record<string, { lift: number; stray: number; gap: number; dot: number; things: readonly Low[]; salt: number }>
type Row = keyof typeof ROWS
// Nothing lies nearer a crab than this past its sides, in points.
const ROOM = 2

type Thing = { key: string; x: number; lift: number; dot: number; boxes: readonly SpriteBox[]; tall: number; wide: number; rows?: number }

/** One sprite with its foot centred on `x`, each of its pixels a whole number of the screen's, in a region
 *  `rows` high (the scene at rest, unless told). */
export function thing(ui: Ui, at: Thing) {
  const left = snap(at.x - (at.wide * at.dot) / 2)

  return at.boxes.map(([x, y, w, h, c], k) => ink(ui, at.rows ?? FOOT_ROWS.rest, { key: `${at.key}-${k}`, x: left + x * at.dot, lift: at.lift + (at.tall - y - h) * at.dot, w: w * at.dot, h: h * at.dot, c }))
}

/** A row of the sand's small things, less what would meet a crab, the plan or a landmark, or leave the scene. */
export function grovesOf(ui: Ui, { cols, laid, air, inks }: GroundProps, row: Row) {
  const wide = cols * cellWidth()
  const taken = [...clearOf(laid, cols, row !== 'near'), ...landmarkSpans(landmarks(laid, cols))]
  const letters = lettersIn(inks)
  const { lift, stray, gap, things, salt } = ROWS[row]
  const dot = dotOf(ROWS[row].dot)
  const drawn = []
  for (let x = EDGE + seeded(salt, 9) * gap, i = 0; x < wide - EDGE; i++, x += gap * (0.6 + seeded(i, 13 + salt) * 0.8)) {
    const kind = lying(things[Math.floor(seeded(i, 11 + salt) * things.length)] ?? 'sprig', air)
    if (kind === undefined) continue
    const rows: readonly string[] = LOW[kind]
    const across = rows[0]?.length ?? 0
    const half = (across * dot) / 2
    if (meets(x, half + ROOM, taken) || x - half < EDGE || x + half > wide - EDGE) continue
    drawn.push(...thing(ui, { key: `${row}${i}`, x, lift: lift + Math.round(seeded(i, 15 + salt) * stray), dot, boxes: spriteBoxes(rows, letters), tall: rows.length, wide: across }))
  }

  return drawn
}
