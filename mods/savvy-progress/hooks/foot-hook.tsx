import type { Register } from 'claude-code'

import { isWorldAsked, stripIo } from './band-io'
import { showPane } from './band-pane'
import { footOf } from './foot'
import { OPEN_AGENTS } from './foot-outside'
import { ARRIVE_MS } from './foot-arrive'
import type { ArriveProps } from './foot-arrive'
import { FOOT_ROWS, crabPlaces } from './foot-client'
import { land, lifeFacts } from './foot-land'
import type { FootProps } from './foot-client'
import type { GroveProps } from './foot-grove'
import type { LifeProps } from './foot-life'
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
// The scene is never laid out narrower than this; a narrower pane cuts it.
const COLS_MIN = 30
// The width the scene's facts are laid out for; the cells are placed by the client, so only the order matters.
const SPEC_PX = 720

// When each helper set out for its place and which way it comes, by its turn. The first scene after a load takes the
// helpers already at work as standing: only one that starts later comes in.
const came = new Map<string, { at: number; turn: number }>()
let isSeated = false

// The scene as one crab's instance needs it: every crab's place and size, its own boxes, and, for the session crab's
// instance (the one that hears the pointer and draws the one card), every crab's card lines.
const bare = (crab: FootProps['lead'], isHeard: boolean): FootProps['lead'] => ({ ...crab, rects: [], lines: isHeard ? crab.lines : [] })
export const sceneOf = (props: FootProps, only: string): FootProps => {
  const isHeard = only === props.lead.id
  const own = (crab: FootProps['lead']): FootProps['lead'] => (crab.id === only ? { ...crab, lines: isHeard ? crab.lines : [] } : bare(crab, isHeard))

  return { ...props, only, lead: own(props.lead), helpers: props.helpers.map(own), steps: isHeard ? props.steps : [] }
}

// Sets out the helpers not seen before, tells each crab how long until it stands, and names those still coming.
function comers(props: FootProps, cols: number, now: number): ArriveProps {
  for (const crab of props.helpers) if (!came.has(crab.id)) came.set(crab.id, { at: isSeated || crab.isNew ? now : 0, turn: came.size })
  isSeated = true
  const places = crabPlaces(props, cols)
  const crabs = props.helpers.flatMap((crab, i) => {
    const set = came.get(crab.id)
    const place = places[i + 1]
    const age = now - (set?.at ?? 0)
    crab.landsIn = Math.max(0, ARRIVE_MS - age)

    return set === undefined || place === undefined || crab.landsIn === 0 ? [] : [{ id: crab.id, size: crab.size, rects: crab.rects, ...place, way: set.turn, age }]
  })

  return { cols, crabs }
}

// The scene's facts last drawn whole in this session, for a draw that fails. Only data is kept, never the tree: the
// tree is built anew from them with the `$` of the draw at hand, so nothing of an older draw's is ever handed back.
let lastSpec: SceneSpec | null = null

/** A new session's scene is its own: nothing of the last one stands in for a draw that fails (presence.ts). */
export const forgetFoot = (): void => {
  lastSpec = null
}

const colsOf = (room: { floatColumns?: number }): number => Math.max(COLS_MIN, Math.min(BOX.max, Math.floor((room.floatColumns ?? 0) - BOX.margin)))

// The scene on the box's edge from its facts, `cols` wide: the same tree for a whole draw and for its fallback.
function footTree(ui: Ui, spec: SceneSpec, cols: number, now: number) {
  const { Box, Client } = ui
  const props = footOf(spec, cols)
  const coming = comers(props, cols, now)
  const life: LifeProps = { cols, rise: props.rise, isNight: props.isNight, isLively: props.isLively, ...lifeFacts(props, cols) }
  const groves: GroveProps[] = (['m', 'n'] as const).map(depth => ({ cols, clear: life.clear ?? [], depth }))

  return (
    <Box width={0} height={1}>
      <Box position="absolute" anchor="above" right={BOX.right} width={cols} height={FOOT_ROWS.rest}>
        {/* Painted in this order: the far hills (a Client that only draws, still), the trees and bushes behind the path (another, still, once for the middle row and once for the near one), the grass, flowers and flag (another that only draws), the land and the plan's marks on it, the crew's Client once for each crab, the helpers' first and the session crab's last, over them: it alone hears the pointer over every crab and mark (unseen pads) and draws the one card; each tree stays small, and over it the helpers on their way in, which draws nothing once they stand. All that grows is under every crab and mark. */}
        <Box position="absolute" left={0} bottom={0} width={cols}>
          <Client key="savvy-foot-far" module="./foot-far.tsx" props={{ cols }} width={cols} />
        </Box>
        {groves.map(grove => (
          <Box key={grove.depth} position="absolute" left={0} bottom={0} width={cols}>
            <Client key={`savvy-foot-grove-${grove.depth}`} module="./foot-grove.tsx" props={grove} width={cols} />
          </Box>
        ))}
        <Box position="absolute" left={0} bottom={0} width={cols}>
          <Client key="savvy-foot-life" module="./foot-life.tsx" props={life} width={cols} />
        </Box>
        <Box position="absolute" left={0} bottom={0} width={cols} height={FOOT_ROWS.rest}>
          {land(ui, props, cols)}
        </Box>
        {[...props.helpers, props.lead].map(crab => (
          <Box key={crab.id} position="absolute" left={0} bottom={0} width={cols}>
            <Client key={crab.id === props.lead.id ? 'savvy-foot' : `savvy-foot-${crab.id}`} module="./foot-client.tsx" props={sceneOf(props, crab.id)} width={cols} />
          </Box>
        ))}
        <Box position="absolute" left={0} bottom={0} width={cols}>
          <Client key="savvy-foot-arrive" module="./foot-arrive.tsx" props={coming} width={cols} />
        </Box>
      </Box>
    </Box>
  )
}

// The scene's one press that reaches here: an outside worker's card asks for the Agents panel (foot-outside.ts).
const isOpenAsked = (data: unknown): boolean => typeof data === 'object' && data !== null && (data as { action?: unknown }).action === OPEN_AGENTS

export function onFoot(on: On): void {
  on('ui.message', async ($, e, next) => {
    if (e.element !== 'savvy-foot' || !isOpenAsked(e.data)) return next(e)
    await showPane($)

    return {}
  }).catch(($, e, next) => next(e))
  // `as never`: the types this is checked against (Claude Code 2.1.296) name no BesidePrompt.
  on('ui.render', { component: 'BesidePrompt' } as never, async ($, e, next) => {
    const ui = $.ui.resolve(e) as Ui
    if (e.surface !== 'desktop' || !('Client' in ui)) return next(e)
    if (!(await isWorldAsked($))) {
      lastSpec = null
      return next(e)
    }
    const spec = await sceneFacts(stripIo($), SPEC_PX)
    const tree = footTree(ui, spec, colsOf(e.props), await $.clock.now())
    lastSpec = spec

    return tree
  }).catch(async ($, e, next) => {
    // A draw that threw or ran out of time (a busy worker: many agents, many state writes) left the box's edge bare,
    // the scene gone with it: the facts last drawn whole stand in. Before any whole draw this session, as before.
    const kind: string = next.error.kind // an older engine still reports 're-entry'; its types no longer list it
    if (kind === 're-entry' || e.surface !== 'desktop' || lastSpec === null) return next(e)
    try {
      const ui = $.ui.resolve(e) as Ui
      if (!('Client' in ui)) return next(e)

      return footTree(ui, lastSpec, colsOf(e.props), await $.clock.now())
    } catch (cause) {
      $.ui.log(`savvy-progress: the scene's last facts could not be drawn either: ${String(cause)}`, { to: 'debug' })
      return next(e)
    }
  })
}
