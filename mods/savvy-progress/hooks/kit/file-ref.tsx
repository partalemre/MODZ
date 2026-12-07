// MODZ kit — a file name the person can press and hover (file-peek.ts says what it shows, file-open.ts how it opens).
// The name is a real `plain` Button whose label never changes; the hover card is a bordered box floating over the
// page (`position: absolute`) under the name, or above it near a list's end, hidden until the pointer rests on the
// name's keyed Box. Floating, so showing it moves nothing: a card in the flow pushed the page down under the pointer
// (the owner, 2026-12-07). It paints its own ground, or its words would sit on the rows beneath it (2026-12-06).
// Pane only: in a chat row a floating card is clipped to the row and an in-flow one makes the chat jump, so a chat
// row draws the name alone (`isCardless`). The hidden box has no key: a hidden keyed box cannot be hovered. Where the
// card does not draw at all, the name still shows and still opens.
//
//   fileRef(ui, { path, key: 'files-a', onOpen: () => open(path), peek: peeks[path], now })
//   withPreview(ui, { key: 'row-a', peek, now, children: <Markdown text={…} /> })   // a press it already has
import type { RenderElement } from 'claude-code'

import { PEEK, peekCard, type Peek } from './file-peek'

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
// In a list longer than this, its last names open their cards above them.
const ABOVE_FROM = 3
const ABOVE_LAST = 2

/** Whether the item at `index` of a list of `count` opens its card above its name: the last ones of a long list. */
export const isCardAbove = (index: number, count: number): boolean => count > ABOVE_FROM && index >= count - ABOVE_LAST

export type PreviewOpts = {
  key: string
  peek?: Peek
  now: number
  // Draw no card (a chat row, the person's switch): the children alone.
  isCardless?: boolean
  // Open the card above the name (a name low in a long list), not under it.
  isAbove?: boolean
  // The card's ground: the page's own colour, so the rows beneath do not show through.
  ground?: string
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

export type CardPlace = { isAbove?: boolean; ground?: string }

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
    </Box>
  )
}

/** Anything (a row, a markdown link) with a file's hover card under it; the keyed Box is the hover's anchor. */
export function withPreview(ui: Ui, o: PreviewOpts): RenderElement {
  const { Box } = ui
  const place = { now: o.now, ...(o.isAbove ? { isAbove: true } : {}), ...(o.ground ? { ground: o.ground } : {}) }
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
  // What the name reads; the file's own name when absent. Fixed: a desktop replays a press only onto the same label.
  label?: string
  key: string
  onOpen: () => unknown
  peek?: Peek
  now: number
  isCardless?: boolean
  // Drawn dim at rest, full under the pointer: a path in a list.
  isQuiet?: boolean
  // Words after the name on its line (a date, a count): Text, never part of the press's label.
  after?: (RenderElement | null)[]
} & CardPlace

export const baseName = (path: string): string => path.replace(/\/+$/, '').split('/').pop() || path

/** A file's name as a press that opens it, its hover card under it. */
export function fileRef(ui: Ui, o: FileRefOpts): RenderElement {
  const { Box, Button } = ui
  const name = <Button key={o.key} plain label={o.label ?? baseName(o.path)} {...(o.isQuiet ? { dimColor: true } : {})} onPress={o.onOpen} />
  const line = o.after?.some(Boolean) ? <Box flexDirection="row" columnGap={1} flexWrap="wrap" alignItems="center">{name}{o.after}</Box> : name
  const card = { ...(o.peek ? { peek: o.peek } : {}), ...(o.isCardless ? { isCardless: true } : {}), ...(o.isAbove ? { isAbove: true } : {}), ...(o.ground ? { ground: o.ground } : {}) }
  return withPreview(ui, { key: `${o.key}-ref`, now: o.now, children: line, ...card })
}
