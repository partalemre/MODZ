// What lives on the foot scene's ground (hooks/foot-hook.tsx draws it between the land and the crabs): tufts and
// flowers that lean in the wind, a bush or a stone, the flag at the plan's end, fireflies by night and butterflies by
// day. Where the plan has walked the growth is green and in flower; ahead of it the ground is bare and grey. It is
// astir while the session works and breathes slowly while it rests; reduced motion and a window out of sight still it.
//
// This file is loaded by itself, beside the page: it imports nothing of the mod's, so the few measures it shares
// with foot-client.tsx are written again here.
import type { ClientModule, ClientSurface } from 'claude-code'

/** `rise`: the ground's height as foot-client.tsx samples it; `walked`, `flag`: points along the scene. */
export type LifeProps = { cols: number; rise: number[]; walked: number; flag: number; isAllDone: boolean; isNight: boolean; isLively: boolean }

// As foot-client.tsx's FOOT_CELL, FOOT_SAMPLE, FOOT_ROWS.rest and its ground's top.
const CELL = { w: 8.4, h: 17 }
const SAMPLE = 4
const ROWS = 4
const TOP = 9
// The surface is asked for a frame this often; a resting scene takes one in REST_EVERY.
const TICK_MS = 130
const REST_EVERY = 9
// One thing grows every so many points, a little off its place; none nearer the ends than EDGE.
const SPACING = 27
const EDGE = 12
const KINDS = ['tuft', 'flower', 'tuft', 'bush', 'tuft', 'bloom', 'stone', 'tuft'] as const
const INK = { grass: '#5FA86A', deep: '#3F8A5A', pink: '#E07BC0', gold: '#E9B949', glow: '#F2DE7A', ok: '#6FC593', run: '#B19CF3', rest: '#3F6B56', restDeep: '#2F5444' }
// Each glyph with where its middle lies in its cell, in points from the cell's left and bottom (measured in the app).
const GLYPH = { flower: { ch: '✿', cx: 4.75, cy: 7.25 }, bloom: { ch: '❀', cx: 4.75, cy: 7.25 }, club: { ch: '♣', cx: 4.5, cy: 8.5 } } as const

type Local = { t: number; ref: { props: LifeProps; beat: number } }
type Surface = ClientSurface<Local> & { isWindowFocused?: boolean; isMotionReduced?: boolean }
type Ui = Record<string, any>
type At = { x: number; lift: number }

const cells = (n: number): number => Math.round(n * 1000) / 1000
// The same number each time for a place and a salt, between 0 and 1.
const rnd = (i: number, salt: number): number => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453

  return v - Math.floor(v)
}
const topAt = (props: LifeProps, x: number): number => TOP + (props.rise[Math.max(0, Math.min(props.rise.length - 1, Math.round(x / SAMPLE)))] ?? 0)

function ink(ui: Ui, box: { key: string; x: number; lift: number; w: number; h: number; c: string }) {
  const { Box } = ui

  return <Box key={box.key} position="absolute" left={cells(box.x / CELL.w)} top={cells(ROWS - (box.lift + box.h) / CELL.h)} width={cells(box.w / CELL.w)} height={cells(box.h / CELL.h)} backgroundColor={box.c} />
}

function glyph(ui: Ui, at: At & { key: string; of: keyof typeof GLYPH; c: string }) {
  const { Box, Text } = ui
  const { ch, cx, cy } = GLYPH[at.of]

  return (
    <Box key={at.key} position="absolute" left={cells((at.x - cx) / CELL.w)} top={cells(ROWS - (at.lift - cy) / CELL.h - 1)} width={2} height={1}>
      <Text color={at.c}>{ch}</Text>
    </Box>
  )
}

// Three blades, each a foot that stands and a tip that leans with the wind.
const BLADES = [
  { dx: -2.4, h: 4 },
  { dx: 0, h: 6.5 },
  { dx: 2.4, h: 4.6 },
] as const

function tuft(ui: Ui, at: At & { key: string; lean: number; c: string }) {
  return BLADES.flatMap((blade, k) => [
    ink(ui, { key: `${at.key}f${k}`, x: at.x + blade.dx, lift: at.lift, w: 1.1, h: blade.h / 2, c: at.c }),
    ink(ui, { key: `${at.key}t${k}`, x: at.x + blade.dx + at.lean, lift: at.lift + blade.h / 2, w: 1.1, h: blade.h / 2, c: at.c }),
  ])
}

const STEM = 7

function flower(ui: Ui, at: At & { key: string; lean: number; of: 'flower' | 'bloom'; isOut: boolean }) {
  const head = at.isOut ? (at.of === 'flower' ? INK.pink : INK.gold) : 'inactive'

  return [
    ink(ui, { key: `${at.key}s`, x: at.x - 0.5, lift: at.lift, w: 1, h: STEM, c: at.isOut ? INK.deep : INK.rest }),
    glyph(ui, { key: `${at.key}h`, x: at.x + at.lean, lift: at.lift + STEM + 2.5, of: at.of, c: head }),
  ]
}

const bush = (ui: Ui, at: At & { key: string; isOut: boolean }) => [
  glyph(ui, { key: `${at.key}a`, x: at.x - 3, lift: at.lift + 3.5, of: 'club', c: at.isOut ? INK.deep : INK.restDeep }),
  glyph(ui, { key: `${at.key}b`, x: at.x + 3, lift: at.lift + 4.5, of: 'club', c: at.isOut ? INK.grass : INK.rest }),
]

const stone = (ui: Ui, at: At & { key: string }) => [
  ink(ui, { key: `${at.key}a`, x: at.x - 3, lift: at.lift, w: 6, h: 2.4, c: 'subtle' }),
  ink(ui, { key: `${at.key}b`, x: at.x - 1.6, lift: at.lift + 2.4, w: 3.4, h: 1.6, c: 'subtle' }),
]

// What grows along the ground: the same things at the same places each time, leaning with a wind that passes over them.
function growth(ui: Ui, props: LifeProps, t: number) {
  const wide = props.cols * CELL.w
  const count = Math.max(0, Math.floor((wide - EDGE * 2) / SPACING))

  return Array.from({ length: count }, (_, i) => {
    const x = EDGE + i * SPACING + rnd(i, 1) * 9
    const at = { key: `g${i}`, x, lift: topAt(props, x) }
    const kind = KINDS[(i * 3 + Math.floor(rnd(i, 2) * 2)) % KINDS.length]
    const isOut = x < props.walked
    const lean = Math.sin(t * 0.55 - x * 0.05) * (isOut ? 0.9 : 0.4)
    if (kind === 'flower' || kind === 'bloom') return flower(ui, { ...at, lean, of: kind, isOut })
    if (kind === 'bush') return bush(ui, { ...at, isOut })
    if (kind === 'stone') return stone(ui, at)

    return tuft(ui, { ...at, lean, c: isOut ? INK.grass : INK.rest })
  })
}

// The flag past the last step: its cloth in strips that ride a wave, green once every step is done.
const CLOTH = { strips: 5, w: 2, h: 6, pole: 21 }

function flag(ui: Ui, props: LifeProps, t: number) {
  const at = { x: props.flag, lift: topAt(props, props.flag) }
  const c = props.isAllDone ? INK.ok : INK.run

  return [
    ink(ui, { key: 'pole', x: at.x, lift: at.lift, w: 1.3, h: CLOTH.pole, c: 'inactive' }),
    ...Array.from({ length: CLOTH.strips }, (_, k) =>
      ink(ui, { key: `fl${k}`, x: at.x + 1.3 + k * CLOTH.w, lift: at.lift + CLOTH.pole - CLOTH.h + Math.sin(t * 0.9 - k * 0.8) * (0.3 + k * 0.25), w: CLOTH.w, h: CLOTH.h, c }),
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

    return ink(ui, { key: `ff${i}`, x, lift: topAt(props, x) + 12 + rnd(i, 6) * 22 + Math.sin(t * 0.11 + i) * 6, w: 1.6, h: 1.6, c: INK.glow })
  })
}

// Butterflies by day: a body and two wings that close and open as it wanders.
const WINGS = 2

function butterflies(ui: Ui, props: LifeProps, t: number) {
  const wide = props.cols * CELL.w

  return Array.from({ length: WINGS }, (_, i) => {
    const x = 40 + rnd(i, 7) * (wide - 80) + Math.sin(t * 0.05 + i * 3) * 34
    const lift = topAt(props, x) + 16 + Math.sin(t * 0.13 + i * 3) * 8
    const span = (t + i) % 2 === 0 ? 2.4 : 1
    const c = i % 2 === 0 ? INK.pink : INK.gold

    return [
      ink(ui, { key: `bl${i}`, x: x - span, lift, w: span, h: 2.6, c }),
      ink(ui, { key: `br${i}`, x: x + 0.8, lift, w: span, h: 2.6, c }),
      ink(ui, { key: `bb${i}`, x, lift: lift - 0.4, w: 0.8, h: 2.2, c: 'inactive' }),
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
