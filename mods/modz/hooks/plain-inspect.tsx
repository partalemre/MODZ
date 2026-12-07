// The modz panel's inspector (2026-12-07): resting the pointer on a chat row shows that row's detail card floating at
// the foot of the panel's front page, nothing in the chat moving. A row and its card share a hover group (`scope`,
// plain-recent.ts); the cards wait hidden in a small Client of their own (plain-inspect-client.tsx), which asks this
// mod for news every second and a half while it is on screen and is handed the cards as its props. So a new card
// redraws that Client alone, never the page: a page redraw resets hover there (the owner's flicker, PR #154). In a
// chat row such a card is clipped to its own row; in the side panel the desktop floats it (renderer read, 2026-12-06).
import type { Register, RenderElement } from 'claude-code'

import { lang } from './kit/lang'
import { peekCard } from './plain-card'
import type { Peek } from './plain-peek'
import { recentNow, scopeOf } from './plain-recent'

type On = Parameters<Register>[0]
type Ui = Record<string, any>
/** What the inspector's Client is handed: its cards drawn as plain trees, how wide and how tall to stand. */
export type InspectProps = { version: number; width: number; rows: number; cards: { scope: string; tree: unknown }[] }

export const INSPECT_KEY = 'peek-inspector'
// A floating card in a side panel is drawn at most 360 px wide (desktop renderer, read 2026-12-06): about this many cells.
const WIDTH = { most: 48, least: 30, edge: 2 }
// The rows the region keeps for the tallest card: its lines, a title and a gap a part, its head and its frame.
const ROWS = { most: 30, frame: 3, part: 2 }
// The table a card is drawn with off any site: plain trees, as a Client's props carry them.
const PLAIN_UI = { Box: 'Box', Text: 'Text' }

// A Client's props and its drawn tree are each at most 100000 characters (ClientProps.props, ClientElements): past it
// the Client unmounts. The oldest cards go first until the rest fit, with room for the frame around them.
const PROPS_MOST = 95_000

const fitting = <T,>(cards: T[]): T[] => (cards.length > 0 && JSON.stringify(cards).length > PROPS_MOST ? fitting(cards.slice(1)) : cards)

const rowsOf = (peek: Peek): number => ROWS.frame + (peek.file === undefined ? 0 : 1) + peek.parts.reduce((sum, part) => sum + part.lines.length + ROWS.part, 0)

/** The cards kept now as the inspector's props, laid out for a panel `columns` wide. */
export function inspectProps(columns: number): InspectProps {
  const { cards, version } = recentNow()
  const width = Math.max(WIDTH.least, Math.min(WIDTH.most, columns - WIDTH.edge))
  const rows = Math.min(ROWS.most, Math.max(0, ...cards.map(one => rowsOf(one.peek))))
  const drawn = cards.map(one => ({ scope: scopeOf(one.id), tree: peekCard(PLAIN_UI, one.peek, { id: `inspect-${one.id}`, lang: lang() }) }))

  return { version, width, rows, cards: fitting(drawn) }
}

/** The inspector at the front page's foot: its Client, with the cards kept when the page was drawn. */
export function inspector(ui: Ui, columns: number): RenderElement | null {
  const { Client } = ui
  if (Client === undefined) return null

  return <Client key={INSPECT_KEY} module="./plain-inspect-client.tsx" props={inspectProps(columns)} />
}

/** The Client's question: with the cards it holds out of date, it is handed the new ones; else nothing changes. */
export function wireInspect(on: On): void {
  on('ui.message', { element: 'peek-inspector' }, async ($, e, next) => {
    if (typeof e.data !== 'object' || e.data === null) return next(e)
    const asked = e.data as { version?: unknown; columns?: unknown }
    const columns = typeof asked.columns === 'number' && asked.columns > 0 ? asked.columns : WIDTH.most + WIDTH.edge

    return asked.version === recentNow().version ? {} : { props: inspectProps(columns) }
  })
}
