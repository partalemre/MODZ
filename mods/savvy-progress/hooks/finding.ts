// What a finished agent found, in its own first sentences: the report's opening with its markdown marks taken off,
// so the row says the result in words while the open card keeps the whole report.

const SENTENCES = 2
// A report that opens with one very long sentence still says it in a few lines; the card has the rest.
const MAX_CHARS = 280
const SENTENCE_END = /[.!?…](?=\s|$)/g

// A heading is a label, not a finding: it goes. Quotes, list marks, emphasis, inline code and a link's address:
// the words stay, the marks go.
const plainOf = (text: string): string =>
  text
    .split('\n')
    .filter(line => !/^\s*#{1,6}\s/.test(line))
    .map(line => line.replace(/^\s*(>\s*|[-*+]\s+|\d+[.)]\s+)/, '').trim())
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

/** The first sentences of a report, as plain words; empty when there is no report. */
export function findingOf(answer: string | undefined): string {
  const text = plainOf(answer ?? '')
  if (text === '') return ''
  const ends = [...text.matchAll(SENTENCE_END)].map(m => (m.index ?? 0) + 1)
  const end = ends[SENTENCES - 1] ?? text.length
  return atWord(text.slice(0, end), MAX_CHARS)
}
