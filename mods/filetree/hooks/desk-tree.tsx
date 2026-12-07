// The desktop tree, drawn by the hook itself, one keyed Box a row (the terminal keeps its rows Client). A Markdown
// link inside a Client is drawn as plain text and a press on it does nothing (the owner's test in the desktop app,
// 2026-12-07); one the hook draws is the app's to open. So a file inside the session is a link the app opens in
// Claude, one outside it a link the mod takes and opens by the editor rule, and a folder a link the mod takes to fold
// it. A row lights under the pointer by its own `hover` style, and its card (read before, in the background) shows
// the same way: no hover reaches the mod, nothing is written, the page is not drawn again.
import type { ElementTable, RenderElement } from 'claude-code'

import type { FileNode } from '../types'
import type { RefCtx } from './desk-lists'
import { footOf, isCardAbove, previewCard } from './kit/file-ref'
import { fileLink, fileSide, linkLabel } from './kit/file-side'
import type { RowSpec, Seg } from './rows'
import type { RowCtx } from './rowspec'

type Ui = ElementTable<'desktop'>

// The page a folder's link points at: never followed (the mod takes the press), but a real address, so a link the app
// did open would land on the site's own details.
const FOLDER_HREF = 'https://partalemre.github.io/MODZ/'

export type TreeAt = { ctx: RefCtx; rows: RowCtx; fold: (id: string) => void; hoverBg: string; activeBg: string; cursor: string }

// A short stable tag per folder: the link's address differs folder to folder, so a press names its folder.
function tagOf(id: string): string {
  let hash = 0
  for (const ch of id) hash = (Math.imul(hash, 31) + ch.charCodeAt(0)) | 0
  return (hash >>> 0).toString(36)
}

function segView(ui: Ui, seg: Seg, key: string): RenderElement {
  const { Box, Text } = ui
  const text = <Text color={seg.c} bold={seg.b} strikethrough={seg.s} italic={seg.i} dimColor={seg.dim}>{seg.t}</Text>
  return seg.cells === undefined ? <Box key={key}>{text}</Box> : <Box key={key} width={seg.cells} flexShrink={0}>{text}</Box>
}

// The row's name: a folder's arrow and name as one link the mod takes; a file's name as a link, the app's inside the
// session and the mod's outside it.
function nameView(ui: Ui, n: FileNode, at: { label: Seg; arrow: string; tree: TreeAt }): RenderElement {
  const { Markdown } = ui
  const { tree } = at
  const dim = at.label.dim || at.label.c === tree.rows.pal.lo ? { dimColor: true } : {}
  if (n.kind === 'dir') {
    const href = `${FOLDER_HREF}?folder=${tagOf(n.id)}#details`
    const text = `[${linkLabel(`${at.arrow} ${at.label.t}`)}](${href})`
    return <Markdown key={`ft-dir:${n.id}`} text={text} {...dim} pressableLinks={[href]} onLinkPress={() => tree.fold(n.id)} />
  }
  const text = fileLink(at.label.t, n.id)
  if (fileSide(n.id, { cwd: tree.ctx.cwd, ...realOf(tree.ctx, n.id) }) === 'inside') return <Markdown key={`ft-name:${n.id}`} text={text} {...dim} />
  const href = /\(<(.*)>\)$/.exec(text)?.[1] ?? ''
  return <Markdown key={`ft-name:${n.id}`} text={text} {...dim} pressableLinks={[href]} onLinkPress={() => tree.ctx.open(n.id)} />
}

const realOf = (ctx: RefCtx, id: string): { realPath?: string } => (ctx.peeks[id]?.realPath ? { realPath: ctx.peeks[id]?.realPath } : {})

// A file's card, hidden until the row is hovered: its preview, what reading it cost, and where it opens.
function cardOf(ui: Ui, n: FileNode, at: { tree: TreeAt; isAbove: boolean }): RenderElement | null {
  const { ctx } = at.tree
  const peek = ctx.peeks[n.id]
  if (peek === undefined || ctx.isCardless || n.kind === 'dir') return null
  const isInside = fileSide(n.id, { cwd: ctx.cwd, ...realOf(ctx, n.id) }) === 'inside'
  const foot = [at.tree.rows.costOf(n.id), footOf(n.id, { isInside, ...(ctx.editor ? { editor: ctx.editor } : {}) }) ?? ''].filter(Boolean).join(' · ')
  return previewCard(ui, peek, { now: ctx.now, ...(at.isAbove ? { isAbove: true } : {}), ...(ctx.ground ? { ground: ctx.ground } : {}), ...(foot ? { foot } : {}) })
}

/** One tree row: its gutter, indent and name, its words at the right, its card; a note row (no node) as words. */
export function treeRow(ui: Ui, spec: RowSpec, at: { node: FileNode | undefined; index: number; count: number; tree: TreeAt }): RenderElement {
  const { Box } = ui
  const { node, tree } = at
  const key = `ft-row:${spec.id || at.index}`
  if (node === undefined) return <Box key={key} flexDirection="row">{spec.left.map((seg, i) => segView(ui, seg, `l${i}`))}</Box>
  const label = spec.left.at(-1) ?? { t: node.name }
  // A folder's arrow joins its name in the link, in the gutter's place (an arrow and a space, as wide).
  const prefix = spec.left.slice(0, -1)
  const arrow = node.kind === 'dir' ? (prefix.at(-1)?.t ?? '') : ''
  const lead = node.kind === 'dir' ? prefix.slice(0, -1) : prefix
  const background = spec.bg ?? (node.id === tree.cursor ? tree.activeBg : undefined)
  return (
    <Box key={key} flexDirection="row" position="relative" {...(background ? { backgroundColor: background } : {})} hover={{ backgroundColor: tree.hoverBg }}>
      <Box flexDirection="row" flexShrink={1}>
        {lead.map((seg, i) => segView(ui, seg, `l${i}`))}
        {nameView(ui, node, { label, arrow, tree })}
      </Box>
      <Box flexGrow={1} />
      {spec.right.map((seg, i) => segView(ui, seg, `r${i}`))}
      {cardOf(ui, node, { tree, isAbove: isCardAbove(at.index, at.count) })}
    </Box>
  )
}
