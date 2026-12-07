import type { ClientModule, ClientPointerEvent, ClientSurface } from 'claude-code'

// The session's scene on the message box's top edge, drawn in the surface's own cells: boxes of colour for the land,
// the path, the crabs' pixels and the plan's marks, text for the cards. It runs beside the page, so the crabs step, a
// new helper drops in and a card opens under the pointer with no redraw of the mod's. Everything it needs comes in
// its props (foot.ts). It stays where it is whatever the conversation shows over it; a helper that starts while the
// person has scrolled up climbs in from under the box, one that starts at the conversation's foot comes down from above.

// This file is loaded by itself, beside the page: it imports nothing of the mod's, and foot.ts takes its types from here.
/** One line of a card. `meta`: quiet words after the bold name (model, thinking level); `tone`: a theme key the words
 *  take (the trade's small word); `isLive`: what it is doing right now, led by a dot in the work's ink. */
export type FootLine = { text: string; label?: string; isBold?: boolean; meta?: string; tone?: string; isLive?: boolean }
export type FootStep = { state: 'done' | 'now' | 'next'; lines: FootLine[] }
/** One box of a crab on its 30×28 grid: where, how big, its colour and its group (`bd`, the legs `la`/`lb`, a prop). */
export type FootRect = [x: number, y: number, w: number, h: number, c: string, cls: string]
/** `size`: how big it stands, 1 being the grid at DOT points a pixel (species.ts). `isMoving`: at work, so its legs step; `isNew`: just started; `isLeaving`: just ended; `landsIn`: how many
 *  milliseconds from now it stands at its place, 0 once there (until then hooks/foot-arrive.tsx draws it coming). */
export type FootCrab = { id: string; size: number; rects: FootRect[]; lines: FootLine[]; isMoving: boolean; isNew: boolean; isLeaving: boolean; landsIn: number }
/** `stand`: how far along the steps the session crab stands, 0 to 1, or -1 with no plan. `rise`: the ground's height
 *  over its lowest point, in points, a sample every FOOT_SAMPLE points along the scene. `isNight`, `isLively`: what
 *  lives on the ground goes by them (foot-life.tsx): fireflies or butterflies, astir while the session works.
 *  `only`: the one crab this instance draws, by its id; absent, all of the scene. A crab to an instance keeps each
 *  drawn tree small: the surface sends a frame's tree whole, and may draw 100000 characters of it at most. The
 *  session crab's instance is the only one that hears the pointer: it is drawn last, over the others, with the plan's
 *  marks, an unseen pad over every crab that stands and the one card there is. Two instances each with a card of its
 *  own showed two cards at once as the pointer went from one crab to the next (owner, 2026-12-07). */
export type FootProps = { cols: number; rise: number[]; steps: FootStep[]; stand: number; lead: FootCrab; helpers: FootCrab[]; isNight: boolean; isLively: boolean; only?: string }

/** Rows the scene's region takes above the message box: at rest the land and the crabs alone, so the conversation
 *  over them keeps the pointer; tall only while a card is open or a helper falls in. */
export const FOOT_ROWS = { rest: 4, tall: 14 }
// What stands at rest stays under this, in points over the message box: at the conversation's foot the app's last line
// ends 54.6 pt up while Claude works (measured in the app, 2026-12-07), and the thought's pill once stood across it.
export const FOOT_CEIL = 53
/** The desktop's monospaced cell, in points of the page (measured in the app, 2026-12-07). */
export const FOOT_CELL = { w: 8.4, h: 17 }
/** The ground's shape is sampled this many points apart. */
export const FOOT_SAMPLE = 4

// The ground's top lies this far over the box's edge at its lowest point, the path along it; the crabs stand on it.
const LIFT = { path: 6, ground: 1 }
// The steps run between these insets from the scene's ends; the flag stands past the last.
const INSET = { from: 26, to: 44, flag: 16 }
// A crab's grid (30 × 28, feet at row 26) and the points one of its pixels takes.
const GRID = { w: 30, feet: 26 }
const DOT = 1.4
const CRAB_PT = GRID.w * DOT
// Two crabs stand this much of their two half-widths apart.
const GAP = 1.1
// A card is wide enough that a task's words seldom wrap, and no line of it takes more than two rows: with the name,
// the job, the task, what it does, its time and its cost it still fits under the region's top.
const CARD_COLS = 56
const CARD_LINE_ROWS = 2
// A card is never narrower than this, so a step's two words still read as a card.
const CARD_MIN_COLS = 24
// What the card's frame and padding take: rows over and under, columns left and right.
const CARD_FRAME = { rows: 2, cols: 4 }
// A card opens this far over the tallest crab's hat, room for its notch, so it never covers a crab.
const CARD_OVER = 6
// The notch under the card, pointing down at its crab: two bars of the border's ink, in points.
const NOTCH = [{ w: 9, h: 2.5, down: 2.5 }, { w: 4, h: 2.5, down: 5 }] as const
// A card comes in over a few frames: a little low and quiet, then where it stays (DESIGN §5: in by rising, 200 ms).
// The surface has no fade for a Box, so the words come up from quiet to full.
const ENTER = [{ drop: 0.6, isQuiet: true }, { drop: 0.25, isQuiet: false }, { drop: 0, isQuiet: false }] as const
const ENTER_TICKS = 2
const SETTLED = ENTER.length * ENTER_TICKS
const SETTLED_FRAME = { drop: 0, isQuiet: false }
// The surface's frame clock is asked for this often; the legs step once in STRIDE frames.
const TICK_MS = 33
const STRIDE = 9
// The kinds of work's inks the strip uses (theme.ts): done, under way, and the path walked.
const INK = { ok: '#6FC593', okDeep: '#1F6E43', run: '#B19CF3' }
// A card stays open this long after the pointer is found off its crab: the region grows as the card opens, and for a
// moment that can put the pointer beside it. The owner saw a card open and shut over and over under a still pointer
// (2026-12-07). The wait and the pad over the crab (HIT) both stand against it. Going from one crab to another is no
// wait: the one hover moves at once, so a second card never shows.
const AWAY_MS = 160
// Over each crab that stands, a box no eye sees, as wide as the crab and a little taller: the pointer between its
// legs or beside its hat is still on it. Drawn by the session crab's instance, over every crab's body.
const HIT = { c: 'rgba(0,0,0,0.01)', under: 2, over: 8 }

// `stride`: which leg pair is up; `landed`: how many helpers have landed, so a landing draws again; `enter`: ticks
// since the card opened, up to SETTLED. `lands`, `shown`: when each crab stands at its place, and whether it has been
// drawn there. `awayAt`: when the pointer was last found off the thing whose card is open, 0 while it is on it.
type Local = { hover: string; stride: number; landed: number; enter: number; ref: { props: FootProps; cols: number; beat: number; lands: Record<string, number>; shown: Record<string, boolean>; awayAt: number } }
// The two the types this is checked against (Claude Code 2.1.296) do not name; absent, the window is watched and moves.
type Surface = ClientSurface<Local> & { isWindowFocused?: boolean; isMotionReduced?: boolean }
type Ui = Record<string, any>
// What a drawing is laid out in: the region's columns and rows now.
type Room = { cols: number; rows: number }
// A place something stands, in points: along the scene, and over the box's edge.
type Place = { x: number; lift: number }
// `half`: how far to each side the pointer finds it; `over`: how far over the box's edge its card opens, clear of
// the crabs that may stand there.
type Spot = Place & { key: string; lines: FootLine[]; tall: number; half: number; over: number }

const crabsOf = (props: FootProps): FootCrab[] => [props.lead, ...props.helpers]
// The crabs this instance draws, and whether it is the one that hears the pointer (and draws the marks and the card).
const ownCrabs = (props: FootProps): FootCrab[] => crabsOf(props).filter(crab => props.only === undefined || crab.id === props.only)
const hears = (props: FootProps): boolean => props.only === undefined || props.only === props.lead.id

// Frames counted by the timer: the time, should the surface's realm give none.
let frames = 0
/** The clock a landing goes by, in milliseconds: its own object so that a test can set the time. Where the realm the
 *  surface runs this in keeps the time of day back, the frames counted stand in for it. */
export const footClock = {
  now: (): number => {
    const at = Date.now()

    return Number.isFinite(at) && at > 0 ? at : frames * TICK_MS
  },
}

// Tall only while a card is open: a helper on its way in is hooks/foot-arrive.tsx's to draw.
const rowsOf = (state: Local): number => (state.hover === '' ? FOOT_ROWS.rest : FOOT_ROWS.tall)

// Whether a crab stands at its place yet: one on its way in is drawn here from the moment it lands. `lands`: that
// moment for each, by this instance's own clock, set when the crab is first seen.
const isThere = (ref: Local['ref'], crab: FootCrab, now: number): boolean => (ref.lands[crab.id] ?? 0) <= now

const isStill = (surface: Surface): boolean => surface.isMotionReduced === true || surface.isWindowFocused === false

// What one tick changes, if anything: the card shuts once the pointer has stayed off it; an opening card takes its
// next frame (or its last at once where nothing should move); a crab lands; the legs step.
function ticked(cur: Local, surface: Surface): Local | undefined {
  if (cur.hover !== '' && cur.ref.awayAt > 0 && footClock.now() - cur.ref.awayAt >= AWAY_MS) {
    cur.ref.awayAt = 0

    return { ...cur, hover: '' }
  }
  if (cur.hover !== '' && cur.enter < SETTLED) return { ...cur, enter: isStill(surface) ? SETTLED : cur.enter + 1 }
  if (isStill(surface)) return undefined
  cur.ref.beat += 1
  const now = footClock.now()
  // Drawn again when a helper lands, and when the legs change: a working scene redraws a few times a second.
  const isLanding = crabsOf(cur.ref.props).some(crab => cur.ref.shown[crab.id] !== true && isThere(cur.ref, crab, now))
  const isStep = cur.ref.beat % STRIDE === 0 && ownCrabs(cur.ref.props).some(crab => crab.isMoving)

  return isLanding || isStep ? { ...cur, stride: cur.stride + (isStep ? 1 : 0), landed: cur.landed + (isLanding ? 1 : 0) } : undefined
}

// The pointer, heard by the session crab's instance alone: one hover, so one card, whichever crab it is on.
function heard(surface: Surface, event: ClientPointerEvent): void {
  const cur = surface.state
  if (cur === undefined) return
  const room = { cols: cur.ref.cols, rows: rowsOf(cur) }
  const hover = event.type === 'leave' ? '' : (spotAt(cur.ref, room, event)?.key ?? '')
  // On a crab or a mark its card opens at once; off it, the card waits a moment before it shuts (AWAY_MS).
  if (hover === '') cur.ref.awayAt = cur.hover === '' ? 0 : cur.ref.awayAt || footClock.now()
  else {
    cur.ref.awayAt = 0
    if (hover !== cur.hover) surface.setState({ ...cur, hover, enter: isStill(surface) ? SETTLED : 0 })
  }
}

function seat(props: FootProps, surface: Surface): Local {
  const state: Local = { hover: '', stride: 0, landed: 0, enter: SETTLED, ref: { props, cols: surface.columns, beat: 0, lands: {}, shown: {}, awayAt: 0 } }
  surface.setState(state)
  surface.every(TICK_MS, () => {
    frames += 1
    const next = surface.state === undefined ? undefined : ticked(surface.state, surface)
    if (next !== undefined) surface.setState(next)
  })
  if (hears(props)) surface.onPointer(event => heard(surface, event))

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
  // Each helper stands beside the one before it, as far off as the two are wide.
  const crabs = [lead]
  crabsOf(props).slice(1).forEach((crab, i) => crabs.push((crabs[i] ?? lead) + (side * GAP * CRAB_PT * ((crabsOf(props)[i]?.size ?? 1) + crab.size)) / 2))

  return { from, to, steps, crabs }
}

// Where every crab and step is; `crabs` holds a place for each crab of the scene, whoever draws it.
function spots(props: FootProps, cols: number): { crabs: Spot[]; steps: Spot[] } {
  const lay = layout(props, cols)
  const over = GRID.feet * DOT * Math.max(...crabsOf(props).map(crab => crab.size)) + CARD_OVER

  return {
    crabs: crabsOf(props).map((crab, i) => {
      const x = lay.crabs[i] ?? 0

      return { key: `c:${crab.id}`, x, lift: groundAt(props, x), lines: crab.lines, tall: GRID.feet * DOT * crab.size, half: (CRAB_PT * crab.size) / 2, over: groundAt(props, x) + over }
    }),
    steps: props.steps.map((step, i) => {
      const x = lay.steps[i] ?? 0

      return { key: `s:${i}`, x, lift: pathAt(props, x) - 6, lines: step.lines, tall: 12, half: 12, over: groundAt(props, x) + over }
    }),
  }
}

// What the pointer can find in this instance: every crab that stands, and the plan's steps, where it hears at all.
function heardSpots(ref: Local['ref'], all: { crabs: Spot[]; steps: Spot[] }, now: number): { crabs: Spot[]; steps: Spot[] } {
  if (!hears(ref.props)) return { crabs: [], steps: [] }
  const standing = new Set(crabsOf(ref.props).filter(crab => isThere(ref, crab, now)).map(crab => `c:${crab.id}`))

  return { crabs: all.crabs.filter(spot => standing.has(spot.key)), steps: all.steps }
}

// The one of these whose middle is nearest the pointer: neighbours' pads overlap, and the crab the pointer is more on wins.
export const nearest = <T extends { x: number }>(found: readonly T[], x: number): T | undefined =>
  found.reduce<T | undefined>((best, spot) => (best === undefined || Math.abs(x - spot.x) < Math.abs(x - best.x) ? spot : best), undefined)

// The thing under the pointer: a crab before the step it stands over.
function spotAt(ref: Local['ref'], room: Room, event: ClientPointerEvent): Spot | undefined {
  const x = (event.fine?.x ?? event.x + 0.5) * FOOT_CELL.w
  const lift = (room.rows - (event.fine?.y ?? event.y + 0.5)) * FOOT_CELL.h
  const all = heardSpots(ref, spots(ref.props, room.cols), footClock.now())
  const isOn = (spot: Spot, half: number): boolean => Math.abs(x - spot.x) <= half && lift >= spot.lift - HIT.under && lift <= spot.lift + spot.tall + HIT.over
  const reach = Math.min(12, all.steps.length < 2 ? 12 : Math.abs((all.steps[1]?.x ?? 0) - (all.steps[0]?.x ?? 0)) / 2)

  return nearest(all.crabs.filter(spot => isOn(spot, spot.half)), x) ?? nearest(all.steps.filter(spot => isOn(spot, reach)), x)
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
// A disc is wider than the path is high over the box's edge: its middle stands this far over the path, so it stays on the land.
const MARK_UP = 2

function marks(ui: Ui, props: FootProps, room: Room) {
  const lay = layout(props, room.cols)
  const isPlain = props.steps.length > MARKS_FULL_MAX

  return props.steps.flatMap((step, i) => {
    const at = { x: lay.steps[i] ?? 0, lift: pathAt(props, lay.steps[i] ?? 0) + MARK_UP }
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
// The walked ground is lit from its top edge down: a thin bright lip, then its light sinking into the soil in steps,
// so the edge reads as grass in light and not as a thick line. Ahead of the plan the same, quieter.
const GLOW = {
  walked: { lip: 1.3, c: '111,197,147', top: 0.42, deep: 6, steps: 3 },
  ahead: { lip: 0.8, c: '120,150,135', top: 0.14, deep: 2.5, steps: 1 },
} as const
// The fill and its light follow the ground to a point, the lip to half a point: a stretch of one height is one box.
const GROUND_STEP = { fill: 1, glow: 1, lip: 0.5 }

// The light of one run's top edge sinking into the soil: `glow.steps` rows, each fainter than the one over it.
function lit(ui: Ui, rows: number, run: { x: number; w: number; lift: number; isWalked: boolean }, key: string) {
  const glow = run.isWalked ? GLOW.walked : GLOW.ahead
  const row = glow.deep / glow.steps

  return Array.from({ length: glow.steps }, (_, k) => {
    const lift = run.lift - (k + 1) * row

    return lift < 0 ? [] : [ink(ui, rows, { key: `${key}-${k}`, x: run.x, w: run.w, lift, h: row, c: `rgba(${glow.c},${cells(glow.top * (1 - k / glow.steps))})` })]
  })
}

/**
 * The land under the crabs, for the hook's own tree: the ground filled up to its top, lit along its edge where the
 * plan has walked and quieter ahead of it. Still, and drawn by the hook: a Client's tree has a size it may not pass,
 * and this is most of the scene's boxes. The far hills behind it are hooks/foot-far.tsx's.
 */
export function land(ui: Ui, props: FootProps, cols: number) {
  const rows = FOOT_ROWS.rest
  const span = { to: cols * FOOT_CELL.w, walked: walkedTo(props, layout(props, cols)) }

  return [
    ...runsOf(props, span, GROUND_STEP.fill).map((run, i) => ink(ui, rows, { key: `q${i}`, x: run.x, w: run.w, lift: 0, h: run.lift, c: 'inverseText' })),
    ...runsOf(props, span, GROUND_STEP.glow).map((run, i) => lit(ui, rows, run, run.isWalked ? `t${i}` : `u${i}`)),
    ...runsOf(props, span, GROUND_STEP.lip).map((run, i) => {
      const glow = run.isWalked ? GLOW.walked : GLOW.ahead

      return ink(ui, rows, { key: `p${i}`, x: run.x, w: run.w, lift: run.lift - glow.lip, h: glow.lip, c: run.isWalked ? INK.ok : `rgba(${glow.c},0.55)` })
    }),
  ]
}

/** What the life on the ground is laid out by (foot-life.tsx): how far the plan has walked, where the flag stands
 *  and where the steps' marks are, which nothing grows over. */
export function lifeFacts(props: FootProps, cols: number): { walked: number; flag: number; marks: number[]; isAllDone: boolean } {
  const lay = layout(props, cols)

  return { walked: walkedTo(props, lay), flag: lay.to + INSET.flag, marks: lay.steps.map(Math.round), isAllDone: props.steps.length > 0 && props.steps.every(step => step.state === 'done') }
}

// What a crab holds, by the stride: up past the body's bob and down with it, so the work shows in its hands.
const HELD: [up: number, down: number] = [1, -1]

// One crab's pixels at its size: while it works its legs step in turn, its body bobs, what it carries behind it sways
// against the bob and what it holds is worked up and down. It does not rise under the pointer: only the session
// crab's instance hears it, and the card's notch says whose card it is.
function pixels(ui: Ui, crab: FootCrab, at: Place & { rows: number; state: Local }) {
  const { state } = at
  const isUp = state.stride % 2 === 0
  const dot = DOT * crab.size
  const STEP: Record<string, [up: number, down: number]> = { la: [1, 0], lb: [0, 1], bd: [0, -1], bk: [-1, 0] }
  const stepOf = (group: string): number => (!crab.isMoving ? 0 : (STEP[group] ?? HELD)[isUp ? 0 : 1])

  return crab.rects.map(([x, y, wide, tall, c, group], i) =>
    ink(ui, at.rows, { key: `${crab.id}-${i}`, x: at.x + (x - GRID.w / 2) * dot, lift: at.lift + (GRID.feet - y - tall + stepOf(group)) * dot, w: wide * dot, h: tall * dot, c }),
  )
}

// The session crab's thought while it works: a small pill beside its head, three dots in it, on the side its helpers
// do not stand on, and never over the crab's own top.
const PILL = { w: 22, h: 12, drop: 8 }

function thought(ui: Ui, rows: number, at: Spot, side: number) {
  const pill = { x: side > 0 ? at.x + at.half : at.x - at.half - PILL.w, lift: Math.min(at.lift + at.tall - PILL.drop, FOOT_CEIL - PILL.h) }

  return [
    ink(ui, rows, { key: 'th1', x: pill.x + 2, lift: pill.lift, w: PILL.w - 4, h: PILL.h, c: 'subtle' }),
    ink(ui, rows, { key: 'th2', x: pill.x, lift: pill.lift + 2, w: PILL.w, h: PILL.h - 4, c: 'subtle' }),
    ...[5, 10, 15].map(dx => ink(ui, rows, { key: `th${dx}`, x: pill.x + dx, lift: pill.lift + 5, w: 2, h: 2, c: INK.run })),
    ink(ui, rows, { key: 'th3', x: side > 0 ? pill.x - 0.5 : pill.x + PILL.w - 2, lift: pill.lift - 3, w: 2.5, h: 2.5, c: 'subtle' }),
  ]
}

// The labels' column: as wide as the longest label and two cells, so the facts line up under each other.
const labelCols = (lines: readonly FootLine[]): number => Math.max(0, ...lines.map(line => (line.label === undefined ? 0 : [...line.label].length + 2)))
// How many cells a line's words take, and how many it has: a labelled line's words sit right of the labels' column.
const cellsOf = (line: FootLine): number => [...line.text].length + (line.isLive === true ? 2 : 0) + (line.meta === undefined ? 0 : [...line.meta].length + 2)

// Rows for each line of a card: one, and a second for a line too long for the card while the room over the crab
// lasts, so the card's top never leaves the scene's region.
function cardRows(spot: Spot, wide: number, room: Room): number[] {
  let spare = Math.floor(room.rows - spot.over / FOOT_CELL.h) - CARD_FRAME.rows - spot.lines.length
  const labels = labelCols(spot.lines)

  return spot.lines.map(line => {
    const isLong = cellsOf(line) > wide - CARD_FRAME.cols - (line.label === undefined ? 0 : labels)
    if (!isLong || spare <= 0) return 1
    spare -= 1

    return CARD_LINE_ROWS
  })
}

type Said = { line: FootLine; key: string; rows: number; labels: number; isQuiet: boolean }

// One line of a card: the name bold with its model and thinking level quiet after it; the trade as a small word in its
// colour; a fact as a quiet label in the labels' column and its words beside it, wrapped under themselves.
function said(ui: Ui, { line, key, rows, labels, isQuiet }: Said) {
  const { Box, Text } = ui
  if (line.label === undefined) {
    return (
      <Text key={key} bold={line.isBold === true && !isQuiet} dimColor={isQuiet} color={isQuiet ? undefined : line.tone} maxLines={rows}>
        {line.text}
        {line.meta === undefined ? null : <Text dimColor bold={false}>{`  ${line.meta}`}</Text>}
      </Text>
    )
  }

  return (
    <Box key={key} flexDirection="row">
      <Box width={labels} flexShrink={0}><Text dimColor>{line.label}</Text></Box>
      <Box flexShrink={1}>
        <Text dimColor={isQuiet} maxLines={rows}>
          {line.isLive === true ? <Text color={INK.run}>{'● '}</Text> : null}
          {line.text}
        </Text>
      </Box>
    </Box>
  )
}

// The notch under the card, over its crab's middle and never past the card's own rounded corners.
function notch(ui: Ui, rows: number, at: { x: number; bottom: number; left: number; wide: number }) {
  const x = Math.max((at.left + 2) * FOOT_CELL.w, Math.min((at.left + at.wide - 2) * FOOT_CELL.w, at.x))

  return NOTCH.map((bar, i) => ink(ui, rows, { key: `n${i}`, x: x - bar.w / 2, lift: at.bottom - bar.down, w: bar.w, h: bar.h, c: 'subtle' }))
}

// The one card, over the crab or step under the pointer and as wide as fits, coming in over its first frames.
function card(ui: Ui, spot: Spot, at: Room & { enter: number }) {
  const { Box } = ui
  const labels = labelCols(spot.lines)
  // As wide as its longest line wants, so a short card is not a wide empty box; never wider than CARD_COLS.
  const natural = Math.max(CARD_MIN_COLS, ...spot.lines.map(line => cellsOf(line) + (line.label === undefined ? 0 : labels))) + CARD_FRAME.cols
  const wide = Math.min(CARD_COLS, at.cols, natural)
  const left = Math.max(0, Math.min(at.cols - wide, spot.x / FOOT_CELL.w - wide / 2))
  const rows = cardRows(spot, wide, at)
  const frame = ENTER[Math.min(ENTER.length - 1, Math.floor(at.enter / ENTER_TICKS))] ?? SETTLED_FRAME
  const bottom = spot.over - frame.drop * FOOT_CELL.h

  return [
    <Box key="card" position="absolute" left={left} bottom={cells(bottom / FOOT_CELL.h)} width={wide} flexDirection="column" borderStyle="round" borderColor="subtle" backgroundColor="inverseText" paddingX={1}>
      {spot.lines.map((line, i) => said(ui, { line, key: `l${i}`, rows: rows[i] ?? 1, labels, isQuiet: frame.isQuiet }))}
    </Box>,
    ...notch(ui, at.rows, { x: spot.x, bottom, left, wide }),
  ]
}

// The thought goes away from the helpers; with none, to the side with more room.
const thoughtSide = (crabs: Spot[], cols: number): number => {
  const [lead, helper] = crabs
  if (lead === undefined) return 1
  if (helper !== undefined) return helper.x > lead.x ? -1 : 1

  return lead.x > (cols * FOOT_CELL.w) / 2 ? -1 : 1
}

// The unseen pads over every crab that stands, for the instance that hears the pointer.
const pads = (ui: Ui, rows: number, crabs: Spot[]) =>
  crabs.map(at => ink(ui, rows, { key: `hit-${at.key.slice(2)}`, x: at.x - at.half, lift: Math.max(0, at.lift - HIT.under), w: at.half * 2, h: at.tall + HIT.under + HIT.over, c: HIT.c }))

const Foot: ClientModule<FootProps, Local> = (props, surface: Surface) => {
  const ui = surface.elements as Ui
  const { Box } = ui
  const cols = surface.columns || props.cols
  const state = surface.state ?? seat(props, surface)
  const { ref } = state
  const now = footClock.now()
  // The timer and the pointer read the props and the width from the ref. A helper still on its way in is not drawn
  // here until it lands; with less motion asked for it simply stands there.
  ref.props = props
  ref.cols = cols
  for (const crab of crabsOf(props)) ref.lands[crab.id] ??= surface.isMotionReduced === true ? 0 : now + crab.landsIn
  for (const crab of crabsOf(props)) if (isThere(ref, crab, now)) ref.shown[crab.id] = true
  const room = { cols, rows: rowsOf(state) }
  const all = spots(props, cols)
  const heard = heardSpots(ref, all, now)
  const open = [...heard.crabs, ...heard.steps].find(spot => spot.key === state.hover)
  const lead = hears(props) ? all.crabs[0] : undefined

  return (
    <Box width={cols} height={room.rows}>
      {hears(props) ? marks(ui, props, room) : null}
      {ownCrabs(props).map(crab => {
        const at = all.crabs.find(spot => spot.key === `c:${crab.id}`)

        return at === undefined || !isThere(ref, crab, now) ? null : pixels(ui, crab, { x: at.x, lift: at.lift, rows: room.rows, state })
      })}
      {pads(ui, room.rows, heard.crabs)}
      {props.lead.isMoving && lead !== undefined && open === undefined ? thought(ui, room.rows, lead, thoughtSide(all.crabs, cols)) : null}
      {open === undefined ? null : card(ui, open, { ...room, enter: state.enter })}
    </Box>
  )
}

/** Where each crab stands, the session's first, for the helpers on their way in (hooks/foot-arrive.tsx): its place in
 *  points and `edge`, the way to the scene's nearer end, negative to the left. */
export function crabPlaces(props: FootProps, cols: number): { x: number; lift: number; edge: number }[] {
  const middle = (cols * FOOT_CELL.w) / 2

  return spots(props, cols).crabs.map(at => ({ x: at.x, lift: at.lift, edge: at.x < middle ? at.half - at.x : middle * 2 - at.x - at.half }))
}

export default Foot
