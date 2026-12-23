import { cloudCss, cloudDefs, W } from './backdrop-cloud'
import type { SkyLook } from './sky-look'
import type { Scheme } from './sky-palette'
import { rnd } from './strip-land'
import type { Sky, Wind } from './sun'
import type { Weather } from './weather'

// What the weather does in the air behind the chat (backdrop-scene.ts): rain, snow, wind, lightning, and in the world
// the fog among the hills and the snow on their crests. Words lie over all of it, so nothing is loud. What falls is
// drawn once on a tile and laid over the window in two or three sheets, near and far, and each sheet moves as one:
// seventy drops each on a clock of its own were seventy things to move at every frame (the owner's laptop lagged).
// Coordinates are the air's viewBox (W × H); the foot parts are px from the window's bottom edge, as the land is.

export const H = 1000

// A sheet of what falls: its tile, how many of them on it, how long a tile's fall takes, and how it is drawn.
type Sheet = { wide: number; tall: number; count: number; seconds: number; draw: string; size: readonly [least: number, more: number] }
const RAIN: readonly Sheet[] = [
  { wide: 370, tall: 470, count: 24, seconds: 0.95, draw: 'b-drop b-rfar', size: [13, 9] },
  { wide: 590, tall: 640, count: 16, seconds: 0.8, draw: 'b-drop b-rnear', size: [26, 16] },
]
const STORM: readonly Sheet[] = [
  { wide: 330, tall: 470, count: 30, seconds: 0.72, draw: 'b-drop b-rfar', size: [16, 10] },
  { wide: 530, tall: 640, count: 24, seconds: 0.6, draw: 'b-drop b-rnear', size: [32, 20] },
]
const SNOW: readonly Sheet[] = [
  { wide: 310, tall: 420, count: 26, seconds: 26, draw: 'b-flake b-sfar', size: [0, 0] },
  { wide: 450, tall: 560, count: 19, seconds: 21, draw: 'b-flake b-smid', size: [0, 0] },
  { wide: 690, tall: 740, count: 13, seconds: 17, draw: 'b-flake b-snear', size: [0, 0] },
]
const FALLS: Partial<Record<Weather, readonly Sheet[]>> = { rain: RAIN, storm: STORM, snow: SNOW }
// How far the wind pushes what falls aside for each px it falls; a flake goes further than a drop.
const LEAN: Record<Wind, { drop: number; flake: number }> = { 0: { drop: 0.1, flake: 0.12 }, 1: { drop: 0.3, flake: 0.6 }, 2: { drop: 0.55, flake: 1.5 } }

// Every drop of a tile as one path: straight down, since the whole sheet leans; a flake is a stroke of no length,
// which a round cap makes a dot.
const tilePath = ({ wide, tall, count, size }: Sheet, salt: number): string =>
  Array.from({ length: count }, (_, i) => {
    const long = Math.round(size[0] + rnd(i, salt + 2) * size[1])

    return `M${Math.round(((i + rnd(i, salt)) * wide) / count)} ${Math.round(12 + rnd(i, salt + 1) * (tall - long - 24))}v${long}`
  }).join('')

/** What falls from `sky`, in sheets that each move by one tile and begin again unseen; '' when nothing does. */
export function falling({ weather, wind = 0 }: Sky, name = 'b-f'): string {
  const sheets = weather === undefined ? undefined : FALLS[weather]
  if (sheets === undefined) return ''
  const isSnow = weather === 'snow'
  const lean = LEAN[wind][isSnow ? 'flake' : 'drop']

  return sheets
    .map((sheet, i) => {
      const id = `${name}-${i}`
      const { wide, tall } = sheet
      const aside = Math.round(lean * tall)
      // The tile leans by a skew, so falling along the lean by one tile's height lands on the same picture.
      const pattern = `<pattern id="${id}" width="${wide}" height="${tall}" patternUnits="userSpaceOnUse" patternTransform="matrix(1 0 ${-lean} 1 0 0)"><path class="${sheet.draw}" d="${tilePath(sheet, 41 + i * 5)}"/></pattern>`
      const sheetRect = `<rect class="b-fall" style="--b-x:${-aside}px;--b-y:${tall}px;animation-duration:${sheet.seconds}s" x="-20" y="${-tall}" width="${W + aside + 40}" height="${H + tall}" fill="url(#${id})"/>`

      return pattern + (isSnow ? `<g class="b-float" style="animation-duration:${7 + i * 3}s">${sheetRect}</g>` : sheetRect)
    })
    .join('')
}

// The wind itself, where one sees it: a few long breaths that curl and are gone, more of them the harder it blows.
const BREATHS = [['M0 330q150-34 270-6t190-16q34-20 14-38t-34 4', 7, 0], ['M0 560q210-30 330 2t240-22', 9, 3.1], ['M0 210q120 26 250 2t170 14q40 14 26 36t-36-2', 8, 5.4], ['M0 700q180-26 300-4t210-18', 10, 6.8]] as const
/** The breaths of a wind over the window; none in still air. */
export const breathsOf = ({ wind = 0 }: Sky): string =>
  BREATHS.slice(0, wind * 2)
    .map(([d, seconds, late]) => `<path class="b-breeze" style="animation-duration:${seconds / wind + 2}s;animation-delay:-${late}s" d="${d}"/>`)
    .join('')

// A storm lights its clouds from inside now and then: faint, far, never the whole window.
export const sheetLightning = (weather: Weather | undefined, id = 'b-g-flash'): string =>
  weather === 'storm' ? `<radialGradient id="${id}"><stop offset="0" stop-color="#ECE8E1" stop-opacity=".55"/><stop offset="1" stop-color="#ECE8E1" stop-opacity="0"/></radialGradient><ellipse class="b-sheet" cx="${W * 0.68}" cy="240" rx="560" ry="230" fill="url(#${id})"/>` : ''

// Fog banks among the hills in the world, px up from the window's foot over its whole width (`wide`).
const BANKS = [[70, 150], [190, 150], [330, 130]] as const
// Banks reach this far past both edges, so their drift never shows an end.
const FOG_REACH = 400
// A haze over the whole land under the banks, thickest at the foot.
const HAZE_UP = 520
// Each bank is a row of long soft swells rather than a stripe.
const SWELL = { every: 520, wide: 480 }

export function fogBanks(wide: number): string {
  const swells = (up: number, tall: number, salt: number): string =>
    Array.from({ length: Math.ceil((wide + 2 * FOG_REACH) / SWELL.every) }, (_, i) => `<ellipse cx="${Math.round(-FOG_REACH + (i + rnd(i, salt) * 0.5) * SWELL.every)}" cy="${Math.round(-up + (rnd(i, salt + 1) - 0.5) * 40)}" rx="${SWELL.wide}" ry="${Math.round(tall * (0.45 + rnd(i, salt + 2) * 0.3))}" fill="url(#b-fog)"/>`).join('')
  const banks = BANKS.map(([up, tall], i) => `<g class="b-bank" style="animation-duration:${46 + i * 11}s;animation-delay:-${i * 13}s">${swells(up, tall, 71 + i * 3)}</g>`).join('')
  const haze = `<linearGradient id="b-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="b-fogc" stop-opacity="0"/><stop offset=".6" class="b-fogc" stop-opacity=".5"/><stop offset="1" class="b-fogc" stop-opacity=".9"/></linearGradient><rect class="b-bank b-haze" x="0" y="${-HAZE_UP}" width="${wide}" height="${HAZE_UP}" fill="url(#b-haze)"/>`

  return `<radialGradient id="b-fog"><stop offset="0" class="b-fogc" stop-opacity=".9"/><stop offset=".5" class="b-fogc" stop-opacity=".5"/><stop offset="1" class="b-fogc" stop-opacity="0"/></radialGradient>${haze}${banks}`
}

/** Snow lying on a ridge: its crest drawn again as a pale line, `y` px up from the foot at `x`. */
export const snowCap = (y: (x: number) => number, wide: number, step: number): string =>
  `<path class="b-cap" d="M0 ${(-y(0)).toFixed(0)}${Array.from({ length: wide / step }, (_, i) => `L${(i + 1) * step} ${(-y((i + 1) * step)).toFixed(0)}`).join('')}"/>`

// How much of its ink each faint piece takes: the snow on a crest and on a pine, the snow lying on the land.
export const SHARE = { cap: 0.5, pine: 0.7, snowfield: 0.2 }
// The snow on a crest, a line this wide.
const CAP_W = 6

// The weather's inks in one scheme (sky-palette.ts, shared with the panel's village).
function inks(scheme: Scheme, look: SkyLook): string {
  const ink = look.ink[scheme]
  const stop = (cls: string, [color]: readonly [string, number]): string => `.${cls}{stop-color:${color}}`

  return [stop('b-cloud', ink.cloud), stop('b-ct', ink.rim), stop('b-cb', ink.belly), stop('b-deck', ink.deck), `.b-storm{stop-color:${ink.storm[0]}}.b-ceil{opacity:${ink.deck[1]}}.b-ceil.b-dark{opacity:${ink.storm[1]}}.b-heaps{opacity:${ink.cloud[1]}}`,
    `.b-drop{stroke:${ink.drop[0]};stroke-opacity:${ink.drop[1]}}.b-flake{stroke:${ink.flake[0]};stroke-opacity:${ink.flake[1]}}.b-breeze{stroke:${ink.rim[0]}}.b-bank{opacity:${ink.fog[1]}}`,
    `.b-fogc{stop-color:${ink.fog[0]}}.b-cap{fill:none;stroke:${ink.flake[0]};stroke-width:${CAP_W};opacity:${(ink.flake[1] * SHARE.cap).toFixed(2)}}.b-pcap{fill:${ink.flake[0]};opacity:${(ink.flake[1] * SHARE.pine).toFixed(2)}}.b-snowfield{fill:${ink.flake[0]};opacity:${(ink.flake[1] * SHARE.snowfield).toFixed(2)}}`].join('')
}

/** The weather's inks in `look`, for a light window and, under the media rule, a dark one. */
export const weatherInkCss = (look: SkyLook): string => `${inks('light', look)}
@media (prefers-color-scheme: dark){${inks('dark', look)}}
`

/** The weather's loops. */
export const weatherCss = `${cloudCss}.b-drop,.b-flake,.b-breeze{fill:none;stroke-linecap:round}.b-rfar{stroke-width:1.4;opacity:.6}.b-rnear{stroke-width:2;opacity:.9}
.b-sfar{stroke-width:3;opacity:.5}.b-smid{stroke-width:4.6;opacity:.75}.b-snear{stroke-width:7;opacity:.9}
.b-fall{animation:b-fall 1s linear infinite}@keyframes b-fall{to{transform:translate(var(--b-x),var(--b-y))}}
.b-float{animation:b-float 9s ease-in-out infinite alternate}@keyframes b-float{from{transform:translateX(-13px)}to{transform:translateX(13px)}}
.b-breeze{stroke-width:2.4;opacity:0;animation:b-breeze 8s ease-in-out infinite}@keyframes b-breeze{0%{transform:translateX(-520px);opacity:0}25%,60%{opacity:.4}100%{transform:translateX(1500px);opacity:0}}
.b-sheet{opacity:0;animation:b-sheet 13s linear infinite}@keyframes b-sheet{0%,86%,100%{opacity:0}87.5%{opacity:.55}88.5%{opacity:.1}90%{opacity:.35}}
.b-bank{animation:b-bank 50s steps(150,end) infinite alternate}.b-haze{animation:none}@keyframes b-bank{to{transform:translateX(150px)}}
`
export { cloudDefs, W }
