// What a finished agent found, in its own first sentence: the report's opening with its markdown marks taken off and
// its file paths said by the file's name, so the row says the result in one short line while the open card keeps
// the whole report.

const SENTENCES = 1
// A report that opens with one very long sentence still says it in two lines; the card has the rest.
const MAX_CHARS = 200
// A path: one that starts at a root ("/Users/me/kanit/rapor.md", "~/x/y", "./a/b"), never inside an address
// ("https://…"), or a relative one of two folders or more that ends in a file's extension ("mods/a/rows.tsx").
// A date ("05/12/2026") or a list of words ("tr/en/ru") is no path.
const ROOTED = /(?<![\p{L}\p{N}_.:/-])(?:~|\.{1,2})?\/(?:[\p{L}\p{N}_.@*{},-]+\/)+[\p{L}\p{N}_.@*{},-]+/gu
const RELATIVE = /(?<![\p{L}\p{N}_.:/-])(?:[\p{L}\p{N}_.@-]+\/){2,}[\p{L}\p{N}_@-]+\.[\p{L}\p{N}]+/gu

const fileName = (path: string): string => path.split('/').filter(Boolean).at(-1) ?? path

/** The text with each file path said by its file name: what a one-line row has room for. */
export const shortenPaths = (text: string): string => text.replace(ROOTED, fileName).replace(RELATIVE, fileName)
const SENTENCE_END = /[.!?…](?=\s|$)/g

// A heading is a label, not a finding: it goes. Quotes, list marks, emphasis, inline code and a link's address:
// the words stay, the marks go.
const plainOf = (text: string): string =>
  text
    .split('\n')
    .filter(line => !/^\s*#{1,6}\s/.test(line))
    // A numbered item written in bold ("**1. Why**") loses its number too: left in, the finding read "1." (2026-12-08).
    .map(line => line.replace(/^\s*(>\s*|[-*+]\s+|(\*\*|__)?\d+[.)]\s+)/, '').trim())
    .filter(line => line !== '' && !/^(```|---|\|)/.test(line))
    .join(' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__|`)/g, '')
    .replace(/\s+/g, ' ')
    .trim()

// Cut at the last space before the limit, never inside a word.
const atWord = (text: string, max: number): string => {
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  const space = cut.lastIndexOf(' ')
  return `${(space > 0 ? cut.slice(0, space) : cut).replace(/[,;:]$/, '')}…`
}

/** The first sentence of a report, as plain words; empty when there is no report. */
export function findingOf(answer: string | undefined): string {
  const text = shortenPaths(plainOf(answer ?? ''))
  if (text === '') return ''
  const ends = [...text.matchAll(SENTENCE_END)].map(m => (m.index ?? 0) + 1)
  const end = ends[SENTENCES - 1] ?? text.length
  return atWord(text.slice(0, end), MAX_CHARS)
}

// A run of letters with no space longer than this cannot wrap and would push the pane's words past its edge.
const LONG_RUN = /[^\s]{28,}/g
const WRAP_AFTER = /([/,_=&])/g
const ZERO_WIDTH_SPACE = '​'

/** The text with a break chance after each slash and comma of a very long run (a path, a list of files), so it wraps. */
export const breakable = (text: string): string => text.replace(LONG_RUN, run => run.replace(WRAP_AFTER, `$1${ZERO_WIDTH_SPACE}`))

export type Fold = { text: string; isFolded: boolean }

const BRIEF_LINES = 3
const BRIEF_CHARS = 240

/** A task's first lines, cut at a sentence end where one comes late enough, else at a word: what the card shows folded. */
export function briefFold(brief: string): Fold {
  const lines = brief.split('\n').filter(line => line.trim() !== '')
  const head = lines.slice(0, BRIEF_LINES).join('\n')
  if (head.length <= BRIEF_CHARS && lines.length <= BRIEF_LINES) return { text: brief, isFolded: false }
  if (head.length <= BRIEF_CHARS) return { text: head, isFolded: true }
  const ends = [...head.slice(0, BRIEF_CHARS).matchAll(SENTENCE_END)].map(m => (m.index ?? 0) + 1)
  const end = ends.at(-1) ?? 0
  return { text: end > BRIEF_CHARS / 2 ? head.slice(0, end) : atWord(head, BRIEF_CHARS), isFolded: true }
}

const REPORT_CHARS = 420
const REPORT_BLOCKS = 3

/** A report's first blocks (paragraphs, lists, a table or a fence kept whole), what the card shows folded. */
export function reportFold(report: string): Fold {
  const blocks: string[] = []
  for (const part of report.trim().split(/\n\s*\n/)) {
    const last = blocks.at(-1)
    // A fence opened and not yet closed swallows the blank lines inside it.
    const isOpenFence = last !== undefined && (last.match(/^```/gm)?.length ?? 0) % 2 === 1
    if (isOpenFence) blocks[blocks.length - 1] = `${last}\n\n${part}`
    else blocks.push(part)
  }
  const kept: string[] = []
  let size = 0
  for (const block of blocks) {
    if (kept.length > 0 && (size + block.length > REPORT_CHARS || kept.length >= REPORT_BLOCKS)) break
    kept.push(block)
    size += block.length
  }
  return kept.length < blocks.length ? { text: kept.join('\n\n'), isFolded: true } : { text: report, isFolded: false }
}
