// What a step's detail card holds (opened by its row's "Ayrıntı" control, 2026-12-07): what was done, to what and how
// it ended, then in parts what was run and what came back, the changed lines of a file, what a read or a search found,
// who a helper agent was. Built when the row is drawn, from the call's own input and output (no model call), and
// bounded: every line at most CELLS cells, cut only with an ellipsis, each part a few lines. Never a secret: a card
// whose path or words look like one says so and shows nothing of it, and offers nothing to copy.
import type { Lang } from './kit/lang'
import { GLYPH } from './kit/icons'
import { KIND_ICON, kindOf, kindWord } from './kit/plain'
import { outputText } from './plain-detail'
import { CELLS, cut, ends, fieldsOf, linesOf, moreLines, textOf, wrapped } from './plain-peek-util'
import { agentPeek } from './plain-peek-agent'
import type { AgentFacts } from './plain-peek-agent'
import { changePeek } from './plain-peek-change'

export type PeekTone = 'removed' | 'added' | 'plain' | 'quiet' | 'error'
/** `num`: the line's number in its file, drawn dim before it; `label`: a quiet word before it ("Süre"). */
export type PeekLine = { text: string; tone: PeekTone; num?: number; label?: string }
/** A titled part of the card; `isCode`: set in the app's code type (a command). */
export type PeekPart = { title: string; lines: PeekLine[]; isCode?: boolean }
export type PeekEnd = 'done' | 'failed' | 'stopped' | 'live'
/** The file a change touched, with how many lines it gained and lost. */
export type PeekFile = { name: string; path: string; added: number; removed: number }
/** `head`: the kind of work, in words (the row over the card already says the step's sentence); `mark`: its glyph;
 *  `fact`: a quiet count beside how it ended; `copy`: the command, for the card's copy button. */
export type Peek = { head: string; mark: string; fact: string; end: PeekEnd; parts: PeekPart[]; file?: PeekFile; copy?: string }
export type PeekCall = { tool: string; input: unknown; output?: unknown; isErrored?: boolean; isRunning?: boolean; isInterrupted?: boolean }

// A command keeps this many rows; what it printed its first and last lines; a read or a search its first finds.
const COMMAND_ROWS = 6
const OUTPUT = { head: 3, tail: 2 }
const FOUND_ROWS = 5
// A row of a command is broken at its spaces into this many rows at most; a sought pattern is shown this long; a read's
// line gives this many cells to its number.
const COMMAND_LINE_ROWS = 2
const PATTERN_CELLS = 40
const NUMBER_CELLS = 6

const WORDS = {
  en: {
    command: 'Command', result: 'What came back', nothing: 'printed nothing', found: 'Found', lines: 'Lines',
    secret: 'may hold a secret, nothing shown',
    read: (n: number) => `${n} ${n === 1 ? 'line' : 'lines'}`,
    range: (from: number, to: number) => (from === to ? `line ${from}` : `lines ${from}–${to}`),
    hits: (n: number) => `${n} ${n === 1 ? 'match' : 'matches'}`,
    sought: (what: string) => `for “${what}”`,
    printed: (n: number) => `printed ${n} ${n === 1 ? 'line' : 'lines'}`,
  },
  tr: {
    command: 'Komut', result: 'Sonuç', nothing: 'hiçbir şey yazmadı', found: 'Bulunanlar', lines: 'Satırlar',
    secret: 'gizli bilgi olabilir, gösterilmiyor',
    read: (n: number) => `${n} satır`,
    range: (from: number, to: number) => (from === to ? `satır ${from}` : `satır ${from}–${to}`),
    hits: (n: number) => `${n} sonuç`,
    sought: (what: string) => `“${what}” için`,
    printed: (n: number) => `${n} satır çıktı`,
  },
}

// A secret file by its name, or a line that sets or sends a key, token, password or secret.
const SECRET_PATH = /(^|\/)\.env(\.|$)|\.(pem|key|p12|pfx)$|(^|\/)id_(rsa|dsa|ecdsa|ed25519)|credentials|secrets?\.(json|ya?ml|toml)$|\.netrc$/i
// An env-style NAME_WITH_KEY=…, or a code name that is a secret's own (apiKey, password) given a quoted value: plain
// code that only mentions a key (`key="plain-0"`, `const tokens = 3`, `author: 'x'`) is no secret.
const SECRET_ENV = /\b[A-Z0-9_]*(KEY|TOKEN|SECRET|PASSWORD|PASSWD)[A-Z0-9_]*\s*=/
const SECRET_QUOTED = /\b\w*(api_?key|access_?token|auth_?token|secret|password|passwd)\w*\s*[=:]\s*['"`][^'"`\s]{6,}/i
const SECRET_SHAPE = /authorization:|bearer\s+\S|--(token|password|api-key|secret)\b|-----BEGIN [A-Z ]*PRIVATE KEY|\b(sk|ghp|gho|xox[bp])[-_][\w-]{8,}/i

export const isSecret = (texts: readonly string[]): boolean => texts.some(text => SECRET_PATH.test(text) || SECRET_ENV.test(text) || SECRET_QUOTED.test(text) || SECRET_SHAPE.test(text))

export const endOf = (call: PeekCall): PeekEnd =>
  call.isInterrupted === true ? 'stopped' : call.isErrored === true ? 'failed' : call.isRunning === true || call.output === undefined ? 'live' : 'done'

// The card's head: the kind of work it was and its glyph, the first letter up.
function headOf(call: PeekCall, lang: Lang): { head: string; mark: string } {
  const kind = kindOf(call.tool, call.input)
  const word = kindWord(kind, lang)

  return { head: `${word.charAt(0).toLocaleUpperCase(lang)}${word.slice(1)}`, mark: GLYPH[KIND_ICON[kind]] }
}

// A line of what a command printed that says it failed takes the error tint.
const FAILED_LINE = /\b(error|errors|failed|failure|fail|fatal|exception|not ok)\b|✗|✘/i
const toned = (text: string, call: PeekCall): PeekLine => ({ text: cut(text), tone: FAILED_LINE.test(text) || (call.isErrored === true && text.startsWith('Error')) ? 'error' : 'plain' })

// The command as it was run: each line broken at its spaces, a long script (a heredoc's body) kept to its first rows
// and its last, the rest counted.
function commandPart(command: string, lang: Lang): PeekPart {
  const rows = linesOf(command.trimEnd()).flatMap(line => wrapped(line, COMMAND_LINE_ROWS)).map((text): PeekLine => ({ text, tone: 'plain' }))

  return { title: WORDS[lang].command, isCode: true, lines: ends(rows, { head: COMMAND_ROWS - 2, tail: 1 }, lang) }
}

function bashPeek(call: PeekCall, lang: Lang): Peek {
  const command = textOf(fieldsOf(call.input).command)
  const printed = call.output === undefined ? [] : linesOf(outputText(call.output).trim()).filter(line => line.trim() !== '')
  const said = printed.length === 0 ? [{ text: WORDS[lang].nothing, tone: 'quiet' as const }] : ends(printed.map(line => toned(line, call)), OUTPUT, lang)
  const result = call.output === undefined ? [] : [{ title: WORDS[lang].result, lines: said }]

  return { ...headOf(call, lang), fact: printed.length === 0 ? '' : WORDS[lang].printed(printed.length), end: endOf(call), parts: [commandPart(command, lang), ...result], copy: command }
}

// A read's own number prefix ("  12\t", "12→") is the file's, not its words; linesOf has made the tab two spaces.
const NUMBERED = /^\s*\d+(→| {2})/
const readLines = (output: unknown): string[] => {
  const file = fieldsOf(fieldsOf(output).file)

  return typeof file.content === 'string' ? linesOf(file.content) : linesOf(outputText(output)).map(line => line.replace(NUMBERED, ''))
}

function readPeek(call: PeekCall, lang: Lang): Peek {
  const fields = fieldsOf(call.input)
  const from = typeof fields.offset === 'number' ? fields.offset : 1
  const lines = call.output === undefined ? [] : readLines(call.output)
  const limit = typeof fields.limit === 'number' ? fields.limit : undefined
  const fact = limit !== undefined ? WORDS[lang].range(from, from + limit - 1) : lines.length > 0 ? WORDS[lang].read(lines.length) : ''
  const shown = lines.slice(0, FOUND_ROWS).map((text, i): PeekLine => ({ text: cut(text, CELLS - NUMBER_CELLS), tone: 'plain', num: from + i }))
  const rest = lines.length - shown.length
  const part = { title: WORDS[lang].lines, lines: rest > 0 ? [...shown, { text: moreLines(rest, lang), tone: 'quiet' as const }] : shown }

  return { ...headOf(call, lang), fact, end: endOf(call), parts: shown.length === 0 ? [] : [part] }
}

function searchPeek(call: PeekCall, lang: Lang): Peek {
  const found = call.output === undefined ? [] : linesOf(outputText(call.output).trim()).filter(line => line !== '')
  const pattern = textOf(fieldsOf(call.input).pattern)
  const fact = [pattern === '' ? '' : WORDS[lang].sought(cut(pattern, PATTERN_CELLS)), call.output === undefined ? '' : WORDS[lang].hits(found.length)].filter(Boolean).join(' · ')
  const shown = found.slice(0, FOUND_ROWS).map((text): PeekLine => ({ text: cut(text), tone: 'plain' }))
  const rest = found.length - shown.length
  const part = { title: WORDS[lang].found, lines: rest > 0 ? [...shown, { text: moreLines(rest, lang), tone: 'quiet' as const }] : shown }

  return { ...headOf(call, lang), fact, end: endOf(call), parts: shown.length === 0 ? [] : [part] }
}

// Every string a call's card could show, for the secret check.
const shownOf = (fields: Record<string, unknown>): string[] =>
  ['file_path', 'notebook_path', 'old_string', 'new_string', 'content', 'command', 'description'].map(key => textOf(fields[key]))
    .concat((Array.isArray(fields.edits) ? fields.edits : []).flatMap(edit => [textOf(fieldsOf(edit).old_string), textOf(fieldsOf(edit).new_string)]))

function cardOf(call: PeekCall, lang: Lang, agent: AgentFacts | undefined): Peek | null {
  const fields = fieldsOf(call.input)
  const head = { ...headOf(call, lang), end: endOf(call) }
  const isFile = textOf(fields.file_path) !== ''
  if ((call.tool === 'Edit' || call.tool === 'MultiEdit' || call.tool === 'Write') && isFile) return changePeek(call, lang, head)
  if (call.tool === 'Bash' && textOf(fields.command) !== '') return bashPeek(call, lang)
  if (call.tool === 'Grep' || call.tool === 'Glob') return searchPeek(call, lang)
  if (call.tool === 'Read' && isFile) return readPeek(call, lang)

  return call.tool === 'Agent' || call.tool === 'Task' ? agentPeek(call, lang, { ...head, agent }) : null
}

/** The card for one call, or null when the call has nothing more to show than its row. `agent`: what savvy-progress
 *  keeps of a helper agent's run (its cost, its thinking level), for an Agent call's card. */
export function peekOf(call: PeekCall, lang: Lang, agent?: AgentFacts): Peek | null {
  const peek = cardOf(call, lang, agent)
  if (peek === null) return null
  const shown = [...shownOf(fieldsOf(call.input)), ...peek.parts.flatMap(part => part.lines.map(line => line.text))]

  return isSecret(shown) ? { head: peek.head, mark: peek.mark, fact: WORDS[lang].secret, end: peek.end, parts: [] } : peek
}
