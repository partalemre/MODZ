// A line of a reply's markdown read into runs of text the skin can draw itself: plain words, bold, italic, struck,
// code, and links. Anything it cannot read for sure (an image, raw HTML, a reference link, emphasis it cannot pair)
// makes it give the line up (null), so the app's own drawing keeps it and nothing is drawn wrong.

export type Piece = { text: string; bold?: true; italic?: true; strike?: true; code?: true; href?: string }

type Style = Omit<Piece, 'text'>

const PUNCT = /[!-/:-@[-`{-~]/
const AUTOLINK = /^<([a-z][a-z0-9+.-]{1,31}:[^<>\s]*)>/i
const HTML_TAG = /^<\/?[a-z]/i
// GitHub-style bare links; a trailing mark is the sentence's, not the link's.
const BARE = /^https?:\/\/[^\s<]+/
const BARE_TAIL = /[?!.,:*_~'"]+$/
const ALNUM = /[\p{L}\p{N}]/u
const MARK_PUNCT = /[\p{P}\p{S}]/u
// An entity (`&amp;`, `&#123;`) the app draws as its character.
const ENTITY = /&(#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);/i
// GitHub links a bare address only at a line's start, after a space or after one of these.
const BARE_AFTER = new Set(['', '(', '*', '_', '~'])

const at = (src: string, i: number): string => src[i] ?? ''
const isSpace = (ch: string): boolean => ch === '' || /\s/.test(ch)
const isPunct = (ch: string): boolean => MARK_PUNCT.test(ch)
const canBareStart = (before: string): boolean => BARE_AFTER.has(before) || isSpace(before)

// CommonMark's flanking: whether a run of marks between `before` and `after` can open and can close emphasis.
function flanks(mark: string, before: string, after: string): { canOpen: boolean; canClose: boolean } {
  const isLeft = !isSpace(after) && (!isPunct(after) || isSpace(before) || isPunct(before))
  const isRight = !isSpace(before) && (!isPunct(before) || isSpace(after) || isPunct(after))
  if (mark !== '_') return { canOpen: isLeft, canClose: isRight }

  return { canOpen: isLeft && (!isRight || isPunct(before)), canClose: isRight && (!isLeft || isPunct(after)) }
}

function runOf(src: string, i: number): number {
  let n = 0
  while (src[i + n] === src[i]) n += 1

  return n
}

// The matching `]` of the `[` at `i`, past escapes and nested pairs; -1 when there is none.
function closeBracket(src: string, i: number): number {
  let depth = 0
  for (let j = i; j < src.length; j += 1) {
    if (src[j] === '\\') j += 1
    else if (src[j] === '[') depth += 1
    else if (src[j] === ']' && --depth === 0) return j
  }

  return -1
}

// `(dest)` right after a link's label: the target and where it ends; null where it holds a title or does not close.
function destOf(src: string, open: number): { href: string; end: number } | null {
  if (src[open + 1] === '<') {
    const close = src.indexOf('>', open + 2)

    return close > 0 && src[close + 1] === ')' ? { href: src.slice(open + 2, close), end: close + 2 } : null
  }
  let depth = 0
  for (let j = open + 1; j < src.length; j += 1) {
    const ch = src[j] ?? ''
    if (ch === '\\') j += 1
    else if (isSpace(ch)) return null
    else if (ch === '(') depth += 1
    else if (ch === ')' && depth-- === 0) return { href: src.slice(open + 1, j).replace(/\\(.)/g, '$1'), end: j + 1 }
  }

  return null
}

// A bare link with what GitHub leaves out of it: closing marks, and a `)` it did not open.
function bareAt(src: string, i: number): string | null {
  const found = BARE.exec(src.slice(i))?.[0]
  if (found === undefined) return null
  let url = found.replace(BARE_TAIL, '')
  while (url.endsWith(')') && url.split(')').length > url.split('(').length) url = url.slice(0, -1).replace(BARE_TAIL, '')

  return url
}

type Step = { pieces: Piece[]; end: number } | null | 'literal'

function codeAt(src: string, i: number, style: Style): Step {
  const n = runOf(src, i)
  const fence = '`'.repeat(n)
  let close = src.indexOf(fence, i + n)
  while (close > 0 && runOf(src, close) !== n) close = src.indexOf(fence, close + runOf(src, close))
  if (close < 0) return 'literal'
  const body = src.slice(i + n, close)
  // A mark in code may be what CommonMark pairs first; the skin cannot be sure which wins.
  if (/[*\]]/.test(body)) return null
  const text = body.trim() !== '' && body.length > 1 && body.startsWith(' ') && body.endsWith(' ') ? body.slice(1, -1) : body

  return { pieces: [{ ...style, code: true, text }], end: close + n }
}

function linkAt(src: string, i: number, style: Style): Step {
  const close = closeBracket(src, i)
  // `[x][y]` is a reference: its target lives elsewhere in the reply.
  if (close > 0 && src[close + 1] === '[') return null
  if (close < 0 || src[close + 1] !== '(') return 'literal'
  const dest = destOf(src, close + 1)
  if (dest === null || style.href !== undefined) return null
  const label = parseRun(src.slice(i + 1, close), { ...style, href: dest.href })

  return label === null ? null : { pieces: label, end: dest.end }
}

// The run that closes the one opening at `i`, as CommonMark would pair it; null where another run of the mark
// comes first (a nested or longer run), since the skin cannot be sure how they pair; 'none' where no later run can
// open or close at all, so this one is plain text.
function closerOf(src: string, i: number, n: number): number | 'none' | null {
  const mark = at(src, i)
  for (let j = src.indexOf(mark, i + n); j >= 0; j = src.indexOf(mark, j + runOf(src, j))) {
    const run = runOf(src, j)
    const { canOpen, canClose } = flanks(mark, at(src, j - 1), at(src, j + run))
    if (canClose && run === n) return j
    if (canClose || canOpen) return null
  }

  return 'none'
}

// `*`, `_` and `~~` pairs. A run that cannot open is plain text; one that opens with no sure closer gives the line
// up: CommonMark would still pair part of it, and the drawing would not match.
function emphasisAt(src: string, i: number, style: Style): Step {
  const mark = at(src, i)
  const n = runOf(src, i)
  // A lone `~` (a home folder) is a mark only where another one could close it.
  if (mark === '~' && n !== 2) return src.indexOf('~', i + n) < 0 ? 'literal' : null
  if (!flanks(mark, at(src, i - 1), at(src, i + n)).canOpen) return 'literal'
  const close = n > 3 ? null : closerOf(src, i, n)
  if (close === 'none') return 'literal'
  if (close === null) return null
  const inner: Style = mark === '~' ? { ...style, strike: true } : { ...style, ...(n !== 1 ? { bold: true } : {}), ...(n !== 2 ? { italic: true } : {}) }
  const pieces = parseRun(src.slice(i + n, close), inner)

  return pieces === null ? null : { pieces, end: close + n }
}

function angleAt(src: string, i: number, style: Style): Step {
  const auto = AUTOLINK.exec(src.slice(i))
  if (auto !== null && style.href === undefined) return { pieces: [{ ...style, href: auto[1], text: auto[1] ?? '' }], end: i + auto[0].length }

  return HTML_TAG.test(src.slice(i)) || /^<[!?]/.test(src.slice(i)) || /^<[^\s>]+@[^\s>]+>/.test(src.slice(i)) ? null : 'literal'
}

function stepAt(src: string, i: number, style: Style): Step {
  const ch = at(src, i)
  if (ch === '`') return codeAt(src, i, style)
  if (ch === '[') return linkAt(src, i, style)
  if (ch === '<') return angleAt(src, i, style)
  if (ch === '*' || ch === '_' || ch === '~') return emphasisAt(src, i, style)
  if (ch === '!' && at(src, i + 1) === '[') return null
  if (/^www\./i.test(src.slice(i)) && !ALNUM.test(at(src, i - 1))) return null
  const bare = ch === 'h' && canBareStart(at(src, i - 1)) && style.href === undefined ? bareAt(src, i) : null

  return bare === null ? 'literal' : { pieces: [{ ...style, href: bare, text: bare }], end: i + bare.length }
}

function parseRun(src: string, style: Style): Piece[] | null {
  const out: Piece[] = []
  let text = ''
  const flush = () => {
    if (text !== '') out.push({ ...style, text })
    text = ''
  }
  for (let i = 0; i < src.length; ) {
    const ch = at(src, i)
    if (ch === '\\' && PUNCT.test(at(src, i + 1))) {
      text += at(src, i + 1)
      i += 2
      continue
    }
    const step = stepAt(src, i, style)
    if (step === null) return null
    if (step === 'literal') {
      const n = '`*_~'.includes(ch) ? runOf(src, i) : 1
      text += src.slice(i, i + n)
      i += n
      continue
    }
    flush()
    out.push(...step.pieces)
    i = step.end
  }
  flush()

  return out
}

/** One line of inline markdown as runs, or null where the skin cannot be sure how the app would draw it. */
export const parseInline = (line: string): Piece[] | null => (ENTITY.test(line) ? null : parseRun(line, {}))

/** What the runs say, as a reader sees it. */
export const plainOf = (pieces: readonly Piece[]): string => pieces.map(piece => piece.text).join('')
