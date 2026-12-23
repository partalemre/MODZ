// The trees and bushes of the foot scene, in two rows: a far one a little up the ground, smaller and quieter
// (hooks/foot-far.tsx draws it), and a near one behind the plan's road (hooks/foot-near.tsx). A tree outgrows a
// middle-sized crab but never the 53 points over the message box (FOOT_CEIL). None grows where a crab, a mark of the
// plan, the flag or a landmark stands, so none ever hides one or is taken for one; elsewhere they stand where a seeded
// number puts them, never in a rhythm.
import { cellWidth, dotOf, snap } from './foot-grain'
import { ink } from './foot-ink'
import { FOOT_ROWS } from './foot-lay'
import type { Laid } from './foot-lay'
import { EDGE, clearOf, landmarkSpans, landmarks } from './foot-place'
import { meets, seeded, spriteBoxes } from './foot-sprite'
import type { SpriteBox } from './foot-sprite'

type Ui = Record<string, any>

// Lit from the upper left, as the crabs are: `l` lit leaves, `m` leaves, `d` shaded leaves, `t` bark, `s` its shade.
const ROUND = [
  '.....lll.....', '...lllmmmm...', '..llmmmmmmm..', '.llmmmmmmmmd.', '.lmmmmmmmmmd.', 'llmmmmmmmmmdd', 'lmmmlmmmmmmdd',
  'mmmllmmmmmddd', 'mmmmmmmmmmddd', '.mmmmmmmmddd.', '.dmmmmmmmddd.', '..ddmmmmddd..', '...dddddd....', '.....tts.....',
  '.....tts.....', '.....tts.....', '.....tts.....', '.....tts.....', '....ttts.....', '...tt..ss....',
]
const PINE = [
  '.....l.....', '....lm.....', '....lmd....', '...lmmd....', '....lmd....', '...lmmmd...', '..lmmmmd...', '...lmmmd...',
  '..lmmmmmd..', '.lmmmmmmd..', '..lmmmmmd..', '.lmmmmmmmd.', 'lmmmmmmmmdd', '.ddmmmmmdd.', '.....ts....', '.....ts....',
]
const BIRCH = [
  '...lll...', '..llmmm..', '.llmmmmd.', '.lmmmmmd.', 'llmmlmmdd', 'lmmmmmmdd', '.mmlmmmd.', '.mmmmmdd.', '..mmmdd..', '...mtd...',
  '....t....', '....ts...', '....t....', '....ts...', '....t....', '....ts...',
]
const BUSH = ['...llmm.....', '.llmmmmmmd..', 'lmmmmlmmmmdd', 'mmmmmmmmmmdd', '.mmmmmmmmdd.', '..dddddddd..']
const SHAPES = { round: ROUND, pine: PINE, birch: BIRCH, bush: BUSH } as const
type Shape = keyof typeof SHAPES

/** `lift`: how far up the ground a row stands; `gap`: how far apart its things stand on average; `dot`: the points a
 *  pixel of each shape takes. */
const TREE_ROWS = {
  far: { lift: 5, gap: 58, shapes: ['pine', 'round', 'bush', 'pine', 'birch'] as Shape[], dot: { round: 1.5, pine: 1.5, birch: 1.5, bush: 1 }, salt: 0 },
  near: { lift: 1, gap: 88, shapes: ['round', 'bush', 'pine', 'birch', 'bush'] as Shape[], dot: { round: 2, pine: 2, birch: 2, bush: 1.5 }, salt: 1 },
} as const
type Row = keyof typeof TREE_ROWS
// Nothing grows nearer a crab than this past its sides, in points.
const ROOM = 4
// The share of each row's things that stand a size smaller, by this much.
const YOUNG = { share: 0.35, by: 0.5 }

/** Where a row's things stand, in points along a scene `wide` points: a step from one to the next of three quarters to
 *  one and a half of its gap, and its shape, each by a seeded number. */
export function groveAt(wide: number, row: Row): { x: number; shape: Shape; i: number }[] {
  const { gap, shapes, salt } = TREE_ROWS[row]
  const at: { x: number; shape: Shape; i: number }[] = []
  for (let x = EDGE + seeded(salt, 9) * gap, i = 0; x < wide - EDGE; i++) {
    at.push({ x, shape: shapes[Math.floor(seeded(i, 11 + salt) * shapes.length)] ?? 'bush', i })
    x += gap * (0.75 + seeded(i, 13 + salt) * 0.75)
  }

  return at
}

type Thing = { key: string; x: number; lift: number; dot: number; boxes: readonly SpriteBox[]; tall: number; wide: number; rows?: number }

/** One sprite with its foot centred on `x`, each of its pixels a whole number of the screen's, in a region
 *  `rows` high (the scene at rest, unless told). */
export function thing(ui: Ui, at: Thing) {
  const left = snap(at.x - (at.wide * at.dot) / 2)

  return at.boxes.map(([x, y, w, h, c], k) => ink(ui, at.rows ?? FOOT_ROWS.rest, { key: `${at.key}-${k}`, x: left + x * at.dot, lift: at.lift + (at.tall - y - h) * at.dot, w: w * at.dot, h: h * at.dot, c }))
}

/** A row of the grove for a scene, less what would meet a crab, the plan or a landmark, or leave the scene. */
export function grovesOf(ui: Ui, props: { cols: number; laid: Laid }, of: { row: Row; inks: Record<string, string> }) {
  const wide = props.cols * cellWidth()
  const taken = [...clearOf(props.laid, props.cols), ...landmarkSpans(landmarks(props.laid, props.cols))]
  const { lift, dot } = TREE_ROWS[of.row]

  return groveAt(wide, of.row).flatMap(at => {
    const rows = SHAPES[at.shape]
    // Now and then one a size younger, so a row is not of one height.
    const size = dotOf(dot[at.shape] - (seeded(at.i, 17) < YOUNG.share ? YOUNG.by : 0))
    const across = rows[0]?.length ?? 0
    const half = (across * size) / 2
    if (meets(at.x, half + ROOM, taken) || at.x - half < EDGE || at.x + half > wide - EDGE) return []

    return thing(ui, { key: `${of.row}${at.i}`, x: at.x, lift, dot: size, boxes: spriteBoxes(rows, of.inks), tall: rows.length, wide: across })
  })
}
