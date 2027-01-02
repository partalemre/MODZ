import { alcatraz, liberty, newYork, ROCK_LAMP, sanFrancisco, TORCH } from './backdrop-america'
import { ankara, ATAKULE, CLOCK, izmir } from './backdrop-anatolia'
import { berlin, EIFFEL, london, paris, TV_TOWER } from './backdrop-europe'
import { ferry, istanbul, MAIDEN_LAMP, maidenTower } from './backdrop-istanbul'
import { cape, isLampLit, isles, lampOf, SEA } from './backdrop-land'
import { CHAPEL, desert, fjord, LANDING, mountains, plain, skerry, SKERRY_LAMP, WATCH } from './backdrop-nature'
import { boat } from './backdrop-sea'
import { TOKYO_TOWER, tokyo } from './backdrop-tokyo'
import { n0, rnd, times } from './shore-draw'
import { sheet } from './shore-shapes'
import type { Sheet } from './shore-shapes'
import type { Light } from './shore-town'
import type { Sky, Where } from './sun'

// Which shore stands across the water (backdrop-scene.ts), by the place one is in (where.ts): a city's skyline, or the
// land a place lies in. The same for all: what is far, what stands near in the water, the one lamp whose beam turns while
// Claude is at work, what sails by and what swims there. The panel's little picture (modz' village-shore.ts) draws the
// same ones small.

/** `lamp`: where the beam turns, its height over the water's line. `craft`: what goes by: a city's ferry, a river's low
 *  boat, a sailing boat, or nothing. `sea`: open water has its whale and dolphins, a strait its dolphins alone. */
type View = {
  far: (to: Sheet, light: Light, sky: Sky) => void
  near?: (sky: Sky, isLit: boolean) => string
  lamp: { x: number; up: number }
  craft: 'ferry' | 'orange' | 'barge' | 'sail' | 'none'
  sea: 'open' | 'strait' | 'none'
  isTown?: true
}
type Shore = Exclude<Where, 'coast' | 'tropic'>
const VIEWS: Readonly<Record<Shore, View>> = {
  istanbul: { far: istanbul, near: maidenTower, lamp: MAIDEN_LAMP, craft: 'ferry', sea: 'strait', isTown: true },
  ankara: { far: ankara, lamp: { x: ATAKULE.x, up: 127 }, craft: 'sail', sea: 'none', isTown: true },
  izmir: { far: izmir, lamp: { x: CLOCK.x, up: 94 }, craft: 'ferry', sea: 'strait', isTown: true },
  london: { far: london, lamp: { x: 655, up: 132 }, craft: 'barge', sea: 'none', isTown: true },
  paris: { far: paris, lamp: { x: EIFFEL.x, up: 213 }, craft: 'barge', sea: 'none', isTown: true },
  berlin: { far: berlin, lamp: { x: TV_TOWER.x, up: 147 }, craft: 'barge', sea: 'none', isTown: true },
  newyork: { far: newYork, near: liberty, lamp: TORCH, craft: 'orange', sea: 'strait', isTown: true },
  sanfrancisco: { far: sanFrancisco, near: alcatraz, lamp: ROCK_LAMP, craft: 'ferry', sea: 'strait', isTown: true },
  tokyo: { far: tokyo, lamp: { x: TOKYO_TOWER.x, up: 127 }, craft: 'barge', sea: 'none', isTown: true },
  mountain: { far: mountains, lamp: CHAPEL, craft: 'sail', sea: 'none' },
  plain: { far: plain, lamp: LANDING, craft: 'sail', sea: 'none' },
  desert: { far: desert, lamp: WATCH, craft: 'none', sea: 'none' },
  north: { far: fjord, near: skerry, lamp: SKERRY_LAMP, craft: 'sail', sea: 'open' },
}
const viewOf = (sky: Pick<Sky, 'where'>): View | undefined => (sky.where === undefined || sky.where === 'coast' || sky.where === 'tropic' ? undefined : VIEWS[sky.where])

/** What swims by in the water there. */
export const seaOf = (sky: Pick<Sky, 'where'>): View['sea'] => viewOf(sky)?.sea ?? 'open'

/** What stands still across the water. `isSmall`: seen in the panel's little picture, where a window is finer than a
 *  pixel and is left out. */
export function acrossStill(sky: Sky, isSmall = false): string {
  const view = viewOf(sky)
  if (view === undefined) return isles()
  const to = sheet()
  const isLit = isLampLit(sky)
  view.far(to, { isLit, isSmall }, sky)

  return `<g transform="translate(0,${-SEA})">${to.svg()}</g>`
}
/** What stands near in the water, with what moves on it: the cape, or the place's own island and its lamp. */
export function nearOf(sky: Sky, isWorking: boolean): { still: string; live: string } {
  const view = viewOf(sky)
  if (view === undefined) return cape(sky, isWorking)
  const isLit = isLampLit(sky)
  const { x, up } = view.lamp

  return { still: view.near?.(sky, isLit) ?? '', live: isLit || isWorking ? lampOf({ x, up: SEA + up }, isLit) : '' }
}
/** What sails by, near: placed on its way by `seconds`. */
export function craftOf(sky: Sky, seconds: number): string {
  const craft = viewOf(sky)?.craft ?? 'sail'
  if (craft === 'none') return ''

  return craft === 'sail' ? boat(0, sky, { seconds, isLit: isLampLit(sky) }) : ferry(sky, seconds, craft)
}
/** The little sail far out, where there is water for one. */
export const farSail = (sky: Sky, seconds: number): string => (viewOf(sky)?.craft === 'none' ? '' : boat(1, sky, { seconds, isLit: isLampLit(sky) }))

/** The town's lamps on the water, in two lots that glimmer by turns; none by day, and none where no town is. */
export const shimmer = (sky: Sky): string =>
  !isLampLit(sky) || viewOf(sky)?.isTown !== true ? '' : [0, 1].map(lot => `<path class="b-road s-lamp" fill="none" stroke-width="1.6" stroke-linecap="round" opacity=".5"${lot === 0 ? '' : ' style="animation-delay:-1s"'} d="${times(46, i => (i % 2 === lot ? `M${n0(90 + rnd(i, 71) * 1260)} ${n0(-SEA + 4 + rnd(i, 72) * 15)}h${n0(4 + rnd(i, 73) * 8)}` : '')).join('')}"/>`).join('')
