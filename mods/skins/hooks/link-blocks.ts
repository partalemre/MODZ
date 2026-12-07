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
// A line break the model wrote: two spaces or a `\` at the end of a line another line follows. On the last line a
// `\` is just a `\`, and trailing spaces are dropped.
const HARD_BREAK = /( {2,}|\\)$/
const TRAILING_SPACES = / +$/
// More than four spaces after a marker make the item's text code in CommonMark.
const MAX_GAP = 4
const BULLETS = ['•', '◦', '▪'] as const

// The list items still open, outermost first: where each one's text starts, its count, its delimiter.
type Open = { content: number; count: number | null; delimiter: string }

type Reading = { open: Open[] }

// The marker a list item shows. An item sits inside the open item whose text column it reaches; else it is a sibling
// of the item it closes, and a numbered sibling with the same delimiter counts on from it.
function markerOf(reading: Reading, item: { indent: number; mark: string; gap: number; number: string | undefined }): string {
  let sibling: Open | undefined
  while ((reading.open.at(-1)?.content ?? -1) > item.indent) sibling = reading.open.pop()
  const depth = reading.open.length
  const delimiter = item.mark.slice(-1)
  let count: number | null = null
  if (item.number !== undefined) count = typeof sibling?.count === 'number' && sibling.delimiter === delimiter ? sibling.count + 1 : Number(item.number)
  reading.open.push({ content: item.indent + item.mark.length + item.gap, count, delimiter })

  return count === null ? (BULLETS[depth % BULLETS.length] ?? '•') : `${count}.`
}

function rowOf(line: string, reading: Reading, isLast: boolean): Row | null {
  const text = line.replace(isLast ? TRAILING_SPACES : HARD_BREAK, '')
  const item = LIST_ITEM.exec(text)
  if (item !== null) {
    const [, spaces = '', mark = '', number, gap = '', content = ''] = item
    // A task item (`- [x] done`) is a checkbox in the app's drawing.
    if (gap.length > MAX_GAP || /^\[[ xX]\]( |$)/.test(content)) return null
    const pieces = parseInline(content)
    const marker = markerOf(reading, { indent: spaces.length, mark, gap: gap.length, number })

    return pieces === null ? null : { indent: spaces.length, marker, pieces }
  }
  const pieces = parseInline(text.trimStart())

  return pieces === null ? null : { indent: reading.open.at(-1)?.content ?? 0, marker: '', pieces }
}

// A block's rows, or null where a line is one the skin does not draw.
function rowsOf(block: string, reading: Reading): Row[] | null {
  const lines = block.split('\n')
  if (lines.some(line => NOT_DRAWN.test(line))) return null
  if (!LIST_ITEM.test(lines[0] ?? '')) reading.open = []
  const rows = lines.map((line, i) => rowOf(line, reading, i === lines.length - 1))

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

// An item that opens a block of its own (a heading, a quote, a table, a task box): only the app draws those.
const BLOCK_IN_ITEM = /^\s*(?:[-*+]|\d+[.)])\s+(?:#{1,6}\s|>|\||\[[ xX]\]\s)/m

// `isInRun`: an item of a spaced-out list some other item of which holds a link: drawn as rows too, so the list is
// one drawing and counts on.
function blockOf(chunk: string, reading: Reading, isInRun: boolean): Block | null {
  // A block that carries on a list item stands apart from it only in the app's own drawing.
  if (/^\s/.test(chunk) && !LIST_ITEM.test(chunk.split('\n')[0] ?? '')) return null
  const rows = isOwnRows(chunk) || (isInRun && !FENCE.test(chunk) && !BLOCK_IN_ITEM.test(chunk)) ? rowsOf(chunk, reading) : null
  if (rows !== null) return { kind: 'rows', rows }
  reading.open = []

  return RELATIVE_LINK.test(chunk) ? null : { kind: 'markdown', text: chunk }
}

const isListChunk = (chunk: string | undefined): boolean => LIST_ITEM.test(chunk?.split('\n')[0] ?? '')

// The chunks that are items of one spaced-out list (list chunks side by side) in which some item holds a link.
function linkedRuns(chunks: readonly string[]): boolean[] {
  const marks = chunks.map(() => false)
  let from = 0
  while (from < chunks.length) {
    let to = from
    while (to < chunks.length && isListChunk(chunks[to])) to++
    if (to > from && chunks.slice(from, to).some(isOwnRows)) marks.fill(true, from, to)
    from = Math.max(to, from + 1)
  }

  return marks
}

// One list cut between the skin's rows and the app's markdown: the app would count the part it draws from one again.
function isListSplit(chunks: readonly string[], blocks: readonly Block[]): boolean {
  return blocks.some((block, i) => {
    if (block.kind !== 'markdown' || !isListChunk(chunks[i])) return false
    const neighbours = [i - 1, i + 1].filter(at => blocks[at]?.kind === 'rows' && isListChunk(chunks[at]))

    return neighbours.length > 0
  })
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
  const reading: Reading = { open: [] }
  const runs = linkedRuns(chunks)
  const blocks = chunks.map((chunk, i) => blockOf(chunk, reading, runs[i] === true))
  if (!blocks.every((block): block is Block => block !== null) || isListSplit(chunks, blocks)) return null

  return blocks.some(block => block.kind === 'rows') ? joined(blocks) : null
}
