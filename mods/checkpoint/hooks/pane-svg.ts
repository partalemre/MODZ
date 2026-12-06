import { bar, fileBadge, fit, fitStart, line, measure, monogram, rect, runs, svgDoc, text, wrap } from './svg'
import type { Font, Ink } from './svg'
import type { Mode } from './tidemark'
import type { CheckpointMeta, PendingUndo, UndoFile } from '../types'
import { words } from './words'

// The pane's vector parts: the header, a timeline row's mark (its dot on the rail) and tool chips, and the confirm
// card's heading and diffstat. A row's words are text (pane.tsx). Colour is kept for state: the newest checkpoint's
// dot, the diff's counts and a file the undo deletes; the rest is ink.

export type Drawing = { source: string; width: number; height: number; alt: string }
export type Frame = { width: number; mode: Mode }
export type RowSpec = { meta: CheckpointMeta; isNewest: boolean; isFirst: boolean; isLast: boolean }
// `label` names the drawing for a reader only: the pane's own title already says it to the eye.
export type HeadSpec = { label: string; meta: string; lead: string; rest: string; joiner?: string }

const HEAD_LEAD_Y = 18
const HEAD_PAD_BOTTOM = 6
const SUB_LINE_H = 18
const LEAD: Font = { size: 16, weight: 600 }
const SUB: Font = { size: 12 }
const LABEL_LINES = 2

const drawing = (frame: Frame, spec: { height: number; body: string; alt: string }): Drawing =>
  ({ source: svgDoc({ width: frame.width, height: spec.height, mode: frame.mode, body: spec.body }), width: frame.width, height: spec.height, alt: spec.alt })

// The lines under the headline: `rest` when it does not fit beside the lead, then the meta line.
function headLines(room: number, spec: HeadSpec): { inline: string; sub: { text: string; ink: Ink }[] } {
  const joiner = spec.joiner ?? ' '
  const isRestInline = spec.rest === '' || measure(`${spec.lead}${joiner}${spec.rest}`, LEAD) <= room
  const rest = isRestInline ? [] : wrap(spec.rest, room, { font: SUB, maxLines: LABEL_LINES }).map(part => ({ text: part, ink: 'mid' as Ink }))
  const meta = spec.meta === '' ? [] : [{ text: fit(spec.meta, room, SUB), ink: 'lo' as Ink }]

  return { inline: isRestInline && spec.rest !== '' ? `${joiner}${spec.rest}` : '', sub: [...rest, ...meta] }
}

// The headline and the meta under it: the opening of the pane and of the confirm card.
export function headSvg(frame: Frame, spec: HeadSpec): Drawing {
  const room = frame.width
  const lines = headLines(room, spec)
  const lead = fit(spec.lead, room, LEAD)
  const subs = lines.sub.map((part, index) => text({ ...SUB, x: 0, y: HEAD_LEAD_Y + SUB_LINE_H * (index + 1), text: part.text, ink: part.ink }))
  const body = runs({ x: 0, y: HEAD_LEAD_Y, size: LEAD.size, parts: [{ text: lead, ink: 'hi', weight: LEAD.weight }, { text: lines.inline, ink: 'mid', weight: 500 }] })
    + subs.join('')
  const height = HEAD_LEAD_Y + SUB_LINE_H * lines.sub.length + HEAD_PAD_BOTTOM
  const meta = spec.meta === '' ? '' : ` · ${spec.meta}`
  const rest = spec.rest === '' ? '' : `${spec.joiner ?? ' '}${spec.rest}`

  return drawing(frame, { height, body, alt: `${spec.label}: ${spec.lead}${rest}${meta}` })
}

// A row's mark: its dot on the rail, the dot on the row's first line (the button's height), the rail drawn tall and
// clipped by the row's box so it reaches the next row whatever the words' height.
const DOT_X = 8
const DOT_Y = 15
export const RAIL_W = 16
export const RAIL_H = 400
const CHIP = 16
const CHIP_GAP = 4

function dotOf(spec: RowSpec): string {
  const { meta } = spec
  // A safety snapshot is a kind, not a state: its shape tells it apart, not a colour.
  if (meta.isSafety === true) return rect({ x: DOT_X - 3.5, y: DOT_Y - 3.5, w: 7, h: 7, rx: 1.5, fill: 'card', stroke: 'lo' })
  if (meta.isUndone === true) return `<circle cx="${DOT_X}" cy="${DOT_Y}" r="4" stroke-dasharray="2 1.6" style="fill:var(--card);stroke:var(--lo)"/>`
  if (spec.isNewest) return `<circle cx="${DOT_X}" cy="${DOT_Y}" r="4" style="fill:var(--kiln)"/>`

  return `<circle cx="${DOT_X}" cy="${DOT_Y}" r="4" style="fill:var(--strong)"/>`
}

// The rail stops short of the dot on both sides: the dot's fill is an alpha ink now (rule B), so it no longer hides a
// line drawn through it.
const DOT_CLEAR = 6

function railOf(spec: RowSpec): string {
  const above = spec.isFirst ? '' : line({ x1: DOT_X, y1: 0, x2: DOT_X, y2: DOT_Y - DOT_CLEAR, ink: 'line' })
  const below = spec.isLast ? '' : line({ x1: DOT_X, y1: DOT_Y + DOT_CLEAR, x2: DOT_X, y2: RAIL_H, ink: 'line' })

  return above + below
}

/** The files count beside the chips, as text: "+3 files". */
export const filesText = (meta: CheckpointMeta): string => (meta.files === undefined || meta.files === 0 ? '' : words().files(meta.files))

// The row's mark: its dot on the rail; the words beside it are text (pane.tsx).
export function railSvg(frame: Frame, spec: RowSpec): Drawing {
  return drawing({ ...frame, width: RAIL_W }, { height: RAIL_H, body: railOf(spec) + dotOf(spec), alt: spec.meta.isUndone === true ? words().undone : '' })
}

// The tools a turn used, as monogram chips; null when it used none.
export function chipsSvg(frame: Frame, meta: CheckpointMeta): Drawing | null {
  const tools = meta.tools ?? []
  if (tools.length === 0) return null
  const width = tools.length * (CHIP + CHIP_GAP) - CHIP_GAP

  return drawing({ ...frame, width }, { height: CHIP, body: tools.map((glyph, index) => monogram({ x: index * (CHIP + CHIP_GAP), y: 0, glyph })).join(''), alt: words().tools(tools) })
}

const META: Font = { size: 11, isMono: true }
const STAT_LINE_Y = 17
const STAT_NOTE_Y = 37
const STAT_BAR_W = 60
const STAT_GAP = 12
const FILE_X = 34
const FILE_ROW_H = 24
const FILE_ROW_TALL = 38
const FILE_NAME: Font = { size: 12.5 }
const FILE_DIR: Font = { size: 11 }
const TAG: Font = { size: 11 }

const countsOf = (file: UndoFile): string => `+${file.added} −${file.removed}`
const rightOfFile = (file: UndoFile): number => measure(countsOf(file), META) + (file.isRemoved ? measure(words().willDelete, TAG) + STAT_GAP : 0)
const fileFits = (frame: Frame, file: UndoFile): boolean => FILE_X + measure(file.path, FILE_NAME) + STAT_GAP + rightOfFile(file) <= frame.width

// One file of the undo: on one line when its whole path fits, else its name over its folder.
function fileRow(frame: Frame, file: UndoFile, at: { y: number; isTall: boolean }): string {
  const countsW = measure(countsOf(file), META)
  const room = frame.width - FILE_X - STAT_GAP - rightOfFile(file)
  const cut = file.path.lastIndexOf('/')
  const name = at.isTall && cut >= 0 ? file.path.slice(cut + 1) : file.path
  const folder = at.isTall && cut >= 0 ? file.path.slice(0, cut + 1) : ''
  const tag = file.isRemoved ? text({ ...TAG, x: frame.width - countsW - STAT_GAP, y: at.y + 15, text: words().willDelete, ink: 'flare', anchor: 'end' }) : ''
  const under = folder === '' ? '' : text({ ...FILE_DIR, x: FILE_X, y: at.y + 30, text: fitStart(folder, frame.width - FILE_X, FILE_DIR), ink: 'lo' })

  return fileBadge({ x: 0, y: at.y + 3, path: file.path })
    + text({ ...FILE_NAME, x: FILE_X, y: at.y + 15, text: fitStart(name, room, FILE_NAME), ink: 'hi' })
    + under + tag
    + runs({ x: frame.width - countsW, y: at.y + 15, size: META.size, parts: [{ text: `+${file.added}`, ink: countInk(file.added, 'moss'), isMono: true }, { text: ` −${file.removed}`, ink: countInk(file.removed, 'flare'), isMono: true }] })
}

// A zero count is meta, not a change: it stays text.lo.
const countInk = (count: number, ink: Ink): Ink => (count === 0 ? 'lo' : ink)

const MORE_H = 22

// The files the card has no row for, counted as the terminal card counts them.
function moreOf(pending: PendingUndo, y: number): { svg: string; height: number; text: string } {
  const more = pending.restore + pending.remove - pending.files.length
  if (more <= 0) return { svg: '', height: 0, text: '' }
  const said = words().moreFiles(more)

  return { svg: text({ size: 11.5, x: FILE_X, y: y + 15, text: said, ink: 'lo' }), height: MORE_H, text: said }
}

// "+42 −17" with a bar and what the undo does, then up to five files with their own counts.
export function diffstatSvg(frame: Frame, pending: PendingUndo): Drawing {
  const total = pending.added + pending.removed
  const sumFont: Font = { size: 13, isMono: true }
  const summary = runs({ x: 0, y: STAT_LINE_Y, size: sumFont.size, parts: [{ text: `+${pending.added}`, ink: 'moss', weight: 650, isMono: true }, { text: ` −${pending.removed}`, ink: 'flare', weight: 650, isMono: true }] })
  const sumW = measure(`+${pending.added} −${pending.removed}`, sumFont) + STAT_GAP
  const blocks = bar({ x: sumW, y: STAT_LINE_Y - 8, width: STAT_BAR_W, height: 6, total: Math.max(1, total), parts: [{ value: pending.added, ink: 'moss' }, { value: pending.removed, ink: 'flare' }] })
  const parts = [words().toRestore(pending.restore), pending.remove > 0 ? words().toDelete(pending.remove) : ''].filter(part => part !== '').join(' · ')
  const noteX = sumW + STAT_BAR_W + STAT_GAP
  const isNoteBeside = noteX + measure(parts, { size: 11.5 }) <= frame.width
  const note = text({ size: 11.5, x: isNoteBeside ? noteX : 0, y: isNoteBeside ? STAT_LINE_Y : STAT_NOTE_Y, text: parts, ink: 'lo' })
  const statH = (isNoteBeside ? STAT_LINE_Y : STAT_NOTE_Y) + 13
  const isTall = pending.files.some(file => !fileFits(frame, file))
  const rowH = isTall ? FILE_ROW_TALL : FILE_ROW_H
  const files = pending.files.map((file, index) => fileRow(frame, file, { y: statH + index * rowH, isTall }))
  const more = moreOf(pending, statH + pending.files.length * rowH)
  const height = statH + pending.files.length * rowH + more.height
  const listed = [...pending.files.map(file => file.path), ...(more.text === '' ? [] : [more.text])].join(', ')

  return drawing(frame, { height, body: summary + blocks + note + files.join('') + more.svg, alt: `+${pending.added} −${pending.removed} ${words().lines}, ${parts}: ${listed}` })
}
