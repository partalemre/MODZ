import { SEA } from './backdrop-land'
import { loop, n1, rnd, times } from './shore-draw'
import { isDullOf } from './sky-palette'
import type { Sky } from './sun'

// What comes by now and then in the picture (backdrop-scene.ts): dolphins that leap, a whale that breathes, a balloon on
// a fair day, northern lights on a winter night. Each is out of sight for most of its round and steps on the shared beat
// while it shows, so a quiet sea costs nothing. Px: x from the window's left, heights up from its foot.

// A showing as keyframes: what each picture is, `pace` of them a second (all on the beat, or on every other one), inside
// a round that is otherwise `out` of sight.
type Showing = { name: string; round: number; seconds: number; pace: 8 | 4; out: string; at: (t: number) => string }
const showing = ({ name, round, seconds, pace, out, at }: Showing): string => {
  const count = seconds * pace
  const percent = (i: number): string => `${Number(((i / (round * pace)) * 100).toFixed(3))}%`

  const pictures = times(count, i => at(i / count))
  // A picture that stays as it was needs no keyframe of its own.
  const told = pictures.map((picture, i) => (i > 0 && picture === pictures[i - 1] ? '' : `${percent(i)}{${picture}}`)).join('')

  return `@keyframes ${name}{${told}${percent(count)},100%{${out}}}`
}
// Where a round begins: `seconds` by the clock, `late` of it for the one that follows another.
const delayed = (seconds: number, round: number, late = 0): string => `style="animation-delay:${n1(late - (seconds % round))}s"`

// The sea hides what is under it: what swims is drawn in a pane whose foot is the water's line, and a pane is cut off at
// its sides (an `svg` within an `svg` is). `down`: the line, in px under the horizon.
const pane = (at: { x: number; down: number; wide: number; tall: number }, inner: string): string => `<svg x="${at.x}" y="${-SEA + at.down - at.tall}" width="${at.wide}" height="${at.tall}">${inner}</svg>`

// --- Dolphins: three, one after another, each in two leaps. ---

const POD = { round: 52, seconds: 4, down: 66, wide: 460, tall: 100 }
const LEAP = { long: 130, high: 72, under: 40, turn: 58, size: 0.85 }
// As light as the clouds, or the sea would swallow it; its belly the foam's, its underside the clouds' own.
const DOLPHIN = '<path class="f-lit" d="M-20 1Q-9-11 7-8q7 1 11 6l6 2-7 3Q3 8-11 5l-8 6q-1-5 1-8l-7-5q5-1 9 1zM-3-9l-7-7q9 0 12 7z"/><path class="f-foam" d="M17 1Q6 9-10 4q12 1 25-5z"/><circle class="f-bird" cx="11" cy="-3" r="1.2"/>'
// One leap after another: half a wave's height over the water, nose up and then down.
const leapAt = (t: number): string => {
  const leaps = 2
  const u = (t * leaps) % 1
  const x = (Math.floor(t * leaps) + u) * LEAP.long * 1.15

  return `transform:translate(${n1(x)}px,${n1(LEAP.under - (LEAP.high + LEAP.under) * 4 * u * (1 - u))}px) rotate(${n1((u * 2 - 1) * LEAP.turn)}deg)`
}
const POD_OUT = `transform:translate(0,${LEAP.under + 20}px)`
// Foam where one goes in and comes out again, in the pane's own px.
const SPLASH = `<path class="s-foam b-splash" fill="none" stroke-width="2" stroke-linecap="round" d="M${n1(68 + LEAP.long * 1.05)} 96q5-3 12-1m8-9q-2 5-2 8m8-4q5-1 9 4"/>`
const POD_X = [430, 560, 690, 800] as const
// A showing's place changes from one drawing to the next, never while one is on the screen.
const placeOf = (places: readonly number[], seconds: number, every: number): number => places[Math.floor(rnd(Math.floor(seconds / every), 91) * places.length)] ?? 0

const isCalm = (sky: Sky): boolean => sky.weather !== 'storm' && sky.weather !== 'fog'
function dolphins(seconds: number): string {
  const one = (i: number): string => `<g transform="translate(${74 - i * 24},${POD.tall - i * 9}) scale(${n1(1 - i * 0.1)})"><g class="b-pod" ${delayed(seconds, POD.round, i * 0.5)}><g transform="scale(${LEAP.size})">${DOLPHIN}</g></g></g>`

  return pane({ x: placeOf(POD_X, seconds, POD.round * 9), down: POD.down, wide: POD.wide, tall: POD.tall }, `${[2, 1, 0].map(one).join('')}<g ${delayed(seconds, POD.round)} class="b-wet">${SPLASH}</g>`)
}

// --- A whale: its back comes up far out, it breathes twice, and its tail goes down last. ---

const WHALE = { round: 180, seconds: 12, from: 40, down: 26, wide: 220, tall: 96 }
const WHALE_X = [520, 660, 860, 960] as const
const ramp = (t: number, from: number, to: number): number => Math.max(0, Math.min(1, (t - from) / (to - from)))
// 1 between `from` and `to`, going there and back in `soft` of the showing.
const during = (t: number, from: number, to: number, soft = 0.08): number => Math.min(ramp(t, from, from + soft), 1 - ramp(t, to - soft, to))
const whale = (seconds: number): string => {
  const late = WHALE.from
  const part = (name: string, inner: string): string => `<g class="${name}" ${delayed(seconds, WHALE.round, late)}>${inner}</g>`
  const body = '<path class="f-lit" d="M8 62q4-21 36-24 20-1 32 6l5-8q4 2 4 11 12 5 21 15z"/><path class="f-cloud" d="M12 62q8-8 30-6t58 6z"/>'
  const blow = '<path class="s-foam" fill="none" stroke-width="3" stroke-linecap="round" d="M42 38V24M42 22q-3-9-11-8M42 22q3-9 11-8M36 12l-2-4M49 12l2-4"/>'
  const tail = '<path class="f-lit" d="M98 62q7-12 7-23-14 1-21-11 14-3 23 5 8-8 23-6-6 13-19 12 0 12 6 23z"/>'

  return pane({ x: placeOf(WHALE_X, seconds, WHALE.round * 3), down: WHALE.down, wide: WHALE.wide, tall: WHALE.tall }, `<g transform="scale(1.6)">${part('b-whale', body)}${part('b-blow', blow)}${part('b-fluke', tail)}</g>`)
}

// --- A balloon over a fair day, and the northern lights of a clear winter night. ---

const DAY_S = 86_400
// Not every day has one: what comes seldom is looked for.
const isItsDay = (seconds: number, salt: number, share: number): boolean => rnd(Math.floor(seconds / DAY_S) % 997, salt) < share

const BALLOON = { round: 840, y: 212 }
const balloon = (seconds: number): string =>
  `<g class="b-air" ${delayed(seconds, BALLOON.round)}><g class="b-sway"><path class="f-roof" d="M0-62a31 31 0 0 1 31 31q0 17-21 35h-20q-21-18-21-35a31 31 0 0 1 31-31z"/><path class="f-lamp" d="M0-62q17 6 17 31 0 20-11 35h-12q-11-15-11-35 0-25 17-31z"/><path class="f-house" d="M0-62q6 10 6 31 0 20-3 35h-6q-3-15-3-35 0-21 6-31z"/><path class="s-wood" fill="none" stroke-width="1.2" d="M-9 4l3 12M9 4l-3 12"/><path class="f-wood" d="M-7 15h14v10h-14z"/></g></g>`

// Two ribbons of light over the sea, each a winding line with the light standing on it in bands, fainter as they rise:
// flat tones, as the rings round the moon are.
const RIBBONS = [{ ink: '#3fa58c', d: 'M-90 316q90-74 200-22t220-12 200-34 240 34 220-40 260 26 240-20 260 14 240-20 260 10 300 0', late: 0 }, { ink: '#6a62b4', d: 'M-90 208q80 46 220 10t240 6 230-24 210 30 240-34 220 20 260-10 240 14 260-20 240 8 300 0', late: 3 }] as const
const BANDS = [0.34, 0.27, 0.2, 0.14, 0.09, 0.05] as const
const BAND = 24
const aurora = (): string =>
  RIBBONS.map(({ ink, d, late }) => `<g class="b-veil" style="animation-delay:-${late}s" fill="none" stroke="${ink}"><path stroke-width="3" opacity=".5" d="${d}"/>${BANDS.map((alpha, i) => `<path transform="translate(0,${-(i + 0.5) * BAND})" stroke-width="${BAND}" opacity="${alpha}" d="${d}"/>`).join('')}</g>`).join('')

/** What swims by, `seconds` placing each on its round: the whale far out, behind the boats (none comes into a strait), the dolphins before them; nothing in a river or a lake. `sea`: what water it is (backdrop-places.ts). */
export const swimmers = (sky: Sky, seconds: number, sea: 'open' | 'strait' | 'none'): { far: string; near: string } =>
  isCalm(sky) && sea !== 'none' ? { far: sea === 'open' ? whale(seconds) : '', near: dolphins(seconds) } : { far: '', near: '' }

const FAIR: readonly (Sky['weather'])[] = [undefined, 'clear', 'cloudy']
/** What is up in the sky on some days only, behind everything that flies. */
export function visitors(sky: Sky, seconds: number): string {
  if (sky.phase === 'night') return sky.where === 'north' && sky.season === 'winter' && !isDullOf(sky.weather) && isItsDay(seconds, 92, 0.5) ? aurora() : ''

  return sky.where !== 'istanbul' && sky.season !== 'winter' && FAIR.includes(sky.weather) && (sky.wind ?? 0) < 2 && isItsDay(seconds, 93, 0.6) ? balloon(seconds) : ''
}

const fade = (v: number): string => `opacity:${Number(v.toFixed(2))}`
/** The loops of all that comes by. */
const swimCss = `.b-pod{${POD_OUT};animation:b-pod ${POD.round}s steps(1,end) infinite}${showing({ name: 'b-pod', round: POD.round, seconds: POD.seconds, pace: 8, out: `${POD_OUT};opacity:0`, at: leapAt })}
.b-wet{opacity:0;animation:b-wet ${POD.round}s steps(1,end) infinite}${showing({ name: 'b-wet', round: POD.round, seconds: POD.seconds + 1, pace: 4, out: 'opacity:0', at: t => fade(during(t, 0.34, 0.66, 0.1)) })}
.b-whale,.b-fluke{transform:translateY(62px)}.b-blow{opacity:0}.b-whale{animation:b-whale ${WHALE.round}s steps(1,end) infinite}.b-blow{animation:b-blow ${WHALE.round}s steps(1,end) infinite}.b-fluke{animation:b-fluke ${WHALE.round}s steps(1,end) infinite}
${showing({ name: 'b-whale', round: WHALE.round, seconds: WHALE.seconds, pace: 4, out: 'transform:translateY(62px);opacity:0', at: t => `transform:translate(${Math.round(20 - t * 20)}px,${n1(62 - 52 * during(t, 0, 0.78, 0.18))}px)` })}${showing({ name: 'b-blow', round: WHALE.round, seconds: WHALE.seconds, pace: 4, out: 'opacity:0', at: t => `${fade(Math.max(during(t, 0.16, 0.34), during(t, 0.42, 0.62)))};transform:translate(${Math.round(20 - t * 20)}px,8px)` })}${showing({ name: 'b-fluke', round: WHALE.round, seconds: WHALE.seconds, pace: 4, out: 'transform:translateY(62px);opacity:0', at: t => `transform:translate(${Math.round(20 - t * 20)}px,${n1(62 - 56 * during(t, 0.72, 1, 0.12))}px)` })}`
const airCss = `.b-air{transform:translate(-80px,${BALLOON.y}px);${loop('b-air', BALLOON.round)}}@keyframes b-air{from{transform:translate(-80px,${BALLOON.y + 30}px)}to{transform:translate(1760px,${BALLOON.y - 60}px)}}
.b-sway{animation:b-sway 8s steps(16,end) infinite}@keyframes b-sway{50%{transform:translateY(-7px) rotate(2deg)}}`
const veilCss = `.b-veil{animation:b-veil 12s steps(24,end) infinite}@keyframes b-veil{50%{transform:translateX(38px) skewX(-5deg);opacity:.5}}`
/** The loops of what `svg` shows of these, and of nothing else: they are long. */
export const aliveCss = (svg: string): string => (svg.includes('"b-pod"') ? swimCss : '') + (svg.includes('"b-air"') ? airCss : '') + (svg.includes('"b-veil"') ? veilCss : '')
