import { isRootedPath, slashed } from './kit/os-path'

// Reading a shell line closely enough to find each command in it: quoted text, a backslash's
// next character and a heredoc's body are text, never a separator or a command. A `$( … )` or
// backticks are one word of their line; the command inside is read on its own (`substitutions`).

const HEREDOC = /^<<-?\s*(['"]?)([A-Za-z0-9_.-]+)\1/
// How far past `<<` a delimiter is looked for, so a long line is never copied to read one.
const HEREDOC_SCAN = 256
// Redirect targets that keep nothing: writing there loses no file.
const HARMLESS_TARGET = /^\/dev\/(?:null|zero|stdout|stderr|tty|fd\/\d+)$/
// Temp folders, as written or as the shell will fill them in: nothing there is the person's work.
export const TEMP_PATH = /^(?:\/tmp|\/private\/tmp|\/var\/folders|\$\{?TMPDIR\}?|\$\{?TE?MP\}?)\/|^(?!.*\.\.)(?:[A-Za-z]:|\/[a-z])[\\/][Uu]sers[\\/][^\\/]+[\\/][Aa]pp[Dd]ata[\\/][Ll]ocal[\\/][Tt]emp[\\/]/
const WORD_END = /[\s;|&<>()]/

/** `\rm` skips aliases, `/bin/rm` and `C:\\Git\\usr\\bin\\rm.exe` name a path; all are still rm. */
export const commandName = (word: string): string => (slashed(word).replace(/^\\/, '').split('/').pop() ?? '').replace(/\.exe$/i, '')

/** A folder a later `cd arg` moves to, given the folder so far (null = the session folder). */
export function joinDir(dir: string | null, arg: string | undefined): string {
  if (arg === undefined || arg === '~' || isRootedPath(arg) || arg.startsWith('~/')) {
    return arg ?? '~'
  }

  return dir ? `${dir}/${arg}` : arg
}

/** Splits one segment into words, honouring quotes. Good enough to read flags and paths. */
export function tokenize(text: string): string[] {
  const words: string[] = []
  for (const match of text.matchAll(/"((?:[^"\\]|\\.)*)"|'([^']*)'|(\S+)/g)) {
    words.push(match[1] ?? match[2] ?? match[3] ?? '')
  }

  return words
}

/** Where the quoted, escaped or substituted text starting at `at` ends (the index after it), or -1 when `at` starts none. */
function opaqueEnd(text: string, at: number): number {
  const c = text[at]
  if (c === '\\') return at + 2
  if (c === "'") return closeAt(text, at + 1, "'")
  if (c === '"') return closeAt(text, at + 1, '"')
  if (c === '`') return closeAt(text, at + 1, '`')
  if (c !== '$' || text[at + 1] !== '(') return -1

  return parenEnd(text, at + 1)
}

/** The index after the `)` closing the `(` at `open`; a heredoc inside is skipped whole, so its quotes stay text. */
function parenEnd(text: string, open: number): number {
  let depth = 0
  const pending: string[] = []
  for (let i = open; i < text.length; i += 1) {
    if (text[i] === '\n' && pending.length > 0) {
      i = skipBodies(text, i + 1, pending.splice(0)) - 1
      continue
    }
    const heredoc = heredocAt(text, i)
    const inner = text[i] === '(' || text[i] === ')' ? -1 : opaqueEnd(text, i)
    if (heredoc !== null) {
      pending.push(heredoc.delimiter)
      i += heredoc.length - 1
    } else if (inner > i) i = inner - 1
    else if (text[i] === '(') depth += 1
    else if (text[i] === ')' && --depth === 0) return i + 1
  }

  return text.length
}

// Inside double quotes a `$( … )` or backticks still run, and their own quotes don't close the outer ones.
function closeAt(text: string, from: number, quote: string): number {
  for (let i = from; i < text.length; i += 1) {
    const isSubstitution = quote === '"' && (text[i] === '`' || (text[i] === '$' && text[i + 1] === '('))
    if (text[i] === '\\' && quote !== "'") i += 1
    else if (isSubstitution) i = opaqueEnd(text, i) - 1
    else if (text[i] === quote) return i + 1
  }

  return text.length
}

/** A heredoc's `<<DELIM` at `at` (not a `<<<` here-string): its delimiter, whether it is quoted, and how long the operator is. */
function heredocAt(text: string, at: number): { delimiter: string; isQuoted: boolean; length: number } | null {
  if (!text.startsWith('<<', at) || text[at - 1] === '<' || text[at + 2] === '<') return null
  const found = HEREDOC.exec(text.slice(at, at + HEREDOC_SCAN))

  return found === null ? null : { delimiter: found[2] ?? '', isQuoted: found[1] !== '', length: found[0].length }
}

/** The index after the last heredoc body that starts at `from`. */
function skipBodies(text: string, from: number, delimiters: string[]): number {
  let at = from
  for (const delimiter of delimiters) {
    while (at < text.length) {
      const end = text.indexOf('\n', at)
      const line = text.slice(at, end === -1 ? text.length : end)
      at = end === -1 ? text.length : end + 1
      if (line.replace(/^\t+/, '').trimEnd() === delimiter) break
    }
  }

  return at
}

// A `#` that starts a word starts a comment; an apostrophe in it opens no quote.
const isCommentAt = (text: string, at: number): boolean => text[at] === '#' && (at === 0 || /[\s;&|]/.test(text[at - 1] ?? ''))

/** A separator at `at`: its length, or 0. `>&`, `&>`, `>|` and `|&`'s `&` belong to redirects and pipes. */
function separatorAt(text: string, at: number): number {
  const two = text.slice(at, at + 2)
  if (two === '&&' || two === '||' || two === '|&') return 2
  const c = text[at]
  const before = text[at - 1]
  if (c === ';' || c === '\n') return 1
  if (c === '|') return before === '>' ? 0 : 1
  if (c === '&') return before === '>' || before === '<' || text[at + 1] === '>' ? 0 : 1

  return 0
}

// One command of a line: whether a pipe feeds it, and the bodies of its unquoted heredocs, whose `$( … )` run.
export type Part = { text: string; isPiped: boolean; bodies: string[] }

/** Splits a command line at `&&`, `||`, `;`, `|`, `&` and newlines outside quotes; heredoc bodies are dropped. */
export function splitCommands(command: string): string[] {
  return splitParts(command).map(part => part.text)
}

/** splitCommands, with what each command is fed: a pipe, and its heredocs' bodies the shell expands. */
export function splitParts(command: string): Part[] {
  const parts: Part[] = []
  const pending: { delimiter: string; isQuoted: boolean }[] = [] // heredocs whose bodies start after the next newline
  let start = 0
  let isPiped = false
  for (let i = 0; i < command.length; i += 1) {
    const end = opaqueEnd(command, i)
    if (end > i) {
      i = end - 1
      continue
    }
    if (isCommentAt(command, i)) {
      const newline = command.indexOf('\n', i)
      i = (newline === -1 ? command.length : newline) - 1
      continue
    }
    const heredoc = heredocAt(command, i)
    if (heredoc !== null) {
      pending.push(heredoc)
      i += heredoc.length - 1
      continue
    }
    const size = separatorAt(command, i)
    if (size === 0) continue
    const hasBodies = command[i] === '\n' && pending.length > 0
    const next = hasBodies ? skipBodies(command, i + 1, pending.map(each => each.delimiter)) : i + size
    const bodies = hasBodies && pending.some(each => !each.isQuoted) ? [command.slice(i + 1, next)] : []
    if (hasBodies) pending.splice(0)
    parts.push({ text: joined(command.slice(start, i)), isPiped, bodies })
    // A pipe at a line's end (a comment may follow it) feeds the command on the next line, as bash reads it.
    isPiped = (command[i] === '|' && command[i + 1] !== '|') || (isPiped && isBlank(command.slice(start, i)))
    start = next
    i = start - 1
  }
  parts.push({ text: joined(command.slice(start)), isPiped, bodies: [] })

  return parts.filter(part => !isBlank(part.text))
}

// Nothing but blanks, or a comment to the line's end: no command at all.
const isBlank = (text: string): boolean => text.trim() === '' || text.trim().startsWith('#')

// A backslash before a newline joins the two lines into one command.
const joined = (text: string): string => text.replace(/\\\n/g, ' ')

/** The word starting at `at` with its quotes taken off, and the index after it. */
function wordAt(text: string, at: number): { word: string; end: number } {
  let i = at
  while (i < text.length && !WORD_END.test(text[i] ?? '')) {
    const end = opaqueEnd(text, i)
    i = end > i ? end : i + 1
  }

  return { word: tokenize(text.slice(at, i)).join(''), end: i }
}

/** Files a segment truncates with `>`, `>|`, `2>` or `&>` (not `>>`, `>&2` or /dev/null). */
export function redirectTargets(segment: string): string[] {
  const targets: string[] = []
  for (let i = 0; i < segment.length; i += 1) {
    const end = opaqueEnd(segment, i)
    if (end > i) {
      i = end - 1
      continue
    }
    if (isCommentAt(segment, i)) break
    if (segment[i] !== '>' || segment[i - 1] === '<') continue
    const next = segment[i + 1]
    if (next === '>' || next === '&') {
      i += 1
      continue
    }
    let at = next === '|' ? i + 2 : i + 1
    while (segment[at] === ' ' || segment[at] === '\t') at += 1
    const { word, end: after } = wordAt(segment, at)
    if (word !== '' && !HARMLESS_TARGET.test(word) && !TEMP_PATH.test(word)) targets.push(word)
    i = after - 1
  }

  return targets
}

/** The command lines `$( … )` and backticks run in an unquoted heredoc's body, where quotes are only text. */
export function bodySubstitutions(body: string): string[] {
  const found: string[] = []
  for (let i = 0; i < body.length; i += 1) {
    const c = body[i]
    const isOpen = c === '`' || (c === '$' && body[i + 1] === '(' && body[i + 2] !== '(')
    if (c === '\\') i += 1
    else if (isOpen) {
      const end = opaqueEnd(body, i)
      const closer = c === '`' ? '`' : ')'
      found.push(body.slice(i + (c === '`' ? 1 : 2), body[end - 1] === closer ? end - 1 : end))
      i = end - 1
    }
  }

  return found
}

/** The command lines `$( … )` and backticks run, inside double quotes too; single quotes, `\\$(` and `$(( … ))` stay text. */
export function substitutions(text: string): string[] {
  const found: string[] = []
  let isDouble = false
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i]
    const isOpen = c === '`' || (c === '$' && text[i + 1] === '(')
    const isArithmetic = c === '$' && text[i + 2] === '('
    if (c === '\\') i += 1
    else if (c === '"') isDouble = !isDouble
    else if (!isDouble && c === "'") i = closeAt(text, i + 1, "'") - 1
    else if (!isDouble && isCommentAt(text, i)) break
    else if (isOpen) {
      const end = opaqueEnd(text, i)
      const closer = c === '`' ? '`' : ')'
      if (!isArithmetic) found.push(text.slice(i + (c === '`' ? 1 : 2), text[end - 1] === closer ? end - 1 : end))
      i = end - 1
    }
  }

  return found
}
