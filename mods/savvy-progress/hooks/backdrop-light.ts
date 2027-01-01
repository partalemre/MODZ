import { fromFoot, loopSlow, n1, outward } from './shore-draw'
import { SEA } from './backdrop-land'
import type { Sky } from './sun'

// The light of the backdrop (backdrop-scene.ts): the sun in its rings, low and wide where it rises from the sea and sets
// into it, and by night the moon in the phase it has tonight, with its seas and the faint rest of its disc.

// The sun's place moves in steps this coarse, so the drawing is made again a couple of times an hour, not every few minutes.
export const ARC_STEPS = 24
// The sun's and the moon's way, in the window's own px. The backdrop lies under the whole window, side list and right
// panel included, and no drawing can know whether they are open; so the way keeps to the part of the chat every layout
// shows: a window 1100 pt wide with a 280 pt list and a 490 pt panel still shows 280 to 610 pt. By day and by night the
// light is measured from the window's top and stays in the upper sky; at dawn and at dusk it stands on the sea, which is
// measured from the window's foot.
const WAY = { from: 340, to: 560, high: 104, low: 210 }
// How far over the horizon the light is at its rising, and how much further for a whole way.
const LOW = { over: 8, per: 640, most: 86 }
/** The light's radius. */
const R = { moon: 25, day: 29, dusk: 42, dawn: 35 }
const radiusOf = (sky: Sky): number => (sky.phase === 'night' ? R.moon : R[sky.phase])

/** Where the sun (by night the moon) stands: px from the window's left, and from its top or up from its foot. */
export function lightPlace(sky: Sky): { x: number; top: number } | { x: number; up: number } {
  const at = Math.round(sky.at * ARC_STEPS) / ARC_STEPS
  const x = Math.round(WAY.from + at * (WAY.to - WAY.from))
  if (sky.phase === 'dawn' || sky.phase === 'dusk') return { x, up: Math.round(SEA + LOW.over + Math.min(LOW.most, LOW.per * (sky.phase === 'dusk' ? Math.max(0, 1 - sky.at) : sky.at))) }

  return { x, top: Math.round(WAY.low - (WAY.low - WAY.high) * Math.sin(Math.PI * at)) }
}

// What a window is taken to be tall where a light measured from the top turns into one measured from the foot.
const TALL = 880
/** How far the light moved between two skies, in px. */
export function lightShift(from: Sky, to: Sky): { x: number; y: number } {
  const topOf = (place: ReturnType<typeof lightPlace>): number => ('top' in place ? place.top : TALL - place.up)
  const [a, b] = [lightPlace(from), lightPlace(to)]

  return { x: b.x - a.x, y: topOf(b) - topOf(a) }
}

const EIGHTHS = 8
/** The part of a disc of radius `r` about (0, 0) the sun lights at a phase of the moon in eighths, as path data: its
 *  right side while it grows (as from the northern half of the earth), its left as it wanes; '' at new moon. */
export function litPart(phase: number, r: number): string {
  if (phase === 0) return ''
  if (phase === EIGHTHS / 2) return `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`
  const isGrowing = phase < EIGHTHS / 2
  const turn = Math.cos((2 * Math.PI * phase) / EIGHTHS)
  // The edge between light and dark is half an ellipse: it bows into the lit side before the half moon, out of it after.
  const edge = Math.abs(turn * r).toFixed(1)
  const isCrescent = turn > 0

  return `M0 ${-r}A${r} ${r} 0 0 ${isGrowing ? 1 : 0} 0 ${r}A${edge} ${r} 0 0 ${isGrowing === isCrescent ? 0 : 1} 0 ${-r}z`
}

// The moon's seas, as [x, y, r] in shares of its radius.
const SEAS = [[-0.35, -0.32, 0.3], [0.1, -0.42, 0.2], [0.38, -0.12, 0.23], [-0.45, 0.16, 0.26], [0.05, 0.12, 0.13], [0.22, 0.52, 0.12]] as const
const FULL = 4
function moonSvg(phase: number, id: string): string {
  const lit = litPart(phase, R.moon)
  const seas = SEAS.map(([x, y, r]) => `<circle cx="${n1(x * R.moon)}" cy="${n1(y * R.moon)}" r="${n1(r * R.moon)}"/>`).join('')
  // The moon's own dark side, lit by the earth, just stands off the sky.
  const dark = `<circle class="f-sun" r="${R.moon}" opacity=".16"/>`

  return lit === '' ? dark : `${dark}<clipPath id="${id}-lit"><path d="${lit}"/></clipPath><path class="b-moon f-sun" d="${lit}"/><g class="f-halo" opacity=".45" clip-path="url(#${id}-lit)">${seas}</g>`
}
// How bright the moon is: next to nothing when new, whole when full.
const shareOf = (phase: number): number => (1 - Math.cos((2 * Math.PI * phase) / EIGHTHS)) / 2

const RINGS = [[2.9, 0.12], [2.05, 0.18], [1.45, 0.24]] as const
const GLOW_S = 8
/** The glow's breath, placed on it by the clock `seconds` so a drawing made again does not restart it. */
export const glowCss = (seconds: number): string => `.b-glow{${loopSlow('b-glow', GLOW_S, 2, seconds)}}@keyframes b-glow{50%{opacity:.6}}`

/** The sun or the moon under `sky` where it stands; `id` leads its glow's name. */
export function lightAt(sky: Sky, id: string): string {
  const r = radiusOf(sky)
  const isNight = sky.phase === 'night'
  const phase = sky.moon ?? FULL
  const share = isNight ? 0.3 + 0.7 * shareOf(phase) : 1
  const rings = RINGS.map(([k, alpha]) => `<circle class="f-halo" r="${n1(r * k)}" opacity="${n1(alpha * share * 10) === '0' ? 0 : (alpha * share).toFixed(2)}"/>`).join('')
  const disc = `${outward(id, [[0, 'halo', 0.75], [0.35, 'halo', 0.34], [1, 'halo', 0]])}<g opacity="${n1(share)}"><circle class="b-glow" r="${r * 7}" fill="url(#${id})"/></g>${rings}${isNight ? moonSvg(phase, id) : `<circle class="b-sun f-sun" r="${r}"/>`}`
  const place = lightPlace(sky)

  return 'top' in place ? `<g transform="translate(${place.x},${place.top})">${disc}</g>` : fromFoot(`<g transform="translate(${place.x},${-place.up})">${disc}</g>`)
}

/** How far to each side of the light its road on the water reaches, in px at the shore. */
export const roadWide = (sky: Sky): number => (sky.phase === 'day' ? 26 : 34) * (sky.phase === 'night' ? 0.5 + 0.5 * shareOf(sky.moon ?? FULL) : 1)
