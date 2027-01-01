import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { isWorldAsked, listenForWork, newsOf, stripIo } from './band-io'
import { showDimiLog, showPane } from './band-pane'
import { footOf } from './foot'
import { CUE_MS, cueNow } from './foot-cue'
import { OPEN_AGENTS, OPEN_LOG } from './foot-outside'
import { ARRIVE_MS } from './foot-arrive'
import type { ArriveProps } from './foot-arrive'
import { FOOT_ROWS } from './foot-client'
import { tellScreen } from './foot-grain'
import type { Screen } from './foot-grain'
import { bodyOf } from './foot-gait'
import { cheering } from './foot-wear'
import { groundSeen } from './foot-ground'
import type { FootProps } from './foot-client'
import type { GroundProps } from './foot-far'
import { cells } from './foot-ink'
import { inLight } from './foot-light'
import type { LaidFacts } from './foot-lay'
import type { LifeProps } from './foot-life'
import type { PlanProps } from './foot-plan'
import { screenOf } from './foot-probe'
import { stillScene } from './foot-still'
import type { Beat } from './foot-still'
import { sceneBand, turf } from './foot-turf'
import { footRoom } from './foot-room'
import type { FootRoom } from './foot-room'
import { noPlaces, onTheWay } from './foot-walk'
import type { Inks } from './shore-ink'
import { groundIn } from './sky-look'
import { sceneFacts } from './strip'
import type { SceneSpec } from './strip-scene'
import { isDone } from './strip-stones'

// With the skins mod's `/skin world on` (desktop only) the session's scene stands on the message box's top edge:
// under everything the conversation shows, the app's own task list included, with no frame around it. The engine
// floats it there from a cell beside the prompt that takes no room. All of it is drawn here, standing still, in the
// surface's own boxes (foot-still.tsx); over that the scene's Clients move it and open its cards, where they run; on
// Windows, and wherever they do not, the hook moves it itself (2026-12-24: on a laptop they often did not load).

type On = Parameters<Register>[0]
type Ui = Record<string, any>

// The width the scene's facts are laid out for; the cells are placed by the client, so only the order matters.
const SPEC_PX = 720

// When each helper set out for its place and which way it comes, by its turn. The first scene after a load takes the
// helpers already at work as standing: only one that starts later comes in.
const came = new Map<string, { at: number; turn: number }>()
let isSeated = false

// The scene as one crab's instance needs it: every crab's place and size, its own boxes, and, for the session crab's
// instance (the one that hears the pointer and draws the one card), every crab's card lines.
// The others' own doings are left out for an instance that does not hear, so a helper's step is told to that helper.
const bare = ({ sign: _, ...crab }: FootProps['lead'], isHeard: boolean): FootProps['lead'] => (isHeard ? { ...crab, rects: [] } : { ...crab, rects: [], lines: [], isMoving: false, isNew: false, isLeaving: false, landsIn: 0 })
export const sceneOf = (props: FootProps, only: string): FootProps => {
  const isHeard = only === props.lead.id
  const own = (crab: FootProps['lead']): FootProps['lead'] => (crab.id === only ? { ...crab, lines: isHeard ? crab.lines : [] } : bare(crab, isHeard))

  // The steps' number is kept for every instance: the crabs' places go by it.
  return { ...props, only, lead: own(props.lead), helpers: props.helpers.map(own), steps: isHeard ? props.steps : props.steps.map(step => ({ ...step, lines: [] })) }
}

/** What every place in the scene goes by (foot-lay.ts), and nothing that changes while a helper only thinks. */
export const laidOf = (props: FootProps): LaidFacts => ({
  stand: props.stand,
  ...(props.count === undefined ? {} : { count: props.count }),
  steps: props.steps.map(step => step.state),
  lead: { size: props.lead.size },
  helpers: props.helpers.map(helper => ({ size: helper.size })),
})

// Sets out the helpers not seen before, tells each crab how long until it stands, and names those still coming.
// With no Client to bring them in they simply stand there.
function comers(props: FootProps, cols: number, { now, isMoved }: { now: number; isMoved: boolean }): ArriveProps {
  for (const crab of props.helpers) if (!came.has(crab.id)) came.set(crab.id, { at: isMoved && (isSeated || crab.isNew) ? now : 0, turn: came.size })
  isSeated = true
  const crabs = props.helpers.flatMap((crab, i) => {
    const set = came.get(crab.id)
    const age = now - (set?.at ?? 0)
    crab.landsIn = isMoved ? Math.max(0, ARRIVE_MS - age) : 0

    return set === undefined || crab.landsIn === 0 ? [] : [{ id: crab.id, size: crab.size, rects: bodyOf(crab.rects), seat: i, way: set.turn, age }]
  })

  return { cols, laid: laidOf(props), crabs }
}

// Where each crab stood in the last drawing, so that one whose place changes walks there (foot-walk.ts).
const places = noPlaces()

// The scene's facts last drawn whole in this session, for a draw that fails. Only data is kept, never the tree: the
// tree is built anew from them with the `$` of the draw at hand, so nothing of an older draw's is ever handed back.
let lastSpec: SceneSpec | null = null
// The shore's colours of that draw; none before the first.
let lastInks: Inks | null = null

/** A new session's scene is its own: nothing of the last one stands in for a draw that fails (presence.ts). */
export const forgetFoot = (): void => {
  lastSpec = null
  lastInks = null
  cue = null
  places.crabs.clear()
  Object.assign(facts, { at: 0, news: '', isAhead: false, isAtWork: false })
}

// The colours the backdrop shows behind the scene (foot-ground.ts), from what the skins mod tells of its look: what
// the sky is mixed over, and whether the window is light. Both stand still for hours; reading them has the scene
// drawn again when either changes. Skins not loaded or not read: Tidemark's in a dark window.
async function inksOf($: EngineInterface, spec: SceneSpec): Promise<Inks> {
  try {
    const ground = groundIn((await $.state.get({ plugin: 'skins', key: 'ground' })).value)
    const isLight = (await $.state.get({ plugin: 'skins', key: 'isLight' })).value === true

    return groundSeen(spec.sky, isLight ? 'light' : 'dark', ground)
  } catch {
    return groundSeen(spec.sky, 'dark', null)
  }
}

// The system the engine runs on: the box's width, the cell and the screen go by it.
let platform: string | undefined

async function platformOf($: EngineInterface): Promise<string | undefined> {
  try {
    return (await $.session.info()).platform
  } catch {
    return undefined // asked again at the next draw; until then the estimate that fits every system
  }
}

// The scene's room over the message box. A window on its way to or from being minimised reports no width at all: the
// last real room stands, so the scene does not shrink to its least and back.
let lastRoom: FootRoom | null = null
const roomOf = (pane: { floatColumns?: number; floatRows?: number }): FootRoom => {
  if (lastRoom === null || (pane.floatColumns ?? 0) > 0) lastRoom = footRoom(pane, platform)

  return lastRoom
}

// --- The Clients: what opens the scene's cards and, on a Mac, moves it; never what it stands on. ---

const PROBE = 'savvy-foot-probe'
const CLIENTS = 'savvy-foot'
// The screen the scout told of last: the scene stays laid out for it whatever becomes of the Clients.
let screen: Screen | null = null
// Kept on this machine, so the next session's first drawing, and one whose Clients never come (on Windows they often do
// not), is laid out for the real screen. Without it Windows is taken for 100 %: at 125 to 175 % the crabs stand too big
// and their signs cover their heads (tools/window --untold).
const SCREEN_KEY = 'foot-screen'
let isKeptAsked = false
async function recallScreen($: EngineInterface): Promise<void> {
  if (isKeptAsked || screen !== null) return
  isKeptAsked = true
  const kept = screenOf({ screen: await $.store.get(SCREEN_KEY).catch(() => undefined) })
  screen ??= kept ?? null
}
const keepScreen = ($: EngineInterface, seen: Screen): Promise<void> =>
  $.store.set(SCREEN_KEY, seen).catch(cause => $.ui.log(`savvy-progress: the screen was not kept: ${String(cause)}`, { to: 'debug' }))
// Whether the Clients are in the drawing: from the scout's word that it runs until one of them falls.
const clients = { isLive: false, since: 0, falls: 0, quietUntil: 0 }
// After a fall nothing of the scene's is loaded for so long, longer after each in a row. One that loaded and only
// answered late (a busy machine: the surface waits two seconds) is sent for again almost at once; a page that did not
// come at all has had ten seconds already. Clients that ran this long before they fell start the count anew.
const SECOND = 1000
const WAITS = { load: [15, 30, 60, 120], late: [2, 5, 15, 60] }
const STEADY_MS = 60 * SECOND
const waitOf = (phase: unknown): number => {
  const waits = phase === 'load' ? WAITS.load : WAITS.late

  return (waits[Math.min(clients.falls, waits.length - 1)] ?? 60) * SECOND
}

// On Windows only the cards are a Client's, a single one that draws nothing until the pointer is on something: every
// Client is one more that may answer late and take the others with it (2026-12-24), so there the hook moves the scene.
const isMovedByClients = (): boolean => clients.isLive && platform !== 'windows'

// The scene's own counter: a drawing reads it, so each step of it draws the scene again and nothing else of the mod's.
const beatAtom = atom({ plugin: 'savvy-progress', key: 'footBeat' } as const, 0)
async function redraw($: EngineInterface): Promise<void> {
  try {
    await update($, beatAtom, n => n + 1)
  } catch (cause) {
    $.ui.log(`savvy-progress: the scene was not drawn again: ${String(cause)}`, { to: 'debug' })
  }
}

// Where no Client moves the scene the hook draws it a beat on: at work about as often as a crab steps, at rest seldom,
// and the seldomer the longer nothing has happened: each beat is the whole scene built and sent again, and nobody
// watches a chat left alone. The last pace only keeps the sky at the hour.
// After so long at rest the beats are so far apart that each asks for the session's facts.
const RESTED_MS = 600 * SECOND
// `ticks`: how far what lives on the land moves on in a beat, in its own clock's ticks (foot-life.tsx).
// `untilMs`: how long after the last thing that happened a pace at rest holds.
type Pace = { ms: number; ticks: number; untilMs?: number }
const WORK: Pace = { ms: 600, ticks: 4 }
// A crab on its way is drawn more often, for the second or two it takes.
const WALK: Pace = { ms: 200, ticks: 1 }
const LAST_REST: Pace = { ms: 300 * SECOND, ticks: 3 }
const RESTS: readonly Pace[] = [{ ms: 2400, ticks: 3, untilMs: 120 * SECOND }, { ms: 12 * SECOND, ticks: 3, untilMs: RESTED_MS }, LAST_REST]
// `due`: when the beat asked for comes. `beaten`: when the beat to be drawn next was due; none when something else asks
// for the drawing. `stirred`: when something last happened, other than a beat.
type Motion = { beat: number; t: number; due: { at: number } | null; beaten: number | null; isAtRest: boolean; stirred: number }
const motion: Motion = { beat: 0, t: 0, due: null, beaten: null, isAtRest: false, stirred: 0 }
// A beat drawn later than this was waited for by a sleeping computer or a hidden chat: someone is back.
const LATE_MS = 5 * SECOND
// Of the beats one in so many asks for the session's facts anew; the others move the facts last read.
const FACTS_EVERY = 4

// At work the facts are read by the clock, outside the drawing: a drawing is asked for again by every write of what it
// read, and with many helpers at work those come several times a second, each the whole scene built and sent again
// (measured with tools/load --crowd). Only what counts as news is still drawn the moment it happens (band-io.ts newsOf).
// `isAhead`: read for the drawing about to come; `isAtWork`: as the last drawing stood; `isAsked`: a reading is due.
const FACTS_MS = 2 * SECOND
const facts = { at: 0, news: '', isAhead: false, isAtWork: false, isAsked: false }

// Reads the facts for the next drawing. Tells whether they moved; a failed reading leaves the drawing to read them.
async function readAhead($: EngineInterface): Promise<boolean> {
  try {
    const spec = await sceneFacts(stripIo($), SPEC_PX)
    const isMoved = JSON.stringify(spec) !== JSON.stringify(lastSpec)
    lastSpec = spec
    facts.at = await $.clock.now()
    facts.isAhead = true

    return isMoved
  } catch (cause) {
    $.ui.log(`savvy-progress: the scene's facts were not read ahead: ${String(cause)}`, { to: 'debug' })
    facts.at = 0

    return true
  }
}

// Where Clients move the scene no beat draws it: the facts alone are looked at, and drawn when they moved.
function factsOn($: EngineInterface): void {
  if (facts.isAsked || !isMovedByClients()) return
  facts.isAsked = true
  $.clock.after(FACTS_MS, () => {
    facts.isAsked = false
    void readAhead($).then(isMoved => (isMoved ? redraw($) : factsOn($)))
  })
}

/** What goes on in a drawing: a crab at work, one on its way to another place. */
type Stir = { isAtWork: boolean; isWalking: boolean }

// The next beat is asked for by the drawing before it: a scene no surface shows is not drawn, and so asks for none.
function beatOn($: EngineInterface, { isAtWork, isWalking, now }: Stir & { now: number }): void {
  if (isMovedByClients()) return
  motion.isAtRest = !isAtWork && !isWalking
  if (isAtWork) motion.stirred = now
  const pace = isWalking ? WALK : isAtWork ? WORK : (RESTS.find(one => now - motion.stirred < (one.untilMs ?? Infinity)) ?? LAST_REST)
  // One beat at a time: a later one gives way to a sooner, so work after a long rest does not wait for the rest's beat.
  // One long overdue is not waited for either.
  if (motion.due !== null && motion.due.at <= now + pace.ms && now - motion.due.at < LATE_MS) return
  const due = { at: now + pace.ms }
  motion.due = due
  $.clock.after(pace.ms, () => {
    if (motion.due !== due) return
    motion.due = null
    motion.beaten = due.at
    motion.beat += 1
    motion.t += pace.ticks
    if (facts.isAtWork && motion.beat % FACTS_EVERY === 0) void readAhead($).then(() => redraw($))
    else void redraw($)
  })
}

// The moment that plays (foot-cue.ts): one of this session's plan alone.
let cue: ReturnType<typeof cueNow> = null
function cueOf($: EngineInterface, spec: SceneSpec, now: number): Pick<LifeProps, 'cue'> {
  const last = cue
  // Drawn with less motion asked for it simply does not move: the Client keeps its clock still (foot-life.tsx).
  cue = cueNow(last, { ticked: spec.ticked ?? [], isAllDone: spec.steps.length > 0 && spec.steps.every(isDone), now })
  if (cue === null) return {}
  const { at, ...told } = cue
  // Over, it is taken out of the drawing, so a Client loaded later does not play it again.
  if (cue !== last) $.clock.after(CUE_MS[cue.kind], () => void redraw($))

  return { cue: { ...told, age: now - at } }
}

// Where Clients walk the crabs the hook draws them standing again a moment after the last is there.
const WALK_SPARE = 200
let arrival: object | null = null
function whenArrived($: EngineInterface, ms: number): void {
  const asked = {}
  arrival = asked
  $.clock.after(ms + WALK_SPARE, () => {
    if (arrival === asked) void redraw($)
  })
}

type Room = Pick<LifeProps, 'cue'> & FootRoom & { now: number; inks: Inks; onBeat: (stir: Stir) => void; onWalk?: (ms: number) => void }

// What the cards say as last told their Client. Told again at most this often: each telling is a drawing the Client has
// to answer in time, and the words change with every step of every agent.
const CARDS_MS = 2 * SECOND
let told: { at: number; shape: string; props: FootProps } | null = null
function cardsOf(props: FootProps, now: number): FootProps {
  const shape = JSON.stringify([props.cols, laidOf(props), props.lead.id, props.helpers.map(helper => helper.id)])
  if (told !== null && told.shape === shape && now - told.at < CARDS_MS) return told.props
  const still = ({ sign: _, walk: _walk, ...crab }: FootProps['lead']): FootProps['lead'] => ({ ...crab, rects: [], isMoving: false, isNew: false, isLeaving: false, landsIn: 0 })
  told = { at: now, shape, props: { ...props, only: props.lead.id, isLively: false, lead: still(props.lead), helpers: props.helpers.map(still) } }

  return told.props
}

// The scene on the box's edge from its facts, in the room it has: the same tree for a whole draw and its fallback.
function footTree(ui: Ui, spec: SceneSpec, room: Room) {
  const { Box, Client } = ui
  const { cols, from } = sceneBand(room.cols)
  const { inks } = room
  const crew = footOf(spec, cols)
  const lit = inLight(room.cue?.kind === 'done' ? cheering(crew) : crew, spec.sky.phase, inks)
  const isMoved = isMovedByClients()
  const coming = comers(lit, cols, { now: room.now, isMoved })
  const laid = laidOf(lit)
  const props = onTheWay(lit, laid, places, room.now)
  const walks = [props.lead, ...props.helpers].flatMap(crab => (crab.walk === undefined ? [] : [crab.walk.ms - crab.walk.age]))
  if (isMoved && walks.length > 0) room.onWalk?.(Math.max(...walks))
  const ground: GroundProps = { cols, laid, air: props.air, inks }
  const life: LifeProps = { ...ground, isLively: props.isLively, ...(room.cue === undefined ? {} : { cue: room.cue }) }
  const plan: PlanProps = { cols, laid, isAllDone: laid.steps.length > 0 && laid.steps.every(state => state === 'done') }
  const layer = { position: 'absolute', left: from, bottom: 0, width: cols }
  // Each names its module in so many words: the engine reads them off this file.
  const live = isMoved
    ? {
        life: (
          <Box key="life-live" {...layer}>
            <Client key="savvy-foot-life" module="./foot-life.tsx" props={life} width={cols} />
          </Box>
        ),
        helpers: props.helpers.map(crab => (
          <Box key={`${crab.id}-live`} {...layer}>
            <Client key={`savvy-foot-${crab.id}`} module="./foot-client.tsx" props={sceneOf(props, crab.id)} width={cols} />
          </Box>
        )),
        arrive:
          coming.crabs.length === 0 ? null : (
            <Box key="arrive-live" {...layer}>
              <Client key="savvy-foot-arrive" module="./foot-arrive.tsx" props={coming} width={cols} />
            </Box>
          ),
      }
    : null
  // The one that hears the pointer over every crab and badge (unseen pads) and draws the one card.
  const cards = clients.isLive ? (
    <Box key="cards" {...layer}>
      <Client key="savvy-foot" module="./foot-client.tsx" props={{ ...(isMoved ? sceneOf(props, props.lead.id) : cardsOf(props, room.now)), maxRows: room.rows }} width={cols} />
    </Box>
  ) : null
  room.onBeat({ isAtWork: room.cue !== undefined || props.isLively || props.helpers.some(crab => crab.isMoving), isWalking: walks.length > 0 })
  const beat: Beat = { beat: motion.beat, t: motion.t }
  // What the Clients take is told in thousands: their words change all the time, the growth on the land should not.
  const spent = cards === null ? 0 : Math.ceil(JSON.stringify([live, cards]).length / 4000) * 4000
  const rest = stillScene(ui, { props, ground, plan, life, inks, isMoved, spent, beat })
  const lies = (key: string, boxes: unknown[]) => <Box key={key} {...layer} height={FOOT_ROWS.rest}>{boxes}</Box>

  // Painted in this order: the turf; the land and what stands on it; what moves there; each helper; the plan's road and
  // badges, over the helpers' feet; the session crab; the cards; and over it all the helpers on their way in, only while
  // there are any. Under each Client stands the still drawing of the same thing, so a Client that is slow to come, or never does, leaves no hole.
  return (
    <Box width={0} height={1}>
      <Box key="scene" position="absolute" anchor="above" right={cells(room.right)} width={room.cols} height={FOOT_ROWS.rest}>
        {turf(ui, room.cols, inks.sand2)}
        {lies('land', rest.back)}
        {live?.life ?? null}
        {props.helpers.flatMap((crab, i) => [lies(crab.id, rest.helpers[i] ?? []), live?.helpers[i] ?? null])}
        {lies('plan', rest.plan)}
        {lies('lead', rest.lead)}
        {cards}
        {live?.arrive ?? null}
        {room.now < clients.quietUntil ? null : (
          <Box key="probe" position="absolute" left={0} bottom={0} width={1} height={1} overflow="hidden">
            <Client key={PROBE} module="./foot-probe.tsx" props={{}} width={1} height={1} />
          </Box>
        )}
      </Box>
    </Box>
  )
}

// The scene's presses that reach here: an outside worker's card asks for the Agents panel or Dimi's log (foot-outside.ts).
const askedOf = (data: unknown): unknown => (typeof data === 'object' && data !== null ? (data as { action?: unknown }).action : undefined)

function onClients(on: On): void {
  on('ui.message', async ($, e, next) => {
    const seen = e.element === PROBE ? screenOf(e.data) : undefined
    if (seen !== undefined) {
      const isMoved = screen?.cell !== seen.cell || screen.scale !== seen.scale
      const isNew = !clients.isLive || isMoved
      screen = seen
      if (isMoved) await keepScreen($, seen)
      if (!clients.isLive) clients.since = await $.clock.now()
      clients.isLive = true
      if (isNew) await redraw($)

      return {}
    }
    const asked = e.element === CLIENTS ? askedOf(e.data) : undefined
    if (asked === OPEN_AGENTS) await showPane($)
    else if (asked === OPEN_LOG) await showDimiLog($)
    else return next(e)

    return {}
  }).catch(($, e, next) => next(e))
  // One Client of the scene fell: all are left out of the drawing the engine asks for next, and sent for again later.
  on('ui.fault', async ($, e, next) => {
    if (!String(e.element).startsWith(CLIENTS)) return next(e)
    const now = await $.clock.now()
    // The others of the same fall are told one after another.
    if (now < clients.quietUntil) return next(e)
    if (clients.isLive && now - clients.since > STEADY_MS) clients.falls = 0
    const wait = waitOf(e.phase)
    clients.falls += 1
    clients.isLive = false
    clients.quietUntil = now + wait
    $.ui.log(`savvy-progress: the scene's cards are sent for again in ${wait / SECOND} s: ${String(e.element)} (${String(e.phase)}): ${String(e.reason)}`, { to: 'debug' })
    $.clock.after(wait, () => void redraw($))

    return next(e)
  })
}

export function onFoot(on: On): void {
  onClients(on)
  // `as never`: the types this is checked against (Claude Code 2.1.296) name no BesidePrompt.
  on('ui.render', { component: 'BesidePrompt' } as never, async ($, e, next) => {
    const ui = $.ui.resolve(e) as Ui
    if (e.surface !== 'desktop' || !('Client' in ui)) return next(e)
    if (!(await isWorldAsked($))) {
      forgetFoot()
      return next(e)
    }
    await read($, beatAtom)
    const now = await $.clock.now()
    const isBeat = motion.beaten !== null && now - motion.beaten < LATE_MS
    if (!isBeat) motion.stirred = now
    const isMoveOnly = isBeat && !isMovedByClients() && motion.beat % FACTS_EVERY !== 0 && now - motion.stirred < RESTED_MS
    motion.beaten = null
    if (isMoveOnly && motion.isAtRest) await listenForWork($)
    const news = await newsOf($)
    // Drawn by facts already read: a beat that only moves them, a reading done just before, or a working scene asked for
    // again so soon that the next reading by the clock will tell.
    const isAhead = facts.isAhead
    const isHeld = facts.isAtWork && news === facts.news && (isAhead || now - facts.at < FACTS_MS)
    facts.isAhead = false
    facts.news = news
    const isKept = (isMoveOnly || isHeld) && lastSpec !== null
    const spec = isKept && lastSpec !== null ? lastSpec : await sceneFacts(stripIo($), SPEC_PX)
    if (!isKept) facts.at = now
    const inks = isMoveOnly && lastInks !== null ? lastInks : await inksOf($, spec)
    platform ??= await platformOf($)
    await recallScreen($)
    tellScreen(platform, screen)
    const onBeat = (stir: Stir) => {
      facts.isAtWork = stir.isAtWork
      beatOn($, { ...stir, now })
      if (stir.isAtWork) factsOn($)
    }
    const tree = footTree(ui, spec, { ...roomOf(e.props), ...cueOf($, isKept && !isAhead ? { ...spec, ticked: [] } : spec, now), now, inks, onBeat, onWalk: ms => whenArrived($, ms) })
    // Come to rest by facts read ahead: the first thing to happen is to be drawn at once again.
    if (isKept && !facts.isAtWork) await listenForWork($)
    lastSpec = spec
    lastInks = inks

    return tree
  }).catch(async ($, e, next) => {
    // A draw that threw or ran out of time (a busy worker: many agents, many state writes) left the box's edge bare,
    // the scene gone with it: the facts last drawn whole stand in. Before any whole draw this session, as before.
    const kind: string = next.error.kind // an older engine still reports 're-entry'; its types no longer list it
    if (kind === 're-entry' || e.surface !== 'desktop' || lastSpec === null) return next(e)
    try {
      const ui = $.ui.resolve(e) as Ui
      if (!('Client' in ui)) return next(e)

      const now = await $.clock.now()

      return footTree(ui, lastSpec, { ...roomOf(e.props), now, inks: lastInks ?? groundSeen(lastSpec.sky, 'dark', null), onBeat: stir => beatOn($, { ...stir, now }) })
    } catch (cause) {
      $.ui.log(`savvy-progress: the scene's last facts could not be drawn either: ${String(cause)}`, { to: 'debug' })
      return next(e)
    }
  })
}
