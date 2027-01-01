// Where everything of the foot scene stands, in points (hooks/foot-client.tsx draws it, hooks/foot-land.tsx lays the
// ground by it, hooks/foot-arrive.tsx brings the helpers to it): the plan's steps from end to end, the session crab at
// its step, its helpers beside it, every crab inside the scene, and the flag past the last step where no crab hides it.
import { cellWidth, dotOf, snap } from './foot-grain'
import type { FootCrab, FootLine, FootProps } from './foot-client'

/** Rows the scene's region takes above the message box: at rest the land and the crabs alone, so the conversation
 *  over them keeps the pointer; tall only while a card is open or a helper falls in. */
export const FOOT_ROWS = { rest: 4, tall: 14 }
/** So many helpers fill the scene: what else stands in it is drawn with fewer boxes (a drawing may hold 100000 characters). */
export const CROWD = 4
// A plan of more steps than this sets its steps as plain studs on the road, so the badges do not crowd it; fewer with
// a crowd of helpers on it.
export const BADGES_MAX = 12
const BADGES_CROWD = 7
export const isStudded = ({ steps, helpers }: Pick<Laid, 'steps' | 'helpers'>): boolean => steps.length > (helpers.length >= CROWD ? BADGES_CROWD : BADGES_MAX)
/** A stud, in points, without its rim of one. */
export const STUD = { w: 5, h: 6 }
/** What stands at rest stays under this, in points over the message box: at the conversation's foot the app's last line
 *  ends 54.6 pt up while Claude works (measured in the app, 2026-12-07), and the thought's pill once stood across it. */
export const FOOT_CEIL = 53
// The ground is flat; its turf is a point high and the crabs stand on it. A 2-point crab of the whole 26-row grid then
// tops out at FOOT_CEIL (the owner asked for bigger crabs, 2026-12-07; the room over the box is fixed).
export const GROUND = 1
/** A crab's grid (30 × 28, feet at row 26). */
export const GRID = { w: 30, feet: 26 }
/** The points one pixel of a crab's grid takes on this screen: its `size` (species.ts), as near as whole pixels of the
 *  screen come. Every place here goes by it, so a crab keeps clear of its neighbours at any screen scale. */
export const dotFor = (crab: { size: number }): number => dotOf(crab.size)
// Two crabs stand this much of their two half-widths apart; where the scene is too narrow for every helper on either
// side, they close up a tenth at a time, down to the least, and past it stand where they fit, over each other.
const GAP = { most: 1.1, least: 0.3, by: 0.1 }
// A few helpers stand farther apart, so the work of each (foot-work.ts) is seen between them.
const GAP_FEW = 1.4
/** A crab's work reaches so many pixels of its grid past its own edge. */
export const WORK_REACH = 4
// What every crab and the flag keep clear of the scene's ends, in points.
const EDGE_ROOM = 2
// The plan's road starts this far from the scene's left end.
const ROAD_FROM = 26
/** The flag at the road's end carries the plan's count ("4/7") in type: a cell for each character and one of air, and
 *  its pole; `clear`: the room it keeps from a crab. */
export const FLAG = { pole: 2, tall: 36, air: 1, clear: 2 }
export const flagWide = (count: string | undefined): number => (count === undefined ? 0 : FLAG.pole + (count.length + FLAG.air) * cellWidth())
// A card opens this far over the tallest crab's hat, room for its notch, so it never covers a crab.
const CARD_OVER = 6
// Where the pointer finds a step's mark, in points: from this far under the road, this tall, this far to each side
// (or half the way to the next mark, if nearer).
export const STEP_SPOT = { down: 0, tall: 16, half: 12 }

/** A place something stands, in points: along the scene, and over the box's edge. */
export type Place = { x: number; lift: number }
/** `half`: how far to each side the pointer finds it; `over`: how far over the box's edge its card opens, clear of
 *  the crabs that may stand there. */
export type Spot = Place & { key: string; lines: FootLine[]; tall: number; half: number; over: number }
export type Layout = { from: number; to: number; steps: number[]; lead: number; crabs: number[]; flag: number }
/** What the places go by, and nothing else: each still Client of the scene is told only this and lays the scene out
 *  for itself, by the screen it is drawn on, so it is told nothing new while a helper only thinks or steps. */
export type Laid = { stand: number; count?: string | undefined; steps: readonly unknown[]; lead: { size: number }; helpers: readonly { size: number }[] }
/** The same as plain data a Client is told. */
export type LaidFacts = { stand: number; count?: string; steps: ('done' | 'now' | 'next')[]; lead: { size: number }; helpers: { size: number }[] }

export const crabsOf = (props: FootProps): FootCrab[] => [props.lead, ...props.helpers]
const sizesOf = (props: Laid): { size: number }[] => [props.lead, ...props.helpers]
const halfOf = (dot: number): number => (GRID.w * dot) / 2

type Seat = { x: number; dot: number }
type Room = { lo: number; hi: number; side: number; gap: number }

// Each helper beside the last crab on the side with more room, else on the other; undefined if one fits on neither.
function seated(lead: Seat, dots: readonly number[], room: Room): number[] | undefined {
  const last: Record<number, Seat> = { [room.side]: lead, [-room.side]: lead }
  const placed: number[] = []
  for (const dot of dots) {
    const fits = [room.side, -room.side]
      .map(side => ({ side, x: (last[side]?.x ?? lead.x) + (side * room.gap * GRID.w * ((last[side]?.dot ?? lead.dot) + dot)) / 2 }))
      .find(at => at.x - halfOf(dot) >= room.lo && at.x + halfOf(dot) <= room.hi)
    if (fits === undefined) return undefined
    last[fits.side] = { x: fits.x, dot }
    placed.push(fits.x)
  }

  return placed
}

// The helpers' places: side by side if they fit, closed up if not, and at the least gap held inside the scene.
function helpersBeside(lead: Seat, dots: readonly number[], room: Omit<Room, 'gap'>): number[] {
  const most = dots.length < CROWD ? GAP_FEW : GAP.most
  const steps = Math.round((most - GAP.least) / GAP.by)
  for (let k = 0; k <= steps; k++) {
    const placed = seated(lead, dots, { ...room, gap: most - k * GAP.by })
    if (placed !== undefined) return placed
  }
  const loose = seated(lead, dots, { ...room, lo: -Infinity, hi: Infinity, gap: GAP.least }) ?? []

  return loose.map((x, i) => Math.max(room.lo + halfOf(dots[i] ?? 1), Math.min(room.hi - halfOf(dots[i] ?? 1), x)))
}

/** Where things stand, in points along the scene: the steps from end to end, the session crab at its step, the
 *  helpers beside it, and the flag past the last step, clear of any crab standing there. */
export function layout(props: Laid, cols: number): Layout {
  const wide = cols * cellWidth()
  const leadDot = dotFor(props.lead)
  const cloth = flagWide(props.count)
  const from = ROAD_FROM
  // Room past the last step for the session crab standing on it and the flag beside it.
  const to = Math.max(from, wide - EDGE_ROOM - cloth - FLAG.clear - halfOf(leadDot))
  const last = props.steps.length - 1
  const steps = props.steps.map((_, i) => (last <= 0 ? (from + to) / 2 : from + ((to - from) * i) / last))
  const want = props.stand < 0 ? (from + to) / 2 : from + (to - from) * props.stand
  const lead = Math.max(EDGE_ROOM + halfOf(leadDot), Math.min(wide - EDGE_ROOM - halfOf(leadDot), want))
  const side = lead > (from + to) / 2 ? -1 : 1
  const helpers = helpersBeside({ x: lead, dot: leadDot }, props.helpers.map(dotFor), { lo: EDGE_ROOM, hi: wide - EDGE_ROOM, side })
  const crabs = [lead, ...helpers]
  const rightest = Math.max(to + STEP_SPOT.half, ...crabs.map((x, i) => x + halfOf(dotFor(sizesOf(props)[i] ?? props.lead))))
  const flag = Math.min(wide - EDGE_ROOM - cloth, rightest + FLAG.clear)

  return { from, to, steps, lead, crabs, flag }
}

/** Each crab's ground, the session's first: its middle, on a pixel of the screen (a crab's every pixel is a whole
 *  number of them, so then its edges all fall on one), how far it reaches to each side, and how tall it stands. */
export function crabGround(props: Laid, cols: number): (Place & { half: number; tall: number })[] {
  const lay = layout(props, cols)

  return sizesOf(props).map((crab, i) => ({ x: snap(lay.crabs[i] ?? 0), lift: GROUND, half: halfOf(dotFor(crab)), tall: GRID.feet * dotFor(crab) }))
}

/** Where each crab stands, the session's first, for the helpers on their way in (hooks/foot-arrive.tsx): its place in
 *  points and `edge`, the way to the scene's nearer end, negative to the left. */
export function crabPlaces(props: Laid, cols: number): (Place & { edge: number })[] {
  const wide = cols * cellWidth()

  return crabGround(props, cols).map(at => ({ x: at.x, lift: at.lift, edge: at.x < wide / 2 ? at.half - at.x : wide - at.x - at.half }))
}

/** Where every crab and step is; `crabs` holds a place for each crab of the scene, whoever draws it. */
export function spots(props: FootProps, cols: number): { crabs: Spot[]; steps: Spot[] } {
  const ground = crabGround(props, cols)
  const over = GROUND + Math.max(...ground.map(at => at.tall)) + CARD_OVER

  return {
    crabs: crabsOf(props).flatMap((crab, i) => {
      const at = ground[i]

      return at === undefined ? [] : [{ key: `c:${crab.id}`, lines: crab.lines, over, ...at }]
    }),
    steps: layout(props, cols).steps.map((x, i) => ({ key: `s:${i}`, x, lift: STEP_SPOT.down, lines: props.steps[i]?.lines ?? [], tall: STEP_SPOT.tall, half: STEP_SPOT.half, over })),
  }
}

/** The one of these whose middle is nearest the pointer: neighbours' pads overlap, and the crab the pointer is more on wins. */
export const nearest = <T extends { x: number }>(found: readonly T[], x: number): T | undefined =>
  found.reduce<T | undefined>((best, spot) => (best === undefined || Math.abs(x - spot.x) < Math.abs(x - best.x) ? spot : best), undefined)
