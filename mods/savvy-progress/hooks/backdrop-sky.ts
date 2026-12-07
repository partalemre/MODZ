import { changeCss, flashSvg, isFirstFlash, lightKind } from './backdrop-change'
import type { Was } from './backdrop-change'
import { cloudsOf, deckOf, falling, H, sheetLightning, W } from './backdrop-weather'
import { TIDEMARK_LOOK } from './sky-look'
import type { SkyLook } from './sky-look'
import { isDullOf } from './sky-palette'
import type { Tint } from './sky-palette'
import { rnd } from './strip-land'
import type { Sky } from './sun'

// The air of the backdrop (backdrop-scene.ts): the wash of the hour, stars, the sun or the moon, the weather's veil,
// clouds and what falls; while the sky is changing, the old air too, on its way out (backdrop-change.ts). The wash's
// colours come from sky-palette.ts, which the modz panel's village shares; where a scene puts its wash and its light
// is the scene's own (`Frame`): the sky lays its wash in its picture, the world in the window's own pixels; both lay
// the light in the window's own pixels.

export const HORIZON = 868
// The sun's and the moon's way, in the window's own px from its top left corner: low on the left, highest halfway,
// low again on the right. The backdrop lies under the whole window, side list and right panel included, and no
// drawing can know whether they are open; so the way keeps to the part of the chat every layout shows: a window
// 1100 pt wide with a 280 pt list and a 490 pt panel still shows 280–610 pt, and the biggest disc (30) stays inside
// it. Measured from the top, it stays in the upper sky: under the title bar (52) at noon, and at its lowest well over
// the far hills of a 700 pt window (crest 359 pt down) and the message box and its scene at the foot.
// Opening or closing a panel moves nothing: the drawing stays the same.
const WAY = { from: 340, to: 560, high: 100, low: 240 }
// The sun's place moves in steps this coarse, so the drawing is made again a couple of times an hour, not every few minutes.
export const ARC_STEPS = 24

/** The far range of the sky backdrop's hills. */
export const farY = (x: number): number => HORIZON - 58 + 34 * Math.sin(x / 330 + 2.4) + 12 * Math.sin(x / 140 + 0.9)

const STARS = 64
// Stars keep to the upper part of the sky, where no hill and little text is.
const STAR_REACH = 0.62
const stars = (): string =>
  Array.from({ length: STARS }, (_, i) => {
    const size = rnd(i, 26) > 0.72 ? 3.4 : 2.2
    // One star in three twinkles, each on its own slow beat.
    const beat = i % 3 === 0 ? ` class="b-tw" style="animation-duration:${5 + (i % 5)}s;animation-delay:-${(rnd(i, 27) * 9).toFixed(1)}s"` : ''

    return `<rect${beat} x="${(20 + rnd(i, 24) * (W - 40)).toFixed(0)}" y="${(16 + rnd(i, 25) * HORIZON * STAR_REACH).toFixed(0)}" width="${size}" height="${size}" opacity="${(0.45 + rnd(i, 28) * 0.5).toFixed(2)}"/>`
  }).join('')

// Now and then a shooting star crosses the upper left sky, where the chat shows in every layout: once a round, for
// the round's last second and a half. Placed on its round by the clock like the clouds, so a drawing made again (a
// turn starting) neither fires it nor holds it back. At rest, and with motion reduced, it is not seen.
const METEOR = { round: 97, x: 560, y: 110 }
const meteor = (seconds: number): string =>
  `<path class="b-meteor" style="animation-delay:-${seconds % METEOR.round}s" d="M${METEOR.x} ${METEOR.y}l46-18"/>`
export const meteorCss = `.b-meteor{fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;opacity:0;animation:b-meteor ${METEOR.round}s linear infinite}
@keyframes b-meteor{0%,98.4%{opacity:0;transform:none}98.9%{opacity:.7}100%{opacity:0;transform:translate(-170px,66px)}}`

// The light's glow breathes on this beat, placed on it by the clock so a drawing made again does not restart it.
const GLOW_S = 11
const glowCss = (seconds: number): string => `.b-glow{animation:b-glow ${GLOW_S}s ease-in-out -${seconds % GLOW_S}s infinite}@keyframes b-glow{50%{opacity:.6}}`

export const SUN = { day: '#F5C542', low: '#F08A4B', moon: '#E8E6DA' }
// The crescent's reach from its middle, as it is drawn, and how far each light's glow reaches.
const MOON_R = 23
const MOON_GLOW = 70
const SUN_GLOW = 4.2

// A soft round glow of one colour. A gradient reads `currentColor` from itself, not from the shape it fills, so each glow names its own.
export const glowDef = (id: string, color: string): string =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity=".4"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`

/** The light's size and colour: a crescent moon at night, a sun by day, lower, bigger and warmer at dawn and dusk. */
export const lookOf = (sky: Sky): readonly [r: number, color: string] => {
  if (sky.phase === 'night') return [MOON_R, SUN.moon]

  return sky.phase === 'day' ? [22, SUN.day] : [30, SUN.low]
}

/** Where the sun (by night the moon) stands: its middle in the window's px from the top left corner. */
export function lightPlace(sky: Sky): { x: number; y: number } {
  const at = Math.round(sky.at * ARC_STEPS) / ARC_STEPS

  return { x: Math.round(WAY.from + at * (WAY.to - WAY.from)), y: Math.round(WAY.low - (WAY.low - WAY.high) * Math.sin(Math.PI * at)) }
}

/** The sun or the moon in its glow with its middle at (`x`, `y`); `id` names its glow, which breathes slowly. */
export function lightAt(sky: Sky, id: string, at: { x: number; y: number }): string {
  const [r, color] = lookOf(sky)
  const { x, y } = at
  const glow = (reach: number): string => `${glowDef(id, color)}<circle class="b-glow" cx="${x}" cy="${y}" r="${reach}" fill="url(#${id})"/>`
  if (sky.phase === 'night') return `${glow(MOON_GLOW)}<path class="b-sun b-moon" transform="translate(${x},${y}) scale(3.2)" d="M0-7a7 7 0 1 0 7 7 5.4 5.4 0 0 1-7-7z"/>`

  return `${glow(r * SUN_GLOW)}<circle class="b-sun" cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`
}

// How much of the horizon's tint the band holds halfway up it: the colour gathers low.
const BAND_MID = 0.3
const stopRule = (cls: string, [color, alpha]: Tint): string => `.${cls}{stop-color:${color};stop-opacity:${alpha}}`

// The wash's inks for one scheme, under class names starting with `name`: `0` the top, `1` the horizon (`q` its
// faint middle, `z` none), `h` the haze over the whole window.
function washRules(name: string, sky: Sky, scheme: 'dark' | 'light', look: SkyLook): string {
  const { top, horizon, haze } = look.wash(sky, scheme)

  return [stopRule(`${name}0`, top), stopRule(`${name}0z`, [top[0], 0]), stopRule(`${name}1`, horizon), stopRule(`${name}1q`, [horizon[0], horizon[1] * BAND_MID]), stopRule(`${name}1z`, [horizon[0], 0]), `.${name}h{fill:${haze[0]};opacity:${haze[1]}}`].join('')
}

/** The wash of `sky` in `look` under class names starting with `name` (`b-s` now, `b-w` for the one fading out). */
export const washCss = (sky: Sky, name: 'b-s' | 'b-w', look: SkyLook = TIDEMARK_LOOK): string => `${washRules(name, sky, 'light', look)}
@media (prefers-color-scheme: dark){${washRules(name, sky, 'dark', look)}}${name === 'b-w' ? '.b-was{--b-was:1}' : ''}`

/** The stops of a wash's gradient from its top: `[offset, class]`, the class from `washRules`. */
export const washStops = (name: string, stops: readonly (readonly [offset: number, cls: string])[]): string =>
  stops.map(([offset, cls]) => `<stop class="${name}${cls}" offset="${offset.toFixed(2)}"/>`).join('')

// In the sky backdrop the top's colour is gone a third of the way down and the horizon's gathers low over the hills.
const SKY_STOPS = [[0, '0'], [0.3, '0z'], [0.5, '1z'], [0.7, '1q'], [HORIZON / H, '1']] as const

/** Where a scene lays its wash: the sky backdrop in its picture, the world in the window's pixels. Both lay the
 *  light in the window's pixels (`WINDOW_LIGHT`), drawn in the window's own frame, outside any picture. */
export type Frame = {
  wash(id: string, name: 'b-s' | 'b-w'): string
  light(sky: Sky, id: string): string
  // How far the light moved between two skies, in px; only where it is the same light.
  shift(from: Sky, to: Sky): { x: number; y: number }
}

export const WINDOW_LIGHT: Pick<Frame, 'light' | 'shift'> = {
  light: (sky, id) => {
    const { x, y } = lightPlace(sky)

    return `<svg x="${x}" y="${y}" width="1" height="1" overflow="visible">${lightAt(sky, id, { x: 0, y: 0 })}</svg>`
  },
  shift: (from, to) => ({ x: lightPlace(to).x - lightPlace(from).x, y: lightPlace(to).y - lightPlace(from).y }),
}

export const SKY_FRAME: Frame = {
  wash: (id, name) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${washStops(name, SKY_STOPS)}</linearGradient><rect width="${W}" height="${H}" fill="url(#${id})"/><rect class="${name}h" width="${W}" height="${H}"/>`,
  ...WINDOW_LIGHT,
}

// The air of one sky, piece by piece, in the order drawn; `names` keep an old sky's classes and ids apart from the new.
type Names = { cloud: string; glow: string; flash: string }
const NOW: Names = { cloud: 'b-c', glow: 'b-g-sun', flash: 'b-g-flash' }
const OLD: Names = { cloud: 'b-o', glow: 'b-g-was', flash: 'b-g-wflash' }
// Which group brings each piece in while the sky changes (backdrop-change.ts); the light has its own.
const COMES_IN = { stars: 'b-new', veil: 'b-new', deck: 'b-cin', drifts: 'b-cin', sheet: 'b-cin', falls: 'b-fin' } as const
type Piece = keyof typeof COMES_IN
// The pieces under the light: a deck and clouds pass in front of it.
const BACK: readonly Piece[] = ['stars', 'veil']

function airOf(sky: Sky, timing: { seconds: number; names: Names; frame: Frame }): { css: string; light: string; pieces: Record<Piece, string> } {
  const isDull = isDullOf(sky.weather)
  const drifts = cloudsOf(sky, timing.seconds, timing.names.cloud)

  return {
    css: drifts.css + glowCss(timing.seconds),
    light: `<g${isDull ? ' opacity=".35"' : ''}>${timing.frame.light(sky, timing.names.glow)}</g>`,
    pieces: {
      stars: sky.phase === 'night' && !isDull ? `<g class="b-star">${starField}${meteor(timing.seconds)}</g>` : '',
      veil: isDull ? `<rect class="b-veil" width="${W}" height="${H}"/>` : '',
      deck: deckOf(sky.weather, timing.seconds),
      drifts: drifts.svg,
      sheet: sheetLightning(sky.weather, timing.names.flash),
      falls: falling(sky.weather),
    },
  }
}
const starField = stars()
const PIECES = Object.keys(COMES_IN) as Piece[]

/** The air in the layers a scene stacks: the old wash fading (`was`), what lies under the light, the light, what passes over it. */
export type Heavens = { css: string; was: string; back: string; light: string; front: string }

const split = (each: (piece: Piece) => string): { back: string; front: string } => ({
  back: PIECES.filter(piece => BACK.includes(piece)).map(each).join(''),
  front: PIECES.filter(piece => !BACK.includes(piece)).map(each).join(''),
})

/** The air over the sky's wash: `seconds` places the clouds on their round; `was`, while set, the sky moving on from;
 *  `look` the colours of the look in use. */
export function heavens(sky: Sky, timing: { seconds: number; at: number; was?: Was | undefined; frame: Frame; look?: SkyLook }): Heavens {
  const { frame, was, seconds } = timing
  const now = airOf(sky, { seconds, names: NOW, frame })
  if (was === undefined) return { css: now.css, was: '', light: now.light, ...split(piece => now.pieces[piece]) }
  const from = was.sky
  // A piece both skies share (a deck through a change of hour, the stars through one of weather) stays as it is:
  // only what differs moves, which also keeps the drawing short.
  const same = airOf(from, { seconds, names: NOW, frame }).pieces
  const old = airOf(from, { seconds, names: OLD, frame })
  const isShared = (piece: Piece): boolean => same[piece] === now.pieces[piece]
  const isWash = from.phase !== sky.phase || isDullOf(from.weather) !== isDullOf(sky.weather)
  const css = changeCss({ from, to: sky, elapsed: (timing.at - was.at) / 1000, shift: frame.shift(from, sky), isWash })
  const gone = PIECES.filter(piece => !isShared(piece) && old.pieces[piece] !== '').map(piece => old.pieces[piece]).join('')
  const coming = split(piece => (isShared(piece) || now.pieces[piece] === '' ? now.pieces[piece] : `<g class="${COMES_IN[piece]}">${now.pieces[piece]}</g>`))
  const set = lightKind(from) === lightKind(sky) ? '' : `<g class="b-set">${old.light}</g>`

  return {
    css: now.css + (gone === '' ? '' : old.css) + (isWash ? washCss(from, 'b-w', timing.look) : '') + css,
    was: isWash ? `<g class="b-was">${frame.wash('b-was', 'b-w')}</g>` : '',
    back: (gone === '' ? '' : `<g class="b-wold">${gone}</g>`) + coming.back,
    light: `${set}<g class="b-lt">${now.light}</g>`,
    front: coming.front + (isFirstFlash(from, sky) ? flashSvg(W, H) : ''),
  }
}
