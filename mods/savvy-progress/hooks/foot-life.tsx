// What lives on the foot scene's ground (hooks/foot-hook.tsx paints it after the trees of foot-grove.tsx and before
// the land, its marks and every crab): tufts and flowers that lean in the wind, a stone, the flag at the plan's end,
// fireflies by night and butterflies by day. Nothing grows where a crab stands (`clear`), so none is ever in front of
// one, and grass stays lower than a crab's legs. Where the plan has walked the growth is green and in flower; ahead of it the ground is bare and grey. It is
// astir while the session works and breathes slowly while it rests; reduced motion and a window out of sight still it.
//
// The scene's paint and sampling come in as this module's own imports, loaded with it (hooks/foot-ink.tsx says why).
import type { ClientModule, ClientSurface } from 'claude-code'

import { FOOT_CELL as CELL, half, ink as inkIn } from './foot-ink'
import type { InkBox } from './foot-ink'
import { FOOT_SAMPLE as SAMPLE } from './foot-lay'
import { meets, seeded as rnd } from './foot-sprite'

/** `rise`: the ground's height as foot-client.tsx samples it; `walked`, `flag`: points along the scene. */
export type LifeProps = { cols: number; rise: number[]; walked: number; flag: number; marks: number[]; clear?: [number, number][]; isAllDone: boolean; isNight: boolean; isLively: boolean }

// As foot-client.tsx's FOOT_ROWS.rest and its ground's top (the flat path's turf).
// Every edge falls on a half point, as there (the window is a 2x screen), and everything is drawn about a third bigger
// than before 2026-12-07, in step with the bigger crabs.
const ROWS = 4
const TOP = 1
// The surface is asked for a frame this often; a resting scene takes one in REST_EVERY.
const TICK_MS = 130
const REST_EVERY = 9
// Nothing grows nearer the scene's ends than this.
const EDGE = 12
const INK = { grass: '#5FA86A', deep: '#3F8A5A', pink: '#E07BC0', gold: '#E9B949', glow: '#F2DE7A', ok: '#6FC593', run: '#B19CF3', rest: '#3F6B56' }

type Local = { t: number; ref: { props: LifeProps; beat: number } }
type Surface = ClientSurface<Local> & { isWindowFocused?: boolean; isMotionReduced?: boolean }
type Ui = Record<string, any>
type At = { x: number; lift: number }

const topAt = (props: LifeProps, x: number): number => TOP + (props.rise[Math.max(0, Math.min(props.rise.length - 1, Math.round(x / SAMPLE)))] ?? 0)

// What lives here is drawn in the scene's resting rows.
const ink = (ui: Ui, box: InkBox) => inkIn(ui, ROWS, box)

// Three blades, each a foot that stands and a tip that leans with the wind; the tallest, at the most, is still lower
// than a 2-point crab's legs (8 points).
const BLADES = [
  { dx: -3, h: 4 },
  { dx: 0, h: 6 },
  { dx: 3, h: 4.5 },
] as const

function tuft(ui: Ui, at: At & { key: string; lean: number; size: number; c: string }) {
  return BLADES.flatMap((blade, k) => [
    ink(ui, { key: `${at.key}f${k}`, x: at.x + blade.dx, lift: at.lift, w: BLADE_W, h: (blade.h * at.size) / 2, c: at.c }),
    ink(ui, { key: `${at.key}t${k}`, x: at.x + blade.dx + at.lean, lift: at.lift + (blade.h * at.size) / 2, w: BLADE_W, h: (blade.h * at.size) / 2, c: at.c }),
  ])
}

const STEM = 7.5
// A blade of grass is this many points wide.
const BLADE_W = 1.5
// A flower's head: four petals round a heart, each a pixel this many points across.
const PETAL = 1.5

function flower(ui: Ui, at: At & { key: string; lean: number; of: 'flower' | 'bloom'; isOut: boolean }) {
  const petal = at.isOut ? (at.of === 'flower' ? INK.pink : INK.gold) : 'inactive'
  const heart = at.isOut ? (at.of === 'flower' ? INK.gold : '#F4F3EE') : INK.rest
  // The head's middle pixel, on a half point, leaning with the wind.
  const [x, y] = [half(at.x + at.lean - PETAL / 2), at.lift + STEM + PETAL]
  const petals = [[0, 1], [-1, 0], [1, 0], [0, -1]] as const

  return [
    ink(ui, { key: `${at.key}s`, x: at.x - 0.5, lift: at.lift, w: 1, h: STEM, c: at.isOut ? INK.deep : INK.rest }),
    ...petals.map(([dx, dy], k) => ink(ui, { key: `${at.key}p${k}`, x: x + dx * PETAL, lift: y + dy * PETAL, w: PETAL, h: PETAL, c: petal })),
    ink(ui, { key: `${at.key}h`, x, lift: y, w: PETAL, h: PETAL, c: heart }),
  ]
}

const stone = (ui: Ui, at: At & { key: string }) => [
  ink(ui, { key: `${at.key}a`, x: at.x - 4, lift: at.lift, w: 8, h: 3, c: 'subtle' }),
  ink(ui, { key: `${at.key}b`, x: at.x - 2, lift: at.lift + 3, w: 4.5, h: 2, c: 'subtle' }),
]

// Growth comes in patches, a meadow here and a bare stretch there, as it does on a hillside: evenly spaced, the same
// things read as a row of marks. A patch is mostly grass of several heights and a flower or two; the trees and bushes
// are foot-grove.tsx's, behind it.
const PATCH = { every: 96, half: 30, least: 4, most: 7 }
type Kind = 'tuft' | 'flower' | 'bloom' | 'stone'
// What a patch's thing is, by a steady number in [0, 1): grass most of all.
const KIND_UNDER: readonly [under: number, kind: Kind][] = [[0.6, 'tuft'], [0.76, 'flower'], [0.9, 'bloom'], [1, 'stone']]

function places(wide: number): { x: number; kind: Kind; size: number }[] {
  const patches = Math.max(1, Math.round((wide - EDGE * 2) / PATCH.every))

  return Array.from({ length: patches }, (_, p) => {
    const mid = EDGE + PATCH.half + ((wide - EDGE * 2 - PATCH.half * 2) * (p + 0.5 + (rnd(p, 3) - 0.5) * 0.5)) / patches
    const count = PATCH.least + Math.floor(rnd(p, 4) * (PATCH.most - PATCH.least + 1))

    return Array.from({ length: count }, (_, k) => {
      const i = p * 9 + k
      const kind = KIND_UNDER.find(([under]) => rnd(i, 2) < under)?.[1] ?? 'tuft'

      // The patch thins toward its edges: most of it stands near its middle.
      return { x: mid + (rnd(i, 5) - 0.5) * 2 * PATCH.half * (0.35 + 0.65 * rnd(i, 6)), kind, size: 0.8 + rnd(i, 7) * 0.45 }
    })
  }).flat()
}

const MARK_CLEAR = 11
// How far to each side of its place a thing of the growth reaches, for keeping clear of the crabs.
const REACH = 6

// What grows along the ground: the same things at the same places each time, leaning with a wind that passes over them.
function growth(ui: Ui, props: LifeProps, t: number) {
  return places(props.cols * CELL.w).map((place, i) => {
    // A step's mark is left clear: nothing grows over it.
    if (props.marks.some(mark => Math.abs(mark - place.x) < MARK_CLEAR) || meets(place.x, REACH, props.clear ?? [])) return []
    const at = { key: `g${i}`, x: place.x, lift: topAt(props, place.x) }
    const isOut = place.x < props.walked
    const lean = Math.sin(t * 0.55 - place.x * 0.05) * (isOut ? 0.9 : 0.4)
    if (place.kind === 'flower' || place.kind === 'bloom') return flower(ui, { ...at, lean, of: place.kind, isOut })
    if (place.kind === 'stone') return stone(ui, at)

    return tuft(ui, { ...at, lean, size: place.size, c: isOut ? INK.grass : INK.rest })
  })
}

// The flag past the last step: its cloth in strips that ride a wave, green once every step is done.
const CLOTH = { strips: 5, w: 2.5, h: 8, pole: 28, poleW: 1.5 }

function flag(ui: Ui, props: LifeProps, t: number) {
  const at = { x: props.flag, lift: topAt(props, props.flag) }
  const c = props.isAllDone ? INK.ok : INK.run

  return [
    ink(ui, { key: 'pole', x: at.x, lift: at.lift, w: CLOTH.poleW, h: CLOTH.pole, c: 'inactive' }),
    ...Array.from({ length: CLOTH.strips }, (_, k) =>
      ink(ui, { key: `fl${k}`, x: at.x + CLOTH.poleW + k * CLOTH.w, lift: at.lift + CLOTH.pole - CLOTH.h + Math.sin(t * 0.9 - k * 0.8) * (0.3 + k * 0.25), w: CLOTH.w, h: CLOTH.h, c }),
    ),
  ]
}

// Fireflies by night: each drifts about its own place over the ground and glows on and off.
const FLIES = 6

function fireflies(ui: Ui, props: LifeProps, t: number) {
  const wide = props.cols * CELL.w

  return Array.from({ length: FLIES }, (_, i) => {
    if (Math.sin(t * 0.33 + i * 1.7) < -0.15) return null
    const x = 20 + rnd(i, 5) * (wide - 40) + Math.sin(t * 0.07 + i * 2.1) * 16

    return ink(ui, { key: `ff${i}`, x, lift: topAt(props, x) + 12 + rnd(i, 6) * 22 + Math.sin(t * 0.11 + i) * 6, w: 2, h: 2, c: INK.glow })
  })
}

// Butterflies by day: a body and two wings that close and open as it wanders.
const WINGS = 2

function butterflies(ui: Ui, props: LifeProps, t: number) {
  const wide = props.cols * CELL.w

  return Array.from({ length: WINGS }, (_, i) => {
    const x = 40 + rnd(i, 7) * (wide - 80) + Math.sin(t * 0.05 + i * 3) * 34
    const lift = topAt(props, x) + 16 + Math.sin(t * 0.13 + i * 3) * 8
    const span = (t + i) % 2 === 0 ? 3 : 1.5
    const c = i % 2 === 0 ? INK.pink : INK.gold

    return [
      ink(ui, { key: `bl${i}`, x: x - span, lift, w: span, h: 3.5, c }),
      ink(ui, { key: `br${i}`, x: x + 1, lift, w: span, h: 3.5, c }),
      ink(ui, { key: `bb${i}`, x, lift: lift - 0.5, w: 1, h: 3, c: 'inactive' }),
    ]
  })
}

function seat(props: LifeProps, surface: Surface): Local {
  const state: Local = { t: 0, ref: { props, beat: 0 } }
  surface.setState(state)
  surface.every(TICK_MS, () => {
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

  return (
    <Box width={props.cols} height={ROWS}>
      {growth(ui, props, state.t)}
      {flag(ui, props, state.t)}
      {props.isNight ? fireflies(ui, props, state.t) : butterflies(ui, props, state.t)}
    </Box>
  )
}

export default Life
