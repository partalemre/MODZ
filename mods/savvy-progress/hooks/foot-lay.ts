// Where everything of the foot scene stands, in points (hooks/foot-client.tsx draws it, hooks/foot-land.tsx lays the
// ground by it, hooks/foot-arrive.tsx brings the helpers to it): the plan's steps from end to end, the session crab at
// its step, its helpers beside it, every crab inside the scene, and the flag past the last step where no crab hides it.
import { FOOT_CELL, half } from './foot-ink'
import type { FootCrab, FootLine, FootProps } from './foot-client'

/** The ground's shape is sampled this many points apart. */
export const FOOT_SAMPLE = 4
// The path runs flat on the box's edge, its turf a point high; the crabs stand on it. A 2-point crab of the whole
// 26-row grid then tops out at FOOT_CEIL (the owner asked for bigger crabs, 2026-12-07; the room over the box is fixed).
const LIFT = { path: 0, ground: 1 }
/** The steps run between these insets from the scene's ends; the flag stands past the last. `to` leaves room for a
 *  2-point crab on the last step and the flag beside it (item 5 of the second review, 2026-12-07). */
export const INSET = { from: 26, to: 48, flag: 16 }
/** A crab's grid (30 × 28, feet at row 26). */
export const GRID = { w: 30, feet: 26 }
/** A crab's `size` is the points one pixel of its grid takes (species.ts): whole and half points, so it is crisp. */
export const DOT = 1
const CRAB_PT = GRID.w * DOT
// Two crabs stand this much of their two half-widths apart; where the scene is too narrow for every helper on either
// side, they close up a tenth at a time, down to the least, and past it stand where they fit, over each other.
const GAP = { most: 1.1, least: 0.3, by: 0.1 }
// What every crab and the flag keep clear of the scene's ends, in points.
const EDGE_ROOM = 2
/** The flag's width as hooks/foot-life.tsx draws it (its pole and five strips), and the room it keeps from a crab. */
const FLAG = { w: 14, clear: 1 }
// A card opens this far over the tallest crab's hat, room for its notch, so it never covers a crab.
const CARD_OVER = 6
// Where the pointer finds a step's mark, in points: from this far under the path, this tall, this far to each side
// (or half the way to the next mark, if nearer).
export const STEP_SPOT = { down: 6, tall: 12, half: 12 }

/** A place something stands, in points: along the scene, and over the box's edge. */
export type Place = { x: number; lift: number }
/** `half`: how far to each side the pointer finds it; `over`: how far over the box's edge its card opens, clear of
 *  the crabs that may stand there. */
export type Spot = Place & { key: string; lines: FootLine[]; tall: number; half: number; over: number }
export type Layout = { from: number; to: number; steps: number[]; crabs: number[]; flag: number }

export const crabsOf = (props: FootProps): FootCrab[] => [props.lead, ...props.helpers]
const halfOf = (size: number): number => (CRAB_PT * size) / 2

const riseAt = (props: FootProps, x: number): number => props.rise[Math.max(0, Math.min(props.rise.length - 1, Math.round(x / FOOT_SAMPLE)))] ?? 0
export const pathAt = (props: FootProps, x: number): number => LIFT.path + riseAt(props, x)
const groundAt = (props: FootProps, x: number): number => pathAt(props, x) + LIFT.ground

type Seat = { x: number; size: number }
type Room = { lo: number; hi: number; side: number; gap: number }

// Each helper beside the last crab on the side with more room, else on the other; undefined if one fits on neither.
function seated(lead: Seat, sizes: readonly number[], room: Room): number[] | undefined {
  const last: Record<number, Seat> = { [room.side]: lead, [-room.side]: lead }
  const placed: number[] = []
  for (const size of sizes) {
    const fits = [room.side, -room.side]
      .map(side => ({ side, x: (last[side]?.x ?? lead.x) + (side * room.gap * CRAB_PT * ((last[side]?.size ?? lead.size) + size)) / 2 }))
      .find(at => at.x - halfOf(size) >= room.lo && at.x + halfOf(size) <= room.hi)
    if (fits === undefined) return undefined
    last[fits.side] = { x: fits.x, size }
    placed.push(fits.x)
  }

  return placed
}

// The helpers' places: side by side if they fit, closed up if not, and at the least gap held inside the scene.
function helpersBeside(lead: Seat, sizes: readonly number[], room: Omit<Room, 'gap'>): number[] {
  const steps = Math.round((GAP.most - GAP.least) / GAP.by)
  for (let k = 0; k <= steps; k++) {
    const placed = seated(lead, sizes, { ...room, gap: GAP.most - k * GAP.by })
    if (placed !== undefined) return placed
  }
  const loose = seated(lead, sizes, { ...room, lo: -Infinity, hi: Infinity, gap: GAP.least }) ?? []

  return loose.map((x, i) => Math.max(room.lo + halfOf(sizes[i] ?? 1), Math.min(room.hi - halfOf(sizes[i] ?? 1), x)))
}

/** Where things stand, in points along the scene: the steps from end to end, the session crab at its step, the
 *  helpers beside it, and the flag past the last step, clear of any crab standing there. */
export function layout(props: FootProps, cols: number): Layout {
  const wide = cols * FOOT_CELL.w
  const from = INSET.from
  const to = Math.max(from, wide - INSET.to)
  const last = props.steps.length - 1
  const steps = props.steps.map((_, i) => (last <= 0 ? (from + to) / 2 : from + ((to - from) * i) / last))
  const leadSize = props.lead.size
  const want = props.stand < 0 ? (from + to) / 2 : from + (to - from) * props.stand
  const lead = Math.max(EDGE_ROOM + halfOf(leadSize), Math.min(wide - EDGE_ROOM - halfOf(leadSize), want))
  const side = lead > (from + to) / 2 ? -1 : 1
  const helpers = helpersBeside({ x: lead, size: leadSize }, props.helpers.map(crab => crab.size), { lo: EDGE_ROOM, hi: wide - EDGE_ROOM, side })
  const crabs = [lead, ...helpers]
  const rightest = Math.max(...crabs.map((x, i) => x + halfOf(crabsOf(props)[i]?.size ?? 1)).filter(right => right > to))
  const flag = Math.min(wide - EDGE_ROOM - FLAG.w, Math.max(to + INSET.flag, rightest + FLAG.clear))

  return { from, to, steps, crabs, flag }
}

/** Where every crab and step is; `crabs` holds a place for each crab of the scene, whoever draws it. */
export function spots(props: FootProps, cols: number): { crabs: Spot[]; steps: Spot[] } {
  const lay = layout(props, cols)
  const over = GRID.feet * DOT * Math.max(...crabsOf(props).map(crab => crab.size)) + CARD_OVER

  return {
    crabs: crabsOf(props).map((crab, i) => {
      // On a half point: a crab's every pixel is a whole or half point, so its edges then are too, each pixel as wide
      // as the next, however its place falls.
      const x = half(lay.crabs[i] ?? 0)

      return { key: `c:${crab.id}`, x, lift: groundAt(props, x), lines: crab.lines, tall: GRID.feet * DOT * crab.size, half: halfOf(crab.size), over: groundAt(props, x) + over }
    }),
    steps: props.steps.map((step, i) => {
      const x = lay.steps[i] ?? 0

      return { key: `s:${i}`, x, lift: pathAt(props, x) - STEP_SPOT.down, lines: step.lines, tall: STEP_SPOT.tall, half: STEP_SPOT.half, over: groundAt(props, x) + over }
    }),
  }
}

/** The one of these whose middle is nearest the pointer: neighbours' pads overlap, and the crab the pointer is more on wins. */
export const nearest = <T extends { x: number }>(found: readonly T[], x: number): T | undefined =>
  found.reduce<T | undefined>((best, spot) => (best === undefined || Math.abs(x - spot.x) < Math.abs(x - best.x) ? spot : best), undefined)
