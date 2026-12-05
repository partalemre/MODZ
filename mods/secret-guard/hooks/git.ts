import { findSecrets } from './detect'
import type { Secret } from './detect'
import { commandStart, expandVars, readAssignments, words } from './shell-words'
import { segments } from './split'
import { resolvePath } from './tools'

export type GitStep =
  | { kind: 'add'; cwd: string | null; args: string[]; isFolderMade?: true }
  // `paths`: what `git commit -- paths` commits from the work tree, staged or not.
  | { kind: 'commit'; cwd: string | null; isAll: boolean; paths: string[]; isFolderMade?: true }
  | { kind: 'push'; cwd: string | null; isFolderMade?: true }

// What a scan reaches the repository through: register.tsx makes these calls on `$`.
export type GitHost = { cwd: string; home: string; git: (argv: string[], cwd: string) => Promise<string>; read: (path: string) => Promise<string> }
// `notes`: what the scan left out and why, said to Claude after the call.
export type GitFound = { secrets: (Secret & { where: string })[]; envFiles: string[]; notes?: string[] }

const FILES_MAX = 300
// A push sends every commit no remote has yet: each one's own patch, so a key added and then removed still counts.
const UNPUSHED = ['HEAD', '--not', '--remotes', '--max-count=200']
const ENV_FILE = /^\.env(\..+)?$/
const ENV_TEMPLATE = /\.(example|sample|template|dist)$/i
// git's own options that take a value as the next word.
const GIT_VALUE_OPTIONS = ['-C', '-c', '--git-dir', '--work-tree', '--namespace']
// commit's options that take the next word as their value (`-am msg` too): the value is no path.
const COMMIT_VALUED = /^-[a-zA-Z]*[mFCct]$/
const COMMIT_VALUED_LONG = new Set(['--message', '--file', '--reuse-message', '--reedit-message', '--author', '--date', '--template', '--fixup', '--squash', '--trailer', '--cleanup'])
// The starts of the errors a folder git can't run in raises; findings.ts gives each its own refusal.
export const UNKNOWN_FOLDER = 'unknown folder: '
export const MISSING_FOLDER = 'missing folder: '
// A folder only the shell knows when it runs: a variable, a substitution, `cd -` or another user's `~name`.
const UNKNOWN_DIR = /[$`]|^-(?:\/|$)|^~[^/]/
// `cd`'s own options, before the folder.
const CD_OPTION = /^-[LPe@]+$/

/** The git step of one command's words, from where the command itself starts. */
function stepOf(tokens: string[]): GitStep | null {
  if (baseName(tokens[0] ?? '') !== 'git') return null
  let at = 1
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
function movedTo(dir: string | null, arg: string | undefined, vars: Map<string, string>): string {
  if (arg === undefined) return '~'
  const path = expandVars(arg, vars)
  if (ROOTED.test(path) || dir === null) return path

  return `${dir}/${path}`
}

function cdTarget(args: string[]): string | undefined {
  let at = 0
  while (CD_OPTION.test(args[at] ?? '')) at += 1

  return args[args[at] === '--' ? at + 1 : at]
}

// What the line has done so far: where git would run, the variables it set, the folders it makes.
type Line = { dir: string | null; scopes: (string | null)[]; vars: Map<string, string>; made: string[] }

/** The folders a command makes, as it names them: mkdir's, and git init's, clone's or worktree add's target. */
function madeBy(command: string[]): string[] {
  const operands = (from: number) => command.slice(from).filter(word => !word.startsWith('-'))
  if (command[0] === 'mkdir') return operands(1)
  if (command[0] !== 'git') return []
  if (command[1] === 'init') return operands(2).slice(0, 1)
  if (command[1] === 'worktree' && command[2] === 'add') return operands(3).slice(0, 1)
  if (command[1] !== 'clone') return []
  const [url, target] = operands(2)

  return [target ?? baseName(url ?? '').replace(/\.git$/, '')]
}

// A folder not there yet when the hook runs, because the line makes it (or one inside it) first, or a mktemp one.
const isMadeOnLine = (cwd: string | null, made: string[]): boolean =>
  cwd !== null && (cwd.includes('mktemp') || made.some(path => path === cwd || path.startsWith(`${cwd}/`) || cwd.startsWith(`${path}/`)))

function readSegment(segment: string, line: Line): GitStep | null {
  // A backslash before a newline joins the two lines into one command.
  const text = segment.replace(/\\\n/g, ' ').trim()
  const opens = /^[({\s]*/.exec(text)?.[0] ?? ''
  const body = text.slice(opens.length)
  const trailing = /[)}\s]*$/.exec(body)?.[0] ?? ''
  for (const bracket of opens) if (bracket === '(') line.scopes.push(line.dir)
  const tokens = words(body.slice(0, body.length - trailing.length))
  readAssignments(tokens, line.vars)
  const command = tokens.slice(commandStart(tokens))
  line.made.push(...madeBy(command).map(path => movedTo(line.dir, path, line.vars)))
  if (command[0] === 'cd') line.dir = movedTo(line.dir, cdTarget(command.slice(1)), line.vars)
  const step = command[0] === 'cd' ? null : stepOf(command)
  // A cd inside ( … ) ends with it; one inside { … } does not. Quoted text and a `$( … )` of its own close nothing.
  const bare = body.replace(/"(?:[^"\\]|\\.)*"|'[^']*'/g, '').replace(/(?:^|\s)#[^\n]*/g, '')
  const closes = (bare.match(/\)/g)?.length ?? 0) - (bare.match(/\(/g)?.length ?? 0)
  const dir = line.dir
  for (let k = 0; k < closes && line.scopes.length > 0; k += 1) line.dir = line.scopes.pop() ?? null
  if (step === null) return null
  const cwd = step.cwd === null ? dir : movedTo(dir, step.cwd, line.vars)

  return { ...step, cwd, ...(isMadeOnLine(cwd, line.made) ? { isFolderMade: true as const } : {}) }
}

// A run of blanks this long reads as one (a newline if it holds one): tens of thousands in a row made reading a
// line quadratic, and a guard that overran its time would refuse the command.
const LONG_BLANKS = /\s{64,}/g

export function gitSteps(command: string): GitStep[] {
  const line: Line = { dir: null, scopes: [], vars: new Map(), made: [] }
  const short = command.replace(LONG_BLANKS, run => (run.includes('\n') ? '\n' : ' '))

  return segments(short).flatMap(segment => readSegment(segment, line) ?? [])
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
  try {
    await scanIn(host, step, found)
  } catch (cause) {
    // A folder this same line makes is not there yet when the hook runs, so nothing in it can be read now.
    // Only a mktemp folder is forgiven for being unknown: any other variable could name a real repository.
    const message = cause instanceof Error ? cause.message : ''
    const isFolderError = message.startsWith(MISSING_FOLDER) || (message.startsWith(UNKNOWN_FOLDER) && (step.cwd ?? '').includes('mktemp'))
    if (step.isFolderMade !== true || !isFolderError) throw cause
    found.notes?.push(`secret-guard did not scan ${step.cwd ?? 'the folder'} for secrets: this command makes that folder, so it was not there yet to read. A later git add, commit or push there will be scanned.`)
  }
}

async function scanIn(host: GitHost, step: GitStep, found: GitFound): Promise<void> {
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
