import type { ElementTable } from 'claude-code'

import type { FileTree } from '../types'
import { activityChip } from './chrome'
import { costText, turnCost } from './costtext'
import { changedItems, foundItems, touchedItems, treeCards } from './desk-items'
import { fileList, type RefCtx } from './desk-lists'
import { deskWords } from './desk-words'
import type { Peek } from './kit/file-peek'
import { paneMotion } from './kit/moving'
import { heroOf, heroText } from './now'
import type { RowsProps } from './rows'
import { desktopRow } from './rowspec'
import { heroInput, type Room, rowCtx, type Scene, treeWindow } from './scene'
import { mem } from './session'
import { mix, paletteOf, ROLE_INK, roleOfTone, shimmerTones } from './theme'
import { drawFind, drawMore, type FilesActs } from './toolbar'
import { unsized } from './tree'
import { words } from './words'

type Ui = ElementTable<'desktop'>

// The desktop page is as tall as its content and the panel scrolls it as a whole; past this many tree rows the rest
// is reached through "Find a file", so a huge folder does not make one endless drawing.
const TREE_MAX_ROWS = 300

// What the page draws besides the scene: the hover cards' previews and the person's switch for them.
export type DeskFrame = { s: Scene; room: Room; home: JSX.Element | null; peeks?: Record<string, Peek>; isCardless?: boolean }

// Saved versions not yet sent to the shared copy, or there and not yet brought in: a sentence, not "↑1".
function syncNote(ui: Ui, t: FileTree) {
  const b = t.top ? t.branch : null
  if (!b || (b.ahead === 0 && b.behind === 0)) return null
  const said = words()
  const parts = [b.ahead > 0 ? said.notSent(b.ahead, b.upstream) : '', b.behind > 0 ? said.notHere(b.behind) : '']
  return <ui.Text key="ft-sync" dimColor wrap="wrap">{parts.filter(Boolean).join(' · ')}</ui.Text>
}

// A saved version the card on top already names by its code (once the turn is over) is not said again in the
// footer (DESIGN.md §10.5); mid-turn the card moves on to the next step and the footer is where it stays said.
export const isSaidAbove = (s: Scene): boolean =>
  !s.turn.isRunning && s.latest?.kind === 'git commit' && s.latest.state === 'done' && s.turn.sha !== '' && s.latest.detail === s.turn.sha

// The pane's drawings on the desktop (kit/moving.ts): reset as the pane opens, so they cascade in each time.
export const motion = paneMotion()

// Opens the pane anew: its drawings cascade in again.
export function opening<T>(open: () => T): T {
  motion.reset()

  return open()
}

// Only once something was read: this turn's figure explained, the session's beside it when earlier turns read too.
function readsLine(ui: Ui, s: Scene) {
  const turn = turnCost(s.turn)
  const total = s.readTotal
  if (!turn) return null
  const w = deskWords()
  const session = total && total.reads > turn.reads ? ` · ${w.readsSession(costText(total))}` : ''
  return <ui.Text key="ft-reads" dimColor wrap="wrap">{`${w.readsThisTurn(costText(turn))}${session}`}</ui.Text>
}

// Two plain lines: what Claude is doing with files, and the line of work with what is not saved yet.
function statusLines(ui: Ui, s: Scene) {
  const { Box, Text } = ui
  const { t } = s
  const w = deskWords()
  const hero = heroOf(heroInput(s))
  const changed = (t.counts[t.root] ?? [0, 0, 0]).reduce((a, b) => a + b, 0)
  const branch = t.top && t.branch ? `${w.onBranch(t.branch.head)} · ${changed > 0 ? w.unsaved(changed) : w.allSaved}` : w.noRepo
  const chip = s.latest && !isSaidAbove(s) ? activityChip(ui, s.latest, { unicode: true, colorOf: tone => ROLE_INK[roleOfTone(tone)] }) : null
  return (
    <Box key="ft-status" flexDirection="column">
      <Text bold wrap="wrap">{heroText(hero)}</Text>
      <Text dimColor wrap="wrap">{branch}</Text>
      {syncNote(ui, t)}
      {readsLine(ui, s)}
      {chip}
    </Box>
  )
}

// The tree's heading and its controls: close every folder, show or hide the hidden ones (what is shown said under
// them), and the other options (sizes, the parent folder, back to the project) with the tree's keys.
function treeHead(ui: Ui, s: Scene, act: FilesActs) {
  const { Box, Button, Text } = ui
  const w = deskWords()
  const labels = words().tools
  return (
    <Box key="ft-tree-head" flexDirection="column">
      <Text bold wrap="wrap">{w.treeTitle}</Text>
      <Box flexDirection="row" flexWrap="wrap" columnGap={2} alignItems="center">
        <Button key="collapse" plain dimColor label={labels.collapse} onPress={act.tool.collapse} />
        <Button key="hidden" plain dimColor={!s.t.showHidden} label={labels.hidden} onPress={act.tool.hidden} />
        <Button key="more" plain dimColor={!s.t.showTools} label={labels.more} onPress={act.tool.more} />
      </Box>
      <Text dimColor wrap="wrap">{s.t.showHidden ? w.hiddenShown : w.hiddenHidden}</Text>
      {drawMore(ui, { t: s.t, act: act.tool, search: { onInput: act.find, onSubmit: act.jump } })}
    </Box>
  )
}

function treeRows(ui: Ui, s: Scene, at: { act: FilesActs; width: number; ctx: RefCtx }) {
  const { act } = at
  const { Client, Text } = ui
  const pal = paletteOf(s.look.isLight)
  const ctx = rowCtx(s, at.width - 1, true)
  const win = treeWindow({ ...s, t: { ...s.t, scroll: 0 } }, TREE_MAX_ROWS, { toSpec: r => desktopRow(ctx, r), colors: { thumb: pal.lineStrong, track: pal.line, note: pal.lo } })
  if (s.t.showSize) act.sizes(unsized(s.t, win.rows))
  const cards = at.ctx.isCardless ? {} : treeCards(at.ctx.peeks, { ids: win.rows.map(r => r.node.id), now: s.now })
  const rows = { rows: win.specs, active: s.t.cursor, activeBg: pal.line, hoverBg: mix(pal.line, pal.sheet, 0.5), tones: shimmerTones(pal, s.look.isLight), pointer: s.feel.pointer, cards, cardBg: pal.sheet } satisfies RowsProps
  const rest = mem.view.max
  return [
    <Client key="rows" module="./rows.tsx" props={rows} />,
    rest > 0 ? <Text key="ft-more-rows" dimColor wrap="wrap">{deskWords().moreRows(rest)}</Text> : null,
  ]
}

export function drawDesktop(ui: Ui, frame: DeskFrame, act: FilesActs) {
  const { Box } = ui
  const { s, room, home } = frame
  const { t } = s
  const w = deskWords()
  // The page scrolls as a whole: the panel's wheel is the panel's (register.tsx, ui.scroll).
  mem.isPageScroll = true
  const ground = paletteOf(s.look.isLight).sheet
  const ctx: RefCtx = { peeks: frame.peeks ?? {}, now: s.now, isCardless: frame.isCardless === true, open: act.open, ground }
  const find = { onInput: act.find, onSubmit: act.jump }
  const found = foundItems(t)
  return (
    <Box flexDirection="column" gap={1}>
      {home}
      {statusLines(ui, s)}
      {fileList(ui, { key: 'touched', title: w.touchedTitle, items: touchedItems(t, s.turn), empty: w.touchedNone, ctx })}
      {fileList(ui, { key: 'changed', title: w.changedTitle, items: changedItems(t), ctx })}
      {drawFind(ui, { t, act: act.tool, search: find })}
      {t.query.trim() ? fileList(ui, { key: 'found', title: w.foundTitle(found.length), items: found, empty: w.foundNone, ctx }) : null}
      <Box key="ft-tree" flexDirection="column">
        {treeHead(ui, s, act)}
        {treeRows(ui, s, { act, width: room.width, ctx })}
      </Box>
    </Box>
  )
}
