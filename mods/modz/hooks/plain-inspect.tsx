// The modz panel's inspector (2026-12-07): resting the pointer on a chat row shows that row's detail card floating at
// the foot of the panel's front page, with nothing in the chat moving. A row and its card share a hover group
// (`scope`, plain-recent.ts); the card waits hidden here, placed out of the flow, so showing it moves no row of the
// panel either. In a chat row such a card is clipped to its own row and never seen; in the side panel the desktop
// floats it (renderer read, 2026-12-06). With the panel closed or on another page nothing shows: the row's own
// "ayrıntı ▸" link opens the same card under the row.
import type { RenderElement } from 'claude-code'

import { lang } from './kit/lang'
import { peekCard } from './plain-card'
import { kindPic } from './plain-flow'
import { scopeOf } from './plain-recent'
import type { Recent } from './plain-recent'

type Ui = Record<string, any>

// The card is never narrower than this many cells, nor wider than the panel less its padding.
const WIDTH = { least: 30, edge: 2 }

// One hidden card on the window's ground (it floats over the panel's rows), its head the kind of work's picture that
// draws itself in once with its result mark (kit motion `m-draw`, still where less motion is asked for).
function floating(ui: Ui, one: Recent, width: number): RenderElement {
  const { Box, Svg } = ui
  const pic = kindPic(one.peek.kind, one.peek.end, 'finished')

  return (
    <Box position="absolute" bottom={0} left={0} width={width} display="none" hover={{ scope: scopeOf(one.id), display: 'flex' }} flexDirection="column" backgroundColor="inverseText">
      <Svg source={pic.source} alt={pic.alt} width={pic.width} height={pic.height} isInteractive />
      {peekCard(ui, one.peek, { id: `inspect-${one.id}`, lang: lang() })}
    </Box>
  )
}

/** The inspector at the front page's foot: an anchor of no height holding the newest rows' cards, hidden. */
export function inspector(ui: Ui, at: { recent: readonly Recent[]; columns: number }): RenderElement | null {
  const { Box } = ui
  if (at.recent.length === 0) return null
  const width = Math.max(WIDTH.least, at.columns - WIDTH.edge)

  return (
    <Box key="peek-inspector" height={0} flexDirection="column">
      {at.recent.map(one => floating(ui, one, width))}
    </Box>
  )
}
