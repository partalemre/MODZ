// The plan goes on a step, or a helper comes and the others make room: a crab walks to its new place instead of being
// there at once. The hook sees the places change and tells each crab where it comes from (hooks/foot-hook.tsx); its
// Client goes the way by its own clock, and where none runs the hook draws the crab along it.
import { cellWidth } from './foot-grain'
import { crabGround, crabsOf } from './foot-lay'
import type { FootProps } from './foot-client'
import type { Laid } from './foot-lay'

/** One walk: `dx` from the crab's place to where it set out, in points, `ms` how long it takes, `age` how long it has
 *  been on its way at this drawing. */
export type Walk = { id: string; dx: number; ms: number; age: number }

// A step along the plan takes a second or two, whatever its length.
const PACE = { start: 500, perPoint: 6, most: 2600 }
const LEAST = 3
const ease = (t: number): number => t * t * (3 - 2 * t)

/** How far from its place a crab is, in points: 0 once there. */
export const walkedTo = (walk: Walk | undefined, age = walk?.age ?? 0): number => (walk === undefined || age >= walk.ms ? 0 : walk.dx * (1 - ease(Math.max(0, age) / walk.ms)))

type Kept = { x: number; at: number; walk?: Omit<Walk, 'age'> }
/** The crabs' places as last drawn, for a scene this wide. */
export type Places = { wide: number; crabs: Map<string, Kept> }
export const noPlaces = (): Places => ({ wide: 0, crabs: new Map() })

/** The scene's facts with every crab that is on its way told so; remembers the places for the next drawing. A scene
 *  of another width is laid out anew, and a crab still coming in (foot-arrive.tsx) has no place to leave yet. */
export function onTheWay(props: FootProps, laid: Laid, places: Places, now: number): FootProps {
  const wide = props.cols * cellWidth()
  if (places.wide !== wide) places.crabs.clear()
  places.wide = wide
  const ground = crabGround(laid, props.cols)
  const walks = crabsOf(props).map((crab, i): Walk | undefined => {
    const x = ground[i]?.x ?? 0
    const last = places.crabs.get(crab.id)
    const isOn = last?.walk !== undefined && now - last.at < last.walk.ms
    if (last === undefined || crab.landsIn > 0) places.crabs.set(crab.id, { x, at: now })
    else if (Math.abs(last.x - x) >= LEAST) {
      const dx = last.x + (last.walk === undefined ? 0 : walkedTo({ ...last.walk, age: now - last.at })) - x
      const ms = Math.min(PACE.most, PACE.start + Math.abs(dx) * PACE.perPoint)
      places.crabs.set(crab.id, { x, at: now, walk: { id: `${crab.id}-${now}`, dx, ms } })
    } else if (isOn) return { ...last.walk!, age: now - last.at }
    else if (last.walk !== undefined) places.crabs.set(crab.id, { x, at: now })
    const set = places.crabs.get(crab.id)

    return set?.walk === undefined ? undefined : { ...set.walk, age: now - set.at }
  })
  const here = new Set(crabsOf(props).map(crab => crab.id))
  for (const id of places.crabs.keys()) if (!here.has(id)) places.crabs.delete(id)
  const own = <T extends FootProps['lead']>(crab: T, seat: number): T => (walks[seat] === undefined ? crab : { ...crab, walk: walks[seat] })

  return { ...props, lead: own(props.lead, 0), helpers: props.helpers.map((crab, i) => own(crab, i + 1)) }
}
