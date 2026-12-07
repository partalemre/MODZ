import { ageText } from './age'
import { isTurnName, turnName } from './kit/turn-name'
import { lang } from './lang'
import { escape, fit, measure, wrap } from './ui/svg'
import { svgDoc } from './ui/theme'
import type { Theme } from './ui/theme'
import { words } from './words'
import type { ReplaySession, ReplayTurnRow } from '../types'

// The desktop drawings of the two lists the pane browses: a head (headline, one or two lines under it) and a note.
// The rows are text with their own buttons (lists.tsx); the words they say are built here.

export type Drawing = { source: string; height: number; alt: string }
export type ListHead = { width: number; theme: Theme; title: string; meta: string; lines: string[]; quote?: string }

const TITLE_SIZE = 13
const META_SIZE = 12
const LINE_H = 18
const NOTE_SIZE = 13
const NOTE_LINES_MAX = 3

// The headline with its meta on the right, the quoted title (italic) and the facts lines.
export function headSvg(head: ListHead): Drawing {
  const metaWidth = head.meta === '' ? 0 : measure(head.meta, META_SIZE) + 12
  const quote = head.quote === undefined || head.quote === '' ? '' : `<text x="0" y="42" class="mid" font-size="12.5" font-style="italic">${escape(fit(`“${head.quote}”`, head.width, 12.5))}</text>`
  const top = quote === '' ? 40 : 62
  const lines = head.lines.map((line, n) => `<text x="0" y="${top + n * LINE_H}" class="label lo">${escape(fit(line, head.width, META_SIZE))}</text>`)
  const body = [
    `<text x="0" y="20" class="headline hi">${escape(fit(head.title, head.width - metaWidth, 17))}</text>`,
    head.meta === '' ? '' : `<text x="${head.width}" y="20" text-anchor="end" class="label lo">${escape(head.meta)}</text>`,
    quote,
    ...lines,
  ]
  const last = head.lines.length > 0 ? top + (head.lines.length - 1) * LINE_H : top - LINE_H - 2
  const height = last + 8

  return { source: svgDoc({ width: head.width, height, theme: head.theme }, body.join('')), height, alt: [head.title, head.quote ?? '', ...head.lines].filter(Boolean).join('. ') }
}

// A lead line and a sentence under it: loading, nothing to read, nothing edited.
export function noteSvg(note: { width: number; theme: Theme; lead: string; rest: string }): Drawing {
  const rest = wrap(note.rest, { width: note.width, size: NOTE_SIZE, maxLines: NOTE_LINES_MAX })
  const lead = `<text x="0" y="16" class="title hi">${escape(fit(note.lead, note.width, TITLE_SIZE))}</text>`
  const lines = rest.map((part, n) => `<text x="0" y="${16 + (n + 1) * LINE_H}" class="mid" font-size="${NOTE_SIZE}">${escape(part)}</text>`)
  const height = 22 + rest.length * LINE_H

  return { source: svgDoc({ width: note.width, height, theme: note.theme }, lead + lines.join('')), height, alt: [note.lead, note.rest].filter(Boolean).join('. ') }
}

// What the person typed is quoted; a turn the app started (a finished helper, a notice) is named plainly, unquoted.
export function turnTitle(row: ReplayTurnRow): string {
  if (row.ask === '') return words().untitled
  const name = turnName(row.ask, lang())

  return isTurnName(name) ? name : `“${name}”`
}

// "Turn 3 · 4 edits · 3 files · 2h ago" under the prompt that started the turn.
export const turnMeta = (row: ReplayTurnRow, now: number): string =>
  [words().turnN(row.n), words().editsAndFiles(row.edits, row.files), ageText(row.at, now)].filter(Boolean).join(' · ')

export function sessionFacts(row: ReplaySession): string {
  const w = words()
  if (row.isUnreadable === true) return w.unreadable
  if (row.turns === null || row.edits === null) return w.reading
  const facts = row.edits === 0 ? `${w.turnCount(row.turns)} · ${w.noEdits}` : w.turnsAndEdits(row.turns, row.edits)

  return row.isCut ? `${facts} · ${w.cut}` : facts
}
