import type { ReplayDiffLine } from '../types'
import { escape, measure, MONO_EM } from './ui/svg'
import { svgDoc } from './ui/theme'
import type { Theme } from './ui/theme'
import { upper } from './lang'
import { words } from './words'
import type { Words } from './words'

export const MAX_DIFF_LINES = 12
const CODE_SIZE = 12.5
const CHAR = CODE_SIZE * MONO_EM
const ROW_H = 20
const PAD_Y = 6
const SIGN_X = 12
const CODE_X = 28
const LEGEND_GAP = 18
const SWATCH = 11
const TAB = '  '
const CODE_PAD_RIGHT = 12
// A line goes on in at most this many rows; the last is cut with "…".
const WRAP_ROWS_MAX = 4

const TINT: Record<string, string> = { '-': 'var(--danger-t)', '+': 'var(--ok-t)' }
const WORD: Record<string, string> = { '-': 'var(--danger-l)', '+': 'var(--ok-l)' }
const SIGN: Record<string, string> = { '-': '−', '+': '+' }
const SIGN_CLS: Record<string, string> = { '-': 'f-danger', '+': 'f-ok' }

export type DiffModel = { lines: ReplayDiffLine[]; width: number; theme: Theme }
export type DiffDrawing = { source: string; height: number; hidden: number }

// A line wider than the pane goes on in the rows under it, so the drawing keeps the pane's width and its text its
// size: a wider drawing was shrunk to fit its frame by the desktop, small and with blank room above and below it.
// A row breaks after a space when one sits in its second half, past the line's indentation (a break inside it
// would leave a row of blanks beside the +/- mark), else mid-word. `from` is where its characters start.
type Piece = { text: string; from: number }

// A cut never splits an emoji's two halves (a UTF-16 surrogate pair).
const isHighHalf = (text: string, at: number): boolean => /[\uD800-\uDBFF]/.test(text.charAt(at))
const whole = (text: string, end: number): number => (end > 0 && end < text.length && isHighHalf(text, end - 1) ? end - 1 : end)

function rowEnd(plain: string, at: number, maxChars: number): number {
  const cut = whole(plain, Math.min(plain.length, at + maxChars))
  if (cut >= plain.length) return cut
  const space = plain.lastIndexOf(' ', cut - 1)
  const indent = plain.search(/\S/)

  return space > at + maxChars / 2 && space > indent ? space + 1 : Math.max(cut, at + 1)
}

export function piecesOf(text: string, maxChars: number): Piece[] {
  const plain = text.replace(/\t/g, TAB)
  const rows: Piece[] = []
  let at = 0
  while (at < plain.length && rows.length < WRAP_ROWS_MAX) {
    const end = rowEnd(plain, at, maxChars)
    rows.push({ text: plain.slice(at, end), from: at })
    at = end
  }
  const last = rows.at(-1)
  if (last === undefined) return [{ text: '', from: 0 }]
  if (at < plain.length) last.text = `${last.text.slice(0, whole(last.text, maxChars - 1))}…`

  return rows
}

// The changed words' tint on one row of the line, the row holding its characters from `from` on.
function wordRect(line: ReplayDiffLine, y: number, row: { from: number; chars: number }): string {
  if (line.span === undefined) return ''
  const start = Math.max(0, Math.min(line.span.start - row.from, row.chars))
  const end = Math.max(0, Math.min(line.span.end - row.from, row.chars))
  if (end <= start) return ''

  return `<rect x="${CODE_X + start * CHAR - 1}" y="${y + 2}" width="${(end - start) * CHAR + 2}" height="${ROW_H - 4}" rx="3" fill="${WORD[line.op]}"/>`
}

function diffRow(line: ReplayDiffLine, y: number, inner: { width: number; maxChars: number }): { svg: string; rows: number } {
  if (line.op === '~') return { svg: `<text x="${CODE_X}" y="${y + 14}" class="lo micro">⋯</text>`, rows: 1 }
  const pieces = piecesOf(line.t, inner.maxChars)
  const isKept = line.op === ' '
  const code = pieces.map((piece, k) => {
    const rowY = y + k * ROW_H
    const word = isKept ? '' : wordRect(line, rowY, { from: piece.from, chars: piece.text.length })

    return `${word}<text x="${CODE_X}" y="${rowY + 14.5}" class="mono ${isKept ? 'lo' : 'hi'}" font-size="${CODE_SIZE}" xml:space="preserve">${escape(piece.text)}</text>`
  })
  if (isKept) return { svg: code.join(''), rows: pieces.length }
  const tint = `<rect x="1" y="${y}" width="${inner.width - 2}" height="${ROW_H * pieces.length}" fill="${TINT[line.op]}"/>`
  const sign = `<text x="${SIGN_X}" y="${y + 14.5}" class="mono ${SIGN_CLS[line.op]}" font-size="${CODE_SIZE}">${SIGN[line.op]}</text>`

  return { svg: `${tint}${sign}${code.join('')}`, rows: pieces.length }
}

type Swatch = { label: (w: Words) => string; svg: (x: number, y: number) => string }

const SWATCHES: Swatch[] = [
  { label: w => w.removed, svg: (x, y) => `<rect x="${x + 0.5}" y="${y + 0.5}" width="${SWATCH - 1}" height="${SWATCH - 1}" rx="2.5" fill="var(--danger-t)" stroke="var(--danger-l)"/>` },
  { label: w => w.added, svg: (x, y) => `<rect x="${x + 0.5}" y="${y + 0.5}" width="${SWATCH - 1}" height="${SWATCH - 1}" rx="2.5" fill="var(--ok-t)" stroke="var(--ok-l)"/>` },
  {
    label: w => w.changedWord,
    svg: (x, y) => `<rect x="${x}" y="${y}" width="${SWATCH / 2}" height="${SWATCH}" fill="var(--danger-l)"/><rect x="${x + SWATCH / 2}" y="${y}" width="${SWATCH / 2}" height="${SWATCH}" fill="var(--ok-l)"/>`,
  },
  { label: w => w.unchanged, svg: (x, y) => `<rect x="${x + 0.5}" y="${y + 0.5}" width="${SWATCH - 1}" height="${SWATCH - 1}" rx="2.5" fill="none" stroke="var(--line2)"/>` },
]

// The swatches in one row, or two when the pane is narrow.
function legend(width: number, top: number): { svg: string; height: number } {
  let x = 0
  let y = top
  const w = words()
  const parts = SWATCHES.map(item => {
    const label = item.label(w)
    const itemWidth = SWATCH + 6 + measure(label, 11.5)
    if (x > 0 && x + itemWidth > width) {
      x = 0
      y += LEGEND_GAP
    }
    const svg = `${item.svg(x, y)}<text x="${x + SWATCH + 6}" y="${y + 9.5}" class="lo" font-size="11.5">${escape(label)}</text>`
    x += itemWidth + 16

    return svg
  })

  return { svg: parts.join(''), height: y - top + SWATCH }
}

// The diff as one drawing, as wide as the pane: tinted rows, the changed words on a stronger tint, then the legend.
function noteOf(shownCount: number, hidden: number): string {
  const w = words()
  if (shownCount === 0) return `${upper(w.noLineChanges.slice(0, 1))}${w.noLineChanges.slice(1)}.`

  return hidden > 0 ? w.moreLines(hidden) : ''
}

export function diffSvg(model: DiffModel): DiffDrawing {
  const shown = model.lines.slice(0, MAX_DIFF_LINES)
  // A `⋯` gap marker is not a line of the file: it is never counted as one.
  const hidden = model.lines.slice(MAX_DIFF_LINES).filter(line => line.op !== '~').length
  const extra = hidden > 0 || shown.length === 0 ? 1 : 0
  const width = model.width
  const inner = { width, maxChars: Math.max(1, Math.floor((width - CODE_X - CODE_PAD_RIGHT) / CHAR)) }
  const rows: string[] = []
  let used = 0
  for (const line of shown) {
    const row = diffRow(line, PAD_Y + used * ROW_H, inner)
    rows.push(row.svg)
    used += row.rows
  }
  const boxH = PAD_Y * 2 + (used + extra) * ROW_H
  const tail = PAD_Y + used * ROW_H + 14
  const note = noteOf(shown.length, hidden)
  const noteSvg = note === '' ? '' : `<text x="${CODE_X}" y="${tail}" class="lo" font-size="11.5">${note}</text>`
  const box = `<rect x="0.5" y="0.5" width="${width - 1}" height="${boxH - 1}" rx="8" fill="var(--inset)" stroke="var(--line)"/>`
  const key = legend(width, boxH + 14)
  const height = boxH + 14 + key.height + 2
  const body = `${box}<g>${rows.join('')}</g>${noteSvg}${key.svg}`

  return { source: svgDoc({ width, height, theme: model.theme }, body), height, hidden }
}
