import type { Sky } from './sun'

// When the hour or the weather moves on, the backdrop does not swap: for a few seconds the drawing carries what was
// there before and lets it go. The old sky's wash fades out over the new one, the old light sets while the new one
// rises (or slides to its new place), old clouds thin away while new ones drift in, rain or snow starts slowly,
// fog rolls in, and a storm opens with one flash. Each piece plays once: its resting state, which reduced motion
// shows, is the new steady picture, and every keyframe starts from the old one (`backwards`, never `forwards`).

/** What the sky was, and when (clock ms) it moved on. */
export type Was = { sky: Sky; at: number }

/** How long the change plays out; after it the backdrop is drawn again with no trace of it. */
export const SETTLE_MS = 16_000

// The sun moves in steps this coarse (backdrop-scene.ts, ARC_STEPS): a step is a change worth easing.
const ARC_STEPS = 24
const stepOf = (sky: Sky): number => Math.round(sky.at * ARC_STEPS)

// The weather, the wind with it, is another: clouds go at the wind's pace, so a new wind brings new ones.
const isOther = (from: Sky, to: Sky): boolean => from.weather !== to.weather || (from.wind ?? 0) !== (to.wind ?? 0)

/** Whether going from `from` to `to` is something to show moving: the hour's phase, the weather or the sun's step. */
export const isMoved = (from: Sky, to: Sky): boolean => from.phase !== to.phase || isOther(from, to) || stepOf(from) !== stepOf(to)

/** The light's kind: two suns ease from place to place, a sun and the moon set and rise. */
export const lightKind = (sky: Sky): 'sun' | 'moon' => (sky.phase === 'night' ? 'moon' : 'sun')

// One play of `name`, `seconds` long, starting `delay` seconds after the change; `elapsed` seconds have passed
// already when the drawing is made again mid-change, so it carries on from there instead of starting over.
const once = (name: string, timing: { seconds: number; delay?: number; ease?: string }, elapsed: number): string =>
  `animation:${name} ${timing.seconds}s ${timing.ease ?? 'ease-in-out'} ${((timing.delay ?? 0) - elapsed).toFixed(2)}s backwards`

/** The parts a change draws: where, and the old pictures it lets go of (drawn by backdrop-scene.ts). */
export type ChangeParts = {
  from: Sky
  to: Sky
  elapsed: number
  // How far the light moved, in the window's px, when it is the same light.
  shift: { x: number; y: number }
  // The sky's wash changes: its hour, or a dull sky coming or going.
  isWash: boolean
}

/** The css of a change: each class names the piece it moves. */
export function changeCss({ from, to, elapsed, shift, isWash }: ChangeParts): string {
  const isPhase = from.phase !== to.phase
  const isWeather = isOther(from, to)
  // Clouds and stars belong to the hour as well as the weather.
  const isScene = isPhase || isWeather
  const isSameLight = lightKind(from) === lightKind(to)
  const rules = [
    // The old wash over the new sky, fading: from its own strength in each scheme (--b-was) to nothing.
    isWash ? `.b-was{opacity:0;${once('b-was', { seconds: 9 }, elapsed)}}@keyframes b-was{from{opacity:var(--b-was)}}` : '',
    isSameLight
      ? `.b-lt{${once('b-lt', { seconds: 7 }, elapsed)}}@keyframes b-lt{from{transform:translate(${-shift.x}px,${-shift.y}px)}}`
      : `.b-lt{${once('b-rise', { seconds: 8, delay: 3, ease: 'cubic-bezier(.2,.8,.2,1)' }, elapsed)}}@keyframes b-rise{from{transform:translateY(140px);opacity:0}}` +
        `.b-set{opacity:0;${once('b-set', { seconds: 7, ease: 'ease-in' }, elapsed)}}@keyframes b-set{from{opacity:1;transform:none}to{opacity:0;transform:translateY(140px)}}`,
    isScene ? `.b-wold{opacity:0;${once('b-wold', { seconds: 7 }, elapsed)}}@keyframes b-wold{from{opacity:1}}` : '',
    isScene ? `.b-new{${once('b-new', { seconds: 9, delay: 2 }, elapsed)}}@keyframes b-new{from{opacity:0}}` : '',
    isScene ? `.b-cin{${once('b-cin', { seconds: 10, ease: 'cubic-bezier(.2,.8,.2,1)' }, elapsed)}}@keyframes b-cin{from{opacity:0;transform:translateX(-220px)}}` : '',
    // Rain and snow thicken after the clouds have come.
    isWeather ? `.b-fin{${once('b-fin', { seconds: 8, delay: 3, ease: 'ease-in' }, elapsed)}}@keyframes b-fin{from{opacity:0}}` : '',
    isWeather ? `.b-fogin{${once('b-fogin', { seconds: 12, ease: 'cubic-bezier(.2,.8,.2,1)' }, elapsed)}}@keyframes b-fogin{from{opacity:0;transform:translateX(-360px)}}` : '',
    isFirstFlash(from, to) ? `.b-flash{opacity:0;${once('b-flash', { seconds: 2.4, delay: 4, ease: 'linear' }, elapsed)}}@keyframes b-flash{0%{opacity:0}6%{opacity:.5}12%{opacity:.08}20%{opacity:.32}100%{opacity:0}}` : '',
  ]

  return rules.join('')
}

// A storm that comes in announces itself once; a storm already known when the sky first learns the weather does not
// flash at every new session.
export const isFirstFlash = (from: Sky, to: Sky): boolean => to.weather === 'storm' && from.weather !== undefined && from.weather !== 'storm'

// The bolt of the first flash, from the deck down towards the hills, with one fork; drawn as strokes in a glow.
const BOLT = 'M1084 330l-16 58 12 10-26 66 14 10-30 82 10 8-22 74M1054 464l-30 34-6 40'

export const flashSvg = (width: number, height: number): string =>
  `<g class="b-flash"><rect width="${width}" height="${height}" fill="#ECE8E1" opacity=".22"/><path d="${BOLT}" fill="none" stroke="#ECE8E1" stroke-width="14" stroke-linejoin="bevel" opacity=".18"/><path d="${BOLT}" fill="none" stroke="#F4F1EA" stroke-width="3.5" stroke-linejoin="miter"/></g>`
