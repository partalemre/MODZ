import type { CrabMood, SkyGround } from '../types'
import type { Was } from './backdrop-change'
import { ARC_STEPS, farY, glowDef, heavens, HORIZON, meteorCss, SKY_FRAME, SUN, washCss } from './backdrop-sky'
import type { Frame } from './backdrop-sky'
import { fromFoot, WORLD_FRAME } from './backdrop-world'
import { fogBanks, H, snowCap, W, weatherCss, weatherInkCss } from './backdrop-weather'
import { skyLookOf } from './sky-look'
import type { SkyLook } from './sky-look'
import { rnd } from './strip-land'
import type { Sky } from './sun'

// The session strip's world drawn behind the whole conversation (a look's backdrop, `$.theme.set`): the same sky
// by the hour and the same weather as the strip, far hills along the foot of the window, and what the session is
// doing said by the sky itself: while a turn runs embers rise from behind the hills and the horizon glows, an
// answered turn leaves a moss glow there, a failed one a flare glow. No figures: words sit over all of it.
// A new drawing starts every loop again, so the clouds are placed by the clock (`at`): made again a moment later,
// the drawing shows them where they had got to, and nothing jumps when the hour, the weather or the mood moves.
// When the hour's phase or the weather does move, the change itself is shown once (backdrop-change.ts).

/** The scene's name in `$.theme.set`: the skins mod names it, this mod draws it. */
export const SKY_SCENE = 'modz-sky'
/** The world's name the same way (`/skin world on`): the sky with the land and the session's scene at the window's foot. */
export const WORLD_SCENE = 'modz-world'

export { farY }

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

/** How strongly black is laid for each range of hills and for a dull sky's veil, in a light window and a dark one.
 *  The foot scene mixes its own ground from the same numbers (foot-ground.tsx). */
export const SHADE = { light: { far: 0.04, mid: 0.05, near: 0.07, veil: 0.05 }, dark: { far: 0.2, mid: 0.22, near: 0.42, veil: 0.08 } } as const
// A share as the style sheet writes it: no nought before the point.
const share = (value: number): string => String(value).replace(/^0/, '')
const rangeCss = (scheme: keyof typeof SHADE): string => (['far', 'mid', 'near'] as const).map(range => `.b-${range}{fill:#000;opacity:${share(SHADE[scheme][range])}}`).join('')

const css = (sky: Sky, moving: string, look: SkyLook): string => `<style>:root{color-scheme:light dark}
${washCss(sky, 'b-s', look)}
${rangeCss('light')}.b-pine{fill:#000;opacity:.2}
.b-star{fill:#fff;opacity:0}.b-sun{opacity:.9}.b-hz{opacity:.16}.b-veil{fill:#000;opacity:${share(SHADE.light.veil)}}.b-moon{fill:#7C88B0}
@media (prefers-color-scheme: dark){${rangeCss('dark')}.b-pine{fill:#000;opacity:.55}
.b-star{opacity:1}.b-sun{opacity:1}.b-hz{opacity:.26}.b-veil{opacity:${share(SHADE.dark.veil)}}.b-moon{fill:${SUN.moon}}}
.b-art{shape-rendering:crispEdges}
.b-em{fill:#E58A5F;opacity:0;animation:b-em 8s ease-out infinite}
@keyframes b-em{0%{transform:translateY(0);opacity:0}12%{opacity:.85}100%{transform:translateY(var(--b-rise));opacity:0}}
.b-tw{animation:b-tw 6s ease-in-out infinite}@keyframes b-tw{50%{opacity:.15}}
.b-breath{animation:b-breath 6s ease-in-out infinite}@keyframes b-breath{50%{opacity:.5}}
.b-fall{animation:b-fall 1.5s linear infinite}.b-drop{fill:none;stroke-width:2;stroke-linecap:round}
@keyframes b-fall{0%{transform:translate(18px,-60px);opacity:0}15%,85%{opacity:1}100%{transform:translate(-18px,60px);opacity:0}}
.b-in{animation:b-in 1.4s ease-out backwards}@keyframes b-in{from{opacity:0}}
${meteorCss}
${weatherInkCss(look)}${weatherCss}${moving}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
</style>`

/**
 * `at`: the clock in ms, which only places the clouds on their round; without it they start where they are drawn.
 * `was`: the sky it is moving on from, while that change plays (backdrop.tsx keeps it for SETTLE_MS).
 * `ground`: what the look in use mixes the sky over (skins' `ground`); without it, Tidemark's.
 */
export type BackdropSpec = { sky: Sky; mood: CrabMood; at?: number; was?: Was | undefined; ground?: SkyGround | null }

/** What the drawing shows, the clouds' place aside: while this stays the same, the drawing on screen is kept. Nothing
 *  of the window's layout is in it, so a side panel opening or closing never has it made again. */
export const backdropKey = ({ sky, mood, ground }: BackdropSpec): string => [sky.phase, Math.round(sky.at * ARC_STEPS), sky.weather ?? '', mood, skyLookOf(ground).key].join(' ')

const SECOND_MS = 1000

// The air (backdrop-sky.ts) and its style, for the clock `at`, laid out by `frame`: the wash first, then the old one
// fading, what lies under the light, the light, and what passes over it.
function airOf({ sky, at = 0, was, ground }: BackdropSpec, frame: Frame): { style: string; wash: string; back: string; light: string; front: string } {
  const look = skyLookOf(ground)
  const drawn = heavens(sky, { seconds: Math.floor(at / SECOND_MS), at, was, frame, look })

  return { style: css(sky, drawn.css, look), wash: frame.wash('b-sky', 'b-s') + drawn.was, back: drawn.back, light: drawn.light, front: drawn.front }
}

const moodGlow = (mood: CrabMood, place: { cx: string; cy: number; rx: string }): string => {
  const tint = MOOD[mood]

  return tint === undefined ? '' : `${glowDef('b-g-mood', tint)}<ellipse class="b-hz${mood === 'working' ? ' b-breath' : ' b-in'}" cx="${place.cx}" cy="${place.cy}" rx="${place.rx}" ry="170" fill="url(#b-g-mood)"/>`
}

// The picture (W × H) cropped to fill the window, kept on the window's foot, where the hills are.
const inView = (inner: string): string => `<svg width="100%" height="100%" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice"><g class="b-art">${inner}</g></svg>`

/** The window's backdrop under `sky` in `mood`: one drawing for light and dark windows, the same for the same spec.
 *  The light is laid in the window's own pixels, between the air behind it and the clouds and land before it. */
export function backdropSvg(spec: BackdropSpec): string {
  const { style, wash, back, light, front } = airOf(spec, SKY_FRAME)
  const horizon = moodGlow(spec.mood, { cx: String(W / 2), cy: HORIZON, rx: String(W * 0.6) })
  const land = `<path class="b-far" d="${under(farY)}"/>${horizon}<path class="b-mid" d="${under(midY)}"/>${spec.mood === 'working' ? embers() : ''}<path class="b-near" d="${under(nearY)}"/>${pines()}`

  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">${style}${inView(wash + back)}${light}${inView(front + land)}</svg>`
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


// What the weather leaves on the land: fog among the ranges, snow on the near crest; while the weather changes,
// the old one thins away and the new one rolls in.
function onLand({ sky, was }: BackdropSpec): string {
  const lying = (weather: Sky['weather']): string =>
    (weather === 'fog' ? fogBanks(FOOT.wide) : '') + (weather === 'snow' ? `<path class="b-snowfield" d="${worldUnder(worldNear)}"/>${snowCap(worldNear, FOOT.wide, RIDGE_STEP)}` : '')
  const now = lying(sky.weather)
  if (was === undefined || was.sky.weather === sky.weather) return now

  return `<g class="b-wold">${lying(was.sky.weather)}</g><g class="${sky.weather === 'fog' ? 'b-fogin' : 'b-new'}">${now}</g>`
}

/** The window's backdrop with the land at its foot: one drawing for light and dark windows. Its key is `backdropKey`. */
export function worldSvg(spec: BackdropSpec): string {
  const { style, wash, back, light, front } = airOf(spec, WORLD_FRAME)
  const glow = moodGlow(spec.mood, { cx: '50%', cy: -worldMid(0), rx: '62%' })
  // The wash (backdrop-world.ts) and the light (backdrop-sky.ts) are laid in the window's own pixels; stars and clouds in the picture's.
  const sky = wash + inView(back) + light + inView(front)
  const land = fromFoot(`<g class="b-art"><path class="b-far" d="${worldUnder(worldFar)}"/>${glow}<path class="b-mid" d="${worldUnder(worldMid)}"/>${spec.mood === 'working' ? worldEmbers() : ''}<path class="b-near" d="${worldUnder(worldNear)}"/>${worldPines()}</g>${onLand(spec)}`)

  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">${style}${sky}${land}</svg>`
}
