// MODZ kit — the scanner of the plain-language layer (plain-shell.ts): a shell command line cut into its steps,
// each step's words, and the command a step really runs once wrappers, settings and redirections come off. It reads
// the line as the shell does (quotes, escapes, groups, `$(…)`); what the command means is the other files' business.
import { own } from './plain-words'

// Words that only wrap the real command.
const WRAPPERS = new Set(['sudo', 'time', 'command', 'exec', 'nohup', 'env', 'timeout', 'nice', 'then', 'do', 'else', 'if', 'while', 'until', '!'])
// Each wrapper's options that take the next word (`sudo -u root rm`); `sudo -n rm` takes none, so one set for all
// would swallow the command. `timeout 200` and `nice 5`'s number is dropped apart (DURATION).
const NO_VALUES: ReadonlySet<string> = new Set()
const WRAPPER_VALUES: Readonly<Record<string, ReadonlySet<string>>> = {
  sudo: new Set(['-u', '-g', '-U', '-C', '-h', '-p', '-r', '-t', '-D', '-R', '-T']),
  env: new Set(['-u', '-C', '-S', '-P']),
  nice: new Set(['-n']),
  timeout: new Set(['-s', '-k']),
  exec: new Set(['-a']),
}
const DURATION = /^\d+(\.\d+)?[smhd]?$/

// `xargs -I {} rm {}`: options of xargs that take the next word; the command after them is the one run.
const XARGS_VALUES = new Set(['-I', '-n', '-P', '-L', '-s', '-d', '-E'])
// Global options of git that come before its verb (`git -C ../x status`); these take the next word.
const GIT_VALUES = new Set(['-C', '-c'])

export const base = (path: string): string => path.split('/').filter(Boolean).at(-1) ?? path
export const isFlag = (word: string): boolean => word.startsWith('-')

// A here-document's body is the script's text, not part of the command line.
const withoutHeredocs = (command: string): string => command.replace(/\\\n/g, ' ').replace(/<<-?\s*(['"]?)(\w+)\1[\s\S]*?\n\s*\2(?=\s|$)/g, '<<')

// `groups` holds each open bracket: true for one that keeps its text one word (`$(…)`, `${…}`, `<(…)`, `f() {…}`),
// false for a bare `(…)` or `{ …; }` group, whose steps are steps of the line.
type Scan = { quote: string; groups: boolean[] }

// A backslash escapes the quote after it unless it is itself escaped; inside '…' nothing is escaped.
const isEscaped = (line: string, i: number): boolean => {
  let count = 0
  while (line[i - 1 - count] === '\\') count += 1

  return count % 2 === 1
}
// `$(`, `${`, `<(`, `arr=(`, and the body of `f() {`.
const isKept = (line: string, i: number): boolean => /[$<>=)]\s*$/.test(line.slice(0, i))

// Whether the character at `i` stands outside quotes and kept brackets, moving the scan past it.
function isOpenAt(scan: Scan, line: string, i: number): boolean {
  const ch = line[i] ?? ''
  if (scan.quote !== '') {
    if (ch === scan.quote && (ch === "'" || !isEscaped(line, i))) scan.quote = ''

    return false
  }
  if ((ch === '"' || ch === "'" || ch === '`') && !isEscaped(line, i)) scan.quote = ch
  else if (ch === '(' || ch === '{') scan.groups.push(isKept(line, i) || scan.groups.includes(true))
  else if (ch === ')' || ch === '}') scan.groups.pop()

  return scan.quote === '' && !scan.groups.includes(true)
}

/** The line's steps, each a pipe of commands: `a && b | c` is `[[a], [b, c]]`. */
export function stepsOf(command: string): string[][] {
  const line = withoutHeredocs(command)
  const scan: Scan = { quote: '', groups: [] }
  const steps: string[][] = [[]]
  let word = ''
  const close = (isStepEnd: boolean): void => {
    steps.at(-1)?.push(word.trim())
    word = ''
    if (isStepEnd) steps.push([])
  }
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i] ?? ''
    const two = line.slice(i, i + 2)
    if (!isOpenAt(scan, line, i)) word += ch
    // `echo a \; b`: an escaped mark is part of the word, not a break between steps.
    else if (ch === '\\') { word += two; i += 1 }
    else if (two === '&&' || two === '||') { close(true); i += 1 }
    else if (ch === ';' || ch === '\n') close(true)
    else if (ch === '|') close(false)
    else if (ch === '&' && line[i - 1] !== '>' && line[i + 1] !== '>') close(true)
    else word += ch
  }
  close(false)

  return steps.map(pipe => pipe.filter(Boolean)).filter(pipe => pipe.length > 0)
}

// The words with their quotes still on, so a quoted `'>x'` is not taken for a redirection.
const rawWordsOf = (command: string): string[] => command.match(/(?:\$\([^)]*\)|"(?:\\.|[^"\\])*"|'[^']*'|\S)+/g) ?? []
const unquote = (word: string): string => word.replace(/^(['"])([\s\S]*)\1$/, '$2')

/** A command's words with quotes taken off; a quoted run with spaces stays one word. */
export function wordsOf(command: string): string[] {
  return rawWordsOf(command).map(unquote)
}

export type Call = { name: string; args: string[]; out: string }

// The file a `>` or `>>` writes to, with the redirections taken out of the words.
function splitRedirects(words: string[]): { kept: string[]; out: string } {
  const kept: string[] = []
  let out = ''
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i] ?? ''
    const match = /^\d?>>?(.*)$/.exec(word)
    if (match === null || word.includes('>&')) {
      if (!/^\d?[<>]/.test(word)) kept.push(word)
      continue
    }
    const target = match[1] || words[(i += 1)] || ''
    if (target !== '' && !target.startsWith('/dev/') && !target.startsWith('&')) out = target
  }

  return { kept, out }
}

// `time` is not glue but a wrapper: its options (`time -p make`) come off with it.
const GLUE = new Set(['', '!', 'if', 'then', 'else', 'elif', 'do', 'while', 'until'])

// `(cd x && rm y)`: the group's marks are not part of its first or last word.
const ungroup = (word: string): string => {
  const opened = word.replace(/^[({]+/, '')

  return /[({]/.test(opened) ? opened : opened.replace(/[)}]+$/, '')
}

// Drops the leading options of `words`, and the word after each option in `values`.
export function dropOptions(words: string[], values: ReadonlySet<string>): void {
  while (isFlag(words[0] ?? '')) if (values.has(words.shift() ?? '')) words.shift()
}

// `FOO=1 sudo -u x BAR=2 timeout 9 cmd`: settings, wrappers and their options come off until the command leads.
function unwrap(words: string[]): void {
  while (words.length > 0 && (WRAPPERS.has(words[0] ?? '') || /^\w+\+?=/.test(words[0] ?? ''))) {
    const wrapper = words.shift() ?? ''
    // `command -v x` asks whether x is installed; it does not run x.
    if (wrapper === 'command' && /^-[vV]$/.test(words[0] ?? '')) words.splice(0, 1, 'which')
    if (WRAPPERS.has(wrapper)) dropOptions(words, own(WRAPPER_VALUES, wrapper) ?? NO_VALUES)
    if ((wrapper === 'timeout' || wrapper === 'nice') && DURATION.test(words[0] ?? '')) words.shift()
  }
}

// The command a step really runs: `git -C x status` is git's `status`, `xargs -n1 rm` runs `rm`.
function realOf(name: string, args: string[]): { name: string; args: string[] } {
  const rest = [...args]
  if (base(name) === 'git') dropOptions(rest, GIT_VALUES)
  if (base(name) !== 'xargs') return { name, args: rest }
  dropOptions(rest, XARGS_VALUES)
  const [run, ...runArgs] = rest

  return run === undefined ? { name, args } : { name: run, args: runArgs }
}

/** The command one step of a pipe runs, with its own words and the file it writes to; null for none. */
export function callOf(command: string): Call | null {
  const { kept, out } = splitRedirects(rawWordsOf(command))
  // `(cd x && …)`, `{ …; }`, `if x; then y`: grouping marks and shell keywords are not the command.
  const words = kept.map(word => unquote(ungroup(word)))
  while (words.length > 0 && GLUE.has(words[0] ?? '')) words.shift()
  unwrap(words)
  const [first, ...args] = words

  return first === undefined || first.startsWith('#') ? null : { ...realOf(first, args), out: unquote(ungroup(out)) }
}
