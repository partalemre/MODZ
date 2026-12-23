// What moves on the foot scene's ground (hooks/foot-hook.tsx paints it over the still ground and under the plan and
// every crab): the windmill's sails, the cabin's smoke, the pond's duck, tall grass in the wind, birds and butterflies
// by day, fireflies by night, leaves on a windy day, rain and snow. Only what moves is here, a few dozen boxes: the
// surface sends a frame's tree whole, and everything still in it would be sent again at each frame. It is astir while
// the session works and slow while it rests; reduced motion and a window out of sight still it.
import type { ClientModule, ClientSurface } from 'claude-code'

import { isSnowy, isWet, lit } from './foot-air'
import type { GroundProps } from './foot-far'
import { cellWidth, dotOf } from './foot-grain'
import { ink as inkIn } from './foot-ink'
import type { InkBox } from './foot-ink'
import { FOOT_ROWS, GROUND } from './foot-lay'
import { grassInk } from './foot-near'
import { CABIN, MILL, clearOf, landmarkSpans, landmarks } from './foot-place'
import { thing } from './foot-grove'
import { meets, seeded as rnd, spriteBoxes } from './foot-sprite'

export type LifeProps = GroundProps & { isLively: boolean }

const ROWS = FOOT_ROWS.rest
/** The surface is asked for a frame this often; a resting scene takes one in REST_EVERY. */
export const LIFE_TICK_MS = 140
const REST_EVERY = 7
const EDGE = 12

type Local = { t: number; ref: { props: LifeProps; beat: number } }
type Surface = ClientSurface<Local> & { isWindowFocused?: boolean; isMotionReduced?: boolean }
type Ui = Record<string, any>
type Stage = { ui: Ui; props: LifeProps; wide: number; t: number }

const ink = (ui: Ui, box: InkBox) => inkIn(ui, ROWS, box)
// `n` going round from 0 to `size`, whatever its sign.
const round = (n: number, size: number): number => ((n % size) + size) % size

// The mill's four sails: each a row of squares along its arm, turning faster the harder it blows.
const SAILS = { arms: 4, w: 2.5, step: 3, turn: [0.035, 0.09, 0.2], c: '#E4DCCF' }
function sails({ ui, props, t }: Stage, x: number) {
  const hub = MILL.lift + MILL.hub * dotOf(MILL.dot)
  const at = t * (SAILS.turn[props.air.wind] ?? 0)

  return Array.from({ length: SAILS.arms * MILL.arm }, (_, i) => {
    const [arm, k] = [Math.floor(i / MILL.arm), (i % MILL.arm) + 1]
    const angle = at + (arm * Math.PI) / 2

    return ink(ui, { key: `sail${i}`, x: x + Math.cos(angle) * k * SAILS.step - SAILS.w / 2, lift: hub + Math.sin(angle) * k * SAILS.step - SAILS.w / 2, w: SAILS.w, h: SAILS.w, c: lit(SAILS.c, props.air) })
  })
}

// The cabin's smoke: puffs that rise from the flue, lean with the wind, grow and thin away.
const SMOKE = { puffs: 4, life: 26, up: 0.75 }
function smoke({ ui, props, t }: Stage, x: number) {
  const dot = dotOf(CABIN.dot)

  return Array.from({ length: SMOKE.puffs }, (_, i) => {
    const age = round(t + (i * SMOKE.life) / SMOKE.puffs, SMOKE.life)
    const size = 2 + age * 0.12

    return ink(ui, { key: `smoke${i}`, x: x + CABIN.flue.x * dot + age * (0.15 + props.air.wind * 0.55), lift: CABIN.lift + 10 * dot + age * SMOKE.up, w: size, h: size, c: `rgba(214,214,226,${(0.45 * (1 - age / SMOKE.life)).toFixed(2)})` })
  })
}

// The duck on the pond, paddling from bank to bank; it sits still on ice.
const DUCK = { rows: ['.hh..', 'ohh..', '.wwww', '.www.'], mirror: ['..hh.', '..hho', 'wwww.', '.www.'], inks: { h: '#3F7F6A', o: '#E39A4B', w: '#EDE6DA' }, reach: 14 }
function duck({ ui, props, t }: Stage, x: number) {
  const at = isSnowy(props.air) ? 0 : t * 0.045
  const rows = Math.cos(at) < 0 ? DUCK.rows : DUCK.mirror
  const inks = Object.fromEntries(Object.entries(DUCK.inks).map(([key, hex]) => [key, lit(hex, props.air)]))

  return thing(ui, { key: 'duck', x: x + Math.sin(at) * DUCK.reach, lift: GROUND + 2, dot: dotOf(1.5), boxes: spriteBoxes(rows, inks), tall: rows.length, wide: 5 })
}

// Tall grass that leans with the wind passing over it: a foot that stands and a tip that moves.
const REEDS = { most: 16, w: 1.5, foot: 4, tip: 4.5, sway: [0.8, 2, 3.4] }
function reeds({ ui, props, wide, t }: Stage, taken: readonly [number, number][]) {
  const c = grassInk(props.air)
  const far = REEDS.sway[props.air.wind] ?? 0

  return Array.from({ length: REEDS.most }, (_, i) => {
    const x = EDGE + rnd(i, 51) * (wide - EDGE * 2)
    if (meets(x, REEDS.w + far, taken)) return null
    const lean = far * (0.35 * props.air.wind + Math.sin(t * (0.16 + 0.1 * props.air.wind) - x * 0.02))

    return [ink(ui, { key: `rf${i}`, x, lift: GROUND, w: REEDS.w, h: REEDS.foot, c }), ink(ui, { key: `rt${i}`, x: x + lean, lift: GROUND + REEDS.foot, w: REEDS.w, h: REEDS.tip, c })]
  })
}

// Birds by day, crossing in a loose three with their wings up and down; none in rain, snow or a strong wind.
const BIRD = { up: ['b...b', '.b.b.', '..b..'], down: ['.....', '.bbb.', 'b...b'], ink: '#3B3A52', pace: 2.1, lift: 40 }
function birds({ ui, props, wide, t }: Stage) {
  const lead = round(t * BIRD.pace, wide * 2.4) - 40

  return [[0, 0], [-13, -5], [-15, 5]].flatMap(([dx = 0, dy = 0], i) => {
    const x = lead + dx
    if (x < EDGE || x > wide - EDGE) return []
    const rows = (t + i) % 6 < 3 ? BIRD.up : BIRD.down

    return thing(ui, { key: `bird${i}`, x, lift: BIRD.lift + dy + Math.sin(t * 0.08 + i) * 2, dot: dotOf(1), boxes: spriteBoxes(rows, { b: lit(BIRD.ink, props.air) }), tall: 3, wide: 5 })
  })
}

// Butterflies on a calm warm day: a body and two wings that close and open as it wanders.
function butterflies({ ui, wide, t }: Stage) {
  return [0, 1].flatMap(i => {
    const x = 40 + rnd(i, 7) * (wide - 80) + Math.sin(t * 0.05 + i * 3) * 34
    const lift = GROUND + 16 + Math.sin(t * 0.13 + i * 3) * 8
    const span = (t + i) % 2 === 0 ? 3 : 1.5
    const c = i === 0 ? '#D58FBE' : '#E3BE72'

    return [ink(ui, { key: `bl${i}`, x: x - span, lift, w: span, h: 3.5, c }), ink(ui, { key: `br${i}`, x: x + 1, lift, w: span, h: 3.5, c }), ink(ui, { key: `bb${i}`, x, lift: lift - 0.5, w: 1, h: 3, c: '#4F4A57' })]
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
const LEAF = { most: 7, inks: ['#D09A62', '#A9704B', '#C9B469'], pace: [0, 5, 9] }
const leaves = ({ ui, props, wide, t }: Stage) =>
  Array.from({ length: LEAF.most }, (_, i) => {
    const x = round(rnd(i, 61) * wide + t * (LEAF.pace[props.air.wind] ?? 0) * (0.7 + rnd(i, 62) * 0.6), wide)
    const isFlat = (t + i) % 4 < 2

    return ink(ui, { key: `leaf${i}`, x, lift: GROUND + 6 + rnd(i, 63) * 34 + Math.sin(t * 0.3 + i * 2) * 5, w: isFlat ? 3 : 1.5, h: isFlat ? 1.5 : 3, c: lit(LEAF.inks[i % LEAF.inks.length] ?? '', props.air) })
  })

// Rain slants with the wind and splashes where it lands; snow drifts down, swaying.
const FALL = { drops: 22, flakes: 24, high: 52 }
const rain = ({ ui, props, wide, t }: Stage) =>
  Array.from({ length: FALL.drops }, (_, i) => {
    const fallen = round(rnd(i, 71) * FALL.high + t * (13 + rnd(i, 72) * 5), FALL.high)
    const x = round(rnd(i, 73) * wide + fallen * 0.35 * props.air.wind + Math.floor(t / 4) * 37 * rnd(i, 74), wide)
    if (fallen > FALL.high - 9) return ink(ui, { key: `drop${i}`, x: x - 2, lift: GROUND + 2, w: 5, h: 1, c: 'rgba(190,212,238,0.6)' })

    return ink(ui, { key: `drop${i}`, x, lift: FALL.high - fallen - 7, w: 1, h: 7, c: 'rgba(170,198,230,0.55)' })
  })
const snow = ({ ui, props, wide, t }: Stage) =>
  Array.from({ length: FALL.flakes }, (_, i) => {
    const fallen = round(rnd(i, 81) * FALL.high + t * (0.8 + rnd(i, 82) * 0.8), FALL.high)
    const size = rnd(i, 84) < 0.4 ? 2 : 1.5

    return ink(ui, { key: `flake${i}`, x: round(rnd(i, 83) * wide + Math.sin(t * 0.08 + i) * 5 + t * props.air.wind * 1.4, wide), lift: FALL.high - fallen, w: size, h: size, c: 'rgba(240,244,252,0.85)' })
  })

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
    if (cur.ref.props.isLively || cur.ref.beat % REST_EVERY === 0) surface.setState({ ...cur, t: cur.t + 1 })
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
      {at.mill === undefined ? null : sails(stage, at.mill)}
      {at.cabin === undefined ? null : smoke(stage, at.cabin)}
      {at.pond === undefined ? null : duck(stage, at.pond)}
      {reeds(stage, [...clearOf(laid, cols), ...landmarkSpans(at)])}
      {flying(stage)}
      {air.wind > 0 && !isSnowy(air) ? leaves(stage) : null}
      {isWet(air) ? rain(stage) : null}
      {isSnowy(air) ? snow(stage) : null}
    </Box>
  )
}

export default Life
