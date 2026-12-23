import { findSecrets } from './detect'
import type { Secret } from './detect'
import { ghPush } from './gh-push'
import { isRootedPath, slashed } from './kit/os-path'
import { GIT_VALUE_OPTIONS, madeBy, tidy } from './made'
import { commandStart, expandVars, plainCommand, readAssignments, wrapperDir, words } from './shell-words'
import { segments } from './split'
import { resolvePath } from './tools'
import { writesUnseen } from './unseen'

// `isFolderMade`: the line surely makes the folder first. `ifMissing`: an earlier command may make it; if it is not
// there, git runs where the line was before its cd, so that folder is the one to scan. `isBlind`: a push that sends
// a commit of files an earlier command on the line writes after the scan has read the work tree.
type Where = { cwd: string | null; isFolderMade?: true; ifMissing?: { scan: string | null }; isBlind?: true }
export type GitStep = Where &
  (
    | { kind: 'add'; args: string[] }
    // `paths`: what `git commit -- paths` commits from the work tree, staged or not.
    | { kind: 'commit'; isAll: boolean; paths: string[] }
    | { kind: 'push' }
  )

// What a scan reaches the repository through: register.tsx makes these calls on `$`.
export type GitHost = { cwd: string; home: string; git: (argv: string[], cwd: string) => Promise<string>; read: (path: string) => Promise<string> }
// `notes`: what the scan left out and why, said to Claude after the call.
export type GitFound = { secrets: (Secret & { where: string })[]; envFiles: string[]; notes?: string[] }

const FILES_MAX = 300
// A push sends every commit no remote has yet: each one's own patch, so a key added and then removed still counts.
const UNPUSHED = ['HEAD', '--not', '--remotes', '--max-count=200']
const ENV_FILE = /^\.env(\..+)?$/
const ENV_TEMPLATE = /\.(example|sample|template|dist)$/i
// commit's options that take the next word as their value (`-am msg` too): the value is no path.
const COMMIT_VALUED = /^-[a-zA-Z]*[mFCct]$/
const COMMIT_VALUED_LONG = new Set(['--message', '--file', '--reuse-message', '--reedit-message', '--author', '--date', '--template', '--fixup', '--squash', '--trailer', '--cleanup'])
// The starts of the errors a folder git can't run in raises; findings.ts gives each its own refusal.
export const UNKNOWN_FOLDER = 'unknown folder: '
export const MISSING_FOLDER = 'missing folder: '
export const UNSCANNED_PUSH = 'unscanned push: '
export const BLIND_PUSH = 'blind push: '
const PUSH_ALONE = 'A commit stays on this computer; run git push as its own command, and that push scans every commit not pushed yet.'
// A folder only the shell knows when it runs: a variable, a substitution, `cd -` or another user's `~name`.
const UNKNOWN_DIR = /[$`]|^-(?:\/|$)|^~[^/]/
// A folder a command substitution prints: only known when the line runs.
const SUBSTITUTION = /\$\(|`/
// `cd`'s own options, before the folder.
const CD_OPTION = /^-[LPe@]+$/

/** The git step of one command's words, from where the command itself starts. */
function stepOf(tokens: string[]): GitStep | null {
  if (baseName(tokens[0] ?? '') !== 'git') return ghPush(tokens)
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

// Folders named from a fixed point other than the disk's root: home (`~`, `$HOME`) or the repository's top.
const ROOTED = /^(?:~|\$HOME\b|\$\{HOME\}|\$\(git rev-parse --show-toplevel\))/
const HOME_WORD = /^(?:~|\$HOME\b|\$\{HOME\})(?=\/|$)/
const TOPLEVEL_WORD = /^\$\(git rev-parse --show-toplevel\)(?=\/|$)/

/** The folder a `cd` leaves the line in, from where it was (null: the session's folder). */
function movedTo(dir: string | null, arg: string | undefined, vars: Map<string, string>): string {
  if (arg === undefined) return '~'
  const path = expandVars(arg, vars)
  // The repository's top as seen from a folder the line moved to, not from the session's: known only as it runs.
  if (dir !== null && TOPLEVEL_WORD.test(path)) return `$(cd ${dir} && git rev-parse --show-toplevel)${path.replace(TOPLEVEL_WORD, '')}`
  if (isRootedPath(path) || ROOTED.test(path) || dir === null) return path

  return `${dir}/${path}`
}

function cdTarget(args: string[]): string | undefined {
  let at = 0
  while (CD_OPTION.test(args[at] ?? '')) at += 1

  return args[args[at] === '--' ? at + 1 : at]
}

// What the line had done when it last moved with cd, and where it was before: a command after that cd cannot have
// made the folder the cd went into.
type Moved = { before: string | null; made: string[]; isDoubtful: boolean }
// What the line has done so far: where git would run, the variables it set, the folders it makes, whether a
// command may have made folders it does not name, and what it did with files written unseen: written, staged by a
// later add, committed.
type Line = { dir: string | null; moved: Moved; scopes: (string | null)[]; vars: Map<string, string>; made: string[]; isDoubtful: boolean; unseen: { hasWritten: boolean; hasStaged: boolean; hasCommitted: boolean; hasFetched: boolean } }

// A folder not there yet when the hook runs, because the line makes it (or one inside it) first, or a mktemp one.
const isMadeOnLine = (cwd: string | null, made: string[]): boolean =>
  cwd !== null && (cwd.includes('mktemp') || made.map(tidy).some(path => path === tidy(cwd) || path.startsWith(`${tidy(cwd)}/`) || tidy(cwd).startsWith(`${path}/`)))

/** Folders this command may make go on the line's list; one that may make others it does not name casts doubt. */
function noteMade(command: string[], line: Line): void {
  const made = madeBy(command)
  line.made.push(...made.names.map(path => movedTo(line.dir, path, line.vars)))
  if (made.isDoubtful) line.isDoubtful = true
}

// Surely made: nothing in it to read yet. Maybe made: if it is not there, scan where git lands instead.
function whereOf(cwd: string | null, seen: Moved): Pick<Where, 'isFolderMade' | 'ifMissing'> {
  if (isMadeOnLine(cwd, seen.made)) return { isFolderMade: true }

  return cwd !== null && seen.isDoubtful ? { ifMissing: { scan: seen.before } } : {}
}

/** What the line did with files written unseen, after one more command (`isWriter`: it may have written some). */
function noteUnseen(unseen: Line['unseen'], step: GitStep | null, isWriter: boolean): void {
  if (isWriter) unseen.hasWritten = true
  if (step?.kind === 'add' && unseen.hasWritten) unseen.hasStaged = true
  // A plain commit takes the index the scan read; -a and named paths take the work tree as it is by then.
  const isTakingTree = step?.kind === 'commit' && (step.isAll || step.paths.length > 0)
  if (step?.kind === 'commit' && (unseen.hasStaged || (unseen.hasWritten && isTakingTree))) unseen.hasCommitted = true
}

function readSegment(segment: string, line: Line): GitStep | null {
  // A backslash before a newline joins the two lines into one command.
  const text = segment.replace(/\\\n/g, ' ').trim()
  const opens = /^[({\s]*/.exec(text)?.[0] ?? ''
  const body = text.slice(opens.length)
  const trailing = /[)}\s]*$/.exec(body)?.[0] ?? ''
  for (const bracket of opens) if (bracket === '(') line.scopes.push(line.dir)
  const tokens = words(body.slice(0, body.length - trailing.length))
  readAssignments(tokens, line.vars)
  const start = commandStart(tokens)
  const command = plainCommand(tokens.slice(start))
  noteMade(command, line)
  if (command[0] === 'cd') {
    line.moved = { before: line.dir, made: [...line.made], isDoubtful: line.isDoubtful }
    line.dir = movedTo(line.dir, cdTarget(command.slice(1)), line.vars)
  }
  const step = command[0] === 'cd' ? null : stepOf(command)
  // After `X=$(` the words are pieces of what the substitution runs, not a command of their own to judge.
  const isInSubstitution = tokens.slice(0, start).some(word => word.includes('$('))
  noteUnseen(line.unseen, step, !isInSubstitution && writesUnseen(command, body, line.unseen))
  // A cd inside ( … ) ends with it; one inside { … } does not. Quoted text and a `$( … )` of its own close nothing.
  const bare = body.replace(/"(?:[^"\\]|\\.)*"|'[^']*'/g, '').replace(/(?:^|\s)#[^\n]*/g, '')
  const closes = (bare.match(/\)/g)?.length ?? 0) - (bare.match(/\(/g)?.length ?? 0)
  const dir = line.dir
  for (let k = 0; k < closes && line.scopes.length > 0; k += 1) line.dir = line.scopes.pop() ?? null
  if (step === null) return null
  // `env -C dir` and `sudo -D dir` move their own command only, never the line.
  const runIn = wrapperDir(tokens.slice(0, start))
  const base = runIn === undefined ? dir : movedTo(dir, runIn, line.vars)
  const cwd = step.cwd === null ? base : movedTo(base, step.cwd, line.vars)
  const seen = step.cwd === null && runIn === undefined ? line.moved : { before: dir, made: line.made, isDoubtful: line.isDoubtful }
  const isBlind = step.kind === 'push' && line.unseen.hasCommitted

  return { ...step, cwd, ...whereOf(cwd, seen), ...(isBlind ? { isBlind } : {}) }
}

// A run of blanks this long reads as one (a newline if it holds one): tens of thousands in a row made reading a
// line quadratic, and a guard that overran its time would refuse the command.
const LONG_BLANKS = /\s{64,}/g

export function gitSteps(command: string): GitStep[] {
  const line: Line = { dir: null, moved: { before: null, made: [], isDoubtful: false }, scopes: [], vars: new Map(), made: [], isDoubtful: false, unseen: { hasWritten: false, hasStaged: false, hasCommitted: false, hasFetched: false } }
  const short = command.replace(LONG_BLANKS, run => (run.includes('\n') ? '\n' : ' '))

  return segments(short).flatMap(segment => readSegment(segment, line) ?? [])
}

export function baseName(path: string): string {
  const parts = path.split('/')

  return parts[parts.length - 1] ?? path
}

export function isEnvFile(path: string): boolean {
  const name = baseName(slashed(path))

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
  if (step.isBlind === true) throw new Error(`${BLIND_PUSH}${await stepDir(host, step.cwd).catch(() => step.cwd ?? host.cwd)}`)
  try {
    await scanIn(host, step, found)
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : ''
    const cwd = step.cwd ?? ''
    const isMissing = message.startsWith(MISSING_FOLDER)
    const isUnknown = message.startsWith(UNKNOWN_FOLDER)
    // A folder this same line makes is not there yet when the hook runs, so nothing in it can be read now.
    // Only a mktemp folder is forgiven for being unknown: any other variable could name a real repository.
    const isMade = step.isFolderMade === true && (isMissing || (isUnknown && cwd.includes('mktemp')))
    // An add or a commit stays on this computer, and a push of its own scans every unpushed commit. A push here
    // would send what the folder holds once made, which nothing has read: it is refused before it leaves.
    if (step.kind === 'push' && (isMade || (isMissing && step.ifMissing !== undefined))) throw new Error(`${UNSCANNED_PUSH}${isMissing ? message.slice(MISSING_FOLDER.length) : cwd}`)
    if (isMade) {
      found.notes?.push(`secret-guard did not scan ${cwd || 'the folder'} for secrets: this command makes that folder, so it was not there yet to read. ${PUSH_ALONE}`)
      return
    }
    if (isMissing && step.ifMissing !== undefined) {
      const scan = step.ifMissing.scan
      found.notes?.push(`secret-guard could not find ${cwd}: an earlier command on this line may make it, so it was not refused. It scanned ${scan ?? 'the session folder'} instead, where git runs if that folder is never made; what git takes there if it is made was not scanned. ${PUSH_ALONE}`)
      // That folder may be one the line makes too: then nothing there can be read yet either.
      return scanStep(host, { ...step, cwd: scan, ifMissing: undefined, isFolderMade: true }, found)
    }
    if (!isUnknown || !SUBSTITUTION.test(cwd)) throw cause
    found.notes?.push(`secret-guard could not tell which folder ${cwd} is before the line runs, so it scanned the session folder's repository instead. To have the right folder checked, run git -C with the folder's full path.`)
    await scanIn(host, { ...step, cwd: null }, found)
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
