// MODZ kit — a file name the person can press and hover (file-peek.ts says what it shows, file-side.ts who opens it).
// The name is a Markdown link, a text line high: a file inside the session is left to the app, which opens it in
// Claude's own file pane; one outside it is the mod's press, opened by the editor rule (file-open.ts). The card's
// foot says which ("Claude'da açılır", "Cursor ile açılır"). The hover card is a bordered box floating under the
// name (`position: absolute`), hidden until the pointer rests on the name's keyed Box. Floating, so showing it moves
// nothing: a card in the flow pushed the page down under the pointer (the owner, 2026-12-07). It paints its own
// ground, or its words would sit on the rows beneath it (2026-12-06).
// The page paints its boxes in the order they are written, so a row written after a name was painted over that name's
// card and cut it through (the owner, 2026-12-07). The engine has no z-index; a page with cards draws every column on
// the way to them with `cardColumn`, which writes the lower rows first: whatever lies under a card was painted before
// it, and the card, opening downward, is whole for the first row as for the last. A page keeps `CARD_ROOM` at its
// foot so the last one is not cut off either. A name that always sits low on its page, under a card's height of
// other things, may instead open its card upward (`isAbove`): over what was written before it, so its page keeps its
// order.
// Pane only: in a chat row a floating card is clipped to the row and an in-flow one makes the chat jump, so a chat
// row draws the name alone (`isCardless`). The hidden box has no key: a hidden keyed box cannot be hovered. Where the
// card does not draw at all, the name still shows and still opens.
//
//   fileRef(ui, { path, key: 'files-a', cwd, onOpen: () => open(path), peek: peeks[path], now })
//   withPreview(ui, { key: 'row-a', peek, now, children: <Markdown text={…} /> })   // a press it already has
//   cardColumn(ui, { key: 'list', rowGap: 1 }, [title, ...rows])                     // a column holding cards
import type { RenderElement } from 'claude-code'

import { opensWith } from './file-open'
import { PEEK, peekCard, type Peek } from './file-peek'
import { fileLink, fileSide } from './file-side'
import { pick } from './lang'

type Ui = Record<string, any>

// The thumbnail's box on the desktop, in CSS px: small, a glance, not a viewer.
const THUMB_MAX_PX = 160
// The card's ground where the caller names none: the theme's inverse-text colour, which is the ground it is drawn on.
const DEFAULT_GROUND = 'inverseText'
// Where the card sits: a row under (or over) the name, two cells in, to the pane's right edge.
const CARD_GAP = 1
const CARD_INDENT = 2
// The tallest card in rows: its border, path, facts, note and the first lines. A page keeps this much room at its
// foot, fixed, so a card under the last name is never cut off and showing one moves nothing.
const CARD_FRAME_ROWS = 6
export const CARD_ROOM = PEEK.lines + CARD_FRAME_ROWS
/** A column laid out top-down but written bottom-up, so a card opening downward is painted over all that lies under it. */
export function cardColumn(ui: Ui, props: Record<string, unknown>, children: unknown[]): RenderElement {
  // Elements, lists of them, and the `null`/`false` a condition leaves.
  const written = (children.flat() as RenderElement[]).filter(Boolean).reverse()
  return <ui.Box {...props} flexDirection="column-reverse">{written}</ui.Box>
}

export type PreviewOpts = {
  key: string
  peek?: Peek
  now: number
  // Draw no card (a chat row, the person's switch): the children alone.
  isCardless?: boolean
  // Open the card above the name: a name low on a page that is not written bottom-up.
  isAbove?: boolean
  // The card's ground: the page's own colour, so the rows beneath do not show through.
  ground?: string
  // Where a press opens the file (footOf).
  foot?: string
  children: RenderElement | (RenderElement | null)[]
}

function thumbView(ui: Ui, peek: Peek): RenderElement | null {
  if (!peek.thumb || !('Svg' in ui) || !peek.pixels) return null
  const scale = Math.min(1, THUMB_MAX_PX / Math.max(peek.pixels.width, peek.pixels.height))
  const width = Math.max(1, Math.round(peek.pixels.width * scale))
  const height = Math.max(1, Math.round(peek.pixels.height * scale))
  const source = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><image href="data:image/jpeg;base64,${peek.thumb}" width="${width}" height="${height}"/></svg>`
  return <ui.Svg source={source} alt={peek.path.split('/').pop() ?? peek.path} width={width} height={height} />
}

// `foot`: where a press opens the file, said once under the card rather than on every row.
export type CardPlace = { isAbove?: boolean; ground?: string; foot?: string }

/** The card's box: hidden until hovered, floating. Path and facts quiet, code lines in the monospace face. */
export function previewCard(ui: Ui, peek: Peek, at: { now: number } & CardPlace): RenderElement {
  const { Box, Text } = ui
  const card = peekCard(peek, at.now)
  const edge = at.isAbove ? { bottom: CARD_GAP } : { top: CARD_GAP }
  return (
    <Box display="none" hover={{ display: 'flex' }} position="absolute" {...edge} left={CARD_INDENT} right={0} backgroundColor={at.ground ?? DEFAULT_GROUND} flexDirection="column" borderStyle="round" borderDimColor paddingX={1}>
      <Text dimColor wrap="truncate-middle">{card.path}</Text>
      {card.facts === '' ? null : <Text dimColor wrap="wrap">{card.facts}</Text>}
      {card.lines.map((line, i) => <Text key={`l${i}`} mono wrap="truncate-end">{line === '' ? ' ' : line}</Text>)}
      {thumbView(ui, peek)}
      {card.note === null ? null : <Text wrap="wrap">{card.note}</Text>}
      {at.foot ? <Text dimColor wrap="truncate-end">{at.foot}</Text> : null}
    </Box>
  )
}

/** Anything (a row, a markdown link) with a file's hover card under it; the keyed Box is the hover's anchor. */
export function withPreview(ui: Ui, o: PreviewOpts): RenderElement {
  const { Box } = ui
  const place = { now: o.now, ...(o.isAbove ? { isAbove: true } : {}), ...(o.ground ? { ground: o.ground } : {}), ...(o.foot ? { foot: o.foot } : {}) }
  const card = o.peek === undefined || o.isCardless === true ? null : previewCard(ui, o.peek, place)
  return (
    <Box key={o.key} flexDirection="column" position="relative">
      {o.children}
      {card}
    </Box>
  )
}

export type FileRefOpts = {
  path: string
  // What the name reads; the file's own name when absent.
  label?: string
  key: string
  // The session's folder: inside it the app opens the file in Claude, outside it `onOpen` runs (file-side.ts).
  cwd: string
  onOpen: () => unknown
  // The editor the rule picks for text here, when known: the card's foot names it.
  editor?: string
  peek?: Peek
  now: number
  isCardless?: boolean
  // Drawn dim: a path in a list.
  isQuiet?: boolean
  // A mark before the name on its line (a state dot), and words after it (a date, a count).
  before?: RenderElement
  after?: (RenderElement | null)[]
} & CardPlace

export const baseName = (path: string): string => path.replace(/\/+$/, '').split('/').pop() || path

const FOOT = {
  en: { claude: 'Opens in Claude', app: (app: string) => `Opens with ${app}` },
  tr: { claude: 'Claude’da açılır', app: (app: string) => `${app} ile açılır` },
}

/** The card's foot for one file: Claude for a file inside the session, else the app the rule picks, when known. */
export function footOf(path: string, at: { isInside: boolean; editor?: string }): string | undefined {
  if (at.isInside) return pick(FOOT).claude
  const app = opensWith(path, at.editor)
  return app === null ? undefined : pick(FOOT).app(app)
}

/** A file's name as a Markdown link, its hover card under it: left to the app inside the session, the mod's outside. */
export function fileRef(ui: Ui, o: FileRefOpts): RenderElement {
  const { Box, Markdown } = ui
  const isInside = fileSide(o.path, { cwd: o.cwd, ...(o.peek?.realPath ? { realPath: o.peek.realPath } : {}) }) === 'inside'
  const text = fileLink(o.label ?? baseName(o.path), o.path)
  const href = /\(<(.*)>\)$/.exec(text)?.[1] ?? ''
  // Only an outside file's link is the mod's: a press on an inside one keeps the app's own handler.
  const press = isInside ? {} : { pressableLinks: [href], onLinkPress: () => void o.onOpen() }
  const name = <Markdown key={o.key} text={text} {...(o.isQuiet ? { dimColor: true } : {})} {...press} />
  const line = o.before || o.after?.some(Boolean) ? <Box flexDirection="row" columnGap={1} flexWrap="wrap" alignItems="center">{o.before ?? null}{name}{o.after}</Box> : name
  const foot = footOf(o.path, { isInside, ...(o.editor ? { editor: o.editor } : {}) })
  const card = { ...(o.peek ? { peek: o.peek } : {}), ...(o.isCardless ? { isCardless: true } : {}), ...(o.isAbove ? { isAbove: true } : {}), ...(o.ground ? { ground: o.ground } : {}), ...(foot ? { foot } : {}) }
  return withPreview(ui, { key: `${o.key}-ref`, now: o.now, children: line, ...card })
}
