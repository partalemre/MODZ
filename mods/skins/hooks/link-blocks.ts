// Which parts of a reply the skin draws itself so its links can wear their colours (kit/link-kind.ts), and which keep
// the app's own markdown. Block by block, as the table cards do: a block with a link is drawn row by row when every
// line in it is plain words, emphasis, code and links (inline.ts); any other block is handed to `Markdown` as
// written. Whatever a separate block could not draw the same way (a reference link, HTML, an indented fence, a block
// that carries on a list item) leaves the whole reply to the app: null.
import { parseInline } from './inline'
import type { Piece } from './inline'

/** One drawn line: its list marker (or none), how far in it sits, its runs. */
export type Row = { indent: number; marker: string; pieces: Piece[] }

export type Block = { kind: 'markdown'; text: string } | { kind: 'rows'; rows: Row[] }

// As the table cards: past this the reply keeps the app's drawing, well inside one drawing's 100000 characters.
const MAX_TEXT = 9000
const HINT = /\]\(|<[a-z][a-z0-9+.-]*:|https?:\/\/|www\./i
// What one block cannot draw apart from the rest of the reply.
const WHOLE_ONLY = [/^ {0,3}\[[^\]]+\]:/m, /\[\^/, /^ {0,3}<[a-z/!?]/im, /^[ \t]+(```|~~~)/m]
const FENCE = /^(```|~~~)/
const LIST_ITEM = /^( *)([-*+]|(\d{1,9})[.)])( +)(.*)$/
// A heading, a quote, a table, a rule or a setext underline: drawn by the app alone.
const NOT_DRAWN = /^ {0,3}(#{1,6}(\s|$)|>|\||(\*\s*){3,}$|(-\s*){3,}$|(_\s*){3,}$|=+\s*$)|^\s*\|?\s*:?-+:?\s*\|/
// A link the `Markdown` element would draw as text: a path with no web or file scheme.
const RELATIVE_LINK = /\]\(\s*<?(?!(?:https?|file|mailto):)/i
const HARD_BREAK = /( {2,}|\\)$/
const BULLETS = ['•', '◦', '▪'] as const

type Lists = Map<number, number | null>

// The marker a list item shows: bullets by depth, numbers counted on from the first item at that depth.
function markerOf(lists: Lists, indent: number, number: string | undefined): string {
  for (const deeper of [...lists.keys()].filter(at => at > indent)) lists.delete(deeper)
  const depth = [...lists.keys()].filter(at => at < indent).length
  const before = lists.get(indent)
  let count: number | null = null
  if (number !== undefined) count = typeof before === 'number' ? before + 1 : Number(number)
  lists.set(indent, count)

  return count === null ? (BULLETS[depth % BULLETS.length] ?? '•') : `${count}.`
}

type Reading = { lists: Lists; contentIndent: number }

function rowOf(line: string, reading: Reading): Row | null {
  const text = line.replace(HARD_BREAK, '')
  const item = LIST_ITEM.exec(text)
  if (item !== null) {
    const [, spaces = '', mark = '', number, gap = '', content = ''] = item
    reading.contentIndent = spaces.length + mark.length + gap.length
    // A task item (`- [x] done`) is a checkbox in the app's drawing.
    const pieces = /^\[[ xX]\]( |$)/.test(content) ? null : parseInline(content)

    return pieces === null ? null : { indent: spaces.length, marker: markerOf(reading.lists, spaces.length, number), pieces }
  }
  const pieces = parseInline(text.trimStart())

  return pieces === null ? null : { indent: reading.contentIndent, marker: '', pieces }
}

// A block's rows, or null where a line is one the skin does not draw.
function rowsOf(block: string, reading: Reading): Row[] | null {
  const lines = block.split('\n')
  if (lines.some(line => NOT_DRAWN.test(line))) return null
  if (!LIST_ITEM.test(lines[0] ?? '')) {
    reading.lists.clear()
    reading.contentIndent = 0
  }
  const rows = lines.map(line => rowOf(line, reading))

  return rows.every((row): row is Row => row !== null) ? rows : null
}

// The reply cut at blank lines, a fence kept whole with its blank lines; null while a fence is still open.
function chunksOf(text: string): string[] | null {
  const chunks: string[] = []
  let current: string[] = []
  let fence: string | null = null
  for (const line of text.split('\n')) {
    const mark = FENCE.exec(line)?.[1]
    if (fence !== null || mark !== undefined) {
      current.push(line)
      if (fence === null) fence = mark ?? null
      else if (line.trim() === fence) fence = null
    } else if (line.trim() === '') {
      if (current.length > 0) chunks.push(current.join('\n'))
      current = []
    } else current.push(line)
  }
  if (current.length > 0) chunks.push(current.join('\n'))

  return fence === null ? chunks : null
}

const isOwnRows = (chunk: string): boolean => HINT.test(chunk) && !FENCE.test(chunk)

function blockOf(chunk: string, reading: Reading): Block | null {
  // A block that carries on a list item stands apart from it only in the app's own drawing.
  if (/^\s/.test(chunk) && !LIST_ITEM.test(chunk.split('\n')[0] ?? '')) return null
  const rows = isOwnRows(chunk) ? rowsOf(chunk, reading) : null
  if (rows !== null) return { kind: 'rows', rows }
  reading.lists.clear()

  return RELATIVE_LINK.test(chunk) ? null : { kind: 'markdown', text: chunk }
}

// Markdown blocks side by side go out as one, so the app spaces them as it always does.
function joined(blocks: readonly Block[]): Block[] {
  return blocks.reduce<Block[]>((out, block) => {
    const last = out.at(-1)
    if (block.kind === 'markdown' && last?.kind === 'markdown') return [...out.slice(0, -1), { kind: 'markdown', text: `${last.text}\n\n${block.text}` }]

    return [...out, block]
  }, [])
}

/** The reply as blocks, or null where it keeps the app's own drawing whole (no link to colour, or nothing safe). */
export function linkBlocks(text: string): Block[] | null {
  if (text.length > MAX_TEXT || !HINT.test(text) || WHOLE_ONLY.some(rule => rule.test(text))) return null
  const chunks = chunksOf(text)
  if (chunks === null) return null
  const reading: Reading = { lists: new Map(), contentIndent: 0 }
  const blocks = chunks.map(chunk => blockOf(chunk, reading))
  if (!blocks.every((block): block is Block => block !== null)) return null

  return blocks.some(block => block.kind === 'rows') ? joined(blocks) : null
}
