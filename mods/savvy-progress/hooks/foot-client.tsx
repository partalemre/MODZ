import type { ClientModule, ClientPointerEvent, ClientSurface } from 'claude-code'

// The session's scene on the message box's top edge, drawn in the surface's own cells: boxes of colour for the land,
// the path, the crabs' pixels and the plan's marks, text for the cards. It runs beside the page, so the crabs step, a
// new helper drops in and a card opens under the pointer with no redraw of the mod's. Everything it needs comes in
// its props (foot.ts). It stays where it is whatever the conversation shows over it; a helper that starts while the
// person has scrolled up climbs in from under the box, one that starts at the conversation's foot comes down from above.

// This file is loaded by itself, beside the page: it imports nothing of the mod's, and foot.ts takes its types from here.
export type FootLine = { text: string; label?: string; isBold?: boolean }
export type FootStep = { state: 'done' | 'now' | 'next'; lines: FootLine[] }
/** One box of a crab on its 30×28 grid: where, how big, its colour and its group (`bd`, the legs `la`/`lb`, a prop). */
export type FootRect = [x: number, y: number, w: number, h: number, c: string, cls: string]
/** `isMoving`: at work, so its legs step; `isNew`: just started, so it drops in; `isLeaving`: just ended. */
export type FootCrab = { id: string; rects: FootRect[]; lines: FootLine[]; isMoving: boolean; isNew: boolean; isLeaving: boolean }
/** `stand`: how far along the steps the session crab stands, 0 to 1, or -1 with no plan. `rise`: the ground's height
 *  over its lowest point, in points, a sample every FOOT_SAMPLE points along the scene. `isNight`, `isLively`: what
 *  lives on the ground goes by them (foot-life.tsx): fireflies or butterflies, astir while the session works. */
export type FootProps = { cols: number; rise: number[]; steps: FootStep[]; stand: number; lead: FootCrab; helpers: FootCrab[]; isNight: boolean; isLively: boolean }

/** Rows the scene's region takes above the message box: at rest the land and the crabs alone, so the conversation
 *  over them keeps the pointer; tall only while a card is open or a helper falls in. */
export const FOOT_ROWS = { rest: 4, tall: 14 }
/** The desktop's monospaced cell, in points of the page (measured in the app, 2026-12-07). */
export const FOOT_CELL = { w: 8.4, h: 17 }
/** The ground's shape is sampled this many points apart. */
export const FOOT_SAMPLE = 4

// The ground's top lies this far over the box's edge at its lowest point, the path along it; the crabs stand on it.
const LIFT = { path: 8, ground: 1 }
const PATH_PT = 2
// The path's height moves in steps this fine, in points, so a stretch of one height is one box.
const PATH_STEP = 0.5
// The steps run between these insets from the scene's ends; the flag stands past the last.
const INSET = { from: 26, to: 44, flag: 16 }
// A crab's grid (30 × 28, feet at row 26) and the points one of its pixels takes.
const GRID = { w: 30, feet: 26 }
const DOT = 1.4
const CRAB_PT = GRID.w * DOT
const GAP_PT = CRAB_PT * 0.86
// A card is wide enough that a task's words seldom wrap, and no line of it takes more than two rows: with the name,
// the job, the task, what it does, its time and its cost it still fits under the region's top.
const CARD_COLS = 56
const CARD_LINE_ROWS = 2
// What the card's frame and padding take: rows over and under, columns left and right.
const CARD_FRAME = { rows: 2, cols: 4 }
// A card opens this far over the ground: past a crab's hat, the thought over it and its rise under the pointer.
const CRAB_OVER = GRID.feet * DOT + 4
// The surface's frame clock is asked for this often; an arrival is drawn at every frame, a step once in STRIDE frames.
const TICK_MS = 33
const STRIDE = 9
// How a new helper comes in, over this many frames: down on a canopy, straight down with a bounce, in on an arc from
// the side, in hops along the ground, or up from under the box when the person has scrolled up.
const ARRIVE_FRAMES = 66
const WAYS = ['glide', 'fall', 'fly', 'hop'] as const
type Way = (typeof WAYS)[number] | 'rise'
const FROM = { above: 150, side: 240, under: 52 }
const NEVER = -100000
// The kinds of work's inks the strip uses (theme.ts): done, under way, and the path walked.
const INK = { ok: '#6FC593', okDeep: '#1F6E43', run: '#B19CF3' }

// `born`: the frame each crab was first seen at and how it came in; `stride`: which leg pair is up.
type Local = { hover: string; tick: number; stride: number; born: Record<string, { at: number; way: Way }>; ref: { props: FootProps; cols: number; beat: number } }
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

const easeOut = (t: number): number => 1 - (1 - t) ** 3
const easeIn = (t: number): number => t ** 2
// A bounce that dies away: `hops` rises of `high` points across `t` from 0 to 1.
const bounce = (t: number, hops: number, high: number): number => Math.abs(Math.sin(Math.PI * hops * t)) * high * (1 - t)

// Where a crab is on its way in, in points off its place (`dx` along the scene, `dy` over it), `t` from 0 to 1.
// `edge`: the way to the scene's nearer end, in points, negative to the left: nothing is drawn outside the scene.
function arriving(way: Way, t: number, edge: number): { dx: number; dy: number } {
  if (way === 'glide') return { dx: 16 * Math.sin(Math.PI * 3 * t) * (1 - t), dy: FROM.above * (1 - easeOut(t)) }
  if (way === 'fly') return { dx: Math.sign(edge) * Math.min(FROM.side, Math.abs(edge)) * (1 - easeOut(t)), dy: FROM.above * (1 - easeOut(t)) + 14 * Math.sin(Math.PI * t) }
  if (way === 'hop') return { dx: edge * (1 - easeOut(t)), dy: bounce(t, 4, 30) }
  if (way === 'rise') return t < 0.6 ? { dx: 0, dy: -FROM.under + (FROM.under + 14) * easeOut(t / 0.6) } : { dx: 0, dy: 14 * (1 - easeIn((t - 0.6) / 0.4)) }

  return t < 0.5 ? { dx: 0, dy: FROM.above * (1 - easeIn(t / 0.5)) } : { dx: 0, dy: bounce((t - 0.5) / 0.5, 2, 12) }
}

const ageOf = (state: Local, id: string): number => state.tick - (state.born[id]?.at ?? NEVER)
const isArriving = (state: Local, props: FootProps): boolean => crabsOf(props).some(crab => ageOf(state, crab.id) < ARRIVE_FRAMES)
const rowsOf = (state: Local, props: FootProps): number => (state.hover !== '' || isArriving(state, props) ? FOOT_ROWS.tall : FOOT_ROWS.rest)
// Each newcomer takes the next way in turn, so two in a row never come in alike; `seen`: the crabs met before it.
const wayOf = (seen: number): Way => WAYS[seen % WAYS.length] ?? 'fall'

// The first call seats the instance: a helper flagged new comes in, the others are simply there. Later, any helper
// not seen before comes in.
function seat(props: FootProps, surface: Surface): Local {
  const born = Object.fromEntries(crabsOf(props).map((crab, i) => [crab.id, { at: crab.isNew ? 0 : NEVER, way: wayOf(i) }]))
  const state: Local = { hover: '', tick: 0, stride: 0, born, ref: { props, cols: surface.columns, beat: 0 } }
  surface.setState(state)
  surface.every(TICK_MS, () => {
    const cur = surface.state
    if (cur === undefined || surface.isMotionReduced === true || surface.isWindowFocused === false) return
    cur.ref.beat += 1
    // An arrival is drawn at every frame; a step only when the legs change, so a working scene redraws a few times a second.
    const isStep = cur.ref.beat % STRIDE === 0 && crabsOf(cur.ref.props).some(crab => crab.isMoving)
    if (isArriving(cur, cur.ref.props)) surface.setState({ ...cur, tick: cur.tick + 1, stride: cur.stride + (isStep ? 1 : 0) })
    else if (isStep) surface.setState({ ...cur, stride: cur.stride + 1 })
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
// A place in cells to a thousandth: a Client's drawn tree may be 100000 characters at most, and a long fraction on
// each of a box's four sides is a third of a box.
const cells = (n: number): number => Math.round(n * 1000) / 1000

function ink(ui: Ui, rows: number, box: { key: string; x: number; lift: number; w: number; h: number; c: string }) {
  const { Box } = ui

  return <Box key={box.key} position="absolute" left={cells(box.x / FOOT_CELL.w)} top={cells(rows - (box.lift + box.h) / FOOT_CELL.h)} width={cells(box.w / FOOT_CELL.w)} height={cells(box.h / FOOT_CELL.h)} backgroundColor={box.c} />
}

// The marks are set in type, which the surface draws crisp at any size where a circle of boxes shows its steps: each
// glyph with where its middle lies in its cell, in points from the cell's left and bottom (measured in the app,
// 2026-12-07).
const GLYPH = {
  disc: { ch: '⬤', cx: 8.75, cy: 7 },
  tick: { ch: '✓', cx: 4.75, cy: 8.5 },
  dot: { ch: '●', cx: 4.5, cy: 8.5 },
} as const

// One glyph with its middle at a place.
function glyph(ui: Ui, rows: number, at: Place & { key: string; of: keyof typeof GLYPH; c: string }) {
  const { Box, Text } = ui
  const { ch, cx, cy } = GLYPH[at.of]

  return (
    <Box key={at.key} position="absolute" left={cells((at.x - cx) / FOOT_CELL.w)} top={cells(rows - (at.lift - cy) / FOOT_CELL.h - 1)} width={2} height={1}>
      <Text color={at.c}>{ch}</Text>
    </Box>
  )
}

// A plan of more steps than this sets its marks as plain dots (the step under way keeps its ring), so they do not
// crowd the path.
const MARKS_FULL_MAX = 12

// The plan's marks along the path: a ticked disc for a step done, a ring for the one under way, a dot for one to come.
// They are the Client's own drawing, so the pointer on one is its to hear (a Client hears it only where it draws).
function marks(ui: Ui, props: FootProps, room: Room) {
  const lay = layout(props, room.cols)
  const isPlain = props.steps.length > MARKS_FULL_MAX

  return props.steps.flatMap((step, i) => {
    const at = { x: lay.steps[i] ?? 0, lift: pathAt(props, lay.steps[i] ?? 0) }
    const set = (part: string, of: keyof typeof GLYPH, c: string) => glyph(ui, room.rows, { ...at, key: `m${i}${part}`, of, c })
    // The crab stands on the step under way, so its mark is a dot in the work's ink, not a disc hidden under it.
    if (step.state === 'now') return [set('', 'dot', INK.run)]
    if (step.state === 'next') return [set('', 'dot', 'inactive')]

    return isPlain ? [set('', 'dot', INK.ok)] : [set('', 'disc', INK.okDeep), set('t', 'tick', INK.ok)]
  })
}

// How far along the scene the plan has walked, in points: the place of the last step done or under way.
const walkedTo = (props: FootProps, lay: { from: number; steps: number[] }): number => lay.steps[props.steps.findLastIndex(step => step.state !== 'next')] ?? lay.from

// The ground's top along the scene as runs of one height, `fine` points apart in height: a stretch is one box.
function runsOf(props: FootProps, span: { to: number; walked: number }, fine: number) {
  const runs: { x: number; w: number; lift: number; isWalked: boolean }[] = []
  for (let x = 0; x < span.to; x += FOOT_SAMPLE) {
    const next = { lift: Math.round(pathAt(props, x) / fine) * fine, isWalked: x < span.walked }
    const last = runs.at(-1)
    if (last !== undefined && last.lift === next.lift && last.isWalked === next.isWalked) last.w += FOOT_SAMPLE
    else runs.push({ x, w: FOOT_SAMPLE, ...next })
  }

  return runs
}

// The turf under the path where the plan has walked: two bands of green, each this far under the top and this thick.
const TURF = [
  { under: 0, h: 2.5, c: '#2F6B48' },
  { under: 2.5, h: 3, c: '#21503A' },
] as const
const GROUND_STEP = 1
// Ahead of the plan the ground is alive too, only quieter: a thin dark turf and a path half as thick.
const AHEAD = { turf: 2.5, c: '#1D3A2F', path: 1 } as const

/**
 * The land, as boxes in a room `FOOT_ROWS.rest` tall: the ground from the box's edge up to its top in the page's own
 * colour (so words the scene stands over do not run through it), turf where the plan has walked, and the path along
 * the top, green as far as it has been walked. The hook draws it under the Clients (foot-hook.tsx): it never moves,
 * and a Client's own tree may be 100000 characters at most.
 */
export function land(ui: Ui, props: FootProps, cols: number) {
  const rows = FOOT_ROWS.rest
  const span = { to: cols * FOOT_CELL.w, walked: walkedTo(props, layout(props, cols)) }
  const coarse = runsOf(props, span, GROUND_STEP)

  return [
    ...coarse.map((run, i) => ink(ui, rows, { key: `q${i}`, x: run.x, w: run.w, lift: 0, h: run.lift, c: 'inverseText' })),
    ...coarse.flatMap((run, i) => (run.isWalked ? TURF.map((band, k) => ink(ui, rows, { key: `t${k}-${i}`, x: run.x, w: run.w, lift: Math.max(0, run.lift - band.under - band.h), h: Math.min(band.h, Math.max(0, run.lift - band.under)), c: band.c })) : [ink(ui, rows, { key: `u${i}`, x: run.x, w: run.w, lift: Math.max(0, run.lift - AHEAD.turf), h: Math.min(AHEAD.turf, run.lift), c: AHEAD.c })])),
    ...runsOf(props, span, PATH_STEP).map((run, i) => {
      const thick = run.isWalked ? PATH_PT : AHEAD.path

      return ink(ui, rows, { key: `p${i}`, x: run.x, w: run.w, lift: run.lift - thick / 2, h: thick, c: run.isWalked ? INK.ok : 'inactive' })
    }),
  ]
}

/** What the life on the ground is laid out by (foot-life.tsx): how far the plan has walked and where the flag stands. */
export function lifeFacts(props: FootProps, cols: number): { walked: number; flag: number; isAllDone: boolean } {
  const lay = layout(props, cols)

  return { walked: walkedTo(props, lay), flag: lay.to + INSET.flag, isAllDone: props.steps.length > 0 && props.steps.every(step => step.state === 'done') }
}

// The canopy a gliding helper hangs from: three rows of cloth and two cords, gone as it lands.
function canopy(ui: Ui, rows: number, at: Place & { key: string }) {
  const top = at.lift + GRID.feet * DOT + 16

  return [
    // The cloth in the scene's own violet, so it shows on a light ground as on a dark one.
    ink(ui, rows, { key: `${at.key}c1`, x: at.x - 13, lift: top + 6, w: 26, h: 4, c: INK.run }),
    ink(ui, rows, { key: `${at.key}c2`, x: at.x - 19, lift: top + 2, w: 38, h: 4, c: INK.run }),
    ink(ui, rows, { key: `${at.key}c3`, x: at.x - 19, lift: top, w: 38, h: 2, c: '#F4F3EE' }),
    ink(ui, rows, { key: `${at.key}c4`, x: at.x - 17, lift: top - 14, w: 1, h: 14, c: 'inactive' }),
    ink(ui, rows, { key: `${at.key}c5`, x: at.x + 16, lift: top - 14, w: 1, h: 14, c: 'inactive' }),
  ]
}

// One crab's pixels: its legs step while it works, it rises a little under the pointer and comes in its own way when
// it is new.
function pixels(ui: Ui, crab: FootCrab, at: Place & { rows: number; edge: number; state: Local }) {
  const { state } = at
  const isUp = state.stride % 2 === 0
  const age = ageOf(state, crab.id)
  const way = state.born[crab.id]?.way ?? 'fall'
  const off = age < ARRIVE_FRAMES ? arriving(way, age / ARRIVE_FRAMES, at.edge) : { dx: 0, dy: 0 }
  const raised = (state.hover === `c:${crab.id}` ? 4 : 0) + off.dy
  const stepOf = (group: string): number => (!crab.isMoving ? 0 : group === 'la' ? (isUp ? 1 : 0) : group === 'lb' ? (isUp ? 0 : 1) : isUp ? 0 : -1)
  const body = crab.rects.map(([x, y, wide, tall, c, group], i) =>
    ink(ui, at.rows, { key: `${crab.id}-${i}`, x: at.x + off.dx - CRAB_PT / 2 + x * DOT, lift: at.lift + raised + (GRID.feet - y - tall + stepOf(group)) * DOT, w: wide * DOT, h: tall * DOT, c }),
  )

  return way === 'glide' && age < ARRIVE_FRAMES * 0.94 ? [...canopy(ui, at.rows, { key: crab.id, x: at.x + off.dx, lift: at.lift + raised }), ...body] : body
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

// Rows for each line of a card: one, and a second for a line too long for the card while the room over the crab
// lasts, so the card's top never leaves the scene's region.
function cardRows(spot: Spot, wide: number, room: Room): number[] {
  let spare = Math.floor(room.rows - spot.over / FOOT_CELL.h) - CARD_FRAME.rows - spot.lines.length

  return spot.lines.map(line => {
    const isLong = (line.label === undefined ? 0 : line.label.length + 1) + line.text.length > wide - CARD_FRAME.cols
    if (!isLong || spare <= 0) return 1
    spare -= 1

    return CARD_LINE_ROWS
  })
}

function card(ui: Ui, spot: Spot, room: Room) {
  const { Box, Text } = ui
  const wide = Math.min(CARD_COLS, room.cols)
  const left = Math.max(0, Math.min(room.cols - wide, spot.x / FOOT_CELL.w - wide / 2))
  const rows = cardRows(spot, wide, room)

  return (
    <Box key="card" position="absolute" left={left} bottom={spot.over / FOOT_CELL.h} width={wide} flexDirection="column" borderStyle="round" borderColor="subtle" backgroundColor="inverseText" paddingX={1}>
      {spot.lines.map((line, i) => (
        <Text key={`l${i}`} bold={line.isBold} maxLines={rows[i]}>
          {line.label === undefined ? null : <Text dimColor>{`${line.label} `}</Text>}
          {line.text}
        </Text>
      ))}
    </Box>
  )
}

// The land's own band over the box's edge, in points: the path, the ground at its highest and what grows on it.
const LAND_PT = 36

// Whether the person has scrolled up: lines of the conversation lie across the land's band. At the conversation's
// very foot the app reports only its own empty band, as wide as the scene (seen in the app, 2026-12-07): no words.
const isScrolledUp = (surface: Surface, room: Room): boolean =>
  (surface.beneath ?? []).some(shape => shape.kind === 'conversation' && shape.columns < room.cols - 1 && (room.rows - shape.y - shape.rows) * FOOT_CELL.h < LAND_PT)

const Foot: ClientModule<FootProps, Local> = (props, surface: Surface) => {
  const ui = surface.elements as Ui
  const { Box } = ui
  const cols = surface.columns || props.cols
  const seated = surface.state ?? seat(props, surface)
  // A helper not seen before is born now: up from under the box when the person has scrolled up, else in its own way
  // from above. The timer and the pointer read the props and the width from the ref.
  const born = { ...seated.born }
  const firstRows = rowsOf(seated, props)
  for (const crab of crabsOf(props)) born[crab.id] ??= { at: seated.tick, way: isScrolledUp(surface, { cols, rows: firstRows }) ? 'rise' : wayOf(Object.keys(born).length) }
  const state: Local = { ...seated, born }
  seated.ref.props = props
  seated.ref.cols = cols
  seated.born = born
  const room = { cols, rows: rowsOf(state, props) }
  const all = spots(props, cols)
  const open = [...all.crabs, ...all.steps].find(spot => spot.key === state.hover)
  const middle = (cols * FOOT_CELL.w) / 2

  return (
    <Box width={cols} height={room.rows}>
      {marks(ui, props, room)}
      {crabsOf(props).map((crab, i) => {
        const at = all.crabs[i] ?? { x: 0, lift: 0 }

        return pixels(ui, crab, { x: at.x, lift: at.lift, rows: room.rows, edge: at.x < middle ? CRAB_PT / 2 - at.x : middle * 2 - at.x - CRAB_PT / 2, state })
      })}
      {props.lead.isMoving && all.crabs[0] !== undefined && open === undefined ? thought(ui, room.rows, all.crabs[0]) : null}
      {open === undefined ? null : card(ui, open, room)}
    </Box>
  )
}

export default Foot
