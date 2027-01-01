// How a crab of the foot scene moves (hooks/foot-client.tsx steps it on a Mac, hooks/foot-still.tsx on Windows): a round
// of eight beats, in whole pixels of its grid, so that each beat is a good picture by itself. A Mac goes through it in
// two seconds and a half; on Windows, where the hook draws every beat, it takes twice as long.
import type { FootCrab, FootRect } from './foot-client'
import type { Sign } from './foot-sign'

/** The beats of a round, each by its figure. */
export const BEATS = '01234567'
const ROUND = BEATS.length

// A box that is there at some of the beats only carries them in its group's name; `isWorn`: it moves as the body does.
const TIMED = '@'
const WORN = '^'
export const at = (beats: string, isWorn = false): string => `${TIMED}${beats}${isWorn ? WORN : ''}`
/** What lies beside the crab at rest too, and is left behind when it walks. */
export const LAID = `${TIMED}${BEATS}=`
const isTimed = (group: string): boolean => group.startsWith(TIMED)
/** A crab's own boxes, without its work and its eyelids: one that comes in or is on its way. */
export const bodyOf = (rects: readonly FootRect[]): FootRect[] => rects.filter(rect => !isTimed(rect[5]))
/** A crab's boxes without the work beside it, for one that does something else for a while. */
export const withoutWork = (rects: readonly FootRect[]): FootRect[] => rects.filter(([, , , , , group]) => !isTimed(group) || group.endsWith(WORN) || group === LAID)

// How far up each part is at the beats, in turn and over again: the legs lift, the body bobs down, what it carries
// behind sways against it, and what it holds (any other part) has a motion of its own. Nothing rises over where it
// stands at rest: a 2-point crab's top row already touches FOOT_CEIL (foot-lay.ts). `aside`: how far all but the legs
// leans toward its work.
type Gait = { by: Record<string, readonly number[]>; held: readonly number[]; aside?: readonly number[] }
// Work done with the claws walks on the spot.
const WALK: Gait = { by: { la: [1, 0], lb: [0, 1], bd: [0, -1], bk: [-1, 0] }, held: [-1, 0] }
const STAND = { la: [0], lb: [0], bd: [0], bk: [-1, 0] } satisfies Gait['by']
const GAITS: Partial<Record<Sign, Gait>> = {
  // Two blows, then a look at what stands.
  edit: { by: WALK.by, held: [0, -3, 0, -3, 0, -3, 0, 0], aside: [0, 1, 0, 1, 0, 1, 0, 0] },
  // Shifts from leg to leg before its screen, and hops when the last line is in.
  run: { by: { ...WALK.by, la: [1, 0, 1, 0, 1, 0, 1, 1], lb: [0, 1, 0, 1, 0, 1, 1, 1], bd: [0, -1, 0, -1, 0, -2, 0, -1] }, held: [-1, 0], aside: [0, 0, 1, 1, 1, 0, 0, 0] },
  // Nods down the page, line by line.
  read: { by: { ...STAND, bd: [0, 0, -1, -1, 0, 0, -1, -1], bk: [0, 0, -1, -1, 0, 0, -1, -1] }, held: [0, 0, -1, -1], aside: [0, 1, 0, 1, 1, 0, 0, 1] },
  // Digs with its whole body, then holds still over what it found.
  search: { by: { la: [0, 1, 0, 1, 0, 1, 0, 0], lb: [1, 0, 1, 0, 1, 0, 0, 0], bd: [0, -2, 0, -2, 0, -2, 0, 0], bk: [0, -1, 0, -1, 0, -1, 0, 0] }, held: [-1, 0], aside: [-1, 1, -1, 1, -1, 1, 1, 1] },
  // Leans over its flask, and draws back as it turns.
  test: { by: { ...STAND, bd: [0, -1, -1, 0, 0, 0, -1, 0] }, held: [0, -1, -2, -1], aside: [0, 1, 1, 1, -1, -1, 0, 0] },
  save: { by: WALK.by, held: [0, 0, 0, -2, -2, -2, 0, 0], aside: [0, 0, 1, 1, 1, 1, 0, 0] },
  web: { by: { ...STAND, bd: [0, 0, 0, -1] }, held: [-1, -1, 0, 0], aside: [0, 0, 1, 1] },
  message: { by: { ...STAND, bd: [0, -1, 0, -2, 0, 0, 0, 0] }, held: [0, -1, -2, -3, 0, 0, 0, 0], aside: [0, 0, 0, -1, 1, 1, 0, 0] },
  agent: { by: { ...STAND, bd: [0, -1] }, held: [0, -2] },
  // Taps a foot.
  wait: { by: { ...STAND, la: [0, 1, 0, 1, 0, 0, 0, 0], bk: [0] }, held: [0] },
  other: { by: { ...STAND, bd: [0, 0, -1, -1] }, held: [0, 0, -1, -1] },
  // The plan is done (foot-hook.tsx): down and up again with both claws going, from side to side.
  ok: { by: { la: [0, 1, 0, 0], lb: [0, 0, 0, 1], bd: [-2, 0], bk: [0, -3] }, held: [-3, 0], aside: [0, 1, 0, -1] },
}
const LEGS = ['la', 'lb']

const turn = (way: readonly number[] | undefined, beat: number): number => way?.[beat % way.length] ?? 0

/** One crab's boxes on its grid at one beat; at rest every beat is the same. `isWalking`: on its way along the sand. */
export function crabFrame(crab: FootCrab, beat: number, isWalking = false): FootRect[] {
  if (!crab.isMoving && !isWalking) return crab.rects.filter(rect => !isTimed(rect[5]) || rect[5] === LAID)
  const now = ((beat % ROUND) + ROUND) % ROUND
  const gait = isWalking || crab.sign === undefined ? WALK : (GAITS[crab.sign] ?? WALK)
  const lean = isWalking ? 0 : turn(gait.aside, now) * (crab.side ?? 1)
  const rects = isWalking ? bodyOf(crab.rects) : crab.rects

  return rects.flatMap(([x, y, wide, tall, c, group]): FootRect[] => {
    if (isTimed(group) && !group.includes(String(now))) return []
    if (isTimed(group) && !group.endsWith(WORN)) return [[x, y, wide, tall, c, group]]
    const part = isTimed(group) ? 'bd' : group

    return [[x + (LEGS.includes(part) ? 0 : lean), y - Math.min(y, turn(gait.by[part] ?? gait.held, now)), wide, tall, c, group]]
  })
}

/** Whether a beat shows another picture than the one before it. */
export const isStep = (crab: FootCrab, beat: number): boolean => JSON.stringify(crabFrame(crab, beat)) !== JSON.stringify(crabFrame(crab, beat - 1))
