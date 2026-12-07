// The desktop Files page's lists (desk-items.ts says what is in them): a quiet heading, then one row per file, its
// name a press that opens it (kit/file-open.ts) with its hover card (kit/file-ref.tsx), its folder and what was done
// to it after the name, dim.
import type { ElementTable, RenderElement } from 'claude-code'

import type { FileItem } from './desk-items'
import type { Peek } from './kit/file-peek'
import { cardColumn, fileRef } from './kit/file-ref'

type Ui = ElementTable<'desktop'>

// What every file row on the page needs: its card, the clock its age is told by, how it opens.
// `ground`: the page's colour, painted under a floating card.
// `cwd`: the session's folder (the tree's root): a file inside it is left to the app to open in Claude (kit/file-side.ts).
// `dotOf`: a file's state colour (changed, new, touched this turn), the dot before its name as in the tree.
export type RefCtx = { peeks: Record<string, Peek>; now: number; isCardless: boolean; cwd: string; editor?: string; dotOf?: (id: string) => string | null; open: (path: string) => void; ground?: string }

// The keys: one list's file is never another list's, so a file in two lists keeps two presses.
function fileRow(ui: Ui, item: FileItem, at: { list: string; ctx: RefCtx }): RenderElement {
  const { Text } = ui
  const { ctx } = at
  const diff = item.diff ? `+${item.diff[0]} −${item.diff[1]}` : ''
  const facts = [item.dir, item.did, diff, item.cost ?? ''].filter(Boolean).join(' · ')
  return fileRef(ui, {
    path: item.id,
    key: `${at.list}:${item.id}`,
    cwd: ctx.cwd,
    ...(ctx.editor ? { editor: ctx.editor } : {}),
    onOpen: () => ctx.open(item.id),
    now: ctx.now,
    isCardless: ctx.isCardless,
    ...(ctx.ground ? { ground: ctx.ground } : {}),
    ...(ctx.peeks[item.id] ? { peek: ctx.peeks[item.id] } : {}),
    ...(ctx.dotOf?.(item.id) ? { before: <Text color={ctx.dotOf(item.id) ?? undefined}>●</Text> } : {}),
    after: [facts === '' ? null : <Text dimColor wrap="wrap">{facts}</Text>],
  })
}

export type ListOpts = { key: string; title: string; items: FileItem[]; empty?: string; ctx: RefCtx }

/** A heading and its files; with none, the heading and the empty line, or nothing when there is no empty line. */
export function fileList(ui: Ui, o: ListOpts): RenderElement | null {
  const { Text } = ui
  if (o.items.length === 0 && o.empty === undefined) return null
  const rows = o.items.length === 0 ? [<Text key={`${o.key}-none`} dimColor wrap="wrap">{o.empty}</Text>] : o.items.map(item => fileRow(ui, item, { list: o.key, ctx: o.ctx }))
  // Written bottom-up, so a name's card is painted over the names under it (kit/file-ref.tsx).
  return cardColumn(ui, { key: o.key }, [<Text key={`${o.key}-title`} bold wrap="wrap">{o.title}</Text>, ...rows])
}
