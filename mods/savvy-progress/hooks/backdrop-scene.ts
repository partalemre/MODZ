import type { CrabMood } from '../types'
import { rnd, SKY } from './strip-land'
import type { Phase, Sky } from './sun'
import type { Weather } from './weather'

// The session strip's world drawn behind the whole conversation (a look's backdrop, `$.theme.set`): the same sky
// by the hour and the same weather as the strip, far hills along the foot of the window, and what the session is
// doing said by the sky itself: while a turn runs embers rise from behind the hills and the horizon glows, an
// answered turn leaves a moss glow there, a failed one a flare glow. No figures: words sit over all of it.
// A new drawing starts every loop again, so the clouds are placed by the clock (`at`): made again a moment later,
// the drawing shows them where they had got to, and nothing jumps when the hour, the weather or the mood moves.

/** The scene's name in `$.theme.set`: the skins mod names it, this mod draws it. */
export const SKY_SCENE = 'modz-sky'
/** The world's name the same way (`/skin world on`): the sky with the land and the session's scene at the window's foot. */
export const WORLD_SCENE = 'modz-world'

const W = 1600
const H = 1000
const HORIZON = 868
// How much of the strip's sky wash the window takes: words lie over it, so far less than the strip's own panel.
const WASH = { dark: 0.5, light: 0.3 }
// The sun's and the moon's way: up from the left horizon, highest halfway, down to the right one.
// It rises and sets on the far ridge (the hills are sheer, so a disc behind them would show through), and stays low
// enough at noon to be in view in a window twice as wide as it is tall, which crops the top of the drawing.
const ARC = { side: 120, high: 240, clear: 6 }
// The sun's place moves in steps this coarse, so the drawing is made again a couple of times an hour, not every few minutes.
const ARC_STEPS = 24

// Three ranges, each nearer one lower and darker: the far ones carry the sky's light, the near one the pines.
export const farY = (x: number): number => HORIZON - 58 + 34 * Math.sin(x / 330 + 2.4) + 12 * Math.sin(x / 140 + 0.9)
const midY = (x: number): number => HORIZON - 16 + 24 * Math.sin(x / 260 + 5.1) + 9 * Math.sin(x / 96 + 1.7)
const nearY = (x: number): number => HORIZON + 24 + 20 * Math.sin(x / 210 + 0.2) + 9 * Math.sin(x / 88 + 2)

const STEP = 20
const under = (y: (x: number) => number): string => {
  const points = Array.from({ length: W / STEP + 1 }, (_, i) => `L${i * STEP} ${y(i * STEP).toFixed(1)}`).join('')

  return `M0 ${H}${points}L${W} ${H}Z`
}

const box = (cls: string, at: readonly [x: number, y: number, w: number, h: number]): string =>
  `<rect class="${cls}" x="${at[0]}" y="${at[1]}" width="${at[2]}" height="${at[3]}"/>`

// A pine as the strip draws it, from its foot at (0, 0).
const PINE = [
  [-1, -2, 2, 2],
  [-4, -5, 8, 3],
  [-3, -8, 6, 3],
  [-2, -11, 4, 3],
  [-1, -13, 2, 2],
] as const
const PINES = { every: 78, skip: 0.3, size: 2.2, grow: 1.9 }

const pines = (): string => {
  let out = ''
  for (let i = 0; 30 + i * PINES.every < W - 20; i += 1) {
    if (rnd(i, 21) < PINES.skip) continue
    const x = 30 + i * PINES.every + rnd(i, 22) * 60
    const size = PINES.size + rnd(i, 23) * PINES.grow
    out += `<g transform="translate(${x.toFixed(0)},${(nearY(x) + 2).toFixed(0)}) scale(${size.toFixed(2)})">${PINE.map(at => box('b-pine', at)).join('')}</g>`
  }

  return out
}

const STARS = 64
const stars = (): string =>
  Array.from({ length: STARS }, (_, i) => {
    const size = rnd(i, 26) > 0.72 ? 3.4 : 2.2
    // One star in three twinkles, each on its own slow beat.
    const beat = i % 3 === 0 ? ` class="b-tw" style="animation-duration:${5 + (i % 5)}s;animation-delay:-${(rnd(i, 27) * 9).toFixed(1)}s"` : ''

    return `<rect${beat} x="${(20 + rnd(i, 24) * (W - 40)).toFixed(0)}" y="${(16 + rnd(i, 25) * (HORIZON - 150)).toFixed(0)}" width="${size}" height="${size}" opacity="${(0.35 + rnd(i, 28) * 0.5).toFixed(2)}"/>`
  }).join('')

const CLOUD = { scale: 4, width: 104 }
// Where the clouds hang, as a share of the width and a height: a few on a fair day, a sky full when it is dull.
const CLOUDS = {
  day: [[0.12, 170], [0.47, 120], [0.8, 215]],
  low: [[0.28, 250], [0.72, 180]],
  dull: [[0.03, 140], [0.18, 232], [0.33, 110], [0.5, 206], [0.65, 128], [0.8, 248], [0.93, 166]],
} as const
// How long a cloud takes to cross the window and come round again: slow enough to sit under words.
const CROSS_S = 480
const TRAVEL = W + CLOUD.width

// A cloud drifts right, leaves the window and comes back in from the left to where it is drawn: its resting place.
// The step back happens in one stroke while it is out of sight on both sides. `seconds`: how far into its round it is.
const cloud = (place: readonly [at: number, y: number], i: number, seconds: number): { css: string; svg: string } => {
  const x = Math.round(W * place[0])
  const out = (((W - x) / TRAVEL) * 100).toFixed(2)
  const shape = box('b-cloud', [0, 4, 26, 5]) + box('b-cloud', [5, 0, 12, 5]) + box('b-cloud', [15, 2, 7, 3])

  return {
    css: `.b-c${i}{animation:b-c${i} ${CROSS_S}s linear -${seconds}s infinite}@keyframes b-c${i}{${out}%{transform:translateX(${W - x}px);animation-timing-function:steps(1,end)}${(Number(out) + 0.01).toFixed(2)}%{transform:translateX(${-x - CLOUD.width}px)}}`,
    svg: `<g class="b-c${i}"><g transform="translate(${x},${place[1]}) scale(${CLOUD.scale})">${shape}</g></g>`,
  }
}

// Weather that greys the whole sky: the sun or the moon only glimmers through, and no stars.
const isDullOf = (weather: Weather | undefined): boolean => weather !== undefined && weather !== 'clear' && weather !== 'cloudy'

const cloudsOf = (sky: Sky, seconds: number): { css: string; svg: string } => {
  const fair = sky.phase === 'night' ? [] : sky.phase === 'day' ? CLOUDS.day : CLOUDS.low
  const places = sky.weather === 'clear' ? [] : isDullOf(sky.weather) ? CLOUDS.dull : fair
  const drawn = places.map((place, i) => cloud(place, i, seconds))

  return { css: drawn.map(one => one.css).join(''), svg: drawn.map(one => one.svg).join('') }
}

const SUN = { day: '#F5C542', low: '#F08A4B', moon: '#E8E6DA' }
// The crescent's reach from its middle, as it is drawn, and how far each light's glow reaches.
const MOON_R = 23
const MOON_GLOW = 70
const SUN_GLOW = 4.2

// A soft round glow of one colour. A gradient reads `currentColor` from itself, not from the shape it fills, so each glow names its own.
const glowDef = (id: string, color: string): string =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity=".4"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`

// The sun by day, lower and warmer at dawn and dusk, a crescent moon at night, each in a soft glow.
function lightOf(sky: Sky): string {
  const at = Math.round(sky.at * ARC_STEPS) / ARC_STEPS
  const [r, color] = sky.phase === 'night' ? [MOON_R, SUN.moon] : sky.phase === 'day' ? [22, SUN.day] : [30, SUN.low]
  const x = Math.round(ARC.side + at * (W - 2 * ARC.side))
  const low = farY(x) - r - ARC.clear
  const y = Math.round(low - (low - ARC.high) * Math.sin(Math.PI * at))
  const glow = (reach: number): string => `${glowDef('b-g-sun', color)}<circle cx="${x}" cy="${y}" r="${reach}" fill="url(#b-g-sun)"/>`
  if (sky.phase === 'night') {
    return `${glow(MOON_GLOW)}<path class="b-sun b-moon" transform="translate(${x},${y}) scale(3.2)" d="M0-7a7 7 0 1 0 7 7 5.4 5.4 0 0 1-7-7z"/>`
  }

  return `${glow(r * SUN_GLOW)}<circle class="b-sun" cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`
}

// What the session's last word leaves on the horizon: the colour of live work, of a finished turn, of a failed one.
const MOOD: Partial<Record<CrabMood, string>> = { working: '#E58A5F', happy: '#6FC593', worried: '#F2727F' }

const EMBERS = 18
// Embers rise from behind the hills while a turn runs; at rest (and with motion reduced) none is drawn.
const embers = (): string =>
  Array.from({ length: EMBERS }, (_, i) => {
    const x = (40 + ((i + rnd(i, 31)) * (W - 80)) / EMBERS).toFixed(0)
    const size = rnd(i, 32) > 0.6 ? 6 : 4
    const beat = `animation-duration:${(6 + rnd(i, 33) * 5).toFixed(1)}s;animation-delay:-${(rnd(i, 34) * 11).toFixed(1)}s`

    return `<rect class="b-em" x="${x}" y="${(midY(Number(x)) - 6).toFixed(0)}" width="${size}" height="${size}" style="${beat};--b-rise:${(-150 - rnd(i, 35) * 170).toFixed(0)}px"/>`
  }).join('')

// What falls through the air, sparse and slow: words lie over it.
const FALLS: Partial<Record<Weather, { count: number; seconds: number; isSnow: boolean }>> = {
  rain: { count: 30, seconds: 1.5, isSnow: false },
  storm: { count: 44, seconds: 1.2, isSnow: false },
  snow: { count: 36, seconds: 11, isSnow: true },
}

const falling = (weather: Weather | undefined): string => {
  const fall = weather === undefined ? undefined : FALLS[weather]
  if (fall === undefined) return ''

  return Array.from({ length: fall.count }, (_, i) => {
    const x = (((i + rnd(i, 41)) * W) / fall.count).toFixed(0)
    const y = (rnd(i, 42) * (HORIZON - 120)).toFixed(0)
    const beat = `style="animation-duration:${(fall.seconds * (0.8 + rnd(i, 43) * 0.4)).toFixed(2)}s;animation-delay:-${(rnd(i, 44) * fall.seconds).toFixed(2)}s"`

    return fall.isSnow ? `<rect class="b-fall b-flake" x="${x}" y="${y}" width="4" height="4" ${beat}/>` : `<path class="b-fall b-drop" d="M${x} ${y}l-5 16" ${beat}/>`
  }).join('')
}

const css = (phase: Phase, moving: string): string => {
  const { light, dark } = SKY[phase]

  return `<style>:root{color-scheme:light dark}
.b-s0{stop-color:${light[0]}}.b-s1{stop-color:${light[1]}}.b-sky{opacity:${(light[2] * WASH.light).toFixed(2)}}
.b-far{fill:#000;opacity:.04}.b-mid{fill:#000;opacity:.05}.b-near{fill:#000;opacity:.07}.b-pine{fill:#000;opacity:.2}
.b-cloud{fill:#fff;opacity:.9}.b-star{fill:#fff;opacity:0}.b-sun{opacity:.5}.b-hz{opacity:.16}.b-veil{fill:#000;opacity:.05}
.b-drop{stroke:#4F6F96}.b-flake{fill:#7C8FA6}.b-moon{fill:#7C88B0}
@media (prefers-color-scheme: dark){.b-s0{stop-color:${dark[0]}}.b-s1{stop-color:${dark[1]}}.b-sky{opacity:${(dark[2] * WASH.dark).toFixed(2)}}
.b-far{fill:#fff;opacity:.03}.b-mid{fill:#000;opacity:.22}.b-near{fill:#000;opacity:.42}.b-pine{fill:#000;opacity:.55}
.b-cloud{opacity:.1}.b-star{opacity:1}.b-sun{opacity:.55}.b-hz{opacity:.26}.b-veil{opacity:.22}
.b-drop{stroke:#A9C2E0}.b-flake{fill:#fff}.b-moon{fill:${SUN.moon}}}
.b-art{shape-rendering:crispEdges}
.b-em{fill:#E58A5F;opacity:0;animation:b-em 8s ease-out infinite}
@keyframes b-em{0%{transform:translateY(0);opacity:0}12%{opacity:.85}100%{transform:translateY(var(--b-rise));opacity:0}}
.b-tw{animation:b-tw 6s ease-in-out infinite}@keyframes b-tw{50%{opacity:.15}}
.b-breath{animation:b-breath 6s ease-in-out infinite}@keyframes b-breath{50%{opacity:.5}}
.b-fall{opacity:.5;animation:b-fall 1.5s linear infinite}.b-drop{fill:none;stroke-width:2;stroke-linecap:round}
@keyframes b-fall{0%{transform:translate(18px,-60px);opacity:0}15%,85%{opacity:.5}100%{transform:translate(-18px,60px);opacity:0}}
.b-in{animation:b-in 1.4s ease-out backwards}@keyframes b-in{from{opacity:0}}
${moving}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
</style>`
}

// The sky's colour gathers low over the hills and is gone by the middle of the window, where the words are: the top
// keeps the app's own ground.
const SKY_DEF = `<linearGradient id="b-sky" x1="0" y1="0" x2="0" y2="1"><stop class="b-s0" offset=".26" stop-opacity="0"/><stop class="b-s0" offset=".64" stop-opacity=".6"/><stop class="b-s1" offset="${(HORIZON / H).toFixed(2)}"/></linearGradient>`

/** `at`: the clock in ms, which only places the clouds on their round; without it they start where they are drawn. */
export type BackdropSpec = { sky: Sky; mood: CrabMood; at?: number }

/** What the drawing shows, the clouds' place aside: while this stays the same, the drawing on screen is kept. */
export const backdropKey = ({ sky, mood }: BackdropSpec): string => [sky.phase, Math.round(sky.at * ARC_STEPS), sky.weather ?? '', mood].join(' ')

const SECOND_MS = 1000

/** The window's backdrop under `sky` in `mood`: one drawing for light and dark windows, the same for the same spec. */
export function backdropSvg({ sky, mood, at = 0 }: BackdropSpec): string {
  const isWorking = mood === 'working'
  const isDull = isDullOf(sky.weather)
  const clouds = cloudsOf(sky, Math.floor(at / SECOND_MS) % CROSS_S)
  const tint = MOOD[mood]
  const horizon = tint === undefined ? '' : `${glowDef('b-g-mood', tint)}<ellipse class="b-hz${isWorking ? ' b-breath' : ' b-in'}" cx="${W / 2}" cy="${HORIZON}" rx="${W * 0.6}" ry="170" fill="url(#b-g-mood)"/>`
  const heavens = `${sky.phase === 'night' && !isDull ? `<g class="b-star">${stars()}</g>` : ''}<g${isDull ? ' opacity=".35"' : ''}>${lightOf(sky)}</g>${isDull ? `<rect class="b-veil" width="${W}" height="${H}"/>` : ''}${clouds.svg}`
  const land = `<path class="b-far" d="${under(farY)}"/>${horizon}<path class="b-mid" d="${under(midY)}"/>${isWorking ? embers() : ''}<path class="b-near" d="${under(nearY)}"/>${pines()}`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMax slice">${css(sky.phase, clouds.css)}<defs>${SKY_DEF}</defs><g class="b-art"><rect class="b-sky" width="${W}" height="${H}" fill="url(#b-sky)"/>${heavens}${land}${falling(sky.weather)}</g></svg>`
}

// ---------------------------------------------------------------------------
// The world: the same sky, with the land at the window's foot; the session's own scene stands over it in the strip
// above the prompt (strip-scene.ts, open). The sky fills the window whatever its shape; the land is measured in real
// pixels up from the window's bottom edge, since that is where the message box sits at every window size.

// Px above the window's bottom edge: the ground runs just over the message box, and the land is drawn this far right
// (a wider window shows sky there).
const FOOT = { ground: 150, wide: 3200 }
const RIDGE_STEP = 24

// Three ranges behind the crabs, heights in px above the window's foot: the near one crests about at their heads.
const worldFar = (x: number): number => FOOT.ground + 150 + 30 * Math.sin(x / 330 + 2.4) + 11 * Math.sin(x / 140 + 0.9)
const worldMid = (x: number): number => FOOT.ground + 100 + 22 * Math.sin(x / 260 + 5.1) + 8 * Math.sin(x / 96 + 1.7)
const worldNear = (x: number): number => FOOT.ground + 52 + 14 * Math.sin(x / 210 + 0.2) + 6 * Math.sin(x / 88 + 2)

const worldUnder = (y: (x: number) => number): string => {
  const points = Array.from({ length: FOOT.wide / RIDGE_STEP + 1 }, (_, i) => `L${i * RIDGE_STEP} ${(-y(i * RIDGE_STEP)).toFixed(0)}`).join('')

  return `M0 0${points}L${FOOT.wide} 0Z`
}

const PINE_D = PINE.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h${-w}z`).join('')
const WORLD_PINES = { every: 104, skip: 0.28, size: 2.4, grow: 2.2 }

const worldPines = (): string => {
  let out = ''
  for (let i = 0; 30 + i * WORLD_PINES.every < FOOT.wide; i += 1) {
    if (rnd(i, 51) < WORLD_PINES.skip) continue
    const x = 30 + i * WORLD_PINES.every + rnd(i, 52) * 70
    out += `<path class="b-pine" transform="translate(${x.toFixed(0)},${(2 - worldNear(x)).toFixed(0)}) scale(${(WORLD_PINES.size + rnd(i, 53) * WORLD_PINES.grow).toFixed(2)})" d="${PINE_D}"/>`
  }

  return out
}

// Embers across the window's width, as shares of it: they rise from behind the middle range.
const worldEmbers = (): string =>
  Array.from({ length: EMBERS }, (_, i) => {
    const size = rnd(i, 32) > 0.6 ? 6 : 4
    const beat = `animation-duration:${(6 + rnd(i, 33) * 5).toFixed(1)}s;animation-delay:-${(rnd(i, 34) * 11).toFixed(1)}s`

    return `<rect class="b-em" x="${(((i + rnd(i, 31)) * 100) / EMBERS).toFixed(1)}%" y="${-(worldMid(i * 97) + 4).toFixed(0)}" width="${size}" height="${size}" style="${beat};--b-rise:${(-150 - rnd(i, 35) * 170).toFixed(0)}px"/>`
  }).join('')

// A layer measured up from the window's bottom edge: its own origin is that edge's left end, y grows downward.
const fromFoot = (inner: string): string => `<svg x="0" y="100%" width="100%" height="1" overflow="visible">${inner}</svg>`

/** The window's backdrop with the land at its foot: one drawing for light and dark windows. Its key is `backdropKey`. */
export function worldSvg({ sky, mood, at = 0 }: BackdropSpec): string {
  const isWorking = mood === 'working'
  const isDull = isDullOf(sky.weather)
  const clouds = cloudsOf(sky, Math.floor(at / SECOND_MS) % CROSS_S)
  const tint = MOOD[mood]
  const glow = tint === undefined ? '' : `${glowDef('b-g-mood', tint)}<ellipse class="b-hz${isWorking ? ' b-breath' : ' b-in'}" cx="50%" cy="${-worldMid(0)}" rx="62%" ry="170" fill="url(#b-g-mood)"/>`
  const heavens = `${sky.phase === 'night' && !isDull ? `<g class="b-star">${stars()}</g>` : ''}<g${isDull ? ' opacity=".35"' : ''}>${lightOf(sky)}</g>${isDull ? `<rect class="b-veil" width="${W}" height="${H}"/>` : ''}${clouds.svg}`
  const air = `<svg width="100%" height="100%" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice"><g class="b-art"><rect class="b-sky" width="${W}" height="${H}" fill="url(#b-sky)"/>${heavens}${falling(sky.weather)}</g></svg>`
  const land = fromFoot(`<g class="b-art"><path class="b-far" d="${worldUnder(worldFar)}"/>${glow}<path class="b-mid" d="${worldUnder(worldMid)}"/>${isWorking ? worldEmbers() : ''}<path class="b-near" d="${worldUnder(worldNear)}"/>${worldPines()}</g>`)

  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">${css(sky.phase, clouds.css)}<defs>${SKY_DEF}</defs>${air}${land}</svg>`
}
