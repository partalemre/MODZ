import type { Register } from 'claude-code'

import { isWorldAsked, stripIo } from './band-io'
import { footOf } from './foot'
import { FOOT_ROWS, land, lifeFacts } from './foot-client'
import type { LifeProps } from './foot-life'
import { sceneFacts } from './strip'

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

export function onFoot(on: On): void {
  // `as never`: the types this is checked against (Claude Code 2.1.296) name no BesidePrompt.
  on('ui.render', { component: 'BesidePrompt' } as never, async ($, e, next) => {
    const ui = $.ui.resolve(e) as Ui
    if (e.surface !== 'desktop' || !('Client' in ui) || !(await isWorldAsked($))) return next(e)
    const room = e.props as { floatColumns?: number }
    const cols = Math.max(COLS_MIN, Math.min(BOX.max, Math.floor((room.floatColumns ?? 0) - BOX.margin)))
    const { Box, Client } = ui
    const props = footOf(await sceneFacts(stripIo($), SPEC_PX), cols)
    const life: LifeProps = { cols, rise: props.rise, isNight: props.isNight, isLively: props.isLively, ...lifeFacts(props, cols) }

    return (
      <Box width={0} height={1}>
        <Box position="absolute" anchor="above" right={BOX.right} width={cols} height={FOOT_ROWS.rest}>
          <Box position="absolute" left={0} bottom={0} width={cols} height={FOOT_ROWS.rest}>
            {land(ui, props, cols)}
          </Box>
          {/* Painted in this order: the land, what lives on it (a Client that only draws), then the crew's Client, last so the pointer on a crab or a step's mark is its own. */}
          <Box position="absolute" left={0} bottom={0} width={cols}>
            <Client key="savvy-foot-life" module="./foot-life.tsx" props={life} width={cols} />
          </Box>
          <Box position="absolute" left={0} bottom={0} width={cols}>
            <Client key="savvy-foot" module="./foot-client.tsx" props={props} width={cols} />
          </Box>
        </Box>
      </Box>
    )
  }).catch(($, e, next) => next(e))
}
