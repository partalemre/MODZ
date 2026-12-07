// MODZ kit — a file name the person can press and hover (file-peek.ts says what it shows, file-open.ts how it opens).
// The name is a real `plain` Button whose label never changes; the hover card is a bordered box in the flow right
// under it, hidden until the pointer rests on the name's keyed Box, when the row grows by it. In the flow, not
// floating: a floating card was clipped to a chat row and, in a pane, sat on the rows below with no ground of its own
// (seen in the app, 2026-12-06; mods/modz plain-card.tsx). The hidden box has no key: a hidden keyed box cannot be
// hovered. Where the card does not draw at all, the name still shows and still opens.
//
//   fileRef(ui, { path, key: 'files-a', onOpen: () => open(path), peek: peeks[path], now })
//   withPreview(ui, { key: 'row-a', peek, now, children: <Markdown text={…} /> })   // a press it already has
import type { RenderElement } from 'claude-code'

import { peekCard, type Peek } from './file-peek'

type Ui = Record<string, any>

// The thumbnail's box on the desktop, in CSS px: small, a glance, not a viewer.
const THUMB_MAX_PX = 160

export type PreviewOpts = {
  key: string
  peek?: Peek
  now: number
  // Draw no card (a site that refuses hover, the person's switch): the children alone.
  isCardless?: boolean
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

/** The card's box: hidden until hovered. Path and facts quiet, code lines in the surface's monospace face. */
export function previewCard(ui: Ui, peek: Peek, now: number): RenderElement {
  const { Box, Text } = ui
  const card = peekCard(peek, now)
  return (
    <Box display="none" hover={{ display: 'flex' }} flexDirection="column" borderStyle="round" borderDimColor paddingX={1}>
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
  const card = o.peek === undefined || o.isCardless === true ? null : previewCard(ui, o.peek, o.now)
  return (
    <Box key={o.key} flexDirection="column">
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
}

export const baseName = (path: string): string => path.replace(/\/+$/, '').split('/').pop() || path

/** A file's name as a press that opens it, its hover card under it. */
export function fileRef(ui: Ui, o: FileRefOpts): RenderElement {
  const { Box, Button } = ui
  const name = <Button key={o.key} plain label={o.label ?? baseName(o.path)} {...(o.isQuiet ? { dimColor: true } : {})} onPress={o.onOpen} />
  const line = o.after?.some(Boolean) ? <Box flexDirection="row" columnGap={1} flexWrap="wrap">{name}{o.after}</Box> : name
  return withPreview(ui, { key: `${o.key}-ref`, now: o.now, children: line, ...(o.peek ? { peek: o.peek } : {}), ...(o.isCardless ? { isCardless: true } : {}) })
}
