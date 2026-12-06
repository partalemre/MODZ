import type { ClientModule, ClientPointerEvent, ClientSurface } from 'claude-code'

// The session's scene on the message box's top edge, drawn in the surface's own cells: boxes of colour for the land,
// the path, the crabs' pixels and the plan's marks, text for the cards. It runs beside the page, so the crabs step, a
// new helper drops in and a card opens under the pointer with no redraw of the mod's. Everything it needs comes in
// its props (foot.ts). Over lines of the conversation it draws nothing: a person who scrolled up reads them whole.

// This file is loaded by itself, beside the page: it imports nothing of the mod's, and foot.ts takes its types from here.
export type FootLine = { text: string; label?: string; isBold?: boolean }
export type FootStep = { state: 'done' | 'now' | 'next'; lines: FootLine[] }
/** One box of a crab on its 30×28 grid: where, how big, its colour and its group (`bd`, the legs `la`/`lb`, a prop). */
export type FootRect = [x: number, y: number, w: number, h: number, c: string, cls: string]
/** `isMoving`: at work, so its legs step; `isNew`: just started, so it drops in; `isLeaving`: just ended. */
export type FootCrab = { id: string; rects: FootRect[]; lines: FootLine[]; isMoving: boolean; isNew: boolean; isLeaving: boolean }
/** A thing on the ground `x` points along: its boxes from its foot at (0, 0), y up being negative, each with its ink. */
export type FootThing = { x: number; isFront: boolean; boxes: [c: string, x: number, y: number, w: number, h: number][] }
/** `stand`: how far along the steps the session crab stands, 0 to 1, or -1 with no plan. `rise`: the ground's height
 *  over its lowest point, in points, a sample every FOOT_SAMPLE points along the scene. */
export type FootProps = { cols: number; rise: number[]; things: FootThing[]; steps: FootStep[]; stand: number; lead: FootCrab; helpers: FootCrab[] }

/** Rows the scene's region takes above the message box: at rest the land and the crabs alone, so the conversation
 *  over them keeps the pointer; tall only while a card is open or a helper falls in. */
export const FOOT_ROWS = { rest: 4, tall: 13 }
/** The desktop's monospaced cell, in points of the page (measured in the app, 2026-12-07). */
export const FOOT_CELL = { w: 8.4, h: 17 }
/** The ground's shape is sampled this many points apart. */
export const FOOT_SAMPLE = 4

// The path lies this far over the box's edge at the ground's lowest point; the ground the crabs stand on, over the path.
const LIFT = { path: 4, ground: 8 }
const PATH_PT = 2
// The steps run between these insets from the scene's ends; the flag stands past the last.
const INSET = { from: 26, to: 44, flag: 16 }
// A crab's grid (30 × 28, feet at row 26) and the points one of its pixels takes.
const GRID = { w: 30, feet: 26 }
const DOT = 1.4
const CRAB_PT = GRID.w * DOT
const GAP_PT = CRAB_PT * 0.86
const CARD_COLS = 40
// A card opens this far over the ground: past a crab's hat, the thought over it and its rise under the pointer.
const CRAB_OVER = GRID.feet * DOT + 14
const TICK_MS = 100
// A leg pair is up for this many ticks, then the other.
const STEP_TICKS = 3
// A new helper falls from this high, lands and bounces twice (points), over this many ticks.
const DROP = { from: 96, ticks: 15, lands: 0.56, first: 7, settles: 0.82, second: 2 }
const NEVER = -1000
// The kinds of work's inks the strip uses (theme.ts): done, under way, and the path walked.
const INK = { ok: '#6FC593', okDeep: '#1F6E43', run: '#B19CF3' }

type Local = { hover: string; tick: number; born: Record<string, number>; ref: { props: FootProps; cols: number; beat: number } }
// The three the types this is checked against (Claude Code 2.1.296) do not name; absent, the window is watched, moves
// and has nothing under the scene.
type Covered = { x: number; y: number; columns: number; rows: number; kind: string }
type Surface = ClientSurface<Local> & { isWindowFocused?: boolean; isMotionReduced?: boolean; beneath?: readonly Covered[] }
type Ui = Record<string, any>
// What a drawing is laid out in: the region's columns and rows now.
type Room = { cols: number; rows: number }
// A place something stands, in points: along the scene, and over the box's edge.
type Place = { x: number; lift: number }
// `over`: how far over the box's edge its card opens, clear of the crabs that may stand there.
type Spot = Place & { key: string; lines: FootLine[]; tall: number; over: number }

const crabsOf = (props: FootProps): FootCrab[] => [props.lead, ...props.helpers]

// How far above its place a crab is, in points, `age` ticks after it was first seen.
function dropAt(age: number): number {
  const at = age / DROP.ticks
  if (at >= 1 || at < 0) return 0
  if (at < DROP.lands) return DROP.from * (1 - (at / DROP.lands) ** 2)
  if (at < DROP.settles) return DROP.first * Math.sin((Math.PI * (at - DROP.lands)) / (DROP.settles - DROP.lands))

  return DROP.second * Math.sin((Math.PI * (at - DROP.settles)) / (1 - DROP.settles))
}

const isFalling = (state: Local, props: FootProps): boolean => crabsOf(props).some(crab => state.tick - (state.born[crab.id] ?? NEVER) < DROP.ticks)
const rowsOf = (state: Local, props: FootProps): number => (state.hover !== '' || isFalling(state, props) ? FOOT_ROWS.tall : FOOT_ROWS.rest)

// The first call seats the instance: a helper flagged new drops in, the others are simply there. Later, any helper
// not seen before drops in.
function seat(props: FootProps, surface: Surface): Local {
  const born = Object.fromEntries(crabsOf(props).map(crab => [crab.id, crab.isNew ? 0 : NEVER]))
  const state: Local = { hover: '', tick: 0, born, ref: { props, cols: surface.columns, beat: 0 } }
  surface.setState(state)
  surface.every(TICK_MS, () => {
    const cur = surface.state
    if (cur === undefined || surface.isMotionReduced === true || surface.isWindowFocused === false) return
    cur.ref.beat += 1
    // A fall is drawn at every tick; a step only when the legs change, so a working scene redraws three times a second.
    if (isFalling(cur, cur.ref.props)) surface.setState({ ...cur, tick: cur.tick + 1 })
    else if (crabsOf(cur.ref.props).some(crab => crab.isMoving) && cur.ref.beat % STEP_TICKS === 0) surface.setState({ ...cur, tick: cur.tick + STEP_TICKS })
  })
  surface.onPointer(event => {
    const cur = surface.state
    if (cur === undefined) return
    const room = { cols: cur.ref.cols, rows: rowsOf(cur, cur.ref.props) }
    const hover = event.type === 'leave' ? '' : (spotAt(cur.ref.props, room, event)?.key ?? '')
    if (hover !== cur.hover) surface.setState({ ...cur, hover })
  })

  return state
}

const riseAt = (props: FootProps, x: number): number => props.rise[Math.max(0, Math.min(props.rise.length - 1, Math.round(x / FOOT_SAMPLE)))] ?? 0
const pathAt = (props: FootProps, x: number): number => LIFT.path + riseAt(props, x)
const groundAt = (props: FootProps, x: number): number => pathAt(props, x) + LIFT.ground

// Where things stand, in points along the scene: the steps from end to end, the session crab at its step, the helpers
// beside it on the side with more room.
function layout(props: FootProps, cols: number): { from: number; to: number; steps: number[]; crabs: number[] } {
  const from = INSET.from
  const to = Math.max(from, cols * FOOT_CELL.w - INSET.to)
  const last = props.steps.length - 1
  const steps = props.steps.map((_, i) => (last <= 0 ? (from + to) / 2 : from + ((to - from) * i) / last))
  const lead = props.stand < 0 ? (from + to) / 2 : from + (to - from) * props.stand
  const side = lead > (from + to) / 2 ? -1 : 1

  return { from, to, steps, crabs: [lead, ...props.helpers.map((_, i) => lead + side * GAP_PT * (i + 1))] }
}

function spots(props: FootProps, cols: number): { crabs: Spot[]; steps: Spot[] } {
  const lay = layout(props, cols)

  return {
    crabs: crabsOf(props).map((crab, i) => {
      const x = lay.crabs[i] ?? 0

      return { key: `c:${crab.id}`, x, lift: groundAt(props, x), lines: crab.lines, tall: GRID.feet * DOT, over: groundAt(props, x) + CRAB_OVER }
    }),
    steps: props.steps.map((step, i) => {
      const x = lay.steps[i] ?? 0

      return { key: `s:${i}`, x, lift: pathAt(props, x) - 6, lines: step.lines, tall: 12, over: groundAt(props, x) + CRAB_OVER }
    }),
  }
}

// The thing under the pointer: a crab before the step it stands over.
function spotAt(props: FootProps, room: Room, event: ClientPointerEvent): Spot | undefined {
  const x = (event.fine?.x ?? event.x + 0.5) * FOOT_CELL.w
  const lift = (room.rows - (event.fine?.y ?? event.y + 0.5)) * FOOT_CELL.h
  const all = spots(props, room.cols)
  const isOn = (spot: Spot, half: number): boolean => Math.abs(x - spot.x) <= half && lift >= spot.lift - 2 && lift <= spot.lift + spot.tall + 2
  const reach = Math.min(12, all.steps.length < 2 ? 12 : Math.abs((all.steps[1]?.x ?? 0) - (all.steps[0]?.x ?? 0)) / 2)

  return all.crabs.find(spot => isOn(spot, CRAB_PT / 2)) ?? all.steps.find(spot => isOn(spot, reach))
}

// One box of colour, given in points: `x` along the scene, `lift` over the box's edge to its foot.
function ink(ui: Ui, rows: number, box: { key: string; x: number; lift: number; w: number; h: number; c: string }) {
  const { Box } = ui

  return <Box key={box.key} position="absolute" left={box.x / FOOT_CELL.w} top={rows - (box.lift + box.h) / FOOT_CELL.h} width={box.w / FOOT_CELL.w} height={box.h / FOOT_CELL.h} backgroundColor={box.c} />
}

// A circle of `r` points around a place, a box to each point row; with `hole`, a ring that wide.
function round(ui: Ui, rows: number, at: Place & { key: string; r: number; c: string; hole?: number }) {
  const lines = Array.from({ length: Math.round(at.r * 2) }, (_, i) => i - at.r + 0.5)

  return lines.flatMap(dy => {
    const half = Math.sqrt(Math.max(0, at.r ** 2 - dy ** 2))
    const inner = at.hole === undefined ? 0 : Math.sqrt(Math.max(0, at.hole ** 2 - dy ** 2))
    const row = { lift: at.lift + dy - 0.5, h: 1, c: at.c }
    if (inner === 0) return [ink(ui, rows, { key: `${at.key}${dy}`, x: at.x - half, w: half * 2, ...row })]

    return [ink(ui, rows, { key: `${at.key}${dy}l`, x: at.x - half, w: half - inner, ...row }), ink(ui, rows, { key: `${at.key}${dy}r`, x: at.x + inner, w: half - inner, ...row })]
  })
}

// The tick of a step done, as the strip draws it: down a little, then up to the right.
const TICK = [[-2.6, 0.2], [-1.8, -0.7], [-1, -1.6], [-0.2, -0.8], [0.6, 0.1], [1.4, 1], [2.2, 1.9]] as const

function mark(ui: Ui, rows: number, at: Place & { key: string; state: FootStep['state'] }) {
  if (at.state === 'done') return [...round(ui, rows, { ...at, r: 5, c: INK.okDeep }), ...TICK.map(([dx, dy], i) => ink(ui, rows, { key: `${at.key}t${i}`, x: at.x + dx - 0.7, lift: at.lift + dy - 0.7, w: 1.5, h: 1.5, c: INK.ok }))]
  if (at.state === 'now') return [...round(ui, rows, { ...at, key: `${at.key}o`, r: 5.5, hole: 4, c: INK.run }), ...round(ui, rows, { ...at, key: `${at.key}i`, r: 2.5, c: INK.run })]

  return round(ui, rows, { ...at, r: 3.5, hole: 2.3, c: 'inactive' })
}

// The path along the ground, a box to each run of one height: walked in green as far as the step reached.
function path(ui: Ui, props: FootProps, room: Room) {
  const lay = layout(props, room.cols)
  const reached = props.steps.findLastIndex(step => step.state !== 'next')
  const until = lay.steps[reached] ?? lay.from
  const runs: { x: number; w: number; lift: number; isWalked: boolean }[] = []
  for (let x = lay.from; x < lay.to; x += FOOT_SAMPLE) {
    const next = { lift: pathAt(props, x), isWalked: x < until }
    const last = runs.at(-1)
    if (last !== undefined && last.lift === next.lift && last.isWalked === next.isWalked) last.w += FOOT_SAMPLE
    else runs.push({ x, w: FOOT_SAMPLE, ...next })
  }
  const isAllDone = props.steps.length > 0 && props.steps.every(step => step.state === 'done')
  const flag = { x: lay.to + INSET.flag, lift: groundAt(props, lay.to + INSET.flag), c: isAllDone ? INK.ok : 'inactive' }

  return [
    ...runs.map((run, i) => ink(ui, room.rows, { key: `p${i}`, x: run.x, w: run.w, lift: run.lift - PATH_PT / 2, h: PATH_PT, c: run.isWalked ? INK.ok : 'subtle' })),
    ...props.steps.flatMap((step, i) => mark(ui, room.rows, { key: `m${i}`, x: lay.steps[i] ?? 0, lift: pathAt(props, lay.steps[i] ?? 0), state: step.state })),
    ink(ui, room.rows, { key: 'pole', ...flag, w: 1.5, h: 17 }),
    ink(ui, room.rows, { key: 'flag', ...flag, x: flag.x + 1.5, lift: flag.lift + 11, w: 8, h: 6 }),
  ]
}

// What grows on the ground: behind the crabs, or in front of them.
const growth = (ui: Ui, props: FootProps, at: { rows: number; isFront: boolean }) =>
  props.things
    .filter(thing => thing.isFront === at.isFront)
    .flatMap((thing, i) => thing.boxes.map(([c, x, y, w, tall], k) => ink(ui, at.rows, { key: `g${at.isFront ? 'f' : 'b'}${i}-${k}`, x: thing.x + x, lift: groundAt(props, thing.x) - y - tall, w, h: tall, c })))

// One crab's pixels: its legs step while it works, it rises a little under the pointer and falls in when it is new.
function pixels(ui: Ui, crab: FootCrab, at: Place & { rows: number; state: Local }) {
  const { state } = at
  const isUp = Math.floor(state.tick / STEP_TICKS) % 2 === 0
  const raised = (state.hover === `c:${crab.id}` ? 4 : 0) + dropAt(state.tick - (state.born[crab.id] ?? NEVER))
  const stepOf = (group: string): number => (!crab.isMoving ? 0 : group === 'la' ? (isUp ? 1 : 0) : group === 'lb' ? (isUp ? 0 : 1) : isUp ? 0 : -1)

  return crab.rects.map(([x, y, wide, tall, c, group], i) =>
    ink(ui, at.rows, { key: `${crab.id}-${i}`, x: at.x - CRAB_PT / 2 + x * DOT, lift: at.lift + raised + (GRID.feet - y - tall + stepOf(group)) * DOT, w: wide * DOT, h: tall * DOT, c }),
  )
}

// The session crab's thought while it works: a small pill over its shoulder, three dots in it.
function thought(ui: Ui, rows: number, at: Place) {
  const pill = { x: at.x - CRAB_PT / 2 - 16, lift: at.lift + GRID.feet * DOT - 6 }

  return [
    ink(ui, rows, { key: 'th1', x: pill.x + 2, lift: pill.lift, w: 18, h: 12, c: 'subtle' }),
    ink(ui, rows, { key: 'th2', x: pill.x, lift: pill.lift + 2, w: 22, h: 8, c: 'subtle' }),
    ...[5, 10, 15].map(dx => ink(ui, rows, { key: `th${dx}`, x: pill.x + dx, lift: pill.lift + 5, w: 2, h: 2, c: INK.run })),
    ink(ui, rows, { key: 'th3', x: pill.x + 20, lift: pill.lift - 3, w: 2.5, h: 2.5, c: 'subtle' }),
  ]
}

function card(ui: Ui, spot: Spot, room: Room) {
  const { Box, Text } = ui
  const wide = Math.min(CARD_COLS, room.cols)
  const left = Math.max(0, Math.min(room.cols - wide, spot.x / FOOT_CELL.w - wide / 2))

  return (
    <Box key="card" position="absolute" left={left} bottom={spot.over / FOOT_CELL.h} width={wide} flexDirection="column" borderStyle="round" borderColor="subtle" backgroundColor="inverseText" paddingX={1}>
      {spot.lines.map((line, i) => (
        <Text key={`l${i}`} bold={line.isBold}>
          {line.label === undefined ? null : <Text dimColor>{`${line.label} `}</Text>}
          {line.text}
        </Text>
      ))}
    </Box>
  )
}

// The land's own band over the box's edge, in points: the path, the ground at its highest and what grows on it.
const LAND_PT = 36
// A crab's hat may brush what is over it by this much before the scene steps aside.
const BRUSH_PT = 8

// Whether lines of the conversation lie where the scene paints: across the land's band, or under a crab. Then the
// person scrolled up and reads them, and the scene draws nothing. What only shares the region's empty air (the row
// of marks under a finished reply) is no reason to hide.
function isOverWords(surface: Surface, at: Room & { crabs: readonly Spot[] }): boolean {
  return (surface.beneath ?? []).some(shape => {
    // The page's own band across the foot of the conversation is reported too, with nothing drawn in it (seen in the
    // app, 2026-12-07): a shape as wide as the scene is no line of words.
    if (shape.kind !== 'conversation' || shape.columns >= at.cols - 1) return false
    const foot = (at.rows - shape.y - shape.rows) * FOOT_CELL.h
    const from = shape.x * FOOT_CELL.w
    const to = from + shape.columns * FOOT_CELL.w

    return foot < LAND_PT || at.crabs.some(crab => foot < crab.lift + crab.tall - BRUSH_PT && from < crab.x + CRAB_PT / 2 && to > crab.x - CRAB_PT / 2)
  })
}

const Foot: ClientModule<FootProps, Local> = (props, surface: Surface) => {
  const ui = surface.elements as Ui
  const { Box } = ui
  const cols = surface.columns || props.cols
  const seated = surface.state ?? seat(props, surface)
  // A helper not seen before is born now; the timer and the pointer read the props and the width from the ref.
  const born = { ...seated.born }
  for (const crab of crabsOf(props)) born[crab.id] ??= seated.tick
  const state: Local = { ...seated, born }
  seated.ref.props = props
  seated.ref.cols = cols
  seated.born = born
  const room = { cols, rows: rowsOf(state, props) }
  const all = spots(props, cols)
  if (isOverWords(surface, { ...room, crabs: all.crabs })) return <Box width={cols} height={room.rows} />
  const open = [...all.crabs, ...all.steps].find(spot => spot.key === state.hover)

  return (
    <Box width={cols} height={room.rows}>
      {growth(ui, props, { rows: room.rows, isFront: false })}
      {path(ui, props, room)}
      {crabsOf(props).map((crab, i) => pixels(ui, crab, { x: all.crabs[i]?.x ?? 0, lift: all.crabs[i]?.lift ?? 0, rows: room.rows, state }))}
      {props.lead.isMoving && all.crabs[0] !== undefined ? thought(ui, room.rows, all.crabs[0]) : null}
      {growth(ui, props, { rows: room.rows, isFront: true })}
      {open === undefined ? null : card(ui, open, room)}
    </Box>
  )
}

export default Foot
