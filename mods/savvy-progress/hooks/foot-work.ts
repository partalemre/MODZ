// What a crab at work has beside it on the sand, by what it is at this moment: one that searches digs and something
// glints, one that edits lays a tower brick by brick, one that runs a command sees its lines come up on a small screen.
// The outfit tells its job (crabs.ts) and the sign names the work (foot-sign.tsx); here it is seen being done.
import { AMBER, INK, IRIS, KILN, LAGOON, MOSS, ORCHID, STEEL, TIDE, WHITE, WOOD } from './crab-parts'
import type { FootProps, FootRect } from './foot-client'
import { CROWD, FLAG, GRID, WORK_REACH, crabGround, dotFor, isStudded, layout } from './foot-lay'
import type { Laid } from './foot-lay'
import type { Sign } from './foot-sign'
import { cellWidth } from './foot-grain'
import { BEATS, at } from './foot-gait'

// One box: where on the crab's grid (the ground is under row 25), its colour, and the beats it is there at.
type Piece = readonly [x: number, y: number, w: number, h: number, c: string, beats?: string]
const SCREEN = '#23213A'
const DAMP = '#9C6B3F'
const SANDY = { m: '#E4BE86', h: '#F6DDB0', d: '#B98A55' }

// A letter on its way, its nose to the right.
const dart = (x: number, y: number, beats: string): Piece[] => [[x, y, 2, 1, WHITE, beats], [x, y + 1, 4, 1, WHITE, beats], [x, y + 2, 6, 1, WHITE, beats], [x + 1, y + 3, 2, 1, ORCHID.m, beats]]

// Ten pixels wide, from the crab's right leg outwards: under the claw that holds, clear of the sign beside its head.
const WORKS: Partial<Record<Sign, readonly Piece[]>> = {
  // A tower of sand, a storey at a time, and its flag.
  edit: [
    [25, 23, 9, 3, SANDY.m], [25, 23, 9, 1, SANDY.h], [28, 24, 2, 2, SANDY.d],
    [26, 19, 7, 4, SANDY.m, '234567'], [26, 19, 7, 1, SANDY.h, '234567'],
    [27, 15, 5, 4, SANDY.m, '4567'], [27, 15, 5, 1, SANDY.h, '4567'], [29, 17, 1, 2, SANDY.d, '4567'],
    [29, 10, 1, 5, SANDY.h, '67'], [30, 10, 3, 2, KILN.m, '6'], [30, 11, 3, 2, KILN.m, '7'],
  ],
  // A small screen on the sand, its lines coming up one under another, the last one done.
  run: [
    [25, 16, 10, 8, STEEL.s], [26, 17, 8, 6, SCREEN], [27, 24, 6, 2, STEEL.d],
    [27, 18, 2, 1, IRIS.m], [30, 18, 3, 1, WHITE, '1234567'], [27, 19, 5, 1, WHITE, '234567'], [27, 20, 3, 1, WHITE, '34567'], [27, 21, 6, 1, MOSS.m, '567'], [27, 21, 1, 1, WHITE, '024'],
  ],
  // A hole, the sand flying out of it, and now and then a find.
  search: [
    [25, 25, 10, 1, DAMP], [27, 24, 7, 1, SANDY.m], [28, 23, 5, 1, SANDY.h, '234567'], [29, 22, 3, 1, SANDY.h, '4567'],
    [26, 21, 1, 1, SANDY.h, '024'], [28, 18, 1, 1, SANDY.h, '024'], [31, 20, 1, 1, SANDY.h, '024'],
    [27, 18, 1, 1, SANDY.h, '135'], [30, 16, 1, 1, SANDY.h, '135'], [33, 21, 1, 1, SANDY.h, '135'],
    [29, 18, 3, 3, AMBER.m, '67'], [30, 17, 1, 5, AMBER.m, '6'], [28, 19, 5, 1, AMBER.m, '6'], [30, 19, 1, 1, WHITE, '67'],
  ],
  // An open book, a leaf of it turning.
  read: [
    [25, 21, 5, 4, WHITE], [30, 21, 5, 4, WHITE], [25, 25, 10, 1, TIDE.d], [30, 21, 1, 4, TIDE.d],
    [26, 22, 3, 1, STEEL.s], [26, 23, 2, 1, STEEL.s], [32, 22, 2, 1, STEEL.s], [32, 23, 2, 1, STEEL.s],
    [31, 18, 3, 3, WHITE, '3'], [29, 17, 2, 4, WHITE, '4'], [26, 18, 3, 3, WHITE, '5'],
  ],
  // A flask that bubbles, and turns its colour.
  test: [
    [27, 21, 7, 5, STEEL.h], [29, 17, 3, 4, STEEL.h], [28, 16, 5, 1, STEEL.d],
    [28, 22, 5, 3, ORCHID.m, '0123'], [28, 22, 5, 3, MOSS.m, '4567'], [30, 19, 1, 3, ORCHID.m, '13'], [30, 19, 1, 3, MOSS.m, '57'],
    [30, 14, 1, 1, ORCHID.m, '0'], [31, 12, 2, 2, ORCHID.m, '1'], [29, 13, 1, 1, ORCHID.m, '2'], [30, 11, 2, 2, ORCHID.m, '3'], [31, 14, 1, 1, MOSS.m, '4'], [29, 12, 2, 2, MOSS.m, '5'], [31, 13, 1, 1, MOSS.m, '6'], [30, 11, 2, 2, MOSS.m, '7'],
  ],
  // A chest that opens for a coin.
  save: [
    [25, 21, 10, 5, WOOD.m], [25, 21, 10, 1, WOOD.d], [29, 21, 2, 2, AMBER.m],
    [25, 18, 10, 3, WOOD.m, '0167'], [25, 18, 10, 1, AMBER.d, '0167'],
    [25, 15, 10, 2, WOOD.m, '2345'], [25, 15, 10, 1, AMBER.d, '2345'], [26, 19, 8, 2, AMBER.m, '2345'],
    [29, 10, 2, 2, AMBER.m, '2'], [29, 13, 2, 2, AMBER.m, '3'], [29, 17, 2, 2, WHITE, '4'],
  ],
  // A globe going round on its foot.
  web: [
    [27, 15, 6, 8, TIDE.m], [26, 16, 8, 6, TIDE.m], [29, 23, 2, 2, WOOD.m], [27, 25, 6, 1, WOOD.d],
    [26, 17, 2, 3, MOSS.m, '01'], [30, 19, 3, 2, MOSS.m, '01'], [27, 17, 3, 3, MOSS.m, '23'], [32, 19, 2, 2, MOSS.m, '23'],
    [29, 17, 3, 3, MOSS.m, '45'], [26, 20, 2, 1, MOSS.m, '45'], [31, 17, 3, 3, MOSS.m, '67'], [27, 20, 3, 2, MOSS.m, '67'],
  ],
  // A letter folded and sent off on paper wings.
  message: [
    [26, 21, 8, 5, WHITE, '01'], [26, 21, 2, 1, ORCHID.m, '01'], [32, 21, 2, 1, ORCHID.m, '01'], [28, 22, 4, 1, ORCHID.m, '01'],
    ...dart(26, 22, '23'), ...dart(27, 18, '4'), ...dart(28, 14, '5'), ...dart(29, 10, '6'),
  ],
  // A pennant hoisted for the helpers, flapping.
  agent: [
    [26, 11, 1, 15, SANDY.h], [25, 25, 3, 1, SANDY.d],
    [27, 11, 4, 4, KILN.m, '0246'], [31, 12, 4, 3, KILN.d, '0246'], [27, 12, 4, 4, KILN.m, '1357'], [31, 11, 3, 4, KILN.d, '1357'],
  ],
  // An hourglass running out.
  wait: [
    [26, 15, 8, 1, WOOD.m], [26, 25, 8, 1, WOOD.m], [27, 16, 6, 4, STEEL.h], [29, 20, 2, 1, STEEL.h], [27, 21, 6, 4, STEEL.h],
    [28, 17, 4, 2, AMBER.m, '01'], [28, 18, 4, 1, AMBER.m, '234'], [29, 19, 2, 1, AMBER.m, '01234567'], [29, 21, 1, 4, AMBER.m, '0123456'],
    [28, 24, 4, 1, AMBER.m, '234567'], [28, 23, 4, 1, AMBER.m, '567'],
  ],
  // A kettle on a small fire, while it thinks.
  other: [
    [27, 18, 6, 5, TIDE.m], [28, 17, 4, 1, TIDE.d], [33, 19, 1, 2, TIDE.d], [26, 23, 8, 1, INK],
    [28, 24, 4, 2, KILN.m, '0246'], [27, 24, 3, 2, KILN.m, '1357'], [29, 25, 2, 1, AMBER.m],
    [33, 16, 1, 2, WHITE, '04'], [32, 14, 1, 2, WHITE, '15'], [33, 12, 1, 2, WHITE, '26'], [32, 10, 1, 1, WHITE, '37'],
  ],
}

// A crab's eyelids, shut for one beat of each round over whatever eyes it has: the shell's own colour, read between
// the eyes, and a line. None where an outfit hides an eye or the shell.
const BLINK = '5'
const EYES = [{ from: 8, to: 12 }, { from: 18, to: 22 }]
const LID = { top: 11, foot: 14 }
const SHELL = { x: 15, y: 13 }
function lids(rects: readonly FootRect[]): FootRect[] {
  const shell = rects.filter(([x, y, w, h, , part]) => part === 'bd' && SHELL.x >= x && SHELL.x < x + w && SHELL.y >= y && SHELL.y < y + h).at(-1)?.[4]
  if (shell === undefined || shell === INK) return []
  const shut = EYES.map(eye => {
    const own = rects.filter(([x, y, w, h, c]) => c === INK && x >= eye.from && x + w <= eye.to && y >= LID.top && y + h <= LID.foot)
    const [left, right] = [Math.min(...own.map(([x]) => x)), Math.max(...own.map(([x, , w]) => x + w))]
    const [top, foot] = [Math.min(...own.map(([, y]) => y)), Math.max(...own.map(([, y, , h]) => y + h))]

    return own.length === 0 || foot - top < 2 ? undefined : [[left, top, right - left, foot - top - 1, shell, at(BLINK, true)], [left, foot - 1, right - left, 1, INK, at(BLINK, true)]] satisfies FootRect[]
  })

  return shut.flatMap(lid => lid ?? [])
}

// A badge of the plan is this wide to each side of its middle, in points, its rim with it.
const BADGE = 9

/** Which side of the crab in seat `i` its work stands on: away from its neighbours, if that is inside the scene and
 *  clear of the plan's badges, which are drawn over the helpers' feet. `isFree`: whether both hold for that side. */
export function workSide(laid: Laid, cols: number, seat: number): { side: 1 | -1; isFree: (side: 1 | -1) => boolean } {
  const ground = crabGround(laid, cols)
  const own = ground[seat]
  const lead = ground[0]
  const helper = ground[1]
  if (own === undefined || lead === undefined) return { side: 1, isFree: () => false }
  const away = seat === 0 ? lead.x - (helper?.x ?? -Infinity) : own.x - lead.x
  const { flag, steps } = layout(laid, cols)
  const end = laid.count === undefined ? cols * cellWidth() : flag - FLAG.clear
  const reach = own.half + WORK_REACH * dotFor((seat === 0 ? laid.lead : laid.helpers[seat - 1]) ?? laid.lead)
  const isInside = (side: 1 | -1): boolean => (side > 0 ? own.x + reach <= end : own.x - reach >= 0)
  const inner = own.half - (REACH_IN * own.half * 2) / GRID.w
  const isClear = (side: 1 | -1): boolean => isStudded(laid) || steps.every(x => (x - own.x) * side < inner - BADGE || (x - own.x) * side > reach + BADGE)
  const sides: readonly (1 | -1)[] = away < 0 ? [-1, 1] : [1, -1]

  const isFree = (side: 1 | -1): boolean => isInside(side) && isClear(side)

  return { side: sides.find(isFree) ?? sides.find(isInside) ?? sides[0] ?? 1, isFree }
}

// How far under the crab its work begins, in pixels of its grid.
const REACH_IN = 5
export const flipped = (rects: readonly FootRect[]): FootRect[] => rects.map(([x, ...rest]): FootRect => [GRID.w - x - rest[1], ...rest])

/** The scene's facts with each crab's work beside it. Of a full scene only the session's own has it: the others stand
 *  close, and a drawing holds only so much. */
export function atWork(props: FootProps, laid: Laid): FootProps {
  const own = <T extends FootProps['lead']>(crab: T, seat: number): T => {
    if (!crab.isMoving) return crab
    const { side } = workSide(laid, props.cols, seat)
    const isPlain = seat > 0 && props.helpers.length >= CROWD
    const pieces = isPlain || crab.sign === undefined ? [] : (WORKS[crab.sign] ?? [])
    const work = pieces.map(([x, y, w, h, c, beats = BEATS]): FootRect => [x, y, w, h, c, at(beats)])

    return { ...crab, side, rects: [...crab.rects, ...lids(crab.rects), ...(side > 0 ? work : flipped(work))] }
  }

  return { ...props, lead: own(props.lead, 0), helpers: props.helpers.map((crab, i) => own(crab, i + 1)) }
}
