// MODZ kit — a shell command line said in plain words (see plain.ts). The line is split into its steps
// (`a && b; c | d`), each step is looked up by its command's name, and the first few are joined. Rules only: no
// model, no process; an unknown command is named as it is rather than guessed at.
import type { Lang } from './lang'
import { COMMANDS, FAMILIES, SCRIPT, SERVICE, SHELL, fill, own, textOf } from './plain-words'
import type { Entry, Family, Named } from './plain-words'

// How many steps a sentence names before it counts the rest.
const STEPS_SHOWN = 2
const NAME_MAX = 40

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
// A step that changes nothing a person needs told: moving folders, setting a variable, a loop's frame.
const SILENT = new Set(['cd', 'export', 'set', 'unset', 'source', '.', 'for', 'done', 'fi', 'true', 'false', ':', '[', '[[', 'test', 'local', 'shift', 'wait', 'break', 'continue'])
// In the middle of a pipe these only shape what the command before them printed.
const FILTERS = new Set(['grep', 'rg', 'sed', 'awk', 'head', 'tail', 'sort', 'uniq', 'wc', 'cut', 'tr', 'tee', 'xargs', 'jq', 'column', 'less', 'cat'])
// These fetch a tool and run it: the tool is the next word.
const FETCHERS = new Set(['npx', 'bunx', 'uvx', 'pipx'])
// `bunx -p typescript@5 tsc`: the package named after -p is fetched, the word after it is run.
const FETCH_VALUES = new Set(['-p', '--package', '--from'])
// `xargs -I {} rm {}`: options of xargs that take the next word; the command after them is the one run.
const XARGS_VALUES = new Set(['-I', '-n', '-P', '-L', '-s', '-d', '-E'])
// Global options of git that come before its verb (`git -C ../x status`); these take the next word.
const GIT_VALUES = new Set(['-C', '-c'])
// After these the next word is the job (`npm run build`, `python -m pytest`).
const PASS_ON = new Set(['run', 'run-script', 'exec', 'x', 'dlx', '-m', 'plugin'])
const INLINE = new Set(['-c', '-e', '-'])
// A sentence that opens with one of these keeps its capital when it follows another.
const PROPER = /^(GitHub|Git\b|Docker|Claude|Flutter|JSON|Python|iOS|Mac)/

const base = (path: string): string => path.split('/').filter(Boolean).at(-1) ?? path
const clip = (text: string): string => (text.length > NAME_MAX ? `${text.slice(0, NAME_MAX - 1)}…` : text)
const isFlag = (word: string): boolean => word.startsWith('-')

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
function dropOptions(words: string[], values: ReadonlySet<string>): void {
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

function callOf(command: string): Call | null {
  const { kept, out } = splitRedirects(rawWordsOf(command))
  // `(cd x && …)`, `{ …; }`, `if x; then y`: grouping marks and shell keywords are not the command.
  const words = kept.map(word => unquote(ungroup(word)))
  while (words.length > 0 && GLUE.has(words[0] ?? '')) words.shift()
  unwrap(words)
  const [first, ...args] = words

  return first === undefined || first.startsWith('#') ? null : { ...realOf(first, args), out: unquote(ungroup(out)) }
}

const namedOf = (kind: Named | undefined, args: string[]): string => {
  const plain = args.filter(arg => !isFlag(arg) && !/^\d+$/.test(arg))
  if (kind === 'first') return clip(base(plain[0] ?? ''))
  if (kind === 'host') return /^[a-z]+:\/\/([^/?#]+)/i.exec(plain.find(arg => arg.includes('://')) ?? '')?.[1] ?? ''
  if (kind === 'file') return clip(base(plain.at(-1) ?? ''))

  return kind === 'arg' ? clip(plain[0] ?? '') : ''
}

const say = (entry: Entry, lang: Lang, x = ''): string => fill(textOf(entry, lang), x)

// A family's sentence: the word after the command picks it; `run`, `-m` and the like pass the choice on.
function familySay(family: Family, args: string[], lang: Lang): string {
  const words = args.filter(arg => !isFlag(arg) || arg === '-m')
  const at = words.findIndex(word => !PASS_ON.has(word))
  const sub = words[at] ?? words[0] ?? ''
  const entry = own(family.sub, sub) ?? own(family.sub, words[0] ?? '') ?? family.rest

  return say(entry, lang, entry === family.rest ? clip(sub) : namedOf(entry[2], words.slice(at + 1)))
}

// The cases a table cannot tell apart: a flag changes what the command does to the person's work.
function specialSay(call: Call, lang: Lang): string | null {
  const { name, args } = call
  const has = (...flags: string[]): boolean => args.some(arg => flags.includes(arg))
  const combined = (letter: string): boolean => args.some(arg => /^-[a-zA-Z]+$/.test(arg) && arg.includes(letter))
  const second = args.filter(arg => !isFlag(arg))[1] ?? ''
  if (name === 'git' && (args[0] === 'checkout' || args[0] === 'switch') && has('-b', '-B', '-c')) return say(SHELL.newBranch, lang, clip(args.filter(arg => !isFlag(arg))[1] ?? ''))
  if (name === 'git' && args[0] === 'reset' && has('--hard', '--merge', '--keep')) return say(SHELL.hardReset, lang)
  if (name === 'git' && args[0] === 'checkout' && (has('--', '.') || has('-f', '--force'))) return say(SHELL.discard, lang)
  if (name === 'git' && args[0] === 'stash' && (second === 'drop' || second === 'clear')) return say(SHELL.dropStash, lang)
  if (name === 'git' && args[0] === 'branch' && (has('-D', '--delete') || combined('d'))) return say(SHELL.deleteBranch, lang, clip(args.filter(arg => !isFlag(arg))[1] ?? ''))
  if (name === 'git' && args[0] === 'push' && (has('--force', '--force-with-lease') || combined('f'))) return say(SHELL.forcePush, lang)
  if (name === 'gh' && args[0] === 'pr' && second === 'create') return say(SHELL.prCreate, lang)
  if (name === 'gh' && args[0] === 'pr' && second === 'merge') return say(SHELL.prMerge, lang)
  if (name === 'rm' && (combined('r') || combined('R') || has('--recursive'))) return say(SHELL.deleteFolder, lang, namedOf('file', args))
  if (name === 'find' && has('-delete')) return say(SHELL.findDelete, lang)
  if (name === 'sed' && (has('-i', '--in-place') || args.some(arg => arg.startsWith('-i')))) return say(SHELL.editInPlace, lang, namedOf('file', args))
  if (call.out !== '' && (name === 'echo' || name === 'printf' || name === 'cat')) return say(SHELL.writeFile, lang, clip(base(call.out)))

  return null
}

function scriptSay(call: Call, lang: Lang): string | null {
  const first = call.args[0] ?? ''
  const isRunner = own(COMMANDS, call.name) === SCRIPT
  if (isRunner && (call.args.length === 0 || INLINE.has(first) || first === '<<')) return say(SHELL.inlineScript, lang)
  if (isRunner && first === '-m') return callSay({ ...call, name: call.args[1] ?? '', args: call.args.slice(2) }, lang)
  if (FETCHERS.has(call.name)) {
    const rest = [...call.args]
    dropOptions(rest, FETCH_VALUES)
    const [tool = '', ...args] = rest
    const known = callSay({ name: tool, args, out: '' }, lang)

    return known === say(SHELL.unknown, lang, clip(base(tool))) ? say(SHELL.fetchedTool, lang, clip(tool)) : known
  }

  return null
}

/** One command said plainly; null for a step not worth telling (`cd`, `export`). */
export function callSay(call: Call, lang: Lang): string | null {
  const name = base(call.name)
  if (SILENT.has(name)) return null
  const special = specialSay({ ...call, name }, lang) ?? scriptSay({ ...call, name }, lang)
  if (special !== null) return special
  const family = own(FAMILIES, name)
  if (family !== undefined) return familySay(family, call.args, lang)
  const entry = own(COMMANDS, name)
  if (entry !== undefined) return say(entry, lang, entry === SERVICE ? name : namedOf(entry[2], call.args))
  // A path to a file of the project's own (`./bin/modz check`, `tools/build.sh`).
  if (call.name.includes('/')) return say(SHELL.ownScript, lang, clip([name, ...call.args.filter(arg => !isFlag(arg)).slice(0, 1)].join(' ')))

  // `$e plugin test`: a command held in a variable has no name worth showing.
  return name.startsWith('$') ? say(SHELL.any, lang) : say(SHELL.unknown, lang, clip(name))
}

// The command of a pipe that does the work: the first one that is not just shaping another's output.
function leadOf(pipe: string[]): Call | null {
  const calls = pipe.map(callOf).filter((call): call is Call => call !== null)

  // `echo pw | sudo -S rm x`: a printed line fed into a pipe is not its work either.
  return calls.find(call => !FILTERS.has(base(call.name)) && !SILENT.has(base(call.name)) && !(calls.length > 1 && isWait(call))) ?? calls[0] ?? null
}

// A pause between two steps (`sleep 5; gh pr merge`) is not something the line does; neither is a line printed
// between two outputs to tell them apart (`echo ---`), unless it is written into a file.
const WAITS = new Set(['sleep'])
const MARKERS = new Set(['echo', 'printf'])
const isWait = (call: Call): boolean => WAITS.has(base(call.name)) || (MARKERS.has(base(call.name)) && call.out === '')

/** Whether a command only frames the line (`cd`, `export`, a loop's `for`): it says nothing and does no work. */
export const isSilent = (call: Call): boolean => SILENT.has(base(call.name))

/** The commands of a line that do its work, one per step; a wait or a printed marker is left out when the line does anything else. */
export function leadsOf(command: string): Call[] {
  const leads = stepsOf(command).map(pipe => leadOf(pipe)).filter((call): call is Call => call !== null)
  const hasWork = leads.some(call => !isWait(call) && !SILENT.has(base(call.name)))

  return hasWork ? leads.filter(call => !isWait(call)) : leads
}

const lowerFirst = (text: string, lang: Lang): string => (PROPER.test(text) ? text : text.charAt(0).toLocaleLowerCase(lang) + text.slice(1))

/** A whole command line in a sentence: "Yeni bir çalışma dalı (branch) açıyor: fix/x, sonra bir dosyaya yazıyor". */
export function plainShell(command: string, lang: Lang): string {
  const steps = stepsOf(command)
  const said = leadsOf(command).map(call => callSay(call, lang) ?? '')
  const unique = said.filter((text, i) => text !== '' && said.indexOf(text) === i)
  if (unique.length === 0) return say(steps.some(pipe => pipe.some(c => /^cd\b/.test(c))) ? (COMMANDS.cd as Entry) : SHELL.any, lang)
  const shown = unique.slice(0, STEPS_SHOWN).map((text, i) => (i === 0 ? text : lowerFirst(text, lang)))
  const more = unique.length - shown.length

  return shown.join(textOf(SHELL.then, lang)) + (more > 0 ? say(SHELL.more, lang, String(more)) : '')
}
