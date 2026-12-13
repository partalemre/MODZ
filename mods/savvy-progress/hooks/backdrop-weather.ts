import type { SkyLook } from './sky-look'
import { isDullOf } from './sky-palette'
import type { Scheme } from './sky-palette'
import { rnd } from './strip-land'
import type { Sky } from './sun'
import type { Weather } from './weather'

// The weather behind the chat (backdrop-scene.ts): clouds by the kind of sky, what falls through the air, and in the
// world the fog among the hills and snow on their crests. Pixel cut like the strip, in the Mürekkep greys: words
// lie over all of it, so nothing is loud. Coordinates are the air's viewBox (W × H); the foot parts are px from the
// window's bottom edge, as the world's land is.

export const W = 1600
export const H = 1000

export { isDullOf }

// One cell of a cloud, in viewBox units: the strip's pixel cut at the window's scale.
const CELL = 6
const rect = (x: number, y: number, w: number, h: number): string => `M${x} ${y}h${w}v${h}h${-w}z`

const cloudReach = (cells: number): number => Math.ceil(cells / 2) + 1

// A cumulus about `cells` wide, from the middle of its flat bottom: a few round puffs, big in the middle, cut in
// cells. Its top edge is the lit rim, its lowest row the shaded belly. The same seed always gives the same cloud.
function cumulus(cells: number, seed: number): { body: string; belly: string; lit: string } {
  const count = 3 + Math.floor(rnd(seed, 61) * 2)
  const puffs = Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1)
    const r = cells * 0.23 * (0.55 + 0.45 * Math.sin(Math.PI * (0.15 + 0.7 * t))) * (0.85 + rnd(seed + i, 62) * 0.35)

    return { cx: (t - 0.5) * cells * 0.58, cy: -r * 0.4, r }
  })
  const isIn = (x: number, y: number): boolean => y < 0 && puffs.some(p => (x + 0.5 - p.cx) ** 2 + (y + 0.5 - p.cy) ** 2 <= p.r * p.r)
  const top = Math.floor(Math.min(...puffs.map(p => p.cy - p.r)))
  const reach = cloudReach(cells)
  const out = { body: '', belly: '', lit: '' }
  for (let y = top; y < 0; y += 1) {
    for (let x = -reach; x < reach; x += 1) {
      if (!isIn(x, y)) continue
      // Runs of one ink along the row are one rect: fewer tags, the same picture.
      const ink = y === -1 ? 'belly' : isIn(x, y - 1) ? 'body' : 'lit'
      let run = 1
      while (x + run < reach && isIn(x + run, y) && (y === -1 ? 'belly' : isIn(x + run, y - 1) ? 'body' : 'lit') === ink) run += 1
      out[ink] += rect(x * CELL, y * CELL, run * CELL, CELL)
      x += run - 1
    }
  }

  return out
}

// How long a cloud takes to cross the window and come round again: slow enough to sit under words. The nearer a
// cloud hangs (the lower it is drawn), the faster it goes, so the sky has depth: one high up takes under five minutes,
// low scud under a deck under two and a half; slow enough to sit under words, quick enough to be seen moving.
export const CROSS_S = 240
const DEPTH = { base: 1.4, per: 500 }
const roundOf = (y: number): number => Math.round(CROSS_S * (DEPTH.base - y / DEPTH.per))

/** A drifting cloud: its place as a share of the width, its height, how many cells wide. */
type Drift = readonly [at: number, y: number, cells: number]
// A fair day keeps the strip's three small clouds; a cloudy one more and bigger; under a deck, low dark scud.
const DRIFTS: Record<'fair' | 'low' | 'cloudy' | 'scud', readonly Drift[]> = {
  fair: [[0.12, 170, 17], [0.47, 120, 17], [0.8, 215, 17]],
  low: [[0.28, 250, 17], [0.72, 180, 17]],
  cloudy: [[0.04, 150, 30], [0.3, 236, 22], [0.52, 128, 36], [0.74, 210, 26], [0.9, 120, 20]],
  scud: [[0.1, 372, 26], [0.42, 404, 34], [0.7, 360, 22], [0.92, 398, 28]],
}

// A cloud drifts right, leaves the window and comes back in from the left to where it is drawn: its resting place.
// The step back happens in one stroke while it is out of sight on both sides. `seconds`: the clock, which places it
// on its own round.
function drift(place: Drift, i: number, timing: { seconds: number; name: string; isScud: boolean }): { css: string; svg: string } {
  const x = Math.round(W * place[0])
  // The puffs reach a cell past half the cloud's cells on each side: its whole width steps out of sight.
  const reach = cloudReach(place[2])
  const width = 2 * reach * CELL
  const out = (((W - x) / (W + width)) * 100).toFixed(2)
  const shape = cumulus(place[2], i * 7 + place[2])

  const name = `${timing.name}${i}`
  const round = roundOf(place[1])

  return {
    css: `.${name}{animation:${name} ${round}s linear -${timing.seconds % round}s infinite}@keyframes ${name}{${out}%{transform:translateX(${W - x}px);animation-timing-function:steps(1,end)}${(Number(out) + 0.01).toFixed(2)}%{transform:translateX(${-x - width}px)}}`,
    svg: `<g class="${name}${timing.isScud ? ' b-scud' : ''}"><g transform="translate(${x + reach * CELL},${place[1]})"><path class="b-cloud" d="${shape.body}"/><path class="b-cb" d="${shape.belly}"/><path class="b-ct" d="${shape.lit}"/></g></g>`,
  }
}

// The deck a dull sky hangs under: one band across the top whose lower edge steps down in puffs, how low by the weather.
const DECK: Partial<Record<Weather, { low: number; cls: string }>> = {
  overcast: { low: 230, cls: 'b-deck' },
  fog: { low: 150, cls: 'b-deck b-thin' },
  rain: { low: 280, cls: 'b-deck b-wet' },
  snow: { low: 250, cls: 'b-deck b-pale' },
  storm: { low: 330, cls: 'b-deck b-dark' },
}
// The deck fades out from this far over its line to this far under it: its lowest puffs and the steps of its edge go soft.
const DECK_FADE = { above: 150, below: 40 }
// The deck's underside hangs in round puffs about this wide, each a little different.
const PUFF = 150
const OVERHANG = 300

// The deck sways slowly from side to side, well inside its overhang; placed on its round by the clock like the clouds.
const DECK_SWAY_S = 160

function deck(weather: Weather, seconds: number): string {
  const shape = DECK[weather]
  if (shape === undefined) return ''
  // How far the puff over `x` hangs below the deck's line: a half disc, cut in cells.
  const hang = (x: number): number => {
    const i = Math.floor(x / PUFF)
    const r = (PUFF / 2) * (0.6 + rnd(i, 63) * 0.4)
    const off = x - (i + 0.5) * PUFF

    return Math.abs(off) >= r ? 0 : r * 0.45 * Math.sqrt(1 - (off / r) ** 2)
  }
  const edge = (x: number): number => Math.round((shape.low + 30 * Math.sin(x / 230 + 1.1) + hang(x)) / CELL) * CELL
  // Wider than the window by OVERHANG on each side, so a deck drifting in never shows its end.
  // The edge right to left, one step per change of height: a run of cells at one height is one stretch.
  const runs: { x: number; y: number; w: number }[] = []
  for (let x = W + OVERHANG; x > -OVERHANG; x -= CELL) {
    const y = edge(x - CELL / 2)
    const last = runs.at(-1)
    if (last?.y === y) last.w += CELL
    else runs.push({ x, y, w: CELL })
  }
  const d = `M${-OVERHANG} -${CELL}H${W + OVERHANG}${runs.map(run => `V${run.y}H${run.x - run.w}`).join('')}`
  const lip = runs.map(run => rect(run.x - run.w, run.y - CELL, run.w, CELL)).join('')
  // The deck's lower part fades out downward: its puffs soften into the sky, with no hard line through the words.
  const id = `b-dfade-${weather}`
  const fade = `<linearGradient id="${id}-g" gradientUnits="userSpaceOnUse" x1="0" y1="${shape.low - DECK_FADE.above}" x2="0" y2="${shape.low + DECK_FADE.below}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="${id}" maskUnits="userSpaceOnUse" x="${-OVERHANG}" y="${-CELL}" width="${W + 2 * OVERHANG}" height="${shape.low + DECK_FADE.below + CELL}"><rect x="${-OVERHANG}" y="${-CELL}" width="${W + 2 * OVERHANG}" height="${shape.low + DECK_FADE.below + CELL}" fill="url(#${id}-g)"/></mask>`

  return `${fade}<g class="b-sway" style="animation-delay:-${seconds % DECK_SWAY_S}s"><g mask="url(#${id})"><path class="${shape.cls}" d="${d}V-${CELL}z"/><path class="b-lip" d="${lip}"/></g></g>`
}

// Clouds by the hour on a fair day (none by night), by the weather where it says, and under a dull sky's deck low
// scud with a few clouds over it.
const FAIR: Record<Sky['phase'], readonly Drift[]> = { night: [], day: DRIFTS.fair, dawn: DRIFTS.low, dusk: DRIFTS.low }
const BY_WEATHER: Partial<Record<Weather, readonly Drift[]>> = { clear: [], fog: [], cloudy: DRIFTS.cloudy }
const DULL = [...DRIFTS.scud, ...DRIFTS.low]

/** The drifting clouds of `sky`: their css and their drawing, placed on their rounds by the clock `seconds`; `name` leads their classes. */
export function cloudsOf(sky: Sky, seconds: number, name = 'b-c'): { css: string; svg: string } {
  const weather = sky.weather
  const places = (weather === undefined ? undefined : BY_WEATHER[weather]) ?? (isDullOf(weather) ? DULL : FAIR[sky.phase])
  const drawn = places.map((place, i) => drift(place, i, { seconds, name, isScud: isDullOf(weather) && i < DRIFTS.scud.length }))

  return { css: drawn.map(one => one.css).join(''), svg: drawn.map(one => one.svg).join('') }
}

/** The cloud deck a dull `weather` hangs under, swaying on its round by the clock `seconds`; none for a fair sky. */
export const deckOf = (weather: Weather | undefined, seconds = 0): string => (weather === undefined ? '' : deck(weather, seconds))

// What falls through the air: a far layer, thin and faint, and a near one; sparse and slow, words lie over it.
const FALLS: Partial<Record<Weather, { far: number; near: number; seconds: number; isSnow: boolean }>> = {
  rain: { far: 44, near: 24, seconds: 1.4, isSnow: false },
  storm: { far: 60, near: 40, seconds: 1.0, isSnow: false },
  snow: { far: 44, near: 22, seconds: 11, isSnow: true },
}
const FALL_TOP = 300

function fallsOf(count: number, seconds: number, layer: { salt: number; isNear: boolean; isSnow: boolean }): string {
  return Array.from({ length: count }, (_, i) => {
    const x = (((i + rnd(i, layer.salt)) * W) / count).toFixed(0)
    const y = (FALL_TOP + rnd(i, layer.salt + 1) * (H - FALL_TOP - 60)).toFixed(0)
    const pace = seconds * (layer.isNear ? 0.8 : 1.15) * (0.8 + rnd(i, layer.salt + 2) * 0.4)
    const beat = `style="animation-duration:${pace.toFixed(2)}s;animation-delay:-${(rnd(i, layer.salt + 3) * pace).toFixed(2)}s"`
    if (layer.isSnow) {
      const size = layer.isNear ? 7 : 4

      return `<rect class="b-fall b-flake${layer.isNear ? ' b-fn' : ''}" x="${x}" y="${y}" width="${size}" height="${size}" ${beat}/>`
    }

    return `<path class="b-fall b-drop${layer.isNear ? ' b-dn' : ''}" d="M${x} ${y}l${layer.isNear ? '-7 26' : '-4 15'}" ${beat}/>`
  }).join('')
}

export function falling(weather: Weather | undefined): string {
  const fall = weather === undefined ? undefined : FALLS[weather]
  if (fall === undefined) return ''

  return fallsOf(fall.far, fall.seconds, { salt: 41, isNear: false, isSnow: fall.isSnow }) + fallsOf(fall.near, fall.seconds, { salt: 45, isNear: true, isSnow: fall.isSnow })
}

// A storm lights its deck from inside now and then: faint, far, never the whole window.
export const sheetLightning = (weather: Weather | undefined, id = 'b-g-flash'): string =>
  weather === 'storm' ? `<radialGradient id="${id}"><stop offset="0" stop-color="#ECE8E1" stop-opacity=".5"/><stop offset="1" stop-color="#ECE8E1" stop-opacity="0"/></radialGradient><ellipse class="b-sheet" cx="${W * 0.68}" cy="240" rx="520" ry="200" fill="url(#${id})"/>` : ''

// Fog banks among the hills in the world, px up from the window's foot over its whole width (`wide`).
const BANKS = [[70, 120], [200, 110], [330, 90]] as const
// Banks reach this far past both edges, so their drift never shows an end.
const FOG_REACH = 400
// A haze over the whole land under the banks, thickest at the foot.
const HAZE_UP = 460

export function fogBanks(wide: number): string {
  const banks = BANKS.map(([up, tall], i) => `<rect class="b-bank" style="animation-duration:${(46 + i * 11).toFixed(0)}s;animation-delay:-${(i * 13).toFixed(0)}s" x="${-FOG_REACH}" y="${-up - tall / 2}" width="${wide + 2 * FOG_REACH}" height="${tall}" fill="url(#b-fog)"/>`).join('')

  const haze = `<linearGradient id="b-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="b-fogc" stop-opacity="0"/><stop offset="1" class="b-fogc" stop-opacity=".9"/></linearGradient><rect class="b-bank b-haze" x="0" y="${-HAZE_UP}" width="${wide}" height="${HAZE_UP}" fill="url(#b-haze)"/>`

  return `<linearGradient id="b-fog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="b-fogc" stop-opacity="0"/><stop offset=".5" class="b-fogc"/><stop offset="1" class="b-fogc" stop-opacity="0"/></linearGradient>${haze}${banks}`
}

/** Snow lying on a ridge: its crest drawn again as a pale line, `y` px up from the foot at `x`. */
export const snowCap = (y: (x: number) => number, wide: number, step: number): string =>
  `<path class="b-cap" d="M0 ${(-y(0)).toFixed(0)}${Array.from({ length: wide / step }, (_, i) => `L${(i + 1) * step} ${(-y((i + 1) * step)).toFixed(0)}`).join('')}"/>`

// How much of its ink each faint piece takes: a fog's thin deck, the snow on a crest, the snow lying on the land.
export const SHARE = { thin: 0.5, cap: 0.5, snowfield: 0.1 }
// The snow on a crest, a line this wide.
const CAP_W = 6
// The deck's lit edge in a dark window: faint, so its steps draw no line through the words.
const LIP_DARK = 0.12

// The weather's inks in one scheme (sky-palette.ts, shared with the panel's village): through the glass a cloud is
// a pale form with a lit rim and a shaded belly, the deck of a dull sky a grey band with puffs, fog a haze.
function inks(scheme: Scheme, look: SkyLook): string {
  const ink = look.ink[scheme]
  const fill = (cls: string, [color, alpha]: readonly [string, number]): string => `.${cls}{fill:${color};opacity:${alpha}}`

  return [fill('b-cloud', ink.cloud), fill('b-ct', ink.rim), fill('b-cb', ink.belly), fill('b-deck', ink.deck), fill('b-wet', ink.deck), fill('b-pale', ink.deck), fill('b-dark', ink.storm),
    `.b-thin{opacity:${(ink.deck[1] * SHARE.thin).toFixed(2)}}.b-drop{stroke:${ink.drop[0]};stroke-opacity:${ink.drop[1]}}.b-flake{fill:${ink.flake[0]};fill-opacity:${ink.flake[1]}}.b-bank{opacity:${ink.fog[1]}}`,
    `.b-fogc{stop-color:${ink.fog[0]}}.b-cap{fill:none;stroke:${ink.flake[0]};stroke-width:${CAP_W};opacity:${(ink.flake[1] * SHARE.cap).toFixed(2)}}.b-snowfield{fill:${ink.flake[0]};opacity:${(ink.flake[1] * SHARE.snowfield).toFixed(2)}}`].join('')
}

/** The weather's inks in `look`, for a light window and, under the media rule, a dark one. */
export const weatherInkCss = (look: SkyLook): string => `${inks('light', look)}.b-lip{fill:#000;opacity:.06}
@media (prefers-color-scheme: dark){${inks('dark', look)}.b-lip{fill:${look.ink.dark.rim[0]};opacity:${LIP_DARK}}}
`

/** The weather's loops. */
export const weatherCss = `.b-scud{opacity:.8}.b-dn{stroke-width:2.6}.b-fn{opacity:.9}.b-flake{animation-name:b-snow}
@keyframes b-snow{0%{transform:translate(0,-70px);opacity:0}20%,80%{opacity:.9}50%{transform:translate(16px,0)}100%{transform:translate(-8px,70px);opacity:0}}
.b-sheet{opacity:0;animation:b-sheet 13s linear infinite}@keyframes b-sheet{0%,86%,100%{opacity:0}87.5%{opacity:.55}88.5%{opacity:.1}90%{opacity:.35}}
.b-sway{animation:b-sway ${DECK_SWAY_S}s ease-in-out infinite}@keyframes b-sway{50%{transform:translateX(-140px)}}
.b-bank{animation:b-bank 50s ease-in-out infinite alternate}.b-haze{animation:none}@keyframes b-bank{to{transform:translateX(120px)}}
`
