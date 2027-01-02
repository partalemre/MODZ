import { BEAT, loopIn, outward, rnd } from './shore-draw'
import type { Sky, Wind } from './sun'
import type { Weather } from './weather'

// What the weather does in the air behind the chat (backdrop-scene.ts): rain, snow, wind, lightning, and the fog over the
// sea. Words lie over all of it, so nothing is loud. What falls is
// drawn once on a tile and laid over the window in one sheet, which moves as one:
// seventy drops each on a clock of its own were seventy things to move at every frame (the owner's laptop lagged).
// What falls is laid in the window's own px, over as much as a big window shows; fog is px up from the window's foot.

const W = 3200
const H = 1500

// What falls, drawn once on a tile: how long a tile's fall takes, and its drops or flakes by how near they are, each as
// how many, how long (none: a flake) and how it is drawn. Near and far fall together in one sheet: every sheet is as big
// as the window and blended anew at every frame, and three of them halved how smoothly the chat scrolls.
type Lot = { count: number; draw: string; size: readonly [least: number, more: number] }
type Fall = { wide: number; tall: number; seconds: number; lots: readonly Lot[] }
const flakes = (count: number, draw: string): Lot => ({ count, draw, size: [0, 0] })
const FALLS: Partial<Record<Weather, Fall>> = {
  rain: { wide: 610, tall: 620, seconds: 0.8, lots: [{ count: 52, draw: 'b-drop b-rfar', size: [13, 9] }, { count: 18, draw: 'b-drop b-rnear', size: [26, 16] }] },
  storm: { wide: 570, tall: 620, seconds: 0.6, lots: [{ count: 68, draw: 'b-drop b-rfar', size: [16, 10] }, { count: 28, draw: 'b-drop b-rnear', size: [32, 20] }] },
  snow: { wide: 690, tall: 720, seconds: 24, lots: [flakes(84, 'b-flake b-sfar'), flakes(36, 'b-flake b-smid'), flakes(13, 'b-flake b-snear')] },
}
// How much of it falls when it is light, plain and heavy.
const FORCE = [0.45, 1, 1.7] as const
// How far the wind pushes what falls aside for each px it falls; a flake goes further than a drop.
const LEAN: Record<Wind, { drop: number; flake: number }> = { 0: { drop: 0.1, flake: 0.12 }, 1: { drop: 0.3, flake: 0.6 }, 2: { drop: 0.55, flake: 1.5 } }

// What falls moves this many times in a beat: rain at a film's pace, slow snow at half of it. All of it lands on the one
// beat, so it is painted in the frames the rest is painted in.
const FASTER = { drop: 3, flake: 2, breeze: 3 }
// Snow goes from side to side on its way down, this many px at each eighth of it; rain goes straight.
const SWAY = [0, 9, 13, 9, 0, -9, -13, -9]
const falls = (seconds: number, isSnow: boolean): string => {
  const faster = FASTER[isSnow ? 'flake' : 'drop']
  const parts = isSnow ? SWAY.length : 1
  // An even number, so at rest, at half of it, it still lands on the beat.
  const steps = 2 * Math.round((seconds * BEAT * faster) / parts / 2)

  return `${isSnow ? 'b-snow' : 'b-fall'} ${Number(((steps * parts) / BEAT / faster).toFixed(4))}s steps(${steps},end) infinite`
}

// Every drop of a lot as one path: straight down, since the whole sheet leans; a flake is a stroke of no length,
// which a round cap makes a dot.
const lotPath = ({ count, size }: Lot, { wide, tall }: Fall, salt: number): string =>
  Array.from({ length: count }, (_, i) => {
    const long = Math.round(size[0] + rnd(i, salt + 2) * size[1])

    return `M${Math.round(((i + rnd(i, salt)) * wide) / count)} ${Math.round(12 + rnd(i, salt + 1) * (tall - long - 24))}v${long}`
  }).join('')

/** What falls from `sky`, one sheet that moves by its tile and begins again unseen; '' when nothing does. */
export function falling({ weather, wind = 0, force = 1 }: Sky, name = 'b-f'): string {
  const fall = weather === undefined ? undefined : FALLS[weather]
  if (fall === undefined) return ''
  const isSnow = weather === 'snow'
  const lean = LEAN[wind][isSnow ? 'flake' : 'drop']
  const { wide, tall } = fall
  const aside = Math.round(lean * tall)
  const drawn = fall.lots.map((lot, i) => `<path class="${lot.draw} s-${isSnow ? 'flake' : 'rain'}" d="${lotPath({ ...lot, count: Math.round(lot.count * (FORCE[force] ?? 1)) }, fall, 41 + i * 5)}"/>`).join('')

  // The tile leans by a skew, so falling along the lean by one tile's height lands on the same picture.
  return `<pattern id="${name}-all" width="${wide}" height="${tall}" patternUnits="userSpaceOnUse" patternTransform="matrix(1 0 ${-lean} 1 0 0)">${drawn}</pattern><rect class="b-fall" style="--b-x:${-aside}px;--b-y:${tall}px;animation:${falls(fall.seconds, isSnow)}" x="-20" y="${-tall}" width="${W + aside + 40}" height="${H + tall}" fill="url(#${name}-all)"/>`
}

// The wind itself, where one sees it: a few long breaths that curl and are gone, more of them the harder it blows.
const BREATHS = [['M0 330q150-34 270-6t190-16q34-20 14-38t-34 4', 7, 0], ['M0 560q210-30 330 2t240-22', 9, 3.1], ['M0 210q120 26 250 2t170 14q40 14 26 36t-36-2', 8, 5.4], ['M0 700q180-26 300-4t210-18', 10, 6.8]] as const
/** The breaths of a wind over the window; none in still air. */
export const breathsOf = ({ wind = 0 }: Sky): string =>
  BREATHS.slice(0, wind * 2)
    .map(([d, seconds, late]) => `<path class="b-breeze s-lit" style="${loopIn('b-breeze', Math.round(seconds / wind) + 2, 4 / FASTER.breeze, Math.round(late))}" d="${d}"/>`)
    .join('')

// A storm lights its clouds from inside now and then: faint, far, never the whole window.
export const sheetLightning = (weather: Weather | undefined, id = 'b-g-flash'): string =>
  weather === 'storm' ? `${outward(id, [[0, 'foam', 0.55], [1, 'foam', 0]])}<ellipse class="b-sheet" cx="62%" cy="200" rx="560" ry="230" fill="url(#${id})"/>` : ''

// Fog banks over the sea and the cape, px up from the window's foot.
const BANKS = [[250, 120], [330, 130], [440, 120]] as const
// Banks reach this far past both edges, so their drift never shows an end.
const FOG_REACH = 400
// A haze under the banks, thickest where the sea meets the sky.
const HAZE = { top: 640, foot: 190 }
// Each bank is a row of long soft swells rather than a stripe.
const SWELL = { every: 520, wide: 480 }

/** The fog of a foggy sky, `wide` px along. */
export function fogBanks(wide = W): string {
  const swells = (up: number, tall: number, salt: number): string =>
    Array.from({ length: Math.ceil((wide + 2 * FOG_REACH) / SWELL.every) }, (_, i) => `<ellipse cx="${Math.round(-FOG_REACH + (i + rnd(i, salt) * 0.5) * SWELL.every)}" cy="${Math.round(-up + (rnd(i, salt + 1) - 0.5) * 30)}" rx="${SWELL.wide}" ry="${Math.round(tall * (0.45 + rnd(i, salt + 2) * 0.3))}" fill="url(#b-fog)"/>`).join('')
  // The banks drift as one: each by itself would be one more layer as wide as the window.
  const banks = `<g class="b-bank">${BANKS.map(([up, tall], i) => swells(up, tall, 71 + i * 3)).join('')}</g>`
  const haze = `<linearGradient id="b-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="c-fog" stop-opacity="0"/><stop offset=".65" class="c-fog" stop-opacity=".7"/><stop offset="1" class="c-fog" stop-opacity="0"/></linearGradient><rect y="${-HAZE.top}" width="100%" height="${HAZE.top - HAZE.foot}" fill="url(#b-haze)"/>`

  return `${outward('b-fog', [[0, 'fog', 0.9], [0.5, 'fog', 0.5], [1, 'fog', 0]])}${haze}${banks}`
}

/** The weather's loops. */
export const weatherCss = `.b-drop,.b-flake,.b-breeze{fill:none;stroke-linecap:round}.b-rfar{stroke-width:1.4;opacity:.45}.b-rnear{stroke-width:2;opacity:.7}
.b-sfar{stroke-width:3;opacity:.5}.b-smid{stroke-width:4.6;opacity:.75}.b-snear{stroke-width:7;opacity:.9}
@keyframes b-fall{to{transform:translate(var(--b-x),var(--b-y))}}
@keyframes b-snow{${[...SWAY, 0].map((x, i) => `${(i * 100) / SWAY.length}%{transform:translate(calc(var(--b-x)*${i / SWAY.length} + ${x}px),calc(var(--b-y)*${i / SWAY.length}))}`).join('')}}
.b-breeze{stroke-width:2.4;opacity:0}@keyframes b-breeze{0%{transform:translateX(-520px);opacity:0}25%{transform:translateX(-160px);opacity:.5}50%{transform:translateX(480px);opacity:.5}75%{transform:translateX(1140px);opacity:.25}100%{transform:translateX(1500px);opacity:0}}
.b-sheet{opacity:0;animation:b-sheet 13s steps(1,end) infinite}@keyframes b-sheet{0%,87%{opacity:0}87.5%{opacity:.7}88.5%{opacity:.1}90%{opacity:.45}91%,100%{opacity:0}}
.b-bank{${loopIn('b-bank', 92, 2)}}@keyframes b-bank{50%{transform:translateX(150px)}}
`
