import { baseName } from './kit/os-path'

// One command's words, read closely enough to find git and its arguments: quotes taken off, a comment and
// redirects left out, the words that only change how it runs (`sudo -u me`, `env A=1`, `then`) skipped.

const EXE = '.exe'
const ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*=/
// A redirect with its target in a word of its own (`>`, `2>`, `>>`, `&>`, `<`, `>|`)…
const REDIRECT_ALONE = /^(?:\d*|&)(?:>>?|<|>\|)$/
// …or glued to it (`>/dev/null`, `2>&1`, `>&2`).
const REDIRECT_GLUED = /^(?:\d*|&)(?:>>?|<)/
// Commands that only change how the next one runs, and their options that take a value (as blast-radius reads them).
const WRAPPERS: Record<string, string[]> = {
  sudo: ['-u', '-g', '-C', '-D', '--chdir', '-h', '-p', '-r', '-t', '-T', '-U'],
  doas: ['-u', '-C'],
  env: ['-u', '-C', '--unset', '--chdir'],
  nice: ['-n', '--adjustment'],
  timeout: ['-s', '-k', '--signal', '--kill-after'],
  exec: ['-a'],
  nohup: [],
  time: [],
  command: [],
  builtin: [],
}
// The wrappers' options that run the command in another folder: env's `-C`, sudo's `-D` (sudo's `-C` closes files).
const CHDIR: Record<string, string> = { env: '-C', sudo: '-D' }
const KEYWORDS = new Set(['then', 'do', 'else', '!', 'if', 'elif', 'while', 'until'])

/**
 * Shell words, quotes stripped, up to a comment, with redirects (`> log`, `2>&1`, `>/dev/null`) left out: none of
 * them is a path git is given. Only an unquoted word is a redirect: `-m "<wip> x"` is a message.
 * Enough for reading git's arguments, not a full shell parser.
 */
export function words(segment: string): string[] {
  const found: string[] = []
  let isTarget = false
  for (const match of segment.matchAll(/"((?:[^"\\]|\\.)*)"|'([^']*)'|(\S+)/g)) {
    const bare = match[3] ?? ''
    if (bare.startsWith('#')) break // a comment to the line's end
    const isRedirect = REDIRECT_ALONE.test(bare) || REDIRECT_GLUED.test(bare)
    if (!isTarget && !isRedirect) found.push(match[1] ?? match[2] ?? bare)
    isTarget = REDIRECT_ALONE.test(bare)
  }

  return found
}

/** Where the command itself starts: past `NAME=value`, shell keywords and wrappers with their options. */
export function commandStart(tokens: string[]): number {
  let at = 0
  while (at < tokens.length) {
    const word = tokens[at] ?? ''
    const valued = Object.hasOwn(WRAPPERS, word) ? WRAPPERS[word] : undefined
    if (!ASSIGNMENT.test(word) && !KEYWORDS.has(word) && valued === undefined) break
    at += 1
    if (word === 'timeout') at = skipOptions(tokens, at, valued ?? []) + 1 // the duration
    else if (valued !== undefined) at = skipOptions(tokens, at, valued)
  }

  return at
}

/** The command's words with a Windows program under its own name: `"C:\Program Files\Git\bin\git.exe"` is git. */
export const plainCommand = (command: string[]): string[] =>
  /\.exe$/i.test(command[0] ?? '') ? [baseName((command[0] ?? '').replace(/\\/g, '/')).slice(0, -EXE.length).toLowerCase(), ...command.slice(1)] : command

/** The folder `env -C dir`, `env --chdir=dir` or `sudo -D dir` runs its command in, from the words before it. */
export function wrapperDir(prefix: string[]): string | undefined {
  let wrapper = ''
  let dir: string | undefined
  for (let at = 0; at < prefix.length; at += 1) {
    const word = prefix[at] ?? ''
    if (Object.hasOwn(WRAPPERS, word)) wrapper = word
    const short = CHDIR[wrapper]
    if (short === undefined) continue
    if (word === short || word === '--chdir') dir = prefix[at + 1]
    else if (word.startsWith('--chdir=')) dir = word.slice('--chdir='.length)
    else if (word.startsWith(short) && word.length > short.length) dir = word.slice(short.length)
  }

  return dir
}

function skipOptions(tokens: string[], from: number, valued: string[]): number {
  let at = from
  while ((tokens[at] ?? '').startsWith('-') && tokens[at] !== '-') {
    const option = tokens[at] ?? ''
    at += 1
    if (option === '--') break
    if (valued.includes(option)) at += 1
  }

  return at
}

/** `NAME=value` words a segment holds only of (or `export NAME=value`), into `vars`: a value the shell would fill in is not kept. */
export function readAssignments(tokens: string[], vars: Map<string, string>): void {
  const list = tokens[0] === 'export' ? tokens.slice(1) : tokens
  if (list.length === 0 || !list.every(word => ASSIGNMENT.test(word))) return
  for (const word of list) {
    const at = word.indexOf('=')
    // `S="/a b"` is one word with its quotes still on: they hold the value together, they are no part of it.
    const value = expandVars(word.slice(at + 1).replace(/["']/g, ''), vars)
    if (/[$`]/.test(value)) vars.delete(word.slice(0, at))
    else vars.set(word.slice(0, at), value)
  }
}

/** `$NAME` and `${NAME}` set earlier on the line, filled in; any other stays as written. */
export function expandVars(text: string, vars: Map<string, string>): string {
  return text.replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)\}|\$([A-Za-z_][A-Za-z0-9_]*)/g, (whole, braced?: string, bare?: string) => vars.get(braced ?? bare ?? '') ?? whole)
}
