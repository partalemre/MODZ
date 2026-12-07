import { changeCss, flashSvg, isFirstFlash, lightKind } from './backdrop-change'
import type { Was } from './backdrop-change'
import { cloudsOf, deckOf, falling, H, isDullOf, sheetLightning, W } from './backdrop-weather'
import { rnd, SKY } from './strip-land'
import type { Phase, Sky } from './sun'

// The air of the backdrop (backdrop-scene.ts): the wash of the hour, stars, the sun or the moon, the weather's veil,
// clouds and what falls; while the sky is changing, the old air too, on its way out (backdrop-change.ts).

export const HORIZON = 868
// How much of the strip's sky wash the window takes: words lie over it, so far less than the strip's own panel.
const WASH = { dark: 0.5, light: 0.3 }
// The sun's and the moon's way: up from the left horizon, highest halfway, down to the right one.
// It rises and sets on the far ridge (the hills are sheer, so a disc behind them would show through), and stays low
// enough at noon to be in view in a window twice as wide as it is tall, which crops the top of the drawing.
const ARC = { side: 120, high: 240, clear: 6 }
// The sun's place moves in steps this coarse, so the drawing is made again a couple of times an hour, not every few minutes.
export const ARC_STEPS = 24

/** The far range of the sky backdrop, which the sun rises from and sets behind. */
export const farY = (x: number): number => HORIZON - 58 + 34 * Math.sin(x / 330 + 2.4) + 12 * Math.sin(x / 140 + 0.9)

const STARS = 64
const stars = (): string =>
  Array.from({ length: STARS }, (_, i) => {
    const size = rnd(i, 26) > 0.72 ? 3.4 : 2.2
    // One star in three twinkles, each on its own slow beat.
    const beat = i % 3 === 0 ? ` class="b-tw" style="animation-duration:${5 + (i % 5)}s;animation-delay:-${(rnd(i, 27) * 9).toFixed(1)}s"` : ''

    return `<rect${beat} x="${(20 + rnd(i, 24) * (W - 40)).toFixed(0)}" y="${(16 + rnd(i, 25) * (HORIZON - 150)).toFixed(0)}" width="${size}" height="${size}" opacity="${(0.35 + rnd(i, 28) * 0.5).toFixed(2)}"/>`
  }).join('')

export const SUN = { day: '#F5C542', low: '#F08A4B', moon: '#E8E6DA' }
// The crescent's reach from its middle, as it is drawn, and how far each light's glow reaches.
const MOON_R = 23
const MOON_GLOW = 70
const SUN_GLOW = 4.2

// A soft round glow of one colour. A gradient reads `currentColor` from itself, not from the shape it fills, so each glow names its own.
export const glowDef = (id: string, color: string): string =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity=".4"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`

const lookOf = (sky: Sky): readonly [r: number, color: string] => (sky.phase === 'night' ? [MOON_R, SUN.moon] : sky.phase === 'day' ? [22, SUN.day] : [30, SUN.low])

/** Where the sun (by night the moon) stands, its middle in viewBox units. */
export function lightPlace(sky: Sky): { x: number; y: number } {
  const at = Math.round(sky.at * ARC_STEPS) / ARC_STEPS
  const [r] = lookOf(sky)
  const x = Math.round(ARC.side + at * (W - 2 * ARC.side))
  const low = farY(x) - r - ARC.clear

  return { x, y: Math.round(low - (low - ARC.high) * Math.sin(Math.PI * at)) }
}

// The sun by day, lower and warmer at dawn and dusk, a crescent moon at night, each in a soft glow. `id` names its glow.
function lightOf(sky: Sky, id: string): string {
  const [r, color] = lookOf(sky)
  const { x, y } = lightPlace(sky)
  const glow = (reach: number): string => `${glowDef(id, color)}<circle cx="${x}" cy="${y}" r="${reach}" fill="url(#${id})"/>`
  if (sky.phase === 'night') {
    return `${glow(MOON_GLOW)}<path class="b-sun b-moon" transform="translate(${x},${y}) scale(3.2)" d="M0-7a7 7 0 1 0 7 7 5.4 5.4 0 0 1-7-7z"/>`
  }

  return `${glow(r * SUN_GLOW)}<circle class="b-sun" cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`
}

// The wash in a dark window: the strip's sky is blue by day, which over the Mürekkep ground reads as a cold cast, so
// the backdrop's day is a warm grey haze and its dawn and dusk glow low and warm. A dull sky is grey whatever the hour.
type Wash = readonly [top: string, horizon: string, opacity: number]
const DARK: Record<Phase | 'dull', Wash> = {
  dawn: ['#3A3046', '#B9806A', 0.42],
  day: ['#4A4652', '#A39A8C', 0.4],
  dusk: ['#2E2440', '#C0694A', 0.46],
  night: ['#05040A', '#15131E', 0.78],
  dull: ['#24222B', '#4C4854', 0.5],
}
const LIGHT_DULL: Wash = ['#C9C5CE', '#E4E0E6', 0.95]

/** The wash of `sky` under class names starting with `name` (`b-s` now, `b-w` for the one fading out). */
export function washCss(sky: Sky, name: 'b-s' | 'b-w'): string {
  const isDull = isDullOf(sky.weather)
  // A light window keeps its night dark under any weather.
  const light = isDull && sky.phase !== 'night' ? LIGHT_DULL : SKY[sky.phase].light
  const dark = DARK[isDull ? 'dull' : sky.phase]
  const strength = name === 'b-s' ? (scheme: number) => `.b-sky{opacity:${scheme.toFixed(2)}}` : (scheme: number) => `.b-was{--b-was:${scheme.toFixed(2)}}`

  return `.${name}0{stop-color:${light[0]}}.${name}1{stop-color:${light[1]}}${strength(light[2] * WASH.light)}
@media (prefers-color-scheme: dark){.${name}0{stop-color:${dark[0]}}.${name}1{stop-color:${dark[1]}}${strength(dark[2] * WASH.dark)}}`
}

// The sky's colour gathers low over the hills and is gone by the middle of the window, where the words are: the top
// keeps the app's own ground.
export const washDef = (id: string, name: 'b-s' | 'b-w'): string =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop class="${name}0" offset=".26" stop-opacity="0"/><stop class="${name}0" offset=".64" stop-opacity=".6"/><stop class="${name}1" offset="${(HORIZON / H).toFixed(2)}"/></linearGradient>`

// The air of one sky, piece by piece, in the order drawn; `names` keep an old sky's classes and ids apart from the new.
type Names = { cloud: string; glow: string; flash: string }
const NOW: Names = { cloud: 'b-c', glow: 'b-g-sun', flash: 'b-g-flash' }
const OLD: Names = { cloud: 'b-o', glow: 'b-g-was', flash: 'b-g-wflash' }
// Which group brings each piece in while the sky changes (backdrop-change.ts); the light has its own.
const COMES_IN = { stars: 'b-new', veil: 'b-new', deck: 'b-cin', drifts: 'b-cin', sheet: 'b-cin', falls: 'b-fin' } as const
type Piece = keyof typeof COMES_IN

function airOf(sky: Sky, seconds: number, names: Names): { css: string; light: string; pieces: Record<Piece, string> } {
  const isDull = isDullOf(sky.weather)
  const drifts = cloudsOf(sky, seconds, names.cloud)

  return {
    css: drifts.css,
    light: `<g${isDull ? ' opacity=".35"' : ''}>${lightOf(sky, names.glow)}</g>`,
    pieces: {
      stars: sky.phase === 'night' && !isDull ? `<g class="b-star">${starField}</g>` : '',
      veil: isDull ? `<rect class="b-veil" width="${W}" height="${H}"/>` : '',
      deck: deckOf(sky.weather),
      drifts: drifts.svg,
      sheet: sheetLightning(sky.weather, names.flash),
      falls: falling(sky.weather),
    },
  }
}
const starField = stars()
const PIECES = Object.keys(COMES_IN) as Piece[]

/** The air over the sky's wash: `seconds` places the clouds on their round; `was`, while set, the sky moving on from. */
export function heavens(sky: Sky, timing: { seconds: number; at: number; was?: Was | undefined }): { css: string; svg: string } {
  const now = airOf(sky, timing.seconds, NOW)
  const { was } = timing
  const steady = (light: string): string => PIECES.map((piece, i) => (i === 2 ? light : '') + now.pieces[piece]).join('')
  if (was === undefined) return { css: now.css, svg: steady(now.light) }
  const from = was.sky
  // A piece both skies share (a deck through a change of hour, the stars through one of weather) stays as it is:
  // only what differs moves, which also keeps the drawing short.
  const same = airOf(from, timing.seconds, NOW).pieces
  const old = airOf(from, timing.seconds, OLD)
  const isShared = (piece: Piece): boolean => same[piece] === now.pieces[piece]
  const isWash = from.phase !== sky.phase || isDullOf(from.weather) !== isDullOf(sky.weather)
  const shift = { x: lightPlace(sky).x - lightPlace(from).x, y: lightPlace(sky).y - lightPlace(from).y }
  const css = changeCss({ from, to: sky, elapsed: (timing.at - was.at) / 1000, shift, isWash })
  const gone = PIECES.filter(piece => !isShared(piece) && old.pieces[piece] !== '').map(piece => old.pieces[piece]).join('')
  const coming = PIECES.map((piece, i) => {
    const light = i === 2 ? `<g class="b-lt">${now.light}</g>` : ''
    const drawn = now.pieces[piece]

    return light + (isShared(piece) || drawn === '' ? drawn : `<g class="${COMES_IN[piece]}">${drawn}</g>`)
  }).join('')
  const set = lightKind(from) === lightKind(sky) ? '' : `<g class="b-set">${old.light}</g>`
  const wash = isWash ? `${washDef('b-was', 'b-w')}<rect class="b-was" width="${W}" height="${H}" fill="url(#b-was)"/>` : ''
  const svg = `${wash}${gone === '' ? '' : `<g class="b-wold">${gone}</g>`}${set}${coming}${isFirstFlash(from, sky) ? flashSvg(W, H) : ''}`

  return { css: now.css + (gone === '' ? '' : old.css) + (isWash ? washCss(from, 'b-w') : '') + css, svg }
}
