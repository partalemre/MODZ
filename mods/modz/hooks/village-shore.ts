// The shore the village stands on: the same place as behind the chat, seen small. The city or the land across the water,
// the boat, the tree or the palms and what lies on the ground are the backdrop's own drawings (savvy-progress'
// backdrop-places.ts, backdrop-land.ts, backdrop-park.ts, shore-things.ts) in the inks of the ground its crabs walk on (foot-ground.ts), so a change of the shore changes this
// picture too. What is drawn here is only what has to be laid out anew for a band this low: the sky's light and its
// clouds, the water and the edge of the lawn or the sand. Nothing moves: a resting village is a still
// picture (rule D). The same width, sky and facts give the very same drawing.
import { palms, SEA } from '../../savvy-progress/hooks/backdrop-land'
import { litPart } from '../../savvy-progress/hooks/backdrop-light'
import { loneTree } from '../../savvy-progress/hooks/backdrop-park'
import { acrossStill, craftOf, nearOf } from '../../savvy-progress/hooks/backdrop-places'
import { groundSeen } from '../../savvy-progress/hooks/foot-ground'
import { downward, inkCss, n1, outward, rnd, times } from '../../savvy-progress/hooks/shore-draw'
import { LETTERS, LOW, lying } from '../../savvy-progress/hooks/shore-things'
import type { Low } from '../../savvy-progress/hooks/shore-things'
import { groundIn, skyLookOf } from '../../savvy-progress/hooks/sky-look'
import { isDullOf } from '../../savvy-progress/hooks/sky-palette'
import { groundOf, isBeach, isWhite } from '../../savvy-progress/hooks/sun'
import type { Sky, Where } from '../../savvy-progress/hooks/sun'
import type { Weather } from '../../savvy-progress/hooks/weather'

/** `isWorking`: a chat is at work, and the lighthouse's lamp is lit at any hour, as behind the chat;
 *  `isPath`: something is drawn along the near sand, so nothing lies there. */
export type ShoreSpec = { width: number; height: number; sky: Sky; ground: unknown; isWorking: boolean; isPath?: boolean }
/** The shore in the layers the crabs stand between. */
export type Shore = { back: string; front: string }

/** Where the crabs' feet are, px from the top: on the dry sand, flat, so no crab stands higher than its neighbour. */
export const FOOT_Y = 62
const HORIZON = 36
const SAND = 51
const STEP = 12
const sandY = (x: number): number => SAND + 1.5 * Math.sin(x / 47 + 0.6) + 0.8 * Math.sin(x / 19)

// The backdrop's land at `scale`, its horizon on ours and its `from` at our `x`.
const small = (inner: string, { scale, x, from }: { scale: number; x: number; from: number }): string =>
  `<g transform="translate(${n1(x - from * scale)},${n1(HORIZON + SEA * scale)}) scale(${scale})">${inner}</g>`

// --- The sky. ---

const ARC = { side: 40, low: HORIZON - 3, high: 12 }
const R = { night: 6, day: 6.5, dawn: 9, dusk: 10 }
const FULL = 4
// How much of the light comes through each dull sky, as behind the chat; none where it rains, snows or storms.
const THROUGH: Partial<Record<Weather, number>> = { fog: 0.5, overcast: 0.3 }

// Low over the sea it keeps to the open water left of the cape, which would hide it, as behind the chat.
const LOW_WAY = { from: 0.1, to: 0.3 }
const isLow = (sky: Sky): boolean => sky.phase === 'dawn' || sky.phase === 'dusk'
const lightX = (sky: Sky, width: number): number => (isLow(sky) ? width * (LOW_WAY.from + sky.at * (LOW_WAY.to - LOW_WAY.from)) : ARC.side + sky.at * (width - 2 * ARC.side))
function light(sky: Sky, width: number): string {
  const share = isDullOf(sky.weather) ? ((sky.weather === undefined ? undefined : THROUGH[sky.weather]) ?? 0) : 1
  if (share === 0) return ''
  const r = R[sky.phase]
  const y = isLow(sky) ? ARC.low - 3 : ARC.low - (ARC.low - ARC.high) * Math.sin(Math.PI * sky.at)
  const disc = sky.phase === 'night' ? `<circle class="f-sun" r="${r}" opacity=".16"/><path class="f-sun" d="${litPart(sky.moon ?? FULL, r)}"/>` : `<circle class="f-sun" r="${r}"/>`

  return `${outward('vs-sun', [[0, 'halo', 0.75], [0.4, 'halo', 0.3], [1, 'halo', 0]])}<g opacity="${share}" transform="translate(${n1(lightX(sky, width))},${n1(y)})"><circle r="${r * 4}" fill="url(#vs-sun)"/>${disc}</g>`
}

const STAR_EVERY = 13
const stars = (width: number): string =>
  `<path fill="none" stroke="#fff" stroke-linecap="round" stroke-width="1.2" opacity=".7" d="${times(Math.round(width / STAR_EVERY), i => `M${n1(rnd(i, 3) * width)} ${n1(2 + rnd(i, 4) * (HORIZON - 8))}h0`).join('')}"/>`

// A heap of discs on a flat foot in the backdrop's three tones, the light from the upper left.
const HEAP = [[-0.36, 0.13], [-0.16, 0.21], [0.07, 0.25], [0.27, 0.17], [0.41, 0.1]] as const
function cloud(x: number, y: number, wide: number): string {
  const tone = (ink: string, grow: number, dx: number, up: number): string => {
    const d = HEAP.map(([at, share]) => {
      const r = share * wide * grow

      return `M${n1(at * wide + dx - r)} ${n1(-up)}a${n1(r)} ${n1(r)} 0 0 1 ${n1(2 * r)} 0z`
    }).join('')

    return `<path class="f-${ink}" d="${d}"/>`
  }

  return `<g transform="translate(${n1(x)},${n1(y)})">${tone('belly', 1, 0, 0)}${tone('cloud', 0.9, -wide * 0.015, wide * 0.02)}${tone('lit', 0.66, -wide * 0.04, wide * 0.06)}</g>`
}
// Where clouds hang, as [px apart, px down, px wide]: few on a fair day, more when cloudy, a ceiling when it is dull.
const CLOUDS = { fair: { every: 170, top: 14, deep: 8, wide: 34 }, cloudy: { every: 92, top: 13, deep: 12, wide: 46 }, dull: { every: 46, top: 12, deep: 12, wide: 74 } } as const
function clouds(sky: Sky, width: number): string {
  if (sky.weather === 'clear' || sky.weather === 'fog') return ''
  const { every, top, deep, wide } = CLOUDS[isDullOf(sky.weather) ? 'dull' : sky.weather === 'cloudy' ? 'cloudy' : 'fair']

  return times(Math.ceil(width / every) + 1, i => cloud((i + 0.2 + rnd(i, 41) * 0.5) * every, top + rnd(i, 42) * deep, wide * (0.75 + rnd(i, 43) * 0.5))).join('')
}

// --- The land and the water. ---

const ISLES = { scale: 0.22, x: 8, from: 160 }
// The cape stands in the middle of the band, clear of the palms at its right end and of most crabs' first steps.
const CAPE = { scale: 0.25, from: 1130, at: 0.36 }
const BOAT = { scale: 0.34, at: 0.2, down: 2 }
// The tallest palms of the backdrop's beach lean in from the band's right end; the rest of its palms are cut away.
const PALMS = { scale: 0.34, from: 1470, room: 58 }

// Every other place by what makes it known: the backdrop's piece from `from` on, as small as its tallest needs to stand
// under the sky's edge, and where what sails by is met.
type Glimpse = { scale: number; from: number; craft: number }
const GLIMPSE: Readonly<Record<Exclude<Where, 'coast' | 'tropic'>, Glimpse>> = {
  istanbul: { scale: 0.24, from: 330, craft: 96 },
  ankara: { scale: 0.22, from: 330, craft: 120 },
  izmir: { scale: 0.24, from: 330, craft: 96 },
  london: { scale: 0.19, from: 330, craft: 120 },
  paris: { scale: 0.155, from: 60, craft: 130 },
  berlin: { scale: 0.21, from: 330, craft: 120 },
  newyork: { scale: 0.17, from: 100, craft: 110 },
  sanfrancisco: { scale: 0.19, from: 60, craft: 110 },
  tokyo: { scale: 0.2, from: 330, craft: 120 },
  mountain: { scale: 0.16, from: 200, craft: 120 },
  plain: { scale: 0.19, from: 330, craft: 96 },
  desert: { scale: 0.22, from: 330, craft: 96 },
  north: { scale: 0.17, from: 200, craft: 120 },
}
// The park's tree stands at the band's right end, where the palms do on a beach.
const TREE = { scale: 0.23, in: 27 }

const WAVE_EVERY = 15
function water(sky: Sky, width: number): string {
  const waves = times(Math.round(width / WAVE_EVERY), i => {
    const down = rnd(i, 8)
    const long = 4 + down * 9

    return `M${n1(rnd(i, 7) * (width - long))} ${n1(HORIZON + 2.5 + down * 10)}q${n1(long / 2)} ${n1(-0.7 - down)} ${n1(long)} 0`
  }).join('')
  const at = lightX(sky, width)
  const road = isDullOf(sky.weather) ? '' : `<path class="s-road" fill="none" stroke-width="1.1" stroke-linecap="round" d="${times(7, i => `M${n1(at - 3 - i * 0.9 + (rnd(i, 12) - 0.5) * 5)} ${n1(HORIZON + 1.5 + i * 2)}h${n1(6 + i * 1.8 * rnd(i, 11))}`).join('')}"/>`

  return `${downward('vs-sea', [[0, 'sea0'], [0.45, 'sea1'], [1, 'sea2']])}<rect y="${HORIZON}" width="${width}" height="${SAND - HORIZON + 4}" fill="url(#vs-sea)"/><path class="s-wave" fill="none" stroke-width=".9" stroke-linecap="round" opacity=".75" d="${waves}"/>${road}`
}

// What stands across the water, and what sails on it: a city or the land there, or the cape with its lighthouse.
function across(sky: Sky, width: number, isWorking: boolean): string {
  const { still, live } = nearOf(sky, isWorking)
  const craft = craftOf(sky, 0)
  if (sky.where !== undefined && sky.where !== 'coast' && sky.where !== 'tropic') {
    const { scale, from, craft: x } = GLIMPSE[sky.where]

    return `${small(acrossStill(sky, true) + still + live, { scale, x: 0, from })}${craft === '' ? '' : small(craft, { scale, x, from: 0 })}`
  }

  return `${small(still + live, { ...CAPE, x: width * CAPE.at })}<g transform="translate(${n1(width * BOAT.at)},${n1(HORIZON + BOAT.down + SEA * BOAT.scale)}) scale(${BOAT.scale})">${craft}</g>`
}
const isOpenSea = (sky: Sky): boolean => sky.where === undefined || sky.where === 'coast' || sky.where === 'tropic'

const edge = (width: number, up: number): string => times(Math.ceil(width / STEP) + 1, i => `${i === 0 ? 'M' : 'L'}${i * STEP} ${n1(sandY(i * STEP) - up)}`).join('')
const beach = (width: number, height: number): string => {
  const under = (up: number): string => `${edge(width, up)}V${height}H0z`

  return `<path class="f-shallow" d="${under(3.4)}"/><path class="s-foam" fill="none" stroke-width="1.3" stroke-linecap="round" d="${edge(width, 3.2)}"/><path class="f-sand2" d="${under(1)}"/>${downward('vs-sand', [[0, 'sand1'], [0.5, 'sand0'], [1, 'sand0']])}<path fill="url(#vs-sand)" d="${under(0)}"/>`
}

// The park's lawn, and before it the walk along the quay; no walk where no town is.
const park = (sky: Sky, width: number, height: number): string => {
  const under = (up: number): string => `${edge(width, up)}V${height}H0z`

  return `${groundOf(sky) === 'park' ? `<path class="f-stone1" d="${under(4.6)}"/><path class="f-${isWhite(sky) ? 'sand1' : 'pave'}" d="${under(2.8)}"/>` : `<path class="f-shallow" d="${under(3.4)}"/><path class="f-sand2" d="${under(1)}"/>`}${downward('vs-sand', [[0, 'sand1'], [0.5, 'sand0'], [1, 'sand0']])}<path fill="url(#vs-sand)" d="${under(0)}"/>`
}
// What stands at the band's right end.
const standing = (sky: Sky, width: number, height: number): string =>
  isBeach(sky)
    ? `<svg x="${width - PALMS.room}" width="${PALMS.room}" height="${height}"><g transform="translate(${n1(PALMS.room - PALMS.from * PALMS.scale)},59) scale(${PALMS.scale})">${palms(() => 0)}</g></svg>`
    : `<g transform="translate(${width - TREE.in},57) scale(${TREE.scale})">${loneTree(sky)}</g>`

// What lies on the sand, behind the crabs' feet and before them.
const LIES: readonly Low[] = ['tuft', 'shell', 'pebbles', 'star', 'sprig', 'drift', 'flower', 'conch', 'rock']
const APART = { first: 16, least: 30, more: 26 }
const DOT = 1
type Place = { thing: Low; x: number; foot: number }
function places(sky: Sky, width: number): { behind: Place[]; before: Place[] } {
  const layers = { behind: [] as Place[], before: [] as Place[] }
  for (let x = APART.first, i = 0; x < width - 12; i += 1, x += APART.least + rnd(i, 21) * APART.more) {
    const thing = lying(LIES[(i * 4 + Math.floor(rnd(i, 23) * 2)) % LIES.length] ?? 'sprig', sky)
    if (thing === undefined) continue
    const isBefore = i % 2 === 1
    layers[isBefore ? 'before' : 'behind'].push({ thing, x: Math.round(x), foot: isBefore ? 69 + Math.round(rnd(i, 22)) : 59 + Math.round(rnd(i, 22)) })
  }

  return layers
}
function pixels(list: readonly Place[]): string {
  const runs = new Map<string, string>()
  for (const { thing, x, foot } of list) {
    const rows: readonly string[] = LOW[thing]
    rows.forEach((row, y) => {
      for (const found of row.matchAll(/([a-z])\1*/g)) {
        const ink = LETTERS[found[1] ?? '']
        if (ink !== undefined) runs.set(ink, `${runs.get(ink) ?? ''}M${x + found.index * DOT} ${foot - (rows.length - y) * DOT + DOT / 2}h${found[0].length * DOT}`)
      }
    })
  }

  return `<g fill="none" stroke-width="${DOT}">${[...runs].map(([ink, d]) => `<path class="s-${ink}" d="${d}"/>`).join('')}</g>`
}

// --- The air before it all. ---

const FALLS: Partial<Record<Weather, { ink: string; every: number; width: number; dx: number; dy: number }>> = {
  rain: { ink: 'rain', every: 8, width: 0.9, dx: -1.6, dy: 5 },
  storm: { ink: 'rain', every: 5, width: 1, dx: -3, dy: 6 },
  snow: { ink: 'flake', every: 7, width: 1.9, dx: 0, dy: 0 },
}
// Fog lies over the water and the land, not over the crabs: they are this picture's news.
const fog = (sky: Sky, width: number): string => (sky.weather !== 'fog' ? '' : `${downward('vs-fog', [[0, 'fog', 0], [0.5, 'fog', 0.75], [1, 'fog', 0]])}<rect y="${HORIZON - 20}" width="${width}" height="36" fill="url(#vs-fog)"/>`)
function air(sky: Sky, width: number, height: number): string {
  const fall = sky.weather === undefined ? undefined : FALLS[sky.weather]
  if (fall === undefined) return ''
  const d = times(Math.round(width / fall.every), i => `M${n1(rnd(i, 12) * width)} ${n1(rnd(i, 13) * (height - 6))}l${fall.dx} ${fall.dy}`).join('')

  return `<path class="s-${fall.ink}" fill="none" stroke-width="${fall.width}" stroke-linecap="round" opacity=".7" d="${d}"/>`
}

/** The shore `width` by `height` px under `sky`, in the colours of the look `ground` says (skins' `ground`, as read). */
export function shoreOf({ width, height, sky, ground, isWorking, isPath = false }: ShoreSpec): Shore {
  const own = groundIn(ground)
  const look = { ...skyLookOf(own), inks: (at: Sky, scheme: 'dark' | 'light') => groundSeen(at, scheme, own) }
  const things = places(sky, width)
  const behind = [
    `${downward('vs-sky', [[0, 'sky0'], [0.4, 'sky1'], [0.75, 'sky2'], [1, 'sky3']])}<rect width="${width}" height="${HORIZON + 1}" fill="url(#vs-sky)"/>`,
    sky.phase === 'night' && !isDullOf(sky.weather) ? stars(width) : '',
    light(sky, width),
    clouds(sky, width),
    isOpenSea(sky) ? small(acrossStill(sky), ISLES) : '',
    water(sky, width),
    across(sky, width, isWorking),
    fog(sky, width),
    isBeach(sky) ? beach(width, height) : park(sky, width, height),
    standing(sky, width, height),
    pixels(things.behind),
  ].join('')
  const front = (isPath ? '' : pixels(things.before)) + air(sky, width, height)

  return { back: `<style>${inkCss(behind + front, { sky, look })}</style><g class="b-root">${behind}</g>`, front: `<g class="b-root">${front}</g>` }
}
