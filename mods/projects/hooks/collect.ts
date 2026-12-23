import { byRecent, growProjects, joinCopies, withClearNames, isLeftOffEmpty, isShown, leftOffStamp, spent } from './build'
import type { Found, Grown } from './build'
import { readChats } from './chats'
import { fitIds, withIds, withoutCopies, withoutIds } from './copies'
import type { ChatCache } from './chats'
import { lang } from './kit/lang'
import { leftOffOf } from './leftoff'
import { pageDataPath, pageKey } from './page-key'
import { ESTIMATE_SYSTEM, estimatePrompt, parseEstimate, percentOf } from './percent'
import { readPlans } from './plans'
import { keepProjectFiles } from './project-files'
import { refreshOpenPages } from './project-page'
import { byRootName, resolveRoots, rootName } from './roots'
import { isAgentFile, scanFiles, sessionOf } from './scan'
import type { ScanIo } from './scan'
import { withRequests } from './board-requests'
import type { Chat, Estimate, FileSum, Git, LeftOff, LogRow, PlanRow, Project, Snapshot } from '../types'

// Everything that touches the disk or a process to make the snapshot. Read only, but for this mod's own folder.

const ESTIMATES_KEY = 'projects.estimates'
const IDS_FILE = 'ids.json'
const HIDDEN_KEY = 'projects.hidden'
// The end of a session's transcript: enough for its last turns and, nearly always, its task list.
const TAIL_BYTES = 2_000_000
const README_CHARS = 1800
const NOTES_CHARS = 2400
const NOTE_FILES = ['PROGRESS.md', 'ROADMAP.md', 'STATUS.md', 'CHANGELOG.md']
const COMMITS_SHOWN = 15
const ESTIMATE_TOKENS = 400
const ESTIMATE_TIMEOUT_MS = 45_000
const RUN_MS = 8000
// The main line's newest commits the board shows, in one `git log`: fields and records apart by control characters a
// message does not hold.
const LOG_SHOWN = 40
const FIELD = '\x1f'
const RECORD = '\x1e'
const LOG_FORMAT = '--format=%ct%x1f%s%x1f%b%x1e'
const PR_MERGE = /^Merge pull request #(\d+) from /
const ORIGIN_HEAD = /^ref:\s*(refs\/remotes\/\S+)/
const MS_PER_S = 1000
// The engine refuses a read or write over 4 MiB (4,194,304 bytes); a non-ASCII letter takes two bytes for one character.
export const FILE_MAX_CHARS = 3_500_000

export type Paths = { config: string; home: string; own: string }

export const pathsOf = (transcript: string, home: string): Paths | null => {
  if (!transcript.endsWith('.jsonl')) return null
  // Cut at either kind of slash: on Windows the engine names the transcript with backslashes.
  const config = transcript.replace(/([\\/][^\\/]*){3}$/, '')

  return { config, home, own: `${config}/modz-projects` }
}

// The engine's calls, as closures register.tsx makes: `$` never crosses a module.
export type Io = ScanIo & {
  now: () => Promise<number>
  write: (path: string, text: string) => Promise<void>
  log?: (text: string) => void
  exists: (path: string) => Promise<boolean>
  isDir: (path: string) => Promise<boolean>
  run: (argv: readonly string[], timeoutMs: number) => Promise<{ exitCode: number; stdout: string }>
  storeGet: (key: string) => Promise<unknown>
  storeSet: (key: string, value: unknown) => Promise<void>
  complete: (request: { system: string; prompt: string; maxTokens: number; timeoutMs: number }) => Promise<string | null>
}

// `scan`: which reading of a transcript the kept sums come from. 2: an answer's calls to an advisor model are counted
// (2026-12-13); sums kept by an older reading are dropped, so every transcript is read once more.
const SCAN_VERSION = 2
type Cache = { scan?: number; files: Record<string, FileSum>; leftOff: Record<string, { stamp: string; left: LeftOff }>; chats?: ChatCache }

function parseJson<T>(text: string, empty: T): T {
  try {
    return JSON.parse(text) as T
  } catch {
    return empty
  }
}

async function run(io: Io, argv: readonly string[]): Promise<string> {
  const done = await io.run(argv, RUN_MS).catch(() => ({ exitCode: 1, stdout: '' }))

  return done.exitCode === 0 ? done.stdout : ''
}

type GitFacts = Omit<Git, 'dirty'> & { firstCommit: string; log: LogRow[] }

// Per folder, the git facts that move only when HEAD does, so a timed read runs one `git status` and not five commands.
const gitKept = new Map<string, { stamp: string; facts: GitFacts | null }>()

// shortcut: a `.git` file (a linked worktree) has no stamp and is read whole every time.
async function gitStamp(io: Io, root: string): Promise<string> {
  const mtimes = async (dir: string, names: readonly string[]) => (await io.list(dir).catch(() => [])).filter(entry => names.includes(entry.name)).map(entry => `${entry.name}:${entry.mtimeMs}`)
  // FETCH_HEAD: a fetch moves the remote's main line, which the log reads, and nothing else here.
  const stamp = [...(await mtimes(`${root}/.git`, ['HEAD', 'index', 'FETCH_HEAD'])), ...(await mtimes(`${root}/.git/logs`, ['HEAD']))]

  return stamp.join(' ')
}

async function readFacts(io: Io, root: string): Promise<GitFacts | null> {
  const git = (...args: string[]) => run(io, ['git', '-C', root, ...args])
  const last = (await git('log', '-1', '--format=%h%x09%ct%x09%s')).trim()
  if (last === '') return null
  const [head = '', at = '0', ...subject] = last.split('\t')
  // The commit a repository began with: every clone of it shares this, whatever its folder is called. With several,
  // the oldest listed, so one clone's extra history root does not split it.
  const firstCommit = (await git('rev-list', '--max-parents=0', 'HEAD')).trim().split('\n').at(-1) ?? ''
  const commits = Number((await git('rev-list', '--count', 'HEAD')).trim()) || 0

  const log = logRowsOf(await git('log', '--first-parent', `-${LOG_SHOWN}`, LOG_FORMAT, await mainLineOf(io, root), '--'))

  return { branch: (await git('branch', '--show-current')).trim(), head, subject: subject.join('\t'), commitAt: Number(at) * 1000, commits, firstCommit, log }
}

// The default branch as the remote names it, read from a file rather than asked of git; HEAD where there is none.
async function mainLineOf(io: Io, root: string): Promise<string> {
  const named = await Promise.resolve().then(() => io.read(`${root}/.git/refs/remotes/origin/HEAD`)).catch(() => '')

  return ORIGIN_HEAD.exec(named.trim())?.[1] ?? 'HEAD'
}

/** `git log` records as the board's rows: a pull request's merge commit by the PR's title (its body's first line). A
 * record with no commit time is not a commit and is left out. */
export function logRowsOf(output: string): LogRow[] {
  return output.split(RECORD).flatMap(record => {
    const [time = '', subject = '', body = ''] = record.replace(/^\n/, '').split(FIELD)
    const seconds = Number(time)
    if (time.trim() === '' || !Number.isInteger(seconds)) return []
    const merged = PR_MERGE.exec(subject)
    const title = body.split('\n').map(line => line.trim()).find(line => line !== '') ?? ''

    return [merged === null ? { at: seconds * MS_PER_S, subject, pr: null } : { at: seconds * MS_PER_S, subject: title || subject, pr: Number(merged[1]) }]
  })
}

async function factsOf(io: Io, root: string): Promise<GitFacts | null> {
  const stamp = await gitStamp(io, root)
  const known = gitKept.get(root)
  if (stamp !== '' && known?.stamp === stamp) return known.facts
  const facts = await readFacts(io, root)
  if (stamp !== '') gitKept.set(root, { stamp, facts })

  return facts
}

// The git facts and the main line's log of one folder; null when it is no repository git can read.
async function readGitAndLog(io: Io, root: string): Promise<{ git: Git; log: LogRow[] } | null> {
  const facts = await factsOf(io, root)
  if (facts === null) return null
  const { firstCommit: _first, log, ...rest } = facts
  // Edits to files move no stamp, so the working tree is always read.
  const dirty = (await run(io, ['git', '-C', root, '--no-optional-locks', 'status', '--porcelain'])).split('\n').filter(line => line !== '').length

  return { git: { ...rest, dirty }, log }
}

export async function readGit(io: Io, root: string): Promise<Git | null> {
  return (await readGitAndLog(io, root))?.git ?? null
}

async function readLeftOff(io: Io, grown: Grown, cache: Cache): Promise<LeftOff | null> {
  const file = grown.newest
  if (file === null) return null
  const stamp = leftOffStamp(file)
  const known = cache.leftOff[grown.root]
  if (known?.stamp === stamp) return known.left
  // A stock Windows has no tail; the read costs more but says the same.
  const tail = (await run(io, ['tail', '-c', String(TAIL_BYTES), file.path])) || (await tailOf(io, file.path, TAIL_BYTES))
  const left = leftOffOf(tail, file.title)
  if (isLeftOffEmpty(left)) return known?.left ?? null
  cache.leftOff[grown.root] = { stamp, left }

  return left
}

// The last turns come from the transcript's tail, but a task list made before it would be cut there and later ticks
// would land on the wrong rows: the chat's list, read from its whole transcript, is the one shown.
export function withWholeTasks(left: LeftOff | null, chats: readonly Chat[], newest: FileSum | null): LeftOff | null {
  const chat = newest === null ? undefined : chats.find(one => one.id === sessionOf(newest.path))

  return left === null || chat === undefined ? left : { ...left, tasks: chat.tasks }
}

// A folder's own estimate first; a joined project falls back on the newest of its other folders'.
function bestEstimate(grown: Grown, estimates: Record<string, Estimate>): Estimate | null {
  const others = (grown.also ?? []).flatMap(root => estimates[root] ?? []).sort((a, b) => b.at - a.at)

  return estimates[grown.root] ?? others[0] ?? null
}

async function firstCommitOf(io: Io, grown: Grown): Promise<string> {
  return grown.isGit ? ((await factsOf(io, grown.root))?.firstCommit ?? '') : ''
}

type Spec = { plans: PlanRow[]; estimates: Record<string, Estimate>; cache: Cache; chats: ChatCache; nowMs: number }

async function complete(io: Io, grown: Grown, spec: Spec): Promise<Project> {
  const read = grown.isGit ? await readGitAndLog(io, grown.root).catch(() => null) : null
  const git = read?.git ?? null
  const log = read?.log ?? []
  const estimate = bestEstimate(grown, spec.estimates)
  const { newest, chatFiles, ...rest } = grown
  const chats = await readChats(io, chatFiles, { kept: spec.cache.chats ?? {}, next: spec.chats, nowMs: spec.nowMs }).catch(() => [])

  return {
    ...rest,
    git,
    plans: spec.plans,
    estimate,
    percent: percentOf(spec.plans, estimate ?? undefined, git?.head ?? ''),
    leftOff: withWholeTasks(await readLeftOff(io, grown, spec.cache).catch(() => null), chats, newest),
    chats,
    ...(log.length > 0 ? { log } : {}),
  }
}


// One pass: changed transcripts, projects, then each shown project's plans, git and last words.
export async function collect(io: Io, paths: Paths, onStep: (label: 'scan' | 'build') => void): Promise<Snapshot> {
  const cacheText = await io.read(`${paths.own}/cache.json`).catch(() => '')
  const cache = parseJson<Cache>(cacheText, { files: {}, leftOff: {} })
  const idsText = await io.read(`${paths.own}/${IDS_FILE}`).catch(() => '')
  cache.files = cache.scan === SCAN_VERSION ? withIds(cache.files, parseJson<Record<string, string>>(idsText, {})) : {}
  cache.scan = SCAN_VERSION
  onStep('scan')
  const files = await scanFiles(io, `${paths.config}/projects`, cache.files)
  cache.files = files
  onStep('build')
  const list = withoutCopies(Object.values(files))
  const cwds = [...new Set(list.map(file => file.cwd).filter(cwd => cwd !== ''))]
  const started = new Set(list.filter(file => !isAgentFile(file.path)).map(file => file.cwd))
  const roots = await resolveRoots(cwds, started, { io, home: paths.home })
  keepProjectFiles(list, roots)
  const nowMs = await io.now()
  const grown = growProjects(list, { roots, nowMs })
  const hidden = new Set(await hiddenOf(io))
  const estimates = await estimatesOf(io)
  const projects: Project[] = []
  let otherFolders = 0
  let otherTokens = 0
  const found: Found[] = []
  const chats: ChatCache = {}
  for (const one of grown.values()) found.push({ grown: one, plans: await readPlans(one.root, io), firstCommit: await firstCommitOf(io, one) })
  for (const { grown: one, plans } of joinCopies(found)) {
    if (isShown(one, { home: paths.home, hidden, hasPlans: plans.length > 0 })) {
      const project = await complete(io, one, { plans, estimates, cache, chats, nowMs })
      // A page once opened keeps its data file, so the full board can link to it.
      const hasPage = await io.exists(pageDataPath(paths.own, project.root)).catch(() => false)
      projects.push(hasPage ? { ...project, pageKey: pageKey(project.root) } : project)
    } else {
      otherFolders += 1
      otherTokens += spent(one.tokens)
    }
  }
  cache.chats = chats
  await saveCache(io, paths.own, { cache, before: [cacheText, idsText] })

  const snapshot = await withRequests(io, paths.own, { at: nowMs, projects: withClearNames(projects).sort(byRecent), other: { folders: otherFolders, tokens: otherTokens }, hidden: hidden.size })
  // An open project page follows every read, even one that leaves the board as it was (a live chat's new turn).
  await refreshOpenPages(io, paths.own, snapshot)

  return snapshot
}

// The cache is megabytes; most timed reads leave it as it was. One that cannot be written costs only speed: the next
// read starts from the last one written, so it is said in the debug log, never thrown.
async function saveCache(io: Io, own: string, spec: { cache: Cache; before: readonly [string, string] }): Promise<void> {
  const ids = fitIds(spec.cache.files, FILE_MAX_CHARS)
  if (ids.dropped > 0) io.log?.(`projects: answer ids of the ${ids.dropped} oldest transcripts left out to stay under 4 MiB`)
  const text = JSON.stringify({ ...spec.cache, files: withoutIds(spec.cache.files) })
  const writes: [string, string, string][] = [[`${own}/cache.json`, text, spec.before[0]], [`${own}/${IDS_FILE}`, ids.text, spec.before[1]]]
  for (const [path, next, before] of writes) {
    if (next === before) continue
    if (next.length > FILE_MAX_CHARS) io.log?.(`projects: ${path} is over 4 MiB and was not written; the next read starts from the last one`)
    else await io.write(path, next).catch((error: unknown) => io.log?.(`projects: ${path} not written (${error instanceof Error ? error.message : String(error)})`))
  }
}

export const estimatesOf = async (io: Io): Promise<Record<string, Estimate>> =>
  byRootName(((await io.storeGet(ESTIMATES_KEY).catch(() => undefined)) ?? {}) as Record<string, Estimate>)
export const hiddenOf = async (io: Io): Promise<string[]> =>
  (((await io.storeGet(HIDDEN_KEY).catch(() => undefined)) ?? []) as string[]).map(rootName)
export const setHidden = (io: Io, roots: readonly string[]) => io.storeSet(HIDDEN_KEY, [...roots])

const headOf = async (io: Io, path: string, chars: number): Promise<string> => (await io.read(path).catch(() => '')).slice(0, chars)
const tailOf = async (io: Io, path: string, chars: number): Promise<string> => (await io.read(path).catch(() => '')).slice(-chars)

// One small model call on the person's own account, only when they press for it. Null when the model gave no whole answer.
export async function estimateOne(io: Io, project: Project): Promise<Estimate | null> {
  const notes = await Promise.all(NOTE_FILES.map(name => tailOf(io, `${project.root}/${name}`, NOTES_CHARS / NOTE_FILES.length)))
  const prompt = estimatePrompt({
    name: project.name,
    readme: await headOf(io, `${project.root}/README.md`, README_CHARS),
    notes: notes.filter(note => note !== '').join('\n---\n'),
    plans: project.plans,
    commits: project.isGit ? await run(io, ['git', '-C', project.root, 'log', `-${COMMITS_SHOWN}`, '--format=%cs %s']) : '',
    lastPrompt: project.leftOff?.prompt ?? '',
    recap: project.leftOff?.recap ?? '',
    language: lang(),
  })
  const reply = await io.complete({ system: ESTIMATE_SYSTEM, prompt, maxTokens: ESTIMATE_TOKENS, timeoutMs: ESTIMATE_TIMEOUT_MS })
  if (reply === null) return null

  return parseEstimate(reply, { at: await io.now(), head: project.git?.head ?? '' })
}

export async function saveEstimate(io: Io, root: string, estimate: Estimate): Promise<void> {
  await io.storeSet(ESTIMATES_KEY, { ...(await estimatesOf(io)), [root]: estimate })
}

// Worth asking again: never estimated, or commits landed since. A project whose requests are counted has a measured
// percent, and no guess is asked for beside it.
export const needsEstimate = (project: Project): boolean =>
  (project.requests?.percent ?? null) === null && (project.percent.kind !== 'estimate' || project.percent.isStale)
