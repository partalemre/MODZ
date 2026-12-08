import { paneMotion } from './kit/moving'
import { ActionRow } from './kit/press'
import { isTurnName, turnName } from './kit/turn-name'
import { lang } from './lang'
import type { MoveOpts } from './kit/moving'
import type { MetaMap } from './meta'
import { RAIL_H, RAIL_W, diffstatSvg, headSvg, railSvg } from './pane-svg'
import type { Drawing, Frame, RowSpec } from './pane-svg'
import { svgWidth } from './svg'
import { boxColor } from './tidemark'
import type { Theme } from './tidemark'
import { textPane } from './pane-text'
import type { CheckpointEntry, CheckpointMeta, CheckpointStatus, CheckpointView, PendingUndo } from '../types'
import { SAFETY_PREFIXES, words } from './words'
import type { Peek } from './kit/file-peek'
import { CARD_ROOM, cardColumn, fileRef } from './kit/file-ref'

// The resolved element table of the surface that draws the pane.
export type Ui = Record<string, any>

export type PaneActions = {
  onUndo: (entry: CheckpointEntry) => void
  onConfirm: () => void
  onCancel: () => void
}

export type PaneLook = { theme: Theme; columns: number; isRich: boolean }
// `isHomed`: the hub's way back heads the pane with the page's name, so the page does not say it again.
// `files`: the undo's files as names that open by the owner's rule and preview on hover (kit/file-ref.tsx).
export type PaneFiles = { peeks: Record<string, Peek>; isCardless: boolean; now: number; cwd: string; editor?: string; open: (path: string) => void }
export type PaneOpts = { now: number; meta: MetaMap; look: PaneLook; actions: PaneActions; isHomed?: boolean; files?: PaneFiles }

// The columns a row's mark takes (about 9 px a column on the desktop), its dot centred in the first.
const RAIL_COLS = 2
const LABEL_MAX = 60
const WIDTH = { min: 240, max: 860 }
// Columns the confirm card's padding and border take.
const CARD_RESERVE = 6

export const ago = (ms: number): string => words().ago(ms)

export function clip(text: string, max = LABEL_MAX): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

export const changedText = (pending: PendingUndo): string => words().changed(pending.restore + pending.remove)

// The confirm button says what it does (verb and object); Cancel holds the focus, so Enter changes nothing. The
// count is in the line above, not the label: a desktop replays a press after waking only onto an unchanged label
// (kit/press.tsx).
export const confirmOf = (): { label: string; hotkey: string } => words().confirm

// What the card says beside the files: commits left in history, the staging area, ignored files, files too large to save.
export function notesOf(pending: PendingUndo): string[] {
  const said = words()

  return [pending.commits > 0 ? said.commitsKept(pending.commits) : '', pending.isIndexMoved ? said.indexBack : '', said.ignoredKept, pending.big ? said.bigLeft(pending.big) : ''].filter(note => note !== '')
}

export const emptyText = (): string => `${words().emptyLead} · ${words().emptyRest}`

/** What the undo goes back to: the turn when it is known, else the prompt's opening words. */
export function targetOf(turn: number | null | undefined, label: string, max = LABEL_MAX): string {
  if (turn !== null && turn !== undefined) return words().turn(turn)
  const name = turnName(label, lang())

  // Only the person's words are quoted; a turn the app started is named as it is.
  return isTurnName(name) ? clip(name, max) : `"${clip(name, max)}"`
}

const QUESTION_LABEL_MAX = 40

// A turn's checkpoint is the tree before that turn wrote: "Go back to before Turn 12?". Going there undoes
// that turn and every later one.
export const questionOf = (pending: PendingUndo): string => words().question(targetOf(pending.turn, pending.entry.label, QUESTION_LABEL_MAX))

// A label is named as it is drawn: points saved before turns were named plainly hold the engine's markup.
export function titleOf(entry: CheckpointEntry, meta: MetaMap): { title: string; label: string } {
  const own = meta[entry.ref] ?? {}
  const prefix = SAFETY_PREFIXES.find(start => entry.label.startsWith(start))
  if (own.isSafety === true || prefix !== undefined) return { title: words().beforeUndo, label: turnName(entry.label.slice((prefix ?? words().safetyPrefix).length), lang()) }

  return { title: own.turn === undefined ? words().saved : words().turn(own.turn), label: turnName(entry.label, lang()) }
}

// What a row says: the prompt leads, since every row's kind ("Turn 12") reads alike; the kind goes dim beneath. A
// point with no prompt keeps its kind as the title rather than a blank one, and a safety point keeps "Before undo"
// first: that is what tells it apart, and its prompt alone would read as an ordinary turn.
export function rowWords(entry: CheckpointEntry, meta: MetaMap): { lead: string; kind: string | null } {
  const { title, label } = titleOf(entry, meta)
  const isBare = label.trim() === ''
  if (isBare || title === words().beforeUndo) return { lead: title, kind: isBare ? null : label }

  // "Restore point" under every row of the Restore points page says nothing: a row with no turn number has no kind.
  return { lead: label, kind: title === words().saved ? null : title }
}

// What a turn did, in words: the files it changed, then what else it did that a file count leaves unsaid
// ("3 files changed · ran commands"). Tool letters on chips meant nothing to a person who never coded (DESIGN.md §10).
export function factsOf(meta: CheckpointMeta): string {
  const said = words()
  const did = (meta.tools ?? []).map(glyph => said.did[glyph] ?? '')

  return [meta.files ? said.files(meta.files) : '', ...did].filter(part => part !== '').join(' · ')
}

export const headerMeta = (view: CheckpointView, now: number): string =>
  view.entries[0] === undefined ? '' : words().headerMeta(view.entries.length, ago(now - view.entries[0].at))

// The pane's drawings on the desktop (kit/moving.ts): reset as the pane opens, so they cascade in each time.
export const motion = paneMotion()

function picture(ui: Ui, drawing: Drawing, key: string, opts?: MoveOpts) {
  const { Svg } = ui

  return <Svg key={key} {...motion.pic(key, drawing, opts)} />
}

/** The absolute paths of the files an undo would change: what their hover cards are read for. */
export const undoPaths = (pending: PendingUndo | null): string[] =>
  pending?.root === undefined ? [] : pending.files.map(file => `${pending.root}/${file.path}`)

// The undo's files as names that open, with their counts and a deletion said after them; null where the page has
// no way to open them (the terminal), and the picture lists them then.
function undoFiles(ui: Ui, pending: PendingUndo, opts: PaneOpts) {
  const { files } = opts
  if (!files || !opts.look.isRich || pending.root === undefined) return null
  const said = words()
  // Written bottom-up, so a name's card is painted over the names, notes and buttons under it (kit/file-ref.tsx).
  return cardColumn(ui, { key: 'cp-files' }, pending.files.map(file => {
    const path = `${pending.root}/${file.path}`
    const facts = [file.path.includes('/') ? file.path.replace(/\/[^/]*$/, '') : '', `+${file.added} −${file.removed}`, file.isRemoved ? said.willDelete : ''].filter(Boolean).join(' · ')
    return fileRef(ui, { path, key: `cp-file-${file.path}`, cwd: files.cwd, ...(files.editor ? { editor: files.editor } : {}), onOpen: () => files.open(path), now: files.now, isCardless: files.isCardless, ...(files.peeks[path] ? { peek: files.peeks[path] } : {}), after: [<ui.Text dimColor wrap="wrap">{facts}</ui.Text>] })
  }))
}

function confirmCard(ui: Ui, pending: PendingUndo, opts: PaneOpts) {
  const { Box, Button } = ui
  const frame: Frame = { width: svgWidth(opts.look.columns, { ...WIDTH, reserve: CARD_RESERVE }), mode: opts.look.theme.mode }
  const said = words()
  const head = headSvg(frame, { label: said.undo, meta: said.undoMeta, lead: questionOf(pending), rest: changedText(pending) })
  const confirm = confirmOf()
  const listed = undoFiles(ui, pending, opts)

  return cardColumn(ui, { borderStyle: 'single', borderColor: boxColor('amber'), paddingX: 2, paddingY: 1, rowGap: 1 }, [
    picture(ui, head, 'cp-card-head'),
    picture(ui, diffstatSvg(frame, pending, listed !== null), 'cp-card-stat'),
    listed,
    ...notesOf(pending).map((note, index) => <ui.Text key={`cp-note-${index}`} dimColor wrap="wrap">{note}</ui.Text>),
    <Box key="cp-buttons" flexDirection="row" columnGap={1}>
      <Button key="cp-confirm" variant="secondary" hotkey={confirm.hotkey} label={confirm.label} onPress={opts.actions.onConfirm} />
      <Button key="cp-cancel" variant="secondary" hotkey={said.cancel.hotkey} label={said.cancel.label} autoFocus onPress={opts.actions.onCancel} />
    </Box>,
  ])
}

// A row's mark: its dot on the rail, drawn tall and clipped by the row so the rail reaches the next row. It never
// shrinks: beside a long prompt it lost columns, and each row's words then began at a different place.
function railMark(ui: Ui, spec: RowSpec, at: { ref: string; mode: Frame['mode'] }) {
  const { Box, Svg } = ui
  const rail = railSvg({ width: RAIL_W, mode: at.mode }, spec)

  return (
    <Box key="mark" width={RAIL_COLS} flexShrink={0}>
      <Box position="absolute" top={0} bottom={0} left={0} width={RAIL_COLS} overflow="hidden">
        <Svg key="rail" {...motion.pic(`cp-rail-${at.ref}`, { ...rail, height: RAIL_H }, { shows: spec })} />
      </Box>
    </Box>
  )
}

// The row's facts in words; nothing when the turn left none.
function factsLine(ui: Ui, entry: CheckpointEntry, opts: PaneOpts) {
  const facts = factsOf(opts.meta[entry.ref] ?? {})

  return facts === '' ? null : <ui.Text key="facts" dimColor size="footnote" wrap="wrap">{facts}</ui.Text>
}

// One checkpoint: its dot, the prompt that made it and its age beside its own "Undo" (so each row says what its button
// goes back to), its kind dim beneath (rowWords), then its facts. An undone one is struck through and says so.
function checkpointRow(ui: Ui, entry: CheckpointEntry, opts: PaneOpts & { spec: RowSpec }) {
  const space = opts.spec.isLast ? 0 : 1
  const { Text } = ui
  const { lead, kind } = rowWords(entry, opts.meta)
  const isUndone = opts.spec.meta.isUndone === true
  const struck = isUndone ? { strikethrough: true, dimColor: true } : {}
  const head = [
    <Text key="title" weight="semibold" {...struck}>{lead}</Text>,
    <Text key="when" dimColor>{ago(opts.now - entry.at)}</Text>,
    isUndone ? <Text key="undone" dimColor>{`· ${words().undone}`}</Text> : null,
  ]
  const body = [kind === null ? null : <Text key="label" dimColor {...struck}>{kind}</Text>, factsLine(ui, entry, opts)]

  // Keyed by the checkpoint, not its place: a press played again after a wake lands on the same one.
  return ActionRow(ui, { box: `cp-row-${entry.ref}`, key: `cp-undo-${entry.ref}`, label: words().undo, mark: railMark(ui, opts.spec, { ref: entry.ref, mode: opts.look.theme.mode }), head, body, spaceBelow: space, onPress: () => opts.actions.onUndo(entry) })
}

function timeline(ui: Ui, view: CheckpointView, opts: PaneOpts) {
  const { Box } = ui
  const last = view.entries.length - 1

  return (
    <Box flexDirection="column">
      {view.entries.map((entry, index) => {
        const spec: RowSpec = { meta: opts.meta[entry.ref] ?? {}, isNewest: index === 0, isFirst: index === 0, isLast: index === last }

        return checkpointRow(ui, entry, { ...opts, spec })
      })}
    </Box>
  )
}

const STATUS_LOOK: Record<CheckpointStatus['tone'], { color: string } | { dimColor: boolean }> = {
  // Live work (an undo or a snapshot under way) is the brand's colour; the rest says its state (rule A).
  busy: { color: 'claude' },
  success: { color: 'success' },
  error: { color: 'error' },
  info: { dimColor: true },
}

export function statusRow(ui: Ui, view: CheckpointView, actions: PaneActions) {
  const { Box, Text, Button } = ui
  const status = view.status
  if (status === null) return null
  const look = STATUS_LOOK[status.tone]
  const glyph = { busy: '◐', success: '✓', error: '✕', info: '›' }[status.tone]
  const redo = status.redo

  return (
    <Box flexDirection="row" columnGap={1} alignItems="center">
      <Text {...look}>{glyph}</Text>
      <Text>{status.text}</Text>
      {redo !== undefined && <Button key="cp-redo" plain hotkey="y" label={words().redo} onPress={() => actions.onUndo(redo)} />}
    </Box>
  )
}

export function paneTree(ui: Ui, view: CheckpointView, opts: PaneOpts) {
    if (!opts.look.isRich) return textPane(ui, view, opts)
  const frame: Frame = { width: svgWidth(opts.look.columns, WIDTH), mode: opts.look.theme.mode }
  const count = view.entries.length
  const said = words()
  const turns = view.entries.filter(entry => titleOf(entry, opts.meta).title !== said.beforeUndo).length
  const lead = count === 0 ? { lead: said.emptyLead, rest: said.emptyRest, joiner: ' · ' } : { lead: said.turnsSaved(turns), rest: '' }
  // The lead already counts the turns, and the first row says how old the newest is: the meta only counts the points
  // when a safety one is among them. No running age in the drawing either, so its frame holds (DESIGN.md §5).
  const meta = turns === count ? '' : said.hubDetail(count)
  const head = headSvg(frame, { label: said.title, meta, ...lead })

  // The undo's file list can be the page's last lines: room kept under it, so a card under its last name is whole.
  const hasCards = opts.files !== undefined && view.pending !== null && view.pending.files.length > 0
  return cardColumn(ui, { rowGap: 1, paddingBottom: hasCards ? CARD_ROOM : 0 }, [
    picture(ui, head, 'cp-head', { shows: { lead, turns, count, frame } }),
    statusRow(ui, view, opts.actions),
    view.pending !== null && confirmCard(ui, view.pending, opts),
    view.pending === null && count > 0 && timeline(ui, view, opts),
  ])
}
