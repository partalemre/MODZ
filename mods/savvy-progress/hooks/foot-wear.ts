// What the hour and the weather do to the crabs of the foot scene: snow lies on their hats, rain drips from them, by
// night the session's crab has a lantern beside it, and one that rests on a fine day wears sunglasses. And what a
// finished plan does to them: they all cheer.
import { AMBER, INK, TIDE, WHITE } from './crab-parts'
import { isSnowy, isWet } from './foot-air'
import type { Air } from './foot-air'
import type { FootProps, FootRect } from './foot-client'
import { LAID, at, bodyOf, withoutWork } from './foot-gait'
import { GRID } from './foot-lay'
import type { Laid } from './foot-lay'
import { flipped, workSide } from './foot-work'
import type { Phase } from './sun'

const BODY = 'bd'

// The highest pixel of the body in each column, as runs along a row: where snow comes to lie. Only what is on top of
// a hat or a shoulder, not what sticks out low at the sides.
const SNOW_LOW = 12
function ledges(rects: readonly FootRect[]): { x: number; y: number; w: number }[] {
  const tops = Array.from({ length: GRID.w }, (_, x) => Math.min(...rects.flatMap(([left, top, w, , c, part]) => (part === BODY && !c.startsWith('rgba') && x >= left && x < left + w ? [top] : []))))
  const runs: { x: number; y: number; w: number }[] = []
  for (const [x, y] of tops.entries()) {
    if (y > SNOW_LOW) continue
    const last = runs.at(-1)
    if (last !== undefined && last.y === y && last.x + last.w === x) last.w += 1
    else runs.push({ x, y, w: 1 })
  }

  return runs
}
const snowOn = (rects: readonly FootRect[]): FootRect[] => ledges(rects).flatMap(({ x, y, w }): FootRect[] => [[x, y, w, 1, WHITE, BODY], ...(w > 3 ? [[x + 1, y + 1, w - 2, 1, WHITE, BODY] satisfies FootRect] : [])])

// Drops that gather on the brim and fall, one on each side and one between, each at its own beat.
const DROP = { h: 2, falls: 4 }
function rainOff(rects: readonly FootRect[]): FootRect[] {
  const runs = ledges(rects)
  const [first, last] = [runs[0], runs.at(-1)]
  if (first === undefined || last === undefined) return []

  return [{ x: first.x - 1, y: first.y, from: 0 }, { x: last.x + last.w, y: last.y, from: 3 }].flatMap(({ x, y, from }) =>
    Array.from({ length: DROP.falls }, (_, k): FootRect => [x, Math.min(y + k * DROP.falls, GRID.feet - DROP.h), 1, DROP.h, TIDE.m, at(String((from + k) % 8))]),
  )
}

// A lantern on the sand and the light about it, which lies under all the rest.
const GLOW = { far: 'rgba(255,190,90,0.13)', near: 'rgba(255,205,110,0.26)' }
const LANTERN: readonly FootRect[] = [
  [27, 16, 6, 1, INK, LAID], [29, 15, 2, 1, INK, LAID], [27, 17, 1, 7, INK, LAID], [32, 17, 1, 7, INK, LAID], [27, 24, 6, 2, INK, LAID],
  [28, 17, 4, 7, AMBER.m, LAID], [29, 19, 2, 4, '#FFF1C2', LAID],
]
// The light in rows, round: [down the grid, half as wide], the nearer part lit more.
const ROUND = { far: [[9, 4], [11, 7], [13, 9], [16, 10], [22, 9], [24, 8]], near: [[14, 4], [16, 6], [22, 5]] } as const
const MIDDLE = 30
const LIGHT: readonly FootRect[] = (['far', 'near'] as const).flatMap(part =>
  ROUND[part].map(([y, half], i): FootRect => [MIDDLE - half, y, half * 2, (ROUND[part][i + 1]?.[0] ?? GRID.feet) - y, GLOW[part], LAID]),
)

// Dark glasses over whatever face it makes, for one that rests in the sun.
const GLASSES: readonly FootRect[] = [[7, 11, 6, 4, INK, BODY], [17, 11, 6, 4, INK, BODY], [13, 12, 4, 1, INK, BODY], [8, 12, 2, 1, TIDE.m, BODY], [18, 12, 2, 1, TIDE.m, BODY]]
const FINE: readonly (Air['weather'] | undefined)[] = [undefined, 'clear', 'cloudy']
const isSunny = (air: Air, phase: Phase): boolean => phase === 'day' && air.season !== 'winter' && FINE.includes(air.weather)

/** The scene's facts with every crab as the weather and the hour leave it. */
export function inWeather(props: FootProps, laid: Laid, phase: Phase): FootProps {
  const { air } = props
  const wet = (rects: FootRect[]): FootRect[] => (isSnowy(air) ? [...rects, ...snowOn(bodyOf(rects))] : isWet(air) ? [...rects, ...rainOff(bodyOf(rects))] : rects)
  const { side, isFree } = workSide(laid, props.cols, 0)
  const far = side > 0 ? -1 : 1
  const isLamp = phase === 'night' && !isWet(air) && isFree(far)
  const turned = (rects: readonly FootRect[]): readonly FootRect[] => (far > 0 ? rects : flipped(rects))
  const isShaded = !props.lead.isMoving && props.lead.sign !== 'ask' && props.lead.sign !== 'bad' && isSunny(air, phase)
  const lead = [...(isLamp ? turned(LIGHT) : []), ...wet(props.lead.rects), ...(isShaded ? GLASSES : []), ...(isLamp ? turned(LANTERN) : [])]

  return { ...props, lead: { ...props.lead, rects: lead }, helpers: props.helpers.map(crab => ({ ...crab, rects: wet(crab.rects) })) }
}

/** Everybody cheers: the whole plan is done (foot-cue.ts). */
export function cheering(props: FootProps): FootProps {
  const own = <T extends FootProps['lead']>(crab: T): T => ({ ...crab, isMoving: true, sign: 'ok', side: 1, rects: withoutWork(crab.rects) })

  return { ...props, lead: own(props.lead), helpers: props.helpers.map(own) }
}
