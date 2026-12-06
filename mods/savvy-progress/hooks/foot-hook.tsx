import type { Register } from 'claude-code'

import { isWorldAsked, stripIo } from './band-io'
import { footOf } from './foot'
import { FOOT_ROWS } from './foot-client'
import { sceneFacts } from './strip'

// With the skins mod's `/skin world on` (desktop only) the session's scene stands on the message box's top edge:
// under everything the conversation shows, the app's own task list included, with no frame around it. The engine
// floats it there from a cell beside the prompt that takes no room; hooks/foot-client.tsx draws and moves it.

type On = Parameters<Register>[0]
type Ui = Record<string, any>

// The message box is at most this wide and never nearer the chat pane's edges than this, both sides together; the
// cell the scene floats from starts this far right of the box's edge (columns, measured in the app 2026-12-07).
const BOX = { max: 122, margin: 8, right: 1.3 }
// Narrower than this the steps and the crabs would crowd: the scene is left out.
const COLS_MIN = 30
// The width the scene's facts are laid out for; the cells are placed by the client, so only the order matters.
const SPEC_PX = 720

export function onFoot(on: On): void {
  // `as never`: the types this is checked against (Claude Code 2.1.296) name no BesidePrompt.
  on('ui.render', { component: 'BesidePrompt' } as never, async ($, e, next) => {
    const ui = $.ui.resolve(e) as Ui
    if (e.surface !== 'desktop' || !('Client' in ui) || !(await isWorldAsked($))) return next(e)
    const room = e.props as { floatColumns?: number; floatRows?: number }
    const cols = Math.min(BOX.max, Math.floor((room.floatColumns ?? 0) - BOX.margin))
    if (cols < COLS_MIN || (room.floatRows ?? 0) < FOOT_ROWS) return next(e)
    const { Box, Client } = ui
    const props = footOf(await sceneFacts(stripIo($), SPEC_PX), cols)

    return (
      <Box width={0} height={1}>
        <Box position="absolute" anchor="above" right={BOX.right} width={cols} height={FOOT_ROWS}>
          <Client key="savvy-foot" module="./foot-client.tsx" props={props} width={cols} height={FOOT_ROWS} />
        </Box>
      </Box>
    )
  }).catch(($, e, next) => next(e))
}
