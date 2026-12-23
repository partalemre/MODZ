import type { EngineInterface, Register } from 'claude-code'

import { isWorldAsked, stripIo } from './band-io'
import { showDimiLog, showPane } from './band-pane'
import { footOf } from './foot'
import { OPEN_AGENTS, OPEN_LOG } from './foot-outside'
import { ARRIVE_MS } from './foot-arrive'
import type { ArriveProps } from './foot-arrive'
import { FOOT_ROWS } from './foot-client'
import { groundCover, groundSeen } from './foot-ground'
import type { FootProps } from './foot-client'
import type { GroundProps } from './foot-far'
import type { LaidFacts } from './foot-lay'
import type { LifeProps } from './foot-life'
import type { PlanProps } from './foot-plan'
import { COLS_MIN, sceneBand, turf } from './foot-turf'
import { groundIn } from './sky-look'
import { sceneFacts } from './strip'
import type { SceneSpec } from './strip-scene'

// With the skins mod's `/skin world on` (desktop only) the session's scene stands on the message box's top edge:
// under everything the conversation shows, the app's own task list included, with no frame around it. The engine
// floats it there from a cell beside the prompt that takes no room: the land is drawn here, still, and over it
// hooks/foot-client.tsx draws and moves the crabs.

type On = Parameters<Register>[0]
type Ui = Record<string, any>

// The message box is at most this wide and never nearer the chat pane's edges than this, both sides together; the
// cell the scene floats from starts this far right of the box's edge (columns, measured in the app 2026-12-07).
const BOX = { max: 122, margin: 8, right: 1.3 }
// The width the scene's facts are laid out for; the cells are placed by the client, so only the order matters.
const SPEC_PX = 720

// When each helper set out for its place and which way it comes, by its turn. The first scene after a load takes the
// helpers already at work as standing: only one that starts later comes in.
const came = new Map<string, { at: number; turn: number }>()
let isSeated = false

// The scene as one crab's instance needs it: every crab's place and size, its own boxes, and, for the session crab's
// instance (the one that hears the pointer and draws the one card), every crab's card lines.
// The others' own doings are left out for an instance that does not hear, so a helper's step is told to that helper.
const bare = (crab: FootProps['lead'], isHeard: boolean): FootProps['lead'] => (isHeard ? { ...crab, rects: [] } : { ...crab, rects: [], lines: [], isMoving: false, isNew: false, isLeaving: false, landsIn: 0 })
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
function comers(props: FootProps, cols: number, now: number): ArriveProps {
  for (const crab of props.helpers) if (!came.has(crab.id)) came.set(crab.id, { at: isSeated || crab.isNew ? now : 0, turn: came.size })
  isSeated = true
  const crabs = props.helpers.flatMap((crab, i) => {
    const set = came.get(crab.id)
    const age = now - (set?.at ?? 0)
    crab.landsIn = Math.max(0, ARRIVE_MS - age)

    return set === undefined || crab.landsIn === 0 ? [] : [{ id: crab.id, size: crab.size, rects: crab.rects, seat: i, way: set.turn, age }]
  })

  return { cols, laid: laidOf(props), crabs }
}

// The scene's facts last drawn whole in this session, for a draw that fails. Only data is kept, never the tree: the
// tree is built anew from them with the `$` of the draw at hand, so nothing of an older draw's is ever handed back.
let lastSpec: SceneSpec | null = null
// The ground's colour of that draw; none before the first.
let lastGround: string | null = null

/** A new session's scene is its own: nothing of the last one stands in for a draw that fails (presence.ts). */
export const forgetFoot = (): void => {
  lastSpec = null
  lastGround = null
}

// The colour the backdrop shows behind the scene (foot-ground.tsx), from what the skins mod tells of its look: what
// the sky is mixed over, and whether the window is light. Both stand still for hours; reading them has the scene
// drawn again when either changes. Skins not loaded or not read: Tidemark's ground in a dark window.
async function groundOf($: EngineInterface, spec: SceneSpec): Promise<string> {
  try {
    const ground = groundIn((await $.state.get({ plugin: 'skins', key: 'ground' })).value)
    const isLight = (await $.state.get({ plugin: 'skins', key: 'isLight' })).value === true

    return groundSeen(spec.sky, isLight ? 'light' : 'dark', ground)
  } catch {
    return groundSeen(spec.sky, 'dark', null)
  }
}

// The message box's width in columns. A window on its way to or from being minimised reports no width at all: the last
// real one stands, so the scene does not shrink to its least and back.
let lastCols = COLS_MIN
const colsOf = (room: { floatColumns?: number }): number => {
  if ((room.floatColumns ?? 0) > 0) lastCols = Math.max(COLS_MIN, Math.min(BOX.max, Math.floor((room.floatColumns ?? 0) - BOX.margin)))

  return lastCols
}

// The scene on the box's edge from its facts, for a box `cols` wide: the same tree for a whole draw and its fallback.
function footTree(ui: Ui, spec: SceneSpec, room: { cols: number; now: number; ground: string | null }) {
  const { Box, Client } = ui
  const { cols, from } = sceneBand(room.cols)
  const props = footOf(spec, cols)
  const coming = comers(props, cols, room.now)
  const laid = laidOf(props)
  const ground: GroundProps = { cols, laid, air: props.air }
  const life: LifeProps = { ...ground, isLively: props.isLively }
  const plan: PlanProps = { cols, laid, isAllDone: laid.steps.length > 0 && laid.steps.every(state => state === 'done') }
  const layer = { position: 'absolute', left: from, bottom: 0, width: cols }

  // Painted in this order: the scene's own ground, so the conversation's words pass beneath it and not through it; the
  // turf; the far ground and the near one (Clients that only draw, still, each by the pixels of the screen it is on);
  // what moves; each helper; the plan's road and badges, over the helpers' feet; the session crab, last: it alone hears
  // the pointer over every crab and badge (unseen pads) and draws the one card; and over it the helpers on their way
  // in, only while there are any.
  return (
    <Box width={0} height={1}>
      <Box position="absolute" anchor="above" right={BOX.right} width={room.cols} height={FOOT_ROWS.rest}>
        {room.ground === null ? null : groundCover(ui, room.ground, { cols: room.cols, rows: FOOT_ROWS.rest })}
        {turf(ui, room.cols)}
        <Box key="far" {...layer}>
          <Client key="savvy-foot-far" module="./foot-far.tsx" props={ground} width={cols} />
        </Box>
        <Box key="near" {...layer}>
          <Client key="savvy-foot-near" module="./foot-near.tsx" props={ground} width={cols} />
        </Box>
        <Box key="life" {...layer}>
          <Client key="savvy-foot-life" module="./foot-life.tsx" props={life} width={cols} />
        </Box>
        {props.helpers.map(crab => (
          <Box key={crab.id} {...layer}>
            <Client key={`savvy-foot-${crab.id}`} module="./foot-client.tsx" props={sceneOf(props, crab.id)} width={cols} />
          </Box>
        ))}
        <Box key="plan" {...layer}>
          <Client key="savvy-foot-plan" module="./foot-plan.tsx" props={plan} width={cols} />
        </Box>
        <Box key="lead" {...layer}>
          <Client key="savvy-foot" module="./foot-client.tsx" props={sceneOf(props, props.lead.id)} width={cols} />
        </Box>
        {coming.crabs.length === 0 ? null : (
          <Box key="arrive" {...layer}>
            <Client key="savvy-foot-arrive" module="./foot-arrive.tsx" props={coming} width={cols} />
          </Box>
        )}
      </Box>
    </Box>
  )
}

// The scene's presses that reach here: an outside worker's card asks for the Agents panel or Dimi's log (foot-outside.ts).
const askedOf = (data: unknown): unknown => (typeof data === 'object' && data !== null ? (data as { action?: unknown }).action : undefined)

export function onFoot(on: On): void {
  on('ui.message', async ($, e, next) => {
    const asked = e.element === 'savvy-foot' ? askedOf(e.data) : undefined
    if (asked === OPEN_AGENTS) await showPane($)
    else if (asked === OPEN_LOG) await showDimiLog($)
    else return next(e)

    return {}
  }).catch(($, e, next) => next(e))
  // `as never`: the types this is checked against (Claude Code 2.1.296) name no BesidePrompt.
  on('ui.render', { component: 'BesidePrompt' } as never, async ($, e, next) => {
    const ui = $.ui.resolve(e) as Ui
    if (e.surface !== 'desktop' || !('Client' in ui)) return next(e)
    if (!(await isWorldAsked($))) {
      forgetFoot()
      return next(e)
    }
    const spec = await sceneFacts(stripIo($), SPEC_PX)
    const ground = await groundOf($, spec)
    const tree = footTree(ui, spec, { cols: colsOf(e.props), now: await $.clock.now(), ground })
    lastSpec = spec
    lastGround = ground

    return tree
  }).catch(async ($, e, next) => {
    // A draw that threw or ran out of time (a busy worker: many agents, many state writes) left the box's edge bare,
    // the scene gone with it: the facts last drawn whole stand in. Before any whole draw this session, as before.
    const kind: string = next.error.kind // an older engine still reports 're-entry'; its types no longer list it
    if (kind === 're-entry' || e.surface !== 'desktop' || lastSpec === null) return next(e)
    try {
      const ui = $.ui.resolve(e) as Ui
      if (!('Client' in ui)) return next(e)

      return footTree(ui, lastSpec, { cols: colsOf(e.props), now: await $.clock.now(), ground: lastGround })
    } catch (cause) {
      $.ui.log(`savvy-progress: the scene's last facts could not be drawn either: ${String(cause)}`, { to: 'debug' })
      return next(e)
    }
  })
}
