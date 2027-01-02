// The detail card's small tools (plain-peek.ts and its parts): reading a call's fields, and keeping lines to the
// card's width and length, cut only with an ellipsis, what is left out counted.
import type { Lang } from './kit/lang'
import { outputText } from './plain-detail'
import type { PeekLine } from './plain-peek'

/** A card's lines are at most this many cells. */
export const CELLS = 76

const MORE = {
  en: (n: number) => `… +${n} more ${n === 1 ? 'line' : 'lines'}`,
  tr: (n: number) => `… +${n} satır daha`,
}
export const moreLines = (n: number, lang: Lang): string => MORE[lang === 'tr' ? 'tr' : 'en'](n)

export const fieldsOf = (value: unknown): Record<string, unknown> => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {})
export const textOf = (value: unknown): string => (typeof value === 'string' ? value : '')
export const linesOf = (text: string): string[] => (text === '' ? [] : text.replace(/\r/g, '').replace(/\t/g, '  ').split('\n'))
export const outputOf = (output: unknown): string => (output === undefined ? '' : outputText(output))

/** A line cut to the card's width, its end marked where it was cut. */
export const cut = (text: string, width = CELLS): string => ([...text].length > width ? `${[...text].slice(0, width - 1).join('').trimEnd()}…` : text)

/** A long line broken at its spaces into rows of the card's width, at most `max` of them, the last marked if cut. */
export function wrapped(line: string, max: number, width = CELLS): string[] {
  const rows: string[] = []
  let row = ''
  for (const word of line.split(' ')) {
    const next = row === '' ? word : `${row} ${word}`
    if ([...next].length <= width || row === '') row = next
    else {
      rows.push(row)
      row = word
    }
  }
  rows.push(row)
  const kept = rows.slice(0, max).map(one => cut(one, width))
  if (rows.length > max) kept[max - 1] = `${[...(kept[max - 1] ?? '')].slice(0, width - 1).join('')}…`

  return kept
}

/** Lines kept to their first and last, what lies between counted in a quiet line. */
export function ends(lines: readonly PeekLine[], keep: { head: number; tail: number }, lang: Lang): PeekLine[] {
  if (lines.length <= keep.head + keep.tail + 1) return [...lines]
  const hidden = lines.length - keep.head - keep.tail

  return [...lines.slice(0, keep.head), { text: moreLines(hidden, lang), tone: 'quiet' }, ...lines.slice(-keep.tail)]
}
