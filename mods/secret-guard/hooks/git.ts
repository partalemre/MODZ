import { findSecrets } from './detect'
import type { Secret } from './detect'
import { segments } from './split'
import { resolvePath } from './tools'

export type GitStep =
  | { kind: 'add'; cwd: string | null; args: string[] }
  // `paths`: what `git commit -- paths` commits from the work tree, staged or not.
  | { kind: 'commit'; cwd: string | null; isAll: boolean; paths: string[] }
  | { kind: 'push'; cwd: string | null }

// What a scan reaches the repository through: register.tsx makes these calls on `$`.
export type GitHost = { cwd: string; home: string; git: (argv: string[], cwd: string) => Promise<string>; read: (path: string) => Promise<string> }
export type GitFound = { secrets: (Secret & { where: string })[]; envFiles: string[] }

const FILES_MAX = 300
// A push sends every commit no remote has yet: each one's own patch, so a key added and then removed still counts.
const UNPUSHED = ['HEAD', '--not', '--remotes', '--max-count=200']
const ENV_FILE = /^\.env(\..+)?$/
const ENV_TEMPLATE = /\.(example|sample|template|dist)$/i
// git's own options that take a value as the next word.
const GIT_VALUE_OPTIONS = ['-C', '-c', '--git-dir', '--work-tree', '--namespace']
// Words that only change how the next command runs: `sudo git push` is still a push.
const PREFIXES = new Set(['env', 'sudo', 'command', 'nohup', 'time', 'exec', 'nice'])
const ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*=/
// commit's options that take the next word as their value (`-am msg` too): the value is no path.
const COMMIT_VALUED = /^-[a-zA-Z]*[mFCct]$/
const COMMIT_VALUED_LONG = new Set(['--message', '--file', '--reuse-message', '--reedit-message', '--author', '--date', '--template', '--fixup', '--squash', '--trailer', '--cleanup'])
// The start of the error a folder only the shell knows raises; findings.ts gives it its own refusal.
export const UNKNOWN_FOLDER = 'unknown folder: '
// A folder only the shell knows when it runs: a variable, a substitution, or `cd -`.
const UNKNOWN_DIR = /[$`]|^-(?:\/|$)/

// Shell words, quotes stripped; enough for reading git's arguments, not a full shell parser.
export function words(segment: string): string[] {
  const found: string[] = []
  for (const match of segment.matchAll(/"((?:[^"\\]|\\.)*)"|'([^']*)'|(\S+)/g)) {
    if (match[3]?.startsWith('#')) break // a comment to the line's end
    found.push(match[1] ?? match[2] ?? match[3] ?? '')
  }

  return found
}

function stepOf(tokens: string[]): GitStep | null {
  let at = 0
  while (at < tokens.length && (ASSIGNMENT.test(tokens[at] ?? '') || PREFIXES.has(tokens[at] ?? ''))) at += 1
  if (baseName(tokens[at] ?? '') !== 'git') return null
  at += 1
  let cwd: string | null = null
  while (at < tokens.length && (tokens[at] ?? '').startsWith('-')) {
    const option = tokens[at] ?? ''
    if (option === '-C') cwd = tokens[at + 1] ?? null
    at += GIT_VALUE_OPTIONS.includes(option) ? 2 : 1
  }
  const verb = tokens[at]
  const rest = tokens.slice(at + 1)
  if (verb === 'add') return { kind: 'add', cwd, args: rest }
  if (verb === 'commit') return { kind: 'commit', cwd, isAll: rest.some(word => word === '--all' || /^-[a-zA-Z]*a[a-zA-Z]*$/.test(word)), paths: commitPaths(rest) }
  if (verb === 'push') return { kind: 'push', cwd }

  return null
}

/** The paths `git commit` names, past its options and their values. */
function commitPaths(rest: string[]): string[] {
  const paths: string[] = []
  for (let i = 0; i < rest.length; i += 1) {
    const word = rest[i] ?? ''
    if (word === '--') return [...paths, ...rest.slice(i + 1)]
    if (!word.startsWith('-')) paths.push(word)
    else if (COMMIT_VALUED.test(word) || COMMIT_VALUED_LONG.has(word)) i += 1
  }

  return paths
}

// Folders named from a fixed point: home (`~`, `$HOME`), the repository's top, or the disk's root.
const ROOTED = /^(?:\/|~|\$HOME\b|\$\{HOME\}|\$\(git rev-parse --show-toplevel\))/
const HOME_WORD = /^(?:~|\$HOME\b|\$\{HOME\})(?=\/|$)/
const TOPLEVEL_WORD = /^\$\(git rev-parse --show-toplevel\)(?=\/|$)/

/** The folder a `cd` leaves the line in, from where it was (null: the session's folder). */
function movedTo(dir: string | null, arg: string | undefined): string {
  if (arg === undefined) return '~'
  if (ROOTED.test(arg) || dir === null) return arg

  return `${dir}/${arg}`
}

export function gitSteps(command: string): GitStep[] {
  const steps: GitStep[] = []
  const scopes: (string | null)[] = [] // where to go back to when a ( subshell ) closes
  let dir: string | null = null
  for (const segment of segments(command)) {
    // A backslash before a newline joins the two lines into one command.
    const text = segment.replace(/\\\n/g, ' ').trim()
    const opens = /^[({\s]*/.exec(text)?.[0] ?? ''
    const body = text.slice(opens.length)
    const trailing = /[)}\s]*$/.exec(body)?.[0] ?? ''
    for (const bracket of opens) if (bracket === '(') scopes.push(dir)
    const tokens = words(body.slice(0, body.length - trailing.length))
    if (tokens[0] === 'cd') dir = movedTo(dir, tokens[1])
    const step = tokens[0] === 'cd' ? null : stepOf(tokens)
    if (step !== null) steps.push({ ...step, cwd: step.cwd === null ? dir : movedTo(dir, step.cwd) })
    // A cd inside ( … ) ends with it; one inside { … } does not. A `$( … )` of the segment's own closes nothing.
    const closes = (body.match(/\)/g)?.length ?? 0) - (body.match(/\(/g)?.length ?? 0)
    for (let k = 0; k < closes && scopes.length > 0; k += 1) dir = scopes.pop() ?? null
  }

  return steps
}

export function baseName(path: string): string {
  const parts = path.split('/')

  return parts[parts.length - 1] ?? path
}

export function isEnvFile(path: string): boolean {
  const name = baseName(path)

  return ENV_FILE.test(name) && !ENV_TEMPLATE.test(name)
}

// `git add -n` prints one `add 'path'` line per file it would stage.
export function dryRunPaths(stdout: string): string[] {
  return stdout
    .split('\n')
    .map(line => /^add '(.*)'$/.exec(line.trim())?.[1])
    .filter((path): path is string => path !== undefined)
}

// The added lines of a unified diff, grouped by the file they land in.
export function addedByFile(diff: string): Map<string, string> {
  const files = new Map<string, string>()
  let current = ''
  for (const line of diff.split('\n')) {
    const header = /^\+\+\+ b\/(.*)$/.exec(line)
    if (header !== null) {
      current = header[1] ?? ''
      continue
    }
    if (line.startsWith('+') && !line.startsWith('+++') && current !== '') {
      files.set(current, `${files.get(current) ?? ''}${line.slice(1)}\n`)
    }
  }

  return files
}

/** Where a step's git runs; a folder only the shell knows is refused, never scanned as the session's. */
async function stepDir(host: GitHost, cwd: string | null): Promise<string> {
  if (cwd === null) return host.cwd
  const top = TOPLEVEL_WORD.test(cwd) ? (await host.git(['rev-parse', '--show-toplevel'], host.cwd)).trim() : ''
  const path = cwd.replace(TOPLEVEL_WORD, top || '$').replace(HOME_WORD, host.home || '$')
  if (UNKNOWN_DIR.test(path)) throw new Error(`${UNKNOWN_FOLDER}${cwd}`)

  return resolvePath(host.cwd, path)
}

async function scanAdd(host: GitHost, step: Extract<GitStep, { kind: 'add' }>, found: GitFound): Promise<void> {
  const dir = await stepDir(host, step.cwd)
  found.envFiles.push(...step.args.filter(isEnvFile))
  const paths = dryRunPaths(await host.git(['add', '-n', ...step.args], dir))
  found.envFiles.push(...paths.filter(isEnvFile))
  for (const path of paths.filter(entry => !isEnvFile(entry)).slice(0, FILES_MAX)) {
    const text = await host.read(resolvePath(dir, path))
    found.secrets.push(...findSecrets(text, path).map(secret => ({ ...secret, where: `${path}:${secret.line}` })))
  }
}

async function scanPush(host: GitHost, dir: string, found: GitFound): Promise<void> {
  const names = (await host.git(['log', '--name-only', '--format=', ...UNPUSHED], dir)).split('\n').filter(name => name !== '')
  found.envFiles.push(...names.filter(isEnvFile))
  for (const [path, added] of addedByFile(await host.git(['log', '-p', '-U0', '--no-color', '--format=', ...UNPUSHED], dir))) {
    found.secrets.push(...findSecrets(added, path).map(secret => ({ ...secret, where: path })))
  }
}

// `git add` scans the files it would stage; `git commit` the added lines of the staged diff (and the unstaged one
// for -a); `git push` the added lines of every commit it would send.
export async function scanStep(host: GitHost, step: GitStep, found: GitFound): Promise<void> {
  if (step.kind === 'add') return scanAdd(host, step, found)
  const dir = await stepDir(host, step.cwd)
  if (step.kind === 'push') return scanPush(host, dir, found)
  const named = step.paths.length > 0 ? ['--', ...step.paths] : []
  const scopes = step.isAll || named.length > 0 ? [['--cached'], []] : [['--cached']]
  for (const scope of scopes) {
    // The work tree's changes count only where the commit takes them: all of them for -a, else the paths it names.
    const limit = scope.length === 0 ? named : []
    const names = (await host.git(['diff', ...scope, '--name-only', ...limit], dir)).split('\n').filter(name => name !== '')
    found.envFiles.push(...names.filter(isEnvFile))
    for (const [path, added] of addedByFile(await host.git(['diff', ...scope, '-U0', '--no-color', ...limit], dir))) {
      found.secrets.push(...findSecrets(added, path).map(secret => ({ ...secret, where: path })))
    }
  }
}
