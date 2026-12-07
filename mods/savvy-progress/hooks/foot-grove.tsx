import type { ClientModule, ClientSurface } from 'claude-code'

import { FOOT_CELL, ink } from './foot-ink'
import { meets, seeded, spriteBoxes } from './foot-sprite'

// The trees and bushes behind the foot scene's path (hooks/foot-hook.tsx paints them after the far hills and before
// the growth, the land and every crab, so nothing here ever stands in front of one). Two depths: a middle row a little
// up the ground, smaller and in quieter greens, and a near row on the path's back edge, bigger and in full colour. A
// tree outgrows a middle-sized crab but never the 53 points over the message box (FOOT_CEIL), so it stays under the
// session crab's hat. Where a crab or the flag stands nothing grows, so a crab is never crowded; elsewhere the trees
// stand where a seeded number puts them, never in a rhythm. Still: no clock, no pointer.

/** `clear`: stretches of the scene, in points, where nothing grows (each crab and the flag). `depth`: the row this
 *  instance draws, `m` the middle or `n` the near: a row to an instance keeps each drawn tree well under its size. */
export type GroveProps = { cols: number; clear: [number, number][]; depth: 'm' | 'n' }

const ROWS = 4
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
const BUSH = ['...llmm.....', '.llmmmmmmd..', 'lmmmmlmmmmdd', 'mmmmmmmmmmdd', '.mmmmmmmmdd.', '..dddddddd..']
const SHAPES = { round: ROUND, pine: PINE, bush: BUSH } as const
type Shape = keyof typeof SHAPES

// Each depth: how far up the ground it stands, its inks (the middle row's in two tones, far enough to lose its light), the points a pixel takes for each shape, how far apart its
// things stand on average, and what it is mostly made of.
const DEPTHS = [
  { key: 'm', lift: 5, gap: 62, shapes: ['pine', 'round', 'bush', 'pine', 'round'] as Shape[], dot: { round: 1.5, pine: 1.5, bush: 1 },
    map: { l: '#4E7963', m: '#4E7963', d: '#3C6352', t: '#5C4A3F', s: '#5C4A3F' } },
  { key: 'n', lift: 1, gap: 104, shapes: ['round', 'bush', 'pine', 'bush'] as Shape[], dot: { round: 2, pine: 2, bush: 1.5 },
    map: { l: '#88C47B', m: '#5B9E63', d: '#3C7A52', t: '#7A5B45', s: '#57412F' } },
] as const
type Depth = (typeof DEPTHS)[number]
// Nothing grows nearer the scene's ends than this, nor nearer a crab than this past its sides.
const EDGE = 10
const ROOM = 4
// The share of each row's things that stand a size smaller.
const YOUNG = 0.35
const HALF_POINT = 0.5

const boxesOf = Object.fromEntries(DEPTHS.map(depth => [depth.key, Object.fromEntries(Object.entries(SHAPES).map(([shape, rows]) => [shape, spriteBoxes(rows, depth.map)]))])) as Record<string, Record<Shape, ReturnType<typeof spriteBoxes>>>

/** Where each depth's things stand, in points along a scene `wide` points: a step from one to the next of three
 *  quarters to one and a half of its gap, and its shape, each by a seeded number. */
export function groveAt(wide: number): { depth: Depth; x: number; shape: Shape; i: number }[] {
  return DEPTHS.flatMap((depth, d) => {
    const at: { depth: Depth; x: number; shape: Shape; i: number }[] = []
    for (let x = EDGE + seeded(d, 9) * depth.gap, i = 0; x < wide - EDGE; i++) {
      at.push({ depth, x, shape: depth.shapes[Math.floor(seeded(i, 11 + d) * depth.shapes.length)] ?? 'bush', i })
      x += depth.gap * (0.75 + seeded(i, 13 + d) * 0.75)
    }

    return at
  })
}

const widthOf = (shape: Shape): number => SHAPES[shape][0]?.length ?? 0

// One thing of the grove, its foot centred on `x` and its every edge on a half point (its origin is, and a pixel is
// a whole or half point), unless it would meet a crab or the flag or leave the scene.
function grown(ui: Record<string, any>, at: ReturnType<typeof groveAt>[number], props: GroveProps) {
  // Now and then one a size younger, so a row is not of one height; still a whole or half point a pixel.
  const dot = at.depth.dot[at.shape] - (seeded(at.i, 17) < YOUNG ? HALF_POINT : 0)
  const half = (widthOf(at.shape) * dot) / 2
  if (meets(at.x, half + ROOM, props.clear) || at.x - half < EDGE || at.x + half > props.cols * FOOT_CELL.w - EDGE) return []
  const rows = SHAPES[at.shape].length
  const [left, foot] = [Math.round((at.x - half) * 2) / 2, at.depth.lift]

  return boxesOf[at.depth.key]?.[at.shape].map(([x, y, w, h, c], k) => ink(ui, ROWS, { key: `${at.depth.key}${at.i}-${k}`, x: left + x * dot, lift: foot + (rows - y - h) * dot, w: w * dot, h: h * dot, c })) ?? []
}

const Grove: ClientModule<GroveProps, undefined> = (props, surface: ClientSurface<undefined>) => {
  const ui = surface.elements as Record<string, any>
  const { Box } = ui

  return <Box width={props.cols} height={ROWS}>{groveAt(props.cols * FOOT_CELL.w).filter(at => at.depth.key === props.depth).map(at => grown(ui, at, props))}</Box>
}

export default Grove
