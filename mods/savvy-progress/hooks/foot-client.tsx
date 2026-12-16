import type { ClientModule, ClientPointerEvent, ClientSurface } from 'claude-code'

import { card, pressOnCard } from './foot-card'
import type { Room } from './foot-card'
import { FOOT_CELL, INK, ink } from './foot-ink'
import { DOT, GRID, STEP_SPOT, crabsOf, nearest, spots } from './foot-lay'
import type { Place, Spot } from './foot-lay'

export { FOOT_CELL } from './foot-ink'
export { FOOT_SAMPLE, nearest } from './foot-lay'

// The session's scene on the message box's top edge, drawn in the surface's own cells: boxes of colour for the land,
// the path, the crabs' pixels and the plan's marks, text for the cards. It runs beside the page, so the crabs step, a
// new helper drops in and a card opens under the pointer with no redraw of the mod's. Everything it needs comes in
// its props (foot.ts). It stays where it is whatever the conversation shows over it; a helper that starts while the
// person has scrolled up climbs in from under the box, one that starts at the conversation's foot comes down from above.

// The engine loads it beside the page with its own imports: the scene's paint (foot-ink.tsx), its places
// (foot-lay.ts) and its card (foot-card.tsx). foot.ts takes its types from here.
/** One line of a card. `meta`: quiet words after the bold name (model, thinking level); `tone`: a theme key the words
 *  take (the trade's small word); `isLive`: what it is doing right now, led by a dot in the work's ink. `action`: the
 *  line is a press, posted to the hooks module by this name (an outside worker's "open in the panel"). */
export type FootLine = { text: string; label?: string; isBold?: boolean; meta?: string; tone?: string; isLive?: boolean; action?: string }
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
// The surface's frame clock is asked for this often; the legs step once in STRIDE frames.
const TICK_MS = 33
const STRIDE = 9
// A card stays open this long after the pointer is found off its crab: the region grows as the card opens, and for a
// moment that can put the pointer beside it. The owner saw a card open and shut over and over under a still pointer
// (2026-12-07). The wait and the pad over the crab (HIT) both stand against it. Going from one crab to another is no
// wait: the one hover moves at once, so a second card never shows.
const AWAY_MS = 160
// Over each crab that stands, a box no eye sees, as wide as the crab and a little taller: the pointer between its
// legs or beside its hat is still on it. Drawn by the session crab's instance, over every crab's body.
const HIT = { c: 'rgba(0,0,0,0.01)', under: 2, over: 8 }

// `stride`: which leg pair is up; `landed`: how many helpers have landed, so a landing draws again. `lands`, `shown`: when each crab stands at its place, and whether it has been
// drawn there. `awayAt`: when the pointer was last found off the thing whose card is open, 0 while it is on it.
// `pinned`: the crab or step a press holds the card open for, '' when none: the pointer leaving does not shut it.
type Local = { hover: string; pinned?: string; stride: number; landed: number; ref: { props: FootProps; cols: number; beat: number; lands: Record<string, number>; shown: Record<string, boolean>; awayAt: number } }
// The two the types this is checked against (Claude Code 2.1.296) do not name; absent, the window is watched and moves.
type Surface = ClientSurface<Local> & { isWindowFocused?: boolean; isMotionReduced?: boolean }
type Ui = Record<string, any>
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

// A card of up to this many lines fits the tall region; a longer one (Dimi's, with its sub-agents) gets a row for each
// line more, and these over them for lines that wrap.
const CARD_FITS = { lines: 8, spare: 2 }
// Tall only while a card is open: a helper on its way in is hooks/foot-arrive.tsx's to draw.
const rowsOf = (state: Local): number => {
  if (state.hover === '') return FOOT_ROWS.rest
  const extra = (crabsOf(state.ref.props).find(crab => `c:${crab.id}` === state.hover)?.lines.length ?? 0) - CARD_FITS.lines

  return FOOT_ROWS.tall + (extra > 0 ? extra + CARD_FITS.spare : 0)
}

// Whether a crab stands at its place yet: one on its way in is drawn here from the moment it lands. `lands`: that
// moment for each, by this instance's own clock, set when the crab is first seen.
const isThere = (ref: Local['ref'], crab: FootCrab, now: number): boolean => (ref.lands[crab.id] ?? 0) <= now

const isStill = (surface: Surface): boolean => surface.isMotionReduced === true || surface.isWindowFocused === false

// Whether the crab or step `key` is still in the scene for the pointer to rest on.
const isHeard = (ref: Local['ref'], key: string): boolean => {
  const all = heardSpots(ref, spots(ref.props, ref.cols), footClock.now())

  return [...all.crabs, ...all.steps].some(spot => spot.key === key)
}

// What one tick changes, if anything: the card shuts once the pointer has stayed off it, or at once when what it
// was for has left the scene (a helper gone, a plan rewritten), so the region does not stay tall with nothing in it;
// a crab lands; the legs step. A card that opens is whole at once: nothing here steps it in.
function ticked(cur: Local, surface: Surface): Local | undefined {
  const isGone = cur.hover !== '' && !isHeard(cur.ref, cur.hover)
  const isAway = !isPinned(cur) && cur.hover !== '' && cur.ref.awayAt > 0 && footClock.now() - cur.ref.awayAt >= AWAY_MS
  if (isGone || isAway) {
    cur.ref.awayAt = 0

    return { ...cur, hover: '', pinned: '' }
  }
  if (isStill(surface)) return undefined
  cur.ref.beat += 1
  const now = footClock.now()
  // Drawn again when a helper lands, and when the legs change: a working scene redraws a few times a second.
  const isLanding = crabsOf(cur.ref.props).some(crab => cur.ref.shown[crab.id] !== true && isThere(cur.ref, crab, now))
  const isStep = cur.ref.beat % STRIDE === 0 && ownCrabs(cur.ref.props).some(crab => crab.isMoving)

  return isLanding || isStep ? { ...cur, stride: cur.stride + (isStep ? 1 : 0), landed: cur.landed + (isLanding ? 1 : 0) } : undefined
}

const isPinned = (state: Local): boolean => (state.pinned ?? '') !== ''

// A press: on the open card's action line it is posted to the hooks module; on a crab or step its card opens and stays
// (a press on the same one again, or on the card, lets it go); a press on another moves it there. A press on the bare
// conversation is not heard (a Client hears the pointer only where it draws), so a held card waits for one of these.
function pressed(surface: Surface, cur: Local, event: ClientPointerEvent): void {
  const room = { cols: cur.ref.cols, rows: rowsOf(cur) }
  const open = cur.hover === '' ? undefined : openSpot(cur.ref, room, cur.hover)
  const onCard = open === undefined ? undefined : pressOnCard(open, room, event.fine?.x ?? event.x + 0.5, event.fine?.y ?? event.y + 0.5)
  if (onCard !== undefined && onCard !== 'card') return surface.post({ action: onCard, key: cur.hover })
  const key = onCard === 'card' ? cur.hover : (spotAt(cur.ref, room, event)?.key ?? '')
  if (key === '') return
  cur.ref.awayAt = 0
  surface.setState(key === cur.pinned ? { ...cur, pinned: '', hover: '' } : { ...cur, pinned: key, hover: key })
}

// The pointer, heard by the session crab's instance alone: one hover, so one card, whichever crab it is on.
function heard(surface: Surface, event: ClientPointerEvent): void {
  const cur = surface.state
  if (cur === undefined) return
  if (event.type === 'down' && event.button !== 'right' && event.button !== 'middle') return pressed(surface, cur, event)
  // A card held open by a press stays whatever the pointer does.
  if (isPinned(cur)) return
  const room = { cols: cur.ref.cols, rows: rowsOf(cur) }
  const hover = event.type === 'leave' ? '' : (spotAt(cur.ref, room, event)?.key ?? '')
  // On a crab or a mark its card opens at once; off it, the card waits a moment before it shuts (AWAY_MS).
  if (hover === '') cur.ref.awayAt = cur.hover === '' ? 0 : cur.ref.awayAt || footClock.now()
  else {
    cur.ref.awayAt = 0
    if (hover !== cur.hover) surface.setState({ ...cur, hover })
  }
}

function seat(props: FootProps, surface: Surface): Local {
  const state: Local = { hover: '', pinned: '', stride: 0, landed: 0, ref: { props, cols: surface.columns, beat: 0, lands: {}, shown: {}, awayAt: 0 } }
  surface.setState(state)
  surface.every(TICK_MS, () => {
    frames += 1
    const next = surface.state === undefined ? undefined : ticked(surface.state, surface)
    if (next !== undefined) surface.setState(next)
  })
  if (hears(props)) surface.onPointer(event => heard(surface, event))

  return state
}

// What the pointer can find in this instance: every crab that stands, and the plan's steps, where it hears at all.
function heardSpots(ref: Local['ref'], all: { crabs: Spot[]; steps: Spot[] }, now: number): { crabs: Spot[]; steps: Spot[] } {
  if (!hears(ref.props)) return { crabs: [], steps: [] }
  const standing = new Set(crabsOf(ref.props).filter(crab => isThere(ref, crab, now)).map(crab => `c:${crab.id}`))

  return { crabs: all.crabs.filter(spot => standing.has(spot.key)), steps: all.steps }
}

// How far a pad reaches over the box's edge: past a crab's hat by HIT.over, but at rest never past FOOT_CEIL, so the
// conversation's last line over the scene keeps the pointer; with a card open the region is tall anyway.
const padTop = (at: Spot, isOpen: boolean): number => Math.min(at.lift + at.tall + HIT.over, isOpen ? Infinity : FOOT_CEIL)

// The crab or step whose card is open, by its key.
function openSpot(ref: Local['ref'], room: Room, key: string): Spot | undefined {
  const all = heardSpots(ref, spots(ref.props, room.cols), footClock.now())

  return [...all.crabs, ...all.steps].find(spot => spot.key === key)
}

// The thing under the pointer: a crab before the step it stands over.
function spotAt(ref: Local['ref'], room: Room, event: ClientPointerEvent): Spot | undefined {
  const x = (event.fine?.x ?? event.x + 0.5) * FOOT_CELL.w
  const lift = (room.rows - (event.fine?.y ?? event.y + 0.5)) * FOOT_CELL.h
  const all = heardSpots(ref, spots(ref.props, room.cols), footClock.now())
  const isOn = (spot: Spot, half: number): boolean => Math.abs(x - spot.x) <= half && lift >= spot.lift - HIT.under && lift <= padTop(spot, room.rows > FOOT_ROWS.rest)
  const reach = Math.min(STEP_SPOT.half, all.steps.length < 2 ? STEP_SPOT.half : Math.abs((all.steps[1]?.x ?? 0) - (all.steps[0]?.x ?? 0)) / 2)

  return nearest(all.crabs.filter(spot => isOn(spot, spot.half)), x) ?? nearest(all.steps.filter(spot => isOn(spot, reach)), x)
}

// How each part moves at the two strides, in grid pixels up: the legs lift in turn, the body bobs down, what it
// carries behind sways down against the bob, and what it holds (any other part) dips while the body is up. Nothing
// rises over where it stands at rest: a 2-point crab's top row already touches FOOT_CEIL (second review, 2026-12-07).
const STEP: Record<string, [up: number, down: number]> = { la: [1, 0], lb: [0, 1], bd: [0, -1], bk: [-1, 0] }
const HELD: [up: number, down: number] = [-1, 0]

// One crab's pixels at its size, stepping while it works. A part on the grid's top rows never lifts past row 0. It
// does not rise under the pointer: only the session crab's instance hears it, and the card's notch says whose it is.
function pixels(ui: Ui, crab: FootCrab, at: Place & { rows: number; state: Local }) {
  const isUp = at.state.stride % 2 === 0
  const dot = DOT * crab.size
  const stepOf = (group: string, y: number): number => (!crab.isMoving ? 0 : Math.min(y, (STEP[group] ?? HELD)[isUp ? 0 : 1]))

  return crab.rects.map(([x, y, wide, tall, c, group], i) =>
    ink(ui, at.rows, { key: `${crab.id}-${i}`, x: at.x + (x - GRID.w / 2) * dot, lift: at.lift + (GRID.feet - y - tall + stepOf(group, y)) * dot, w: wide * dot, h: tall * dot, c }),
  )
}

// The session crab's thought while it works: a small pill beside its head, three dots in it, on the side its helpers
// do not stand on, and never over the crab's own top. `tail`: the little bubble towards the crab, past the pill's side.
const PILL = { w: 29, h: 15, drop: 11, dot: 3, dots: [6.5, 13, 19.5], tail: 1 }

/** Where the thought's pill stands, in points: on `side` if it fits inside the scene, else on the other side, and at
 *  worst held inside the scene's ends; never over FOOT_CEIL. */
export function pillAt(at: Spot, way: { side: number; wide: number }): Place & { side: number } {
  const xOf = (side: number): number => (side > 0 ? at.x + at.half : at.x - at.half - PILL.w)
  const isInside = (side: number): boolean => xOf(side) - PILL.tail >= 0 && xOf(side) + PILL.w + PILL.tail <= way.wide
  const side = [way.side, -way.side].find(isInside) ?? way.side
  const x = Math.max(PILL.tail, Math.min(way.wide - PILL.w - PILL.tail, xOf(side)))

  return { x, lift: Math.min(at.lift + at.tall - PILL.drop, FOOT_CEIL - PILL.h), side }
}

function thought(ui: Ui, at: Spot, way: { rows: number; side: number; wide: number }) {
  const { rows } = way
  const pill = pillAt(at, way)
  const side = pill.side

  return [
    ink(ui, rows, { key: 'th1', x: pill.x + 2.5, lift: pill.lift, w: PILL.w - 5, h: PILL.h, c: 'subtle' }),
    ink(ui, rows, { key: 'th2', x: pill.x, lift: pill.lift + 2.5, w: PILL.w, h: PILL.h - 5, c: 'subtle' }),
    ...PILL.dots.map(dx => ink(ui, rows, { key: `th${dx}`, x: pill.x + dx, lift: pill.lift + 6, w: PILL.dot, h: PILL.dot, c: INK.run })),
    ink(ui, rows, { key: 'th3', x: side > 0 ? pill.x - 1 : pill.x + PILL.w - 2.5, lift: pill.lift - 4, w: 3, h: 3, c: 'subtle' }),
  ]
}


// The thought goes away from the helpers; with none, to the side with more room.
const thoughtSide = (crabs: Spot[], cols: number): number => {
  const [lead, helper] = crabs
  if (lead === undefined) return 1
  if (helper !== undefined) return helper.x > lead.x ? -1 : 1

  return lead.x > (cols * FOOT_CELL.w) / 2 ? -1 : 1
}

// The unseen pads over every crab that stands and every step's mark, for the instance that hears the pointer: a
// Client hears it only where it draws, and the marks are the land's, under the crabs (hooks/foot-land.tsx).
// A crab's pad is `hit-<its id>`, a step's `hit-s<its place>`.
const padKey = (key: string): string => (key.startsWith('c:') ? `hit-${key.slice(2)}` : `hit-${key.replace(':', '')}`)
const pads = (ui: Ui, at: { rows: number; spots: Spot[]; isOpen: boolean }) =>
  at.spots.map(spot => {
    const lift = Math.max(0, spot.lift - HIT.under)

    return ink(ui, at.rows, { key: padKey(spot.key), x: spot.x - spot.half, lift, w: spot.half * 2, h: padTop(spot, at.isOpen) - lift, c: HIT.c })
  })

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
      {ownCrabs(props).map(crab => {
        const at = all.crabs.find(spot => spot.key === `c:${crab.id}`)

        return at === undefined || !isThere(ref, crab, now) ? null : pixels(ui, crab, { x: at.x, lift: at.lift, rows: room.rows, state })
      })}
      {pads(ui, { rows: room.rows, spots: [...heard.crabs, ...heard.steps], isOpen: open !== undefined })}
      {props.lead.isMoving && lead !== undefined && open === undefined ? thought(ui, lead, { rows: room.rows, side: thoughtSide(all.crabs, cols), wide: cols * FOOT_CELL.w }) : null}
      {open === undefined ? null : card(ui, open, { ...room, isPinned: isPinned(state) })}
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
