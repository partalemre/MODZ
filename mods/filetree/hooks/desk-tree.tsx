// The desktop tree, drawn by the hook itself, one keyed Box a row (the terminal keeps its rows Client). A Markdown
// link inside a Client is drawn as plain text and a press on it does nothing (the owner's test in the desktop app,
// 2026-12-07); one the hook draws is the app's to open. So a file inside the session is a link the app opens in
// Claude, one outside it a link the mod takes and opens by the editor rule. The app draws every such link in its
// accent colour, underlined, and takes no colour of ours (measured, engine 2.1.335): so a folder is no link but a plain
// Button, its arrow in a colour of its own and its name in the page's ink, and a file's kind is told by a small
// coloured square before its name (kinds.ts). A file row lights under the pointer by its own `hover` style, a folder's
// Button by its own; a file's card (read before, in the background) shows the same way: no hover reaches the mod,
// nothing is written, the page is not drawn again. The rows are written bottom-up (kit/file-ref.tsx `cardColumn`), so
// a card is painted over the rows under it.
import type { ElementTable, RenderElement } from 'claude-code'

import type { FileNode } from '../types'
import type { RefCtx } from './desk-lists'
import { footOf, previewCard } from './kit/file-ref'
import { fileLink, fileSide } from './kit/file-side'
import type { RowSpec, Seg } from './rows'
import type { RowCtx } from './rowspec'

type Ui = ElementTable<'desktop'>

export type TreeAt = { ctx: RefCtx; rows: RowCtx; fold: (id: string) => void; hoverBg: string; activeBg: string; cursor: string }

function segView(ui: Ui, seg: Seg, key: string): RenderElement {
  const { Box, Text } = ui
  const text = <Text color={seg.c} bold={seg.b} strikethrough={seg.s} italic={seg.i} dimColor={seg.dim}>{seg.t}</Text>
  // A mark sits in the middle of its cells, where a folder's arrow sits inside its Button's padding.
  return seg.cells === undefined ? <Box key={key}>{text}</Box> : <Box key={key} width={seg.cells} flexShrink={0} justifyContent="center">{text}</Box>
}

// A folder: its arrow and name as one plain Button that folds it, the label its name (what a screen reader says).
function folderView(ui: Ui, n: FileNode, at: { label: Seg; arrow: Seg; tree: TreeAt }): RenderElement {
  const { Button, Text } = ui
  const { label, arrow } = at
  const isQuiet = label.dim === true || label.c === at.tree.rows.pal.lo
  return (
    <Button key={`ft-dir:${n.id}`} plain label={n.name} onPress={() => at.tree.fold(n.id)}>
      <Text color={arrow.c}>{`${arrow.t} `}</Text>
      <Text color={isQuiet ? undefined : label.c} dimColor={isQuiet} bold={label.b}>{label.t}</Text>
    </Button>
  )
}

// A file's name as a link, the app's inside the session and the mod's outside it.
function fileView(ui: Ui, n: FileNode, at: { label: Seg; tree: TreeAt }): RenderElement {
  const { Markdown } = ui
  const { tree } = at
  const dim = at.label.dim || at.label.c === tree.rows.pal.lo ? { dimColor: true } : {}
  const text = fileLink(at.label.t, n.id)
  if (fileSide(n.id, { cwd: tree.ctx.cwd, ...realOf(tree.ctx, n.id) }) === 'inside') return <Markdown key={`ft-name:${n.id}`} text={text} {...dim} />
  const href = /\(<(.*)>\)$/.exec(text)?.[1] ?? ''
  return <Markdown key={`ft-name:${n.id}`} text={text} {...dim} pressableLinks={[href]} onLinkPress={() => tree.ctx.open(n.id)} />
}

const realOf = (ctx: RefCtx, id: string): { realPath?: string } => (ctx.peeks[id]?.realPath ? { realPath: ctx.peeks[id]?.realPath } : {})

// A file's card, hidden until the row is hovered: its preview, what reading it cost, and where it opens.
function cardOf(ui: Ui, n: FileNode, at: { tree: TreeAt }): RenderElement | null {
  const { ctx } = at.tree
  const peek = ctx.peeks[n.id]
  if (peek === undefined || ctx.isCardless || n.kind === 'dir') return null
  const isInside = fileSide(n.id, { cwd: ctx.cwd, ...realOf(ctx, n.id) }) === 'inside'
  const foot = [at.tree.rows.costOf(n.id), footOf(n.id, { isInside, ...(ctx.editor ? { editor: ctx.editor } : {}) }) ?? ''].filter(Boolean).join(' · ')
  return previewCard(ui, peek, { now: ctx.now, ...(ctx.ground ? { ground: ctx.ground } : {}), ...(foot ? { foot } : {}) })
}

/** One tree row: its indent and mark, its name, its words at the right, its card; a note row (no node) as words. */
export function treeRow(ui: Ui, spec: RowSpec, at: { node: FileNode | undefined; index: number; tree: TreeAt }): RenderElement {
  const { Box } = ui
  const { node, tree } = at
  const key = `ft-row:${spec.id || at.index}`
  if (node === undefined) return <Box key={key} flexDirection="row">{spec.left.map((seg, i) => segView(ui, seg, `l${i}`))}</Box>
  const label = spec.left.at(-1) ?? { t: node.name }
  const prefix = spec.left.slice(0, -1)
  const isDir = node.kind === 'dir'
  // A folder's arrow goes inside its Button, in the mark's place.
  const lead = isDir ? prefix.slice(0, -1) : prefix
  const name = isDir ? folderView(ui, node, { label, arrow: prefix.at(-1) ?? { t: '' }, tree }) : fileView(ui, node, { label, tree })
  const background = spec.bg ?? (node.id === tree.cursor ? tree.activeBg : undefined)
  // A Button lights itself: a wash under it too would show two tones (the owner, 2026-11-05).
  const hover = isDir ? {} : { hover: { backgroundColor: tree.hoverBg } }
  return (
    <Box key={key} flexDirection="row" alignItems="center" position="relative" {...(background ? { backgroundColor: background } : {})} {...hover}>
      <Box flexDirection="row" flexShrink={1} alignItems="center">
        {lead.map((seg, i) => segView(ui, seg, `l${i}`))}
        {name}
      </Box>
      <Box flexGrow={1} />
      {spec.right.map((seg, i) => segView(ui, seg, `r${i}`))}
      {cardOf(ui, node, { tree })}
    </Box>
  )
}
