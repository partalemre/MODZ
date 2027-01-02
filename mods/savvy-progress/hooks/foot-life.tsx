// What moves on the foot scene's ground (hooks/foot-hook.tsx paints it over the still ground and under the plan and
// every crab): the campfire and its smoke, a gull on the sand, tall grass in the wind, gulls and butterflies by day,
// fireflies by night, leaves on a windy day, rain and snow. Only what moves is here, a few dozen boxes: the
// surface sends a frame's tree whole, and everything still in it would be sent again at each frame. It is astir while
// the session works and slow while it rests; reduced motion and a window out of sight still it.
import type { ClientModule, ClientSurface } from 'claude-code'

import { isSnowy, isWet } from './foot-air'
import { CUE_MS } from './foot-cue'
import type { Cue } from './foot-cue'
import { isBurning } from './foot-far'
import type { GroundProps } from './foot-far'
import { cellWidth, dotOf } from './foot-grain'
import { ink as inkIn } from './foot-ink'
import type { InkBox } from './foot-ink'
import { FOOT_ROWS, GROUND, layout } from './foot-lay'
import { PLAN_INK } from './foot-plan'
import { MARKS, clearOf, hearth, landmarkSpans, landmarks } from './foot-place'
import { thing } from './foot-grove'
import { meets, seeded as rnd, spriteBoxes } from './foot-sprite'
import { rgbOf } from './sky-palette'
import { groundOf } from './sun'
import type { Ground } from './sun'

/** `cue`: the moment to play once over the sand (foot-cue.ts). */
export type LifeProps = GroundProps & { isLively: boolean; cue?: Cue }

const ROWS = FOOT_ROWS.rest
/** The surface is asked for a frame this often; a resting scene takes one in REST_EVERY. */
export const LIFE_TICK_MS = 140
const REST_EVERY = 7
const EDGE = 12

// `cue`: the moment last heard of and the tick it began at.
type Local = { t: number; ref: { props: LifeProps; beat: number; cue?: { id: string; from: number } } }
type Surface = ClientSurface<Local> & { isWindowFocused?: boolean; isMotionReduced?: boolean }
type Ui = Record<string, any>
type Stage = { ui: Ui; props: LifeProps; wide: number; t: number }

const ink = (ui: Ui, box: InkBox) => inkIn(ui, ROWS, box)
// `n` going round from 0 to `size`, whatever its sign.
const round = (n: number, size: number): number => ((n % size) + size) % size

const sheer = (hex: string, alpha: number): string => `rgba(${rgbOf(hex).join(',')},${alpha.toFixed(2)})`

// The campfire's flames, by turns in three pictures, leaning with the wind; a few sparks go up with them. By day, and
// in the wet, only smoke rises from it.
const FLAMES = [
  ['....e.....', '...ee.e...', '...eee....', '..eeffee..', '..effffe..', '.eefggfee.', '.effgggfe.', '..efggfe..'],
  ['.....e....', '..e.ee....', '...eeee...', '..eeffe...', '.eefffee..', '.effggfe..', '.efgggffe.', '..efggfe..'],
  ['......e...', '...e.ee...', '...eeee...', '...effee..', '..eefffe..', '..efggffe.', '.effgggfe.', '..efggfe..'],
].map(rows => spriteBoxes(rows, { e: '#C9622F', f: '#E79A3C', g: '#FBE08A' }))
const SPARKS = { most: 5, life: 20 }
function fire({ ui, props, t }: Stage, x: number) {
  const dot = dotOf(MARKS.fire.dot)
  const sparks = Array.from({ length: SPARKS.most }, (_, i) => {
    const age = round(t + (i * SPARKS.life) / SPARKS.most, SPARKS.life)

    return ink(ui, { key: `spark${i}`, x: x + Math.sin(i * 2.4 + age * 0.3) * 7 + age * props.air.wind * 0.6, lift: hearth(props.air) + 10 + age, w: 1.5, h: 1.5, c: sheer('#FFC46B', 1 - age / SPARKS.life) })
  })

  return [...thing(ui, { key: 'flame', x, lift: hearth(props.air) - dot, dot, boxes: FLAMES[t % FLAMES.length] ?? [], tall: 8, wide: 10 }), ...sparks]
}

// The fire's smoke: puffs that rise, lean with the wind, grow and thin away.
const SMOKE = { puffs: 4, life: 26, up: 0.9 }
const smoke = ({ ui, props, t }: Stage, x: number) =>
  Array.from({ length: SMOKE.puffs }, (_, i) => {
    const age = round(t + (i * SMOKE.life) / SMOKE.puffs, SMOKE.life)
    const size = 2 + age * 0.14

    return ink(ui, { key: `smoke${i}`, x: x + age * (0.2 + props.air.wind * 0.55), lift: hearth(props.air) + age * SMOKE.up, w: size, h: size, c: sheer(props.inks.lit, 0.5 * (1 - age / SMOKE.life)) })
  })

// The gull about the sandcastle: it walks a few steps, stands and pecks, and turns back.
const GULL = { stand: ['.ww...', 'yww...', '.wwwwb', '..wwb.', '..y.y.'], peck: ['......', '......', '.wwwwb', 'wwwwb.', 'y.y.y.'], reach: 20, walk: 0.05 }
// No gull comes to a tent.
const GULLLESS: readonly Ground[] = ['meadow', 'sand']
const mirrored = (rows: readonly string[]): string[] => rows.map(row => [...row].reverse().join(''))
function gull({ ui, props, t }: Stage, x: number) {
  const at = t * GULL.walk
  const isStill = Math.abs(Math.cos(at)) < 0.35
  const rows = isStill && t % 8 < 3 ? GULL.peck : GULL.stand
  const facing = Math.cos(at) < 0 ? rows : mirrored(rows)

  return thing(ui, { key: 'gull', x: x + Math.sin(at) * GULL.reach, lift: GROUND + 2, dot: dotOf(1.5), boxes: spriteBoxes(facing, { w: props.inks.foam, b: props.inks.belly, y: props.inks.lamp }), tall: 5, wide: 6 })
}

// Now and then somebody crosses the whole scene behind the crabs, on a dry day: a turtle the beach, a cat the park, a fennec the desert. It
// lifts one pair of feet, then the other, stops to look about, and is gone for a good while.
const TURTLE = {
  key: 'turtle', body: ['...SSSSS......', '..SsSsSsS..gg.', '.SsSSsSSsS.gkg', 'SSSSSSSSSSSggg', '.gggggggggggg.'],
  feet: ['.gg.....gg....', '..gg...gg.....'],
  inks: { S: '#3F8F63', s: '#8CCB7A', g: '#C9D68C', k: '#1F1E1D' },
  pace: 0.55,
}
const CAT = {
  key: 'cat', body: ['r............r.r', '.r...........rrr', '.r..rrrrrrrrrrkr', '..rrryrryrryrrrw', '....rrrrrrrrrrw.'],
  feet: ['....r..r..r..r..', '.....rr....rr...'],
  inks: { r: '#C98250', y: '#A5623A', w: '#EADFD0', k: '#1F1E1D' },
  pace: 1.1,
}
// The desert's is a fennec: the same step, the sand's own colour.
const PASSERS = { beach: TURTLE, park: CAT, meadow: CAT, sand: { ...CAT, inks: { r: '#D9B27A', y: '#B98A50', w: '#F3E6CF', k: '#1F1E1D' } } }
const PASSER = { rounds: 4, from: 0.55, stop: 46, looks: 10 }
function passer({ ui, props, wide, t }: Stage) {
  const { key, body, feet, inks, pace } = PASSERS[groundOf(props.air)]
  // Its way in ticks, with a stop of `looks` in each `stop`.
  const walked = Math.floor(t / PASSER.stop) * (PASSER.stop - PASSER.looks) + Math.min(t % PASSER.stop, PASSER.stop - PASSER.looks)
  const isStill = t % PASSER.stop >= PASSER.stop - PASSER.looks
  const x = round(walked * pace + wide * (PASSER.rounds - PASSER.from), wide * PASSER.rounds)
  if (x < EDGE * 2 || x > wide - EDGE * 2) return null

  return thing(ui, { key, x, lift: GROUND + 4, dot: dotOf(1.5), boxes: spriteBoxes([...body, feet[isStill ? 0 : Math.floor(t / 2) % 2] ?? ''], inks), tall: body.length + 1, wide: body[0]?.length ?? 0 })
}

// Tall grass that leans with the wind passing over it: a foot that stands and a tip that moves.
const REEDS = { most: 16, w: 1.5, foot: 4, tip: 4.5, sway: [0.8, 2, 3.4] }
function reeds({ ui, props, wide, t }: Stage, taken: readonly [number, number][]) {
  const c = props.inks.leaf1
  const far = REEDS.sway[props.air.wind] ?? 0

  return Array.from({ length: REEDS.most }, (_, i) => {
    const x = EDGE + rnd(i, 51) * (wide - EDGE * 2)
    if (meets(x, REEDS.w + far, taken)) return null
    const lean = far * (0.35 * props.air.wind + Math.sin(t * (0.16 + 0.1 * props.air.wind) - x * 0.02))

    return [ink(ui, { key: `rf${i}`, x, lift: GROUND, w: REEDS.w, h: REEDS.foot, c }), ink(ui, { key: `rt${i}`, x: x + lean, lift: GROUND + REEDS.foot, w: REEDS.w, h: REEDS.tip, c })]
  })
}

// Gulls by day, crossing in a loose three with their wings up and down; none in rain, snow or a strong wind.
const BIRD = { up: ['b...b', '.b.b.', '..b..'], down: ['.....', '.bbb.', 'b...b'], pace: 2.1, lift: 40 }
function birds({ ui, props, wide, t }: Stage) {
  const lead = round(t * BIRD.pace, wide * 2.4) - 40

  return [[0, 0], [-13, -5], [-15, 5]].flatMap(([dx = 0, dy = 0], i) => {
    const x = lead + dx
    if (x < EDGE || x > wide - EDGE) return []
    const rows = (t + i) % 6 < 3 ? BIRD.up : BIRD.down

    return thing(ui, { key: `bird${i}`, x, lift: BIRD.lift + dy + Math.sin(t * 0.08 + i) * 2, dot: dotOf(1), boxes: spriteBoxes(rows, { b: props.inks.foam }), tall: 3, wide: 5 })
  })
}

// Butterflies on a calm warm day: a body and two wings that close and open as it wanders.
function butterflies({ ui, props, wide, t }: Stage) {
  return [0, 1].flatMap(i => {
    const x = 40 + rnd(i, 7) * (wide - 80) + Math.sin(t * 0.05 + i * 3) * 34
    const lift = GROUND + 16 + Math.sin(t * 0.13 + i * 3) * 8
    const span = (t + i) % 2 === 0 ? 3 : 1.5
    const c = i === 0 ? props.inks.bloom : props.inks.lamp

    return [ink(ui, { key: `bl${i}`, x: x - span, lift, w: span, h: 3.5, c }), ink(ui, { key: `br${i}`, x: x + 1, lift, w: span, h: 3.5, c }), ink(ui, { key: `bb${i}`, x, lift: lift - 0.5, w: 1, h: 3, c: props.inks.wood })]
  })
}

// Fireflies on a dry night outside winter: each drifts about its own place and glows on and off.
const FLIES = 7
const fireflies = ({ ui, wide, t }: Stage) =>
  Array.from({ length: FLIES }, (_, i) => {
    const glow = Math.sin(t * 0.33 + i * 1.7)
    if (glow < -0.15) return null
    const x = 20 + rnd(i, 5) * (wide - 40) + Math.sin(t * 0.07 + i * 2.1) * 16

    return ink(ui, { key: `ff${i}`, x, lift: GROUND + 11 + rnd(i, 6) * 22 + Math.sin(t * 0.11 + i) * 6, w: 2, h: 2, c: glow > 0.5 ? '#FFE9A0' : '#C9B469' })
  })

// Leaves torn loose by the wind, tumbling across.
const LEAF = { most: 7, inks: ['leaf0', 'roof', 'leaf1'], pace: [0, 5, 9] } as const
const leaves = ({ ui, props, wide, t }: Stage) =>
  Array.from({ length: LEAF.most }, (_, i) => {
    const x = round(rnd(i, 61) * wide + t * (LEAF.pace[props.air.wind] ?? 0) * (0.7 + rnd(i, 62) * 0.6), wide)
    const isFlat = (t + i) % 4 < 2

    return ink(ui, { key: `leaf${i}`, x, lift: GROUND + 6 + rnd(i, 63) * 34 + Math.sin(t * 0.3 + i * 2) * 5, w: isFlat ? 3 : 1.5, h: isFlat ? 1.5 : 3, c: props.inks[LEAF.inks[i % LEAF.inks.length] ?? 'leaf0'] })
  })

// Rain slants with the wind and splashes where it lands; snow drifts down, swaying.
const FALL = { drops: 22, flakes: 24, high: 52, share: [0.5, 1, 1.5] }
const fallingOf = (most: number, air: LifeProps['air']): number => Math.round(most * (FALL.share[air.force ?? 1] ?? 1))
const rain = ({ ui, props, wide, t }: Stage) =>
  Array.from({ length: fallingOf(FALL.drops, props.air) }, (_, i) => {
    const fallen = round(rnd(i, 71) * FALL.high + t * (13 + rnd(i, 72) * 5), FALL.high)
    const x = round(rnd(i, 73) * wide + fallen * 0.35 * props.air.wind + Math.floor(t / 4) * 37 * rnd(i, 74), wide)
    if (fallen > FALL.high - 9) return ink(ui, { key: `drop${i}`, x: x - 2, lift: GROUND + 2, w: 5, h: 1, c: sheer(props.inks.foam, 0.7) })

    return ink(ui, { key: `drop${i}`, x, lift: FALL.high - fallen - 7, w: 1, h: 7, c: sheer(props.inks.rain, 0.8) })
  })
const snow = ({ ui, props, wide, t }: Stage) =>
  Array.from({ length: fallingOf(FALL.flakes, props.air) }, (_, i) => {
    const fallen = round(rnd(i, 81) * FALL.high + t * (0.8 + rnd(i, 82) * 0.8), FALL.high)
    const size = rnd(i, 84) < 0.4 ? 2 : 1.5

    return ink(ui, { key: `flake${i}`, x: round(rnd(i, 83) * wide + Math.sin(t * 0.08 + i) * 5 + t * props.air.wind * 1.4, wide), lift: FALL.high - fallen, w: size, h: size, c: sheer(props.inks.flake, 0.95) })
  })

// A step ticked off: sparks burst from its badge, rise and fall back to the sand, each on its own way.
const BURST = { most: 14, up: 6, pull: 0.36, out: 2.8, inks: [PLAN_INK.gold, '#FFF3C4', PLAN_INK.violet] }
const burst = ({ ui }: Stage, { x, key, age }: { x: number; key: string; age: number }) =>
  Array.from({ length: BURST.most }, (_, i) => {
    const turn = (i / (BURST.most - 1)) * 2 - 1
    const lift = GROUND + 12 + age * BURST.up * (0.7 + rnd(i, 91) * 0.4) * (1 - Math.abs(turn) * 0.35) - BURST.pull * age * age
    if (lift < GROUND || lift > FALL.high) return null
    const size = age > 10 ? 2 : 3

    return ink(ui, { key: `${key}-${i}`, x: x + turn * age * BURST.out, lift, w: size, h: size, c: BURST.inks[i % BURST.inks.length] ?? PLAN_INK.gold })
  })

// The whole plan done: paper in the plan's colours and the crabs' comes down over the sand, turning as it falls, and
// lies there for a breath.
const PAPER = { most: 46, pace: 1.5, inks: [PLAN_INK.gold, PLAN_INK.violet, '#F2727F', '#5CC8C2', '#FFF3C4'] }
const paper = ({ ui, wide }: Stage, age: number) =>
  Array.from({ length: PAPER.most }, (_, i) => {
    const fallen = (age - rnd(i, 95) * 16) * PAPER.pace * (0.8 + rnd(i, 96) * 0.6)
    if (fallen < 0) return null
    const lift = Math.max(GROUND + 1, FALL.high - fallen)
    const isFlat = lift <= GROUND + 1 || (age + i) % 4 < 2

    return ink(ui, { key: `paper${i}`, x: EDGE + rnd(i, 97) * (wide - 2 * EDGE) + Math.sin(age * 0.25 + i) * 4, lift, w: isFlat ? 4 : 2, h: isFlat ? 1.5 : 4, c: PAPER.inks[i % PAPER.inks.length] ?? PLAN_INK.gold })
  })

// The tick a moment is at, while it plays: counted from when this instance first heard of it.
function cueAge(ref: Local['ref'], t: number): number | undefined {
  const { cue } = ref.props
  if (cue === undefined) return undefined
  if (ref.cue?.id !== cue.id) ref.cue = { id: cue.id, from: t - Math.round(cue.age / LIFE_TICK_MS) }
  const age = t - ref.cue.from

  return age * LIFE_TICK_MS < CUE_MS[cue.kind] ? age : undefined
}
function moment(stage: Stage, ref: Local['ref']) {
  const age = cueAge(ref, stage.t)
  const { cue, laid, cols } = stage.props
  if (cue === undefined || age === undefined) return null
  const { steps } = layout(laid, cols)
  const sparks = cue.steps.slice(-4).map(step => burst(stage, { x: steps[step] ?? 0, key: `burst${step}`, age }))

  return cue.kind === 'done' ? [...sparks, paper(stage, age)] : sparks
}

// What flies, by the hour and the weather: nothing in rain or snow.
function flying(stage: Stage) {
  const { air } = stage.props
  if (isWet(air) || isSnowy(air)) return null
  if (air.isNight) return air.season === 'winter' ? null : fireflies(stage)

  return [air.wind < 2 ? birds(stage) : null, air.wind === 0 && air.season !== 'winter' ? butterflies(stage) : null]
}

function seat(props: LifeProps, surface: Surface): Local {
  const state: Local = { t: 0, ref: { props, beat: 0 } }
  surface.setState(state)
  surface.every(LIFE_TICK_MS, () => {
    const cur = surface.state
    if (cur === undefined || surface.isMotionReduced === true || surface.isWindowFocused === false) return
    cur.ref.beat += 1
    if (cur.ref.props.isLively || cueAge(cur.ref, cur.t) !== undefined || cur.ref.beat % REST_EVERY === 0) surface.setState({ ...cur, t: cur.t + 1 })
  })

  return state
}

const Life: ClientModule<LifeProps, Local> = (props, surface: Surface) => {
  const ui = surface.elements as Ui
  const { Box } = ui
  const state = surface.state ?? seat(props, surface)
  state.ref.props = props
  const { air, cols, laid } = props
  const stage: Stage = { ui, props, wide: cols * cellWidth(), t: state.t }
  const at = landmarks(laid, cols)

  return (
    <Box width={cols} height={ROWS}>
      {at.fire === undefined || isWet(air) ? null : smoke(stage, at.fire)}
      {at.fire === undefined || !isBurning(air) ? null : fire(stage, at.fire)}
      {at.castle === undefined || GULLLESS.includes(groundOf(air)) || air.isNight || isWet(air) || isSnowy(air) ? null : gull(stage, at.castle)}
      {air.isNight || isWet(air) || isSnowy(air) ? null : passer(stage)}
      {reeds(stage, [...clearOf(laid, cols), ...landmarkSpans(at)])}
      {flying(stage)}
      {air.wind > 0 && !isSnowy(air) ? leaves(stage) : null}
      {isWet(air) ? rain(stage) : null}
      {isSnowy(air) ? snow(stage) : null}
      {moment(stage, state.ref)}
    </Box>
  )
}

export default Life
