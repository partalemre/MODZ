import type { ClientModule, ClientPointerEvent, ClientSurface } from 'claude-code'

import type { Air } from './foot-air'
import { card, fitSpot, pressOnCard } from './foot-card'
import type { Room } from './foot-card'
import { cellWidth } from './foot-grain'
import { FOOT_CELL, ink } from './foot-ink'
import { FOOT_CEIL, FOOT_ROWS, GRID, STEP_SPOT, CROWD, crabsOf, dotFor, layout, nearest, spots } from './foot-lay'
import type { Place, Spot } from './foot-lay'
import { crabFrame, isStep } from './foot-gait'
import { shadowOf } from './foot-light'
import { signBoxes, signSize } from './foot-sign'
import type { Sign } from './foot-sign'
import { walkedTo } from './foot-walk'
import type { Walk } from './foot-walk'

export { FOOT_CELL } from './foot-ink'
export { FOOT_CEIL, FOOT_ROWS, crabPlaces, nearest } from './foot-lay'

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
/** `sign`: the picture over its head, what it is at right now (foot-sign.tsx). `size`: how big it stands, 1 being the grid at DOT points a pixel (species.ts). `isMoving`: at work, so its legs step; `isNew`: just started; `isLeaving`: just ended; `landsIn`: how many
 *  milliseconds from now it stands at its place, 0 once there (until then hooks/foot-arrive.tsx draws it coming); `side`: which side its work
 *  stands on (foot-work.ts); `walk`: it is on its way from another place (foot-walk.ts). */
export type FootCrab = { id: string; size: number; rects: FootRect[]; lines: FootLine[]; isMoving: boolean; isNew: boolean; isLeaving: boolean; landsIn: number; sign?: Sign; side?: 1 | -1; walk?: Walk }
/** `stand`: how far along the steps the session crab stands, 0 to 1, or -1 with no plan. `count`: the plan's place in
 *  figures ("4/7"), flown on the flag; none with no plan. `air`: the sky's part in the scene (foot-air.ts).
 *  `only`: the one crab this instance draws, by its id; absent, all of the scene. A crab to an instance keeps each
 *  drawn tree small: the surface sends a frame's tree whole, and may draw 100000 characters of it at most. The
 *  session crab's instance is the only one that hears the pointer: it is drawn last, over the others, with the plan's
 *  marks, an unseen pad over every crab that stands and the one card there is. Two instances each with a card of its
 *  own showed two cards at once as the pointer went from one crab to the next (owner, 2026-12-07). `maxRows`: the rows
 *  the surface lets it reach up, told to the instance that draws the card; 0 or absent, not known. */
export type FootProps = { cols: number; steps: FootStep[]; stand: number; count?: string; lead: FootCrab; helpers: FootCrab[]; air: Air; isLively: boolean; only?: string; maxRows?: number }

// The surface's frame clock is asked for this often; the legs step once in STRIDE frames.
const TICK_MS = 33
const STRIDE = 9
// On its way along the sand its legs go faster, and it is drawn once in so many frames.
const WALKING = { stride: 4, every: 2 }
// A sign changes its picture every other beat.
const isSignUp = (beat: number): boolean => Math.floor(beat / 2) % 2 === 0
// A crab that waits on the person stands still; only its sign moves, this slowly.
const ASK_STRIDE = 27
// A card stays open this long after the pointer is found off its crab: the region grows as the card opens, and for a
// moment that can put the pointer beside it. The owner saw a card open and shut over and over under a still pointer
// (2026-12-07). The wait and the pad over the crab (HIT) both stand against it. Going from one crab to another is no
// wait: the one hover moves at once, so a second card never shows.
const AWAY_MS = 160
// Over each crab that stands, a box no eye sees, as wide as the crab and a little taller: the pointer between its
// legs or beside its hat is still on it. Drawn by the session crab's instance, over every crab's body.
const HIT = { c: 'rgba(127,127,127,0.004)', under: 2, over: 8 }

// `stride`: which leg pair is up; `landed`: how many helpers have landed, so a landing draws again. `lands`, `shown`: when each crab stands at its place, and whether it has been
// drawn there. `awayAt`: when the pointer was last found off the thing whose card is open, 0 while it is on it.
// `pinned`: the crab or step a press holds the card open for, '' when none: the pointer leaving does not shut it.
type Local = { hover: string; pinned?: string; stride: number; landed: number; ref: { props: FootProps; cols: number; beat: number; lands: Record<string, number>; shown: Record<string, boolean>; awayAt: number; walks: Record<string, { id: string; from: number; isOver: boolean }> } }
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

  const want = FOOT_ROWS.tall + (extra > 0 ? extra + CARD_FITS.spare : 0)
  // What stands over the surface's reach is cut off, a long card's name first: the region asks for no more, and the
  // card is fitted to it (fitSpot).
  const reach = state.ref.props.maxRows ?? 0

  return reach > 0 ? Math.max(FOOT_ROWS.rest, Math.min(want, reach)) : want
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
  // A walk is drawn every other frame, and once more when it is over.
  const isWalking = cur.ref.beat % WALKING.every === 0 && ownCrabs(cur.ref.props).some(crab => cur.ref.walks[crab.id]?.isOver === false)
  const isBeat = cur.ref.beat % STRIDE === 0 && ownCrabs(cur.ref.props).some(crab => crab.isMoving)
  const isAsking = cur.ref.beat % ASK_STRIDE === 0 && ownCrabs(cur.ref.props).some(crab => crab.sign === 'ask')
  const stride = cur.stride + (isBeat || isAsking ? 1 : 0)
  // A beat that changes no picture is not drawn, only counted.
  const isSeen = isAsking || (isBeat && (isSignUp(stride) !== isSignUp(cur.stride) || ownCrabs(cur.ref.props).some(crab => isStep(crab, stride + seatOf(cur.ref.props, crab)))))
  if (isLanding || isWalking || isSeen) return { ...cur, stride, landed: cur.landed + (isLanding || isWalking ? 1 : 0) }
  cur.stride = stride

  return undefined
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
  const state: Local = { hover: '', pinned: '', stride: 0, landed: 0, ref: { props, cols: props.cols, beat: 0, lands: {}, shown: {}, awayAt: 0, walks: {} } }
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

// The crab or step whose card is open, by its key, with as much of the card as there is room for.
function openSpot(ref: Local['ref'], room: Room, key: string): Spot | undefined {
  const all = heardSpots(ref, spots(ref.props, room.cols), footClock.now())
  const found = [...all.crabs, ...all.steps].find(spot => spot.key === key)

  return found === undefined ? undefined : fitSpot(found, room)
}

// The thing under the pointer: a crab before the step it stands over.
function spotAt(ref: Local['ref'], room: Room, event: ClientPointerEvent): Spot | undefined {
  const x = (event.fine?.x ?? event.x + 0.5) * cellWidth()
  const lift = (room.rows - (event.fine?.y ?? event.y + 0.5)) * FOOT_CELL.h
  const all = heardSpots(ref, spots(ref.props, room.cols), footClock.now())
  const isOn = (spot: Spot, half: number): boolean => Math.abs(x - spot.x) <= half && lift >= spot.lift - HIT.under && lift <= padTop(spot, room.rows > FOOT_ROWS.rest)
  const reach = Math.min(STEP_SPOT.half, all.steps.length < 2 ? STEP_SPOT.half : Math.abs((all.steps[1]?.x ?? 0) - (all.steps[0]?.x ?? 0)) / 2)

  return nearest(all.crabs.filter(spot => isOn(spot, spot.half)), x) ?? nearest(all.steps.filter(spot => isOn(spot, reach)), x)
}

// One after another the crabs are at other beats of their rounds, so they never move as one.
export const seatOf = (props: FootProps, crab: FootCrab): number => Math.max(0, crabsOf(props).findIndex(one => one.id === crab.id)) * 3

// Where a crab on its way is at this moment, in points from its place, by this instance's own clock: 0 once there, and
// at once where less motion is asked for. A walk that is over keeps its name, for the hook may tell of it once more.
function wayOf(ref: Local['ref'], crab: FootCrab, now: number, isReduced: boolean): number {
  const { walk } = crab
  if (walk === undefined) return 0
  if (ref.walks[crab.id]?.id !== walk.id) ref.walks[crab.id] = { id: walk.id, from: now - walk.age, isOver: isReduced }
  const known = ref.walks[crab.id]
  if (known === undefined || known.isOver) return 0
  const dx = walkedTo(walk, now - known.from)
  known.isOver = dx === 0

  return dx
}

// One crab's pixels at its size, stepping while it works. It does not rise under the pointer: only the session crab's
// instance hears it, and the card's notch says whose it is.
function pixels(ui: Ui, crab: FootCrab, at: Place & { rows: number; beat: number; isWalking: boolean }) {
  const dot = dotFor(crab)

  return crabFrame(crab, at.beat, at.isWalking).map(([x, y, wide, tall, c], i) =>
    ink(ui, at.rows, { key: `${crab.id}-${i}`, x: at.x + (x - GRID.w / 2) * dot, lift: at.lift + (GRID.feet - y - tall) * dot, w: wide * dot, h: tall * dot, c }),
  )
}

// The session crab's sign stands beside its head, on the side its helpers do not stand on, and never over the crab's
// own top; a helper's stands over its head, so crabs side by side keep their own. `drop`: how far under the crab's top
// the session's begins; `tuck`: how far it comes in over the crab where it must stand on its helpers' side; `over`: how far over a helper's head its own floats where there is room.
const SIGN = { drop: 11, tuck: 10, over: 3, tail: 1, nod: 1 }

/** Where the session crab's sign stands, in points: on `side` if it fits before `wide`, the scene's end or the plan's
 *  flag, else on the other side, and at worst held inside the scene's ends; never over FOOT_CEIL. */
export function pillAt(at: Spot, way: { side: number; wide: number; w: number; h: number }): Place & { side: number } {
  const xOf = (side: number): number => (side > 0 ? at.x + at.half : at.x - at.half - way.w)
  const isInside = (side: number): boolean => xOf(side) - SIGN.tail >= 0 && xOf(side) + way.w + SIGN.tail <= way.wide
  const side = [way.side, -way.side].find(isInside) ?? way.side
  const tuck = side === way.side ? 0 : -side * SIGN.tuck
  const x = Math.max(SIGN.tail, Math.min(way.wide - way.w - SIGN.tail, xOf(side) + tuck))

  return { x, lift: Math.min(at.lift + at.tall - SIGN.drop, FOOT_CEIL - way.h), side }
}

// The session's sign goes away from the helpers; with none, to the side with more room.
const signSide = (crabs: Spot[], cols: number): number => {
  const [lead, helper] = crabs
  if (lead === undefined) return 1
  if (helper !== undefined) return helper.x > lead.x ? -1 : 1

  return lead.x > (cols * cellWidth()) / 2 ? -1 : 1
}

/** The sign of the crab in seat `i` (the session's is 0) as its boxes, none for a crab with nothing to tell. */
export function signOver(ui: Ui, props: FootProps, at: { seat: number; rows: number; isUp: boolean; dx?: number }): unknown[] {
  const crab = crabsOf(props)[at.seat]
  const all = spots(props, props.cols).crabs
  const place = all[at.seat]
  const spot = place === undefined ? undefined : { ...place, x: place.x + (at.dx ?? 0) }
  if (crab?.sign === undefined || spot === undefined) return []
  const isLead = at.seat === 0
  const wide = props.cols * cellWidth()
  const size = signSize(crab.sign, isLead)
  const base = { key: 'th', sign: crab.sign, isLead, isPlain: !isLead && props.helpers.length >= CROWD, isUp: at.isUp, rows: at.rows }
  if (!isLead) {
    const x = Math.max(0, Math.min(wide - size.w, spot.x - size.w / 2))

    return signBoxes(ui, { ...base, x, lift: Math.min(spot.lift + spot.tall + SIGN.over, FOOT_CEIL - size.h), tail: { x: spot.x - x, lift: -2 } })
  }
  // The flag past the last step carries the plan's count: the sign never covers it.
  const end = props.count === undefined ? wide : layout(props, props.cols).flag
  const pill = pillAt(spot, { side: signSide(all, props.cols), wide: end, w: size.w, h: size.h })
  const nod = crab.sign === 'ask' && !at.isUp ? SIGN.nod : 0

  return signBoxes(ui, { ...base, x: pill.x, lift: pill.lift - nod, tail: { x: pill.side > 0 ? 5 : size.w - 5, lift: -2 } })
}

// The unseen pads over every crab that stands and every step's mark, for the instance that hears the pointer: a
// Client hears it only where it draws, and the marks are the land's, under the crabs (hooks/foot-turf.tsx).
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
  const { cols } = props
  const state = surface.state ?? seat(props, surface)
  const { ref } = state
  const now = footClock.now()
  // The timer and the pointer read the props and the width from the ref. A helper still on its way in is not drawn
  // here until it lands; with less motion asked for it simply stands there.
  ref.props = props
  ref.cols = cols
  for (const crab of crabsOf(props)) ref.lands[crab.id] ??= surface.isMotionReduced === true ? 0 : now + crab.landsIn
  for (const crab of crabsOf(props)) if (isThere(ref, crab, now)) ref.shown[crab.id] = true
  const ways = new Map(ownCrabs(props).map(crab => [crab.id, wayOf(ref, crab, now, surface.isMotionReduced === true)]))
  const room = { cols, rows: rowsOf(state) }
  const all = spots(props, cols)
  const heard = heardSpots(ref, all, now)
  const open = state.hover === '' ? undefined : openSpot(ref, room, state.hover)

  return (
    <Box width={cols} height={room.rows}>
      {ownCrabs(props).map(crab => {
        const at = all.crabs.find(spot => spot.key === `c:${crab.id}`)

        if (at === undefined || !isThere(ref, crab, now)) return null
        const dx = ways.get(crab.id) ?? 0
        const x = at.x + Math.round(dx)
        // On its way it takes its shadow along (the hook draws none for it then).
        const shadow = dx === 0 ? [] : shadowOf(ui, props.air, { key: `cast-${crab.id}-`, x, half: at.half, rows: room.rows })

        return [...shadow, ...pixels(ui, crab, { x, lift: at.lift, rows: room.rows, beat: (dx === 0 ? state.stride : Math.floor(ref.beat / WALKING.stride)) + seatOf(props, crab), isWalking: dx !== 0 })]
      })}
      {pads(ui, { rows: room.rows, spots: [...heard.crabs, ...heard.steps], isOpen: open !== undefined })}
      {crabsOf(props).map((crab, seat) => (ownCrabs(props).includes(crab) && open === undefined && isThere(ref, crab, now) ? signOver(ui, props, { seat, rows: room.rows, isUp: isSignUp(state.stride), dx: ways.get(crab.id) ?? 0 }) : null))}
      {open === undefined ? null : card(ui, open, { ...room, isPinned: isPinned(state) })}
    </Box>
  )
}

export default Foot
