import type { ClientModule, ClientPointerEvent, ClientSurface } from 'claude-code'


// The session's scene on the message box's top edge, drawn in the surface's own cells: boxes of colour for the crabs'
// pixels and the plan's dots, text for the cards. It runs beside the page, so the crabs step, a new helper drops in
// and a card opens under the pointer with no redraw of the mod's. Everything it needs comes in its props (foot.ts).

// This file is loaded by itself, beside the page: it imports nothing of the mod's, and foot.ts takes its types from here.
export type FootLine = { text: string; label?: string; isBold?: boolean }
export type FootStep = { state: 'done' | 'now' | 'next'; lines: FootLine[] }
/** One box of a crab on its 30×28 grid: where, how big, its colour and its group (`bd`, the legs `la`/`lb`, a prop). */
export type FootRect = [x: number, y: number, w: number, h: number, c: string, cls: string]
/** `isMoving`: at work, so its legs step; `isNew`: just started, so it drops in; `isLeaving`: just ended. */
export type FootCrab = { id: string; rects: FootRect[]; lines: FootLine[]; isMoving: boolean; isNew: boolean; isLeaving: boolean }
/** `stand`: how far along the steps the session crab stands, 0 to 1, or -1 with no plan. */
export type FootProps = { cols: number; steps: FootStep[]; stand: number; lead: FootCrab; helpers: FootCrab[] }

/** Rows the scene's region takes above the message box: at rest the crabs alone, so the conversation over them keeps
 *  the pointer; tall only while a card is open or a helper falls in. */
export const FOOT_ROWS = { rest: 3, tall: 10 }

// One point of the page in cells, as the desktop's monospaced cell measures (8.4 × 17 pt, seen 2026-12-07).
const U = 1 / 8.4
const V = 1 / 17
// A crab's grid (30 × 28, feet at row 26) and the points one of its pixels takes.
const GRID = { w: 30, feet: 26 }
const DOT = 1.4
const CRAB_COLS = GRID.w * DOT * U
const CRAB_ROWS = GRID.feet * DOT * V
// The path lies on the box's edge; the crabs stand on it.
const LINE = { pt: 2, pad: 2.5 }
const GAP_COLS = CRAB_COLS * 0.86
const CARD_COLS = 40
const TICK_MS = 100
// A leg pair is up for this many ticks, then the other.
const STEP_TICKS = 3
// A new helper falls from this high, lands and bounces twice (points), over this many ticks.
const DROP = { from: 96, ticks: 15, lands: 0.56, first: 7, settles: 0.82, second: 2 }
const NEVER = -1000

type Local = { hover: string; tick: number; born: Record<string, number>; ref: { props: FootProps; cols: number; beat: number } }
// The two the types this is checked against (Claude Code 2.1.296) do not name; absent, the window is watched and moves.
type Surface = ClientSurface<Local> & { isWindowFocused?: boolean; isMotionReduced?: boolean }
type Ui = Record<string, any>
type Spot = { key: string; x: number; lines: FootLine[]; lift: number }
// What a drawing is laid out in: the region's columns and rows now.
type Room = { cols: number; rows: number }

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
    const crabs = crabsOf(cur.ref.props)
    // A fall is drawn at every tick; a step only when the legs change, so a working scene redraws three times a second.
    if (isFalling(cur, cur.ref.props)) surface.setState({ ...cur, tick: cur.tick + 1 })
    else if (crabs.some(crab => crab.isMoving) && cur.ref.beat % STEP_TICKS === 0) surface.setState({ ...cur, tick: cur.tick + STEP_TICKS })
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

// Where things stand, in columns: the steps from edge to edge, the session crab at its step, the helpers beside it
// on the side with more room.
function layout(props: FootProps, cols: number): { from: number; to: number; steps: number[]; crabs: number[] } {
  const from = LINE.pad
  const to = Math.max(from, cols - LINE.pad)
  const last = props.steps.length - 1
  const steps = props.steps.map((_, i) => (last <= 0 ? (from + to) / 2 : from + ((to - from) * i) / last))
  const lead = props.stand < 0 ? (from + to) / 2 : from + (to - from) * props.stand
  const side = lead > (from + to) / 2 ? -1 : 1

  return { from, to, steps, crabs: [lead, ...props.helpers.map((_, i) => lead + side * GAP_COLS * (i + 1))] }
}

function spots(props: FootProps, cols: number): { crabs: Spot[]; steps: Spot[] } {
  const lay = layout(props, cols)

  return {
    crabs: crabsOf(props).map((crab, i) => ({ key: `c:${crab.id}`, x: lay.crabs[i] ?? 0, lines: crab.lines, lift: CRAB_ROWS })),
    steps: props.steps.map((step, i) => ({ key: `s:${i}`, x: lay.steps[i] ?? 0, lines: step.lines, lift: 1 })),
  }
}

// The thing under the pointer: a crab before the step it stands on.
function spotAt(props: FootProps, room: Room, event: ClientPointerEvent): Spot | undefined {
  const x = event.fine?.x ?? event.x + 0.5
  const y = event.fine?.y ?? event.y + 0.5
  const all = spots(props, room.cols)
  const crab = y >= room.rows - CRAB_ROWS - 0.2 ? all.crabs.find(spot => Math.abs(x - spot.x) <= CRAB_COLS / 2) : undefined
  const reach = Math.min(1.6, all.steps.length < 2 ? 1.6 : Math.abs((all.steps[1]?.x ?? 0) - (all.steps[0]?.x ?? 0)) / 2)

  return crab ?? (y >= room.rows - 1.3 ? all.steps.find(spot => Math.abs(x - spot.x) <= reach) : undefined)
}

// A filled circle of `r` points around (`x` columns, `y` rows), a box to each point row.
function disc(ui: Ui, at: { key: string; x: number; y: number; r: number; color: string }) {
  const { Box } = ui
  const rows = Array.from({ length: Math.round(at.r * 2) }, (_, i) => i - at.r + 0.5)

  return rows.map(dy => {
    const half = Math.sqrt(Math.max(0, at.r ** 2 - dy ** 2))

    return <Box key={`${at.key}${dy}`} position="absolute" left={at.x - half * U} top={at.y + (dy - 0.5) * V} width={half * 2 * U} height={V} backgroundColor={at.color} />
  })
}

const STEP_INK = { done: 'success', now: 'permission', next: 'inactive' } as const
const STEP_R = { done: 3.5, now: 5, next: 3 } as const
// The step under way is a ring: a disc of the page's ink inside its dot.
const NOW_CORE = 2.5

function path(ui: Ui, props: FootProps, room: Room) {
  const { Box } = ui
  const lay = layout(props, room.cols)
  const top = room.rows - LINE.pt * V
  const reached = props.steps.findLastIndex(step => step.state !== 'next')
  const until = lay.steps[reached] ?? lay.from
  const isAllDone = props.steps.length > 0 && props.steps.every(step => step.state === 'done')

  return [
    <Box key="line" position="absolute" left={lay.from} top={top} width={lay.to - lay.from} height={LINE.pt * V} backgroundColor="subtle" />,
    <Box key="walked" position="absolute" left={lay.from} top={top} width={Math.max(0, until - lay.from)} height={LINE.pt * V} backgroundColor="success" />,
    ...props.steps.flatMap((step, i) => {
      const at = { x: lay.steps[i] ?? 0, y: top + (LINE.pt / 2) * V }
      const dot = disc(ui, { key: `d${i}`, ...at, r: STEP_R[step.state], color: STEP_INK[step.state] })

      return step.state === 'now' ? [...dot, ...disc(ui, { key: `n${i}`, ...at, r: NOW_CORE, color: 'inverseText' })] : dot
    }),
    <Box key="pole" position="absolute" left={lay.to + 0.7} top={room.rows - 15 * V} width={1.5 * U} height={15 * V} backgroundColor={isAllDone ? 'success' : 'inactive'} />,
    <Box key="flag" position="absolute" left={lay.to + 0.7 + 1.5 * U} top={room.rows - 15 * V} width={7 * U} height={5 * V} backgroundColor={isAllDone ? 'success' : 'inactive'} />,
  ]
}

// One crab's pixels: its legs step while it works, it rises a little under the pointer and falls in when it is new.
function pixels(ui: Ui, crab: FootCrab, at: { x: number; rows: number; state: Local }) {
  const { Box } = ui
  const { state } = at
  const isUp = Math.floor(state.tick / STEP_TICKS) % 2 === 0
  const raised = (state.hover === `c:${crab.id}` ? 4 : 0) + dropAt(state.tick - (state.born[crab.id] ?? NEVER))
  const left = at.x - CRAB_COLS / 2
  const top = at.rows - (LINE.pt + GRID.feet * DOT + raised) * V
  const stepOf = (group: string): number => (!crab.isMoving ? 0 : group === 'la' ? (isUp ? -1 : 0) : group === 'lb' ? (isUp ? 0 : -1) : isUp ? 0 : 1)

  return crab.rects.map(([x, y, wide, tall, color, group], i) => (
    <Box key={`${crab.id}-${i}`} position="absolute" left={left + x * DOT * U} top={top + (y + stepOf(group)) * DOT * V} width={wide * DOT * U} height={tall * DOT * V} backgroundColor={color} />
  ))
}

function card(ui: Ui, spot: Spot, cols: number) {
  const { Box, Text } = ui
  const wide = Math.min(CARD_COLS, cols)
  const left = Math.max(0, Math.min(cols - wide, spot.x - wide / 2))

  return (
    <Box key="card" position="absolute" left={left} bottom={spot.lift + 0.6} width={wide} flexDirection="column" borderStyle="round" borderColor="subtle" backgroundColor="inverseText" paddingX={1}>
      {spot.lines.map((line, i) => (
        <Text key={`l${i}`} bold={line.isBold}>
          {line.label === undefined ? null : <Text dimColor>{`${line.label} `}</Text>}
          {line.text}
        </Text>
      ))}
    </Box>
  )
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
  const open = [...all.crabs, ...all.steps].find(spot => spot.key === state.hover)

  return (
    <Box width={cols} height={room.rows}>
      {path(ui, props, room)}
      {crabsOf(props).map((crab, i) => pixels(ui, crab, { x: all.crabs[i]?.x ?? 0, rows: room.rows, state }))}
      {open === undefined ? null : card(ui, open, cols)}
    </Box>
  )
}

export default Foot
