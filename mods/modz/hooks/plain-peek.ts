// What a step shows while the pointer rests on it (rule E, 2026-12-06): the changed place of an edited file, the
// first lines of a new one, the whole command behind a sentence and what it printed, the lines a read took, what a
// search found (2026-12-06: the owner asked for more on hover). Built when the row is drawn, from the call's own input
// and output (no hook runs on hover), and kept small: at most 12 lines of at most 76 cells. Never a secret: a card whose
// path or words look like one is replaced by a line saying so.
import type { Lang } from './kit/lang'
import { outputText } from './plain-detail'

export type PeekTone = 'removed' | 'added' | 'plain' | 'quiet'
export type PeekLine = { text: string; tone: PeekTone }
/** `head`: the quiet first line. `lines`: the body, each with its tone. */
export type Peek = { head: string; lines: PeekLine[] }

const ROWS = 12
const CELLS = 76
const BODY = ROWS - 1

const WORDS = {
  en: {
    changed: (n: number) => `${n} ${n === 1 ? 'line' : 'lines'} changed`,
    created: (n: number) => `new file · ${n} ${n === 1 ? 'line' : 'lines'}`,
    range: (from: number, to: number) => (from === to ? `line ${from}` : `lines ${from}–${to}`),
    from: (from: number) => `from line ${from}`,
    more: (n: number) => `… +${n} more ${n === 1 ? 'line' : 'lines'}`,
    secret: 'may hold a secret, no preview',
    printed: 'output',
    failed: 'failed',
    read: (n: number) => `${n} ${n === 1 ? 'line' : 'lines'} read`,
    found: (n: number) => `${n} ${n === 1 ? 'result' : 'results'}`,
  },
  tr: {
    changed: (n: number) => `${n} satır değişti`,
    created: (n: number) => `yeni dosya · ${n} satır`,
    range: (from: number, to: number) => (from === to ? `satır ${from}` : `satır ${from}–${to}`),
    from: (from: number) => `satır ${from} ve sonrası`,
    more: (n: number) => `… +${n} satır daha`,
    secret: 'gizli olabilir, önizleme yok',
    printed: 'çıktı',
    failed: 'hata verdi',
    read: (n: number) => `${n} satır okundu`,
    found: (n: number) => `${n} sonuç`,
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

const fieldsOf = (value: unknown): Record<string, unknown> => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {})
const textOf = (value: unknown): string => (typeof value === 'string' ? value : '')
const linesOf = (text: string): string[] => (text === '' ? [] : text.replace(/\r/g, '').replace(/\t/g, '  ').split('\n'))

/** A line cut to the card's width, its end marked where it was cut. */
export const cut = (text: string, width = CELLS): string => ([...text].length > width ? `${[...text].slice(0, width - 1).join('')}…` : text)

// The head: a path that keeps its end (the file's name) and gives up its start, so the whole line fits the card.
function headOf(path: string, fact: string): string {
  const room = CELLS - [...` · ${fact}`].length
  const short = [...path].length > room ? `…${[...path].slice(-(room - 1)).join('')}` : path

  return `${short} · ${fact}`
}

// The lines both sides share at the start and the end are context, not the change: only the changed place is shown.
function changedPart(before: string[], after: string[]): { removed: string[]; added: string[] } {
  let start = 0
  while (start < before.length && start < after.length && before[start] === after[start]) start++
  let end = 0
  while (end < before.length - start && end < after.length - start && before[before.length - 1 - end] === after[after.length - 1 - end]) end++

  return { removed: before.slice(start, before.length - end), added: after.slice(start, after.length - end) }
}

// Removed lines first, then added ones, each side kept to its share of the room; what is left out is counted.
function diffBody(removed: string[], added: string[], lang: Lang): PeekLine[] {
  const room = removed.length + added.length > BODY ? BODY - 1 : BODY
  const half = Math.ceil(room / 2)
  const shownRemoved = Math.min(removed.length, Math.max(half, room - added.length))
  const shownAdded = Math.min(added.length, room - shownRemoved)
  const hidden = removed.length + added.length - shownRemoved - shownAdded
  const lines: PeekLine[] = [
    ...removed.slice(0, shownRemoved).map(line => ({ text: cut(`- ${line}`), tone: 'removed' as const })),
    ...added.slice(0, shownAdded).map(line => ({ text: cut(`+ ${line}`), tone: 'added' as const })),
  ]

  return hidden > 0 ? [...lines, { text: WORDS[lang].more(hidden), tone: 'plain' }] : lines
}

function editPeek(path: string, edits: readonly Record<string, unknown>[], lang: Lang): Peek {
  const parts = edits.map(edit => changedPart(linesOf(textOf(edit.old_string)), linesOf(textOf(edit.new_string))))
  const removed = parts.flatMap(part => part.removed)
  const added = parts.flatMap(part => part.added)
  const changed = parts.reduce((sum, part) => sum + Math.max(part.removed.length, part.added.length), 0)

  return { head: headOf(path, WORDS[lang].changed(changed)), lines: diffBody(removed, added, lang) }
}

// A body of plain lines, long ones wrapped (a command) or cut (a file), with what did not fit counted.
function plainBody(lines: string[], lang: Lang, opts: { isWrapped: boolean; rows?: number }): PeekLine[] {
  const max = opts.rows ?? BODY
  const rows = opts.isWrapped ? lines.flatMap(line => (line === '' ? [''] : (line.match(new RegExp(`.{1,${CELLS}}`, 'gu')) ?? [line]))) : lines.map(line => cut(line))
  const room = rows.length > max ? max - 1 : max
  const shown = rows.slice(0, room).map(text => ({ text, tone: 'plain' as const }))

  return rows.length > room ? [...shown, { text: WORDS[lang].more(rows.length - room), tone: 'plain' }] : shown
}

// A read's own number prefix ("  12\t", "12→") is the file's, not its words; linesOf has made the tab two spaces.
const NUMBERED = /^\s*\d+(→| {2})/
const readLines = (output: unknown): string[] => {
  const file = fieldsOf(fieldsOf(output).file)

  // Only the numbered text form carries the prefix: a file's own content keeps a line that merely starts with a number.
  return typeof file.content === 'string' ? linesOf(file.content) : linesOf(outputText(output)).map(line => line.replace(NUMBERED, ''))
}

function readPeek(path: string, fields: Record<string, unknown>, output: unknown, lang: Lang): Peek | null {
  const offset = typeof fields.offset === 'number' ? fields.offset : undefined
  const limit = typeof fields.limit === 'number' ? fields.limit : undefined
  const lines = output === undefined ? [] : readLines(output)
  if (offset === undefined && limit === undefined && lines.length === 0) return null
  const from = offset ?? 1
  const range = limit === undefined ? (offset === undefined ? WORDS[lang].read(lines.length) : WORDS[lang].from(from)) : WORDS[lang].range(from, from + limit - 1)

  return { head: headOf(path, range), lines: plainBody(lines, lang, { isWrapped: false }) }
}

// The command whole, then what it printed under a quiet line, each kept to its share of the card.
const COMMAND_ROWS = 4
function bashPeek(fields: Record<string, unknown>, call: PeekCall, lang: Lang): Peek {
  const description = textOf(fields.description).trim()
  const command = plainBody(linesOf(textOf(fields.command)), lang, { isWrapped: true, rows: COMMAND_ROWS })
  const printed = call.output === undefined ? [] : linesOf(outputText(call.output).trimEnd())
  if (printed.length === 0) return { head: cut(description), lines: command }
  const label = { text: call.isErrored === true ? WORDS[lang].failed : WORDS[lang].printed, tone: 'quiet' as const }
  const body = plainBody(printed, lang, { isWrapped: false, rows: BODY - command.length - 1 })

  return { head: cut(description), lines: [...command, label, ...body] }
}

// What a search found: its first results, counted.
function searchPeek(fields: Record<string, unknown>, output: unknown, lang: Lang): Peek | null {
  const found = output === undefined ? [] : linesOf(outputText(output).trim()).filter(line => line !== '')
  const pattern = textOf(fields.pattern)
  if (found.length === 0 || pattern === '') return null

  return { head: cut(`${pattern} · ${WORDS[lang].found(found.length)}`), lines: plainBody(found, lang, { isWrapped: false }) }
}

// Every string a call's card could show, for the secret check.
const shownOf = (fields: Record<string, unknown>): string[] =>
  ['file_path', 'notebook_path', 'old_string', 'new_string', 'content', 'command', 'description'].map(key => textOf(fields[key]))
    .concat((Array.isArray(fields.edits) ? fields.edits : []).flatMap(edit => [textOf(fieldsOf(edit).old_string), textOf(fieldsOf(edit).new_string)]))

type PeekCall = { tool: string; input: unknown; output?: unknown; isErrored?: boolean }

/** The card for one call, or null when the call has nothing more to show than its row. */
export function peekOf(call: PeekCall, lang: Lang): Peek | null {
  const fields = fieldsOf(call.input)
  const path = textOf(fields.file_path)
  const peek = cardOf(call, fields, lang)
  if (peek === null) return null
  const shown = [...shownOf(fields), ...peek.lines.map(line => line.text)]

  return isSecret(shown) ? { head: WORDS[lang].secret, lines: [] } : peek
}

function cardOf(call: PeekCall, fields: Record<string, unknown>, lang: Lang): Peek | null {
  const { tool } = call
  const path = textOf(fields.file_path)
  if (tool === 'Edit' && path !== '') return editPeek(path, [fields], lang)
  if (tool === 'MultiEdit' && path !== '' && Array.isArray(fields.edits)) return editPeek(path, fields.edits.map(fieldsOf), lang)
  if (tool === 'Write' && path !== '') {
    const lines = linesOf(textOf(fields.content))

    return { head: headOf(path, WORDS[lang].created(lines.length)), lines: plainBody(lines, lang, { isWrapped: false }) }
  }
  if (tool === 'Bash' && textOf(fields.command) !== '') return bashPeek(fields, call, lang)
  if (tool === 'Grep' || tool === 'Glob') return searchPeek(fields, call.output, lang)

  return tool === 'Read' && path !== '' ? readPeek(path, fields, call.output, lang) : null
}
