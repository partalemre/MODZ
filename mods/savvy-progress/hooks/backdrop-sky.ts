import { changeCss, flashSvg, isFirstFlash, lightKind } from './backdrop-change'
import type { Was } from './backdrop-change'
import { cloudDefs, cloudsOf, deckOf, W, wispsOf } from './backdrop-cloud'
import { flyers, lifeCss } from './backdrop-life'
import { lightAt, lightCss } from './backdrop-light'
import { breathsOf, falling, H, sheetLightning } from './backdrop-weather'
import { TIDEMARK_LOOK } from './sky-look'
import type { SkyLook } from './sky-look'
import { isDullOf, kindOf } from './sky-palette'
import type { Tint } from './sky-palette'
import { rnd } from './strip-land'
import type { Sky } from './sun'
import type { Weather } from './weather'

// The air of the backdrop (backdrop-scene.ts): the wash of the hour, stars, the sun or the moon
// (backdrop-light.ts), the weather's veil, clouds, what falls and what flies; while the sky is changing, the old air too, on its way out (backdrop-change.ts). The wash's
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

const STARS = 96
// Stars keep to the upper part of the sky, where no hill and little text is.
const STAR_REACH = 0.62
// Every star is a stroke of no length, which a round cap makes a dot; the stars of a size are one path. One group
// in each size twinkles, on a slow beat of its own.
const STAR_KINDS = [{ width: 1.8, alpha: 0.5 }, { width: 2.6, alpha: 0.75 }, { width: 3.6, alpha: 0.95 }] as const
const BRIGHT = [[232, 96], [716, 70], [1180, 210], [1424, 112]] as const
const stars = (): string => {
  const dots = Array.from({ length: STARS }, (_, i) => ({ kind: Math.floor(rnd(i, 26) ** 2 * STAR_KINDS.length), twinkles: i % 3 === 0, d: `M${(20 + rnd(i, 24) * (W - 40)).toFixed(0)} ${(16 + rnd(i, 25) * HORIZON * STAR_REACH).toFixed(0)}h0` }))
  const group = (kind: number, twinkles: boolean): string => dots.filter(dot => dot.kind === kind && dot.twinkles === twinkles).map(dot => dot.d).join('')
  const fields = STAR_KINDS.flatMap(({ width, alpha }, kind) => [
    `<path stroke-width="${width}" opacity="${alpha}" d="${group(kind, false)}"/>`,
    `<path class="b-tw" style="animation-duration:${5 + kind * 2}s;animation-delay:-${kind * 1.7}s" stroke-width="${width}" d="${group(kind, true)}"/>`,
  ]).join('')
  // A few bright ones carry a small cross of light; the milky way is a faint long cloud of them.
  const bright = BRIGHT.map(([x, y]) => `M${x - 7} ${y}h14M${x} ${y - 7}v14`).join('')

  return `<radialGradient id="b-milk"><stop offset="0" stop-color="#C9CCF2" stop-opacity=".15"/><stop offset=".6" stop-color="#A9A6E0" stop-opacity=".06"/><stop offset="1" stop-color="#A9A6E0" stop-opacity="0"/></radialGradient><g transform="rotate(-24 900 300)" fill="url(#b-milk)" stroke="none"><ellipse cx="900" cy="300" rx="900" ry="170"/><ellipse cx="560" cy="270" rx="330" ry="74"/><ellipse cx="820" cy="330" rx="300" ry="60"/><ellipse cx="1130" cy="280" rx="340" ry="84"/><ellipse cx="1420" cy="330" rx="260" ry="58"/></g>${fields}<path stroke-width=".9" opacity=".75" d="${bright}"/>`
}

// Now and then a shooting star crosses the upper left sky, where the chat shows in every layout: once a round, for
// the round's last second and a half. Placed on its round by the clock like the clouds, so a drawing made again (a
// turn starting) neither fires it nor holds it back. At rest, and with motion reduced, it is not seen.
const METEOR = { round: 97, x: 560, y: 110 }
const meteor = (seconds: number): string =>
  `<path class="b-meteor" style="animation-delay:-${seconds % METEOR.round}s" d="M${METEOR.x} ${METEOR.y}l46-18"/>`
export const meteorCss = `.b-meteor{fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;opacity:0;animation:b-meteor ${METEOR.round}s linear infinite}
@keyframes b-meteor{0%,98.4%{opacity:0;transform:none}98.9%{opacity:.7}100%{opacity:0;transform:translate(-170px,66px)}}`

// The light's glow breathes on this beat, placed on it by the clock so a drawing made again does not restart it.
const GLOW_S = 11
const glowCss = (seconds: number): string => `.b-glow{animation:b-glow ${GLOW_S}s steps(44,end) -${seconds % GLOW_S}s infinite}@keyframes b-glow{50%{opacity:.6}}`

/** Where the sun (by night the moon) stands: its middle in the window's px from the top left corner. */
export function lightPlace(sky: Sky): { x: number; y: number } {
  const at = Math.round(sky.at * ARC_STEPS) / ARC_STEPS

  return { x: Math.round(WAY.from + at * (WAY.to - WAY.from)), y: Math.round(WAY.low - (WAY.low - WAY.high) * Math.sin(Math.PI * at)) }
}

// The wash's inks for one scheme, under class names starting with `name`: `0` the top's colour, `1` the horizon's,
// `0a` and `1a` how strongly each is laid, `h` the haze over the whole window, which is the middle of the sky.
function washRules(name: string, sky: Sky, scheme: 'dark' | 'light', look: SkyLook): string {
  const { top, horizon, haze } = look.wash(sky, scheme)
  const part = (n: 0 | 1, [color, alpha]: Tint): string => `.${name}${n}{stop-color:${color}}.${name}${n}a{opacity:${alpha}}`

  return `${part(0, top)}${part(1, horizon)}.${name}f{fill:${horizon[0]}}.${name}h{fill:${haze[0]};opacity:${haze[1]}}`
}

/** The wash of `sky` in `look` under class names starting with `name` (`b-s` now, `b-w` for the one fading out). */
export const washCss = (sky: Sky, name: 'b-s' | 'b-w', look: SkyLook = TIDEMARK_LOOK): string => `${washRules(name, sky, 'light', look)}
@media (prefers-color-scheme: dark){${washRules(name, sky, 'dark', look)}}${name === 'b-w' ? '.b-was{--b-was:1}' : ''}`

// A colour easing out along its gradient, whole at its start: no line is seen where it begins or ends.
const EASE = [[0, 1], [0.2, 0.86], [0.4, 0.6], [0.6, 0.32], [0.8, 0.1], [1, 0]] as const
/** The stops of a part of the wash from where it is whole to where it is gone, or `isRising` the other way about. */
export const easedStops = (cls: string, isRising = false): string =>
  (isRising ? EASE.map(([offset, share]) => [1 - offset, share] as const).reverse() : EASE).map(([offset, share]) => `<stop class="${cls}" offset="${offset.toFixed(1)}" stop-opacity="${share}"/>`).join('')

// In the sky backdrop the top's colour is gone past halfway down and the horizon's gathers from there to the hills.
const SKY_AT = { topGone: 0.62, horizonFrom: 0.34 }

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

    return `<svg x="${x}" y="${y}" width="1" height="1" overflow="visible">${lightAt(sky, id)}</svg>`
  },
  shift: (from, to) => ({ x: lightPlace(to).x - lightPlace(from).x, y: lightPlace(to).y - lightPlace(from).y }),
}

export const SKY_FRAME: Frame = {
  wash: (id, name) =>
    `<rect class="${name}h" width="${W}" height="${H}"/><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${easedStops(`${name}0`)}</linearGradient><rect class="${name}0a" width="${W}" height="${H * SKY_AT.topGone}" fill="url(#${id})"/>` +
    `<linearGradient id="${id}-hz" x1="0" y1="0" x2="0" y2="1">${easedStops(`${name}1`, true)}</linearGradient><rect class="${name}1a" y="${H * SKY_AT.horizonFrom}" width="${W}" height="${HORIZON - H * SKY_AT.horizonFrom}" fill="url(#${id}-hz)"/><rect class="${name}1a ${name}f" y="${HORIZON}" width="${W}" height="${H - HORIZON}"/>`,
  ...WINDOW_LIGHT,
}

// The air of one sky, piece by piece, in the order drawn; `names` keep an old sky's classes and ids apart from the new.
type Names = { cloud: string; glow: string; flash: string; fall: string }
const NOW: Names = { cloud: 'b-c', glow: 'b-g-sun', flash: 'b-g-flash', fall: 'b-f' }
const OLD: Names = { cloud: 'b-o', glow: 'b-g-was', flash: 'b-g-wflash', fall: 'b-of' }
// Which group brings each piece in while the sky changes (backdrop-change.ts); the light has its own.
const COMES_IN = { stars: 'b-new', wisps: 'b-new', veil: 'b-new', deck: 'b-cin', drifts: 'b-cin', sheet: 'b-cin', flies: 'b-new', breaths: 'b-new', falls: 'b-fin' } as const
type Piece = keyof typeof COMES_IN
// The pieces under the light: a deck and clouds pass in front of it.
const BACK: readonly Piece[] = ['stars', 'wisps', 'veil']
// How much of the light comes through each dull sky: a pale disc in fog, a brighter patch in an even ceiling, and
// none at all where it rains, snows or storms.
const THROUGH: Partial<Record<Weather, number>> = { fog: 0.4, overcast: 0.22 }

function airOf(sky: Sky, timing: { seconds: number; names: Names; frame: Frame }): { css: string; light: string; pieces: Record<Piece, string> } {
  const isDull = isDullOf(sky.weather)
  const through = (sky.weather === undefined ? undefined : THROUGH[sky.weather]) ?? 0
  const drifts = cloudsOf(sky, timing.seconds, timing.names.cloud)

  return {
    css: drifts.css + glowCss(timing.seconds),
    light: isDull && through === 0 ? '' : `<g${isDull ? ` opacity="${through}"` : ''}>${timing.frame.light(sky, timing.names.glow)}</g>`,
    pieces: {
      stars: sky.phase === 'night' && !isDull ? `<g class="b-star">${starField}${meteor(timing.seconds)}</g>` : '',
      veil: isDull ? `<rect class="b-veil" width="${W}" height="${H}"/>` : '',
      wisps: wispsOf(sky),
      deck: deckOf(sky.weather, timing.seconds),
      drifts: drifts.svg === '' ? '' : `<g class="b-heaps">${drifts.svg}</g>`,
      sheet: sheetLightning(sky.weather, timing.names.flash),
      flies: flyers(sky, timing.seconds),
      breaths: breathsOf(sky),
      falls: falling(sky, timing.names.fall),
    },
  }
}
const starField = stars()
const PIECES = Object.keys(COMES_IN) as Piece[]

const skyCss = lightCss + lifeCss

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
  if (was === undefined) return { css: `${skyCss}${now.css}`, was: '', light: now.light, ...split(piece => now.pieces[piece]) }
  const from = was.sky
  // A piece both skies share (a deck through a change of hour, the stars through one of weather) stays as it is:
  // only what differs moves, which also keeps the drawing short.
  const same = airOf(from, { seconds, names: NOW, frame }).pieces
  const old = airOf(from, { seconds, names: OLD, frame })
  const isShared = (piece: Piece): boolean => same[piece] === now.pieces[piece]
  const isWash = from.phase !== sky.phase || kindOf(from.weather) !== kindOf(sky.weather)
  const css = changeCss({ from, to: sky, elapsed: (timing.at - was.at) / 1000, shift: frame.shift(from, sky), isWash })
  const gone = PIECES.filter(piece => !isShared(piece) && old.pieces[piece] !== '').map(piece => old.pieces[piece]).join('')
  const coming = split(piece => (isShared(piece) || now.pieces[piece] === '' ? now.pieces[piece] : `<g class="${COMES_IN[piece]}">${now.pieces[piece]}</g>`))
  const set = lightKind(from) === lightKind(sky) ? '' : `<g class="b-set">${old.light}</g>`

  return {
    css: skyCss + now.css + (gone === '' ? '' : old.css) + (isWash ? washCss(from, 'b-w', timing.look) : '') + css,
    was: isWash ? `<g class="b-was">${frame.wash('b-was', 'b-w')}</g>` : '',
    back: (gone === '' ? '' : `<g class="b-wold">${gone}</g>`) + coming.back,
    light: `${set}<g class="b-lt">${now.light}</g>`,
    front: coming.front + (isFirstFlash(from, sky) ? flashSvg(W, H) : ''),
  }
}
