import { boardOfScript, dataPath, patchRequests, patchedScript, syncPages, writeData } from './board'
import { readCounts } from './board-requests'
import { collect } from './collect'
import type { Io, Paths } from './collect'
import { compileAll, itemsFor } from './compile'
import { adoptSpellings } from './ledger-adopt'
import { freshLedger, readLedger } from './ledger-io'
import type { LedgerIo } from './ledger-io'
import { resolveLinks } from './ledger-links'
import { claimed, locked } from './ledger-lock'
import { compileLogPath, ledgerPath, pageDataPath, pageKey } from './page-key'
import { buildProjectPage, filesOf, refreshProjectPage, writeProjectPage } from './project-page'
import { isAgentFile, sessionOf } from './scan'
import type { Ask, FileSum, ProjectPage, RequestCounts, Snapshot } from '../types'

// Keeping the owner's pages up to date without the pane: after every change of a ledger this process makes, and at the
// end of each turn of the chat, its own project's page and its row on the board; the whole board when it has grown old;
// and now and then a compile of the project's old messages no row holds. All of it runs after the hook has returned,
// one piece of work at a time in a process, and the long ones (a full read, a compile) under a lock across processes.

// Older than this, a turn's end reads the whole board again; else only this project's row is patched.
export const BOARD_STALE_MS = 10 * 60_000
// A full read that held its lock this long is taken to have died with its process.
const BOARD_HOLD_MS = 15 * 60_000
// A message is compiled on its own only once its chat has been still this long (a chat still at work states its own).
export const COMPILE_QUIET_MS = 30 * 60_000
// At most one compile of a project in this long, whatever chat or process starts it.
export const COMPILE_EVERY_MS = 60 * 60_000
const COMPILE_HOLD_MS = 10 * 60_000
export const COMPILE_CHUNKS = 2
// At most this many compiles of one project in any 24 hours: the hourly pace alone would allow 24, each up to
// COMPILE_CHUNKS model calls, and nothing else bounds what an owner who writes all day is charged for them.
export const COMPILE_RUNS_PER_DAY = 6
const DAY_MS = 86_400_000
// The log is only for counting, so it keeps the runs of a few days and no more.
const COMPILE_LOG_KEPT = 40
// A project's first page reads every chat it ever had, so a full read makes only this many pages for other projects.
export const PAGES_PER_READ = 3
const JSONL = '.jsonl'

export type FreshIo = Io & LedgerIo

/** Where this chat's project is, and the engine's side of it: the snapshot the pane holds, and what to tell it. */
export type FreshCtx = {
  paths: Paths
  pluginRoot: string
  root: string
  // This chat's session id and transcript: its own messages are never compiled on its behalf.
  chat: string
  transcript: string
  snapshot: () => Promise<Snapshot | null>
  onBoard: (snapshot: Snapshot) => Promise<void>
  onCounts: (root: string, counts: RequestCounts | undefined) => Promise<void>
}

// One compile at a time in this process, the pane's button's and a turn end's alike.
export const compileGate = { isBusy: false }
// One full read of the board at a time in this process, the pane's timed one and a turn end's alike: both rewrite the
// same cache and the same files.
export const boardGate = { isReading: false }

const why = (error: unknown): string => (error instanceof Error ? error.message : String(error))
const dirOf = (path: string): string => path.replace(/[\\/][^\\/]*$/, '')
const isoOf = (ms: number): string => new Date(ms).toISOString()
export const compileStampPath = (own: string, root: string): string => ledgerPath(own, root).replace(/\.json$/, '.compiled')

/** The board's own read time on disk; 0 when there is no board. */
export async function boardAt(io: Pick<Io, 'read'>, own: string): Promise<number> {
  return boardOfScript(await io.read(dataPath(own)).catch(() => ''))?.at ?? 0
}

/** A project's chats as they stand on disk now: each chat's size and time read again from its folder (the board's
 * read may be old), and this chat's own transcript added when the board has not seen it yet. */
export async function freshFiles(io: Pick<Io, 'list'>, files: readonly FileSum[], transcript: string): Promise<FileSum[]> {
  const mains = files.filter(file => !isAgentFile(file.path))
  const dirs = [...new Set([...mains.map(file => dirOf(file.path)), ...(transcript === '' ? [] : [dirOf(transcript)])])]
  const stamps = new Map<string, { size: number; mtimeMs: number }>()
  for (const dir of dirs) {
    for (const entry of await io.list(dir).catch(() => [])) if (entry.kind === 'file' && entry.name.endsWith(JSONL)) stamps.set(`${dir}/${entry.name}`, entry)
  }
  const out = files.map(file => {
    const stamp = isAgentFile(file.path) ? undefined : stamps.get(file.path)

    return stamp === undefined ? file : { ...file, size: stamp.size, mtimeMs: stamp.mtimeMs }
  })
  const own = stamps.get(transcript)
  if (own !== undefined && !out.some(file => file.path === transcript)) {
    out.push({ path: transcript, size: own.size, mtimeMs: own.mtimeMs, cwd: '', title: '', first: '', last: '', tools: 0, models: {} })
  }

  return out
}

/** This project's page data written again and its row of the board patched; null when the board does not know it. */
export async function refreshOne(io: FreshIo, ctx: FreshCtx): Promise<{ page: ProjectPage; files: FileSum[] } | null> {
  const { own } = ctx.paths
  await syncPages(io, { own, pluginRoot: ctx.pluginRoot })
  // The board on disk first: another chat's full read may be newer than what this process holds.
  const script = await io.read(dataPath(own)).catch(() => '')
  const found = boardOfScript(script)?.projects.find(one => one.root === ctx.root) ?? (await ctx.snapshot())?.projects.find(one => one.root === ctx.root)
  const counts = await readCounts(io, own, ctx.root)
  const patch = { root: ctx.root, requests: counts }
  const patched = patchedScript(script, patch)
  // Most turns change no request: the lock, two processes, is taken only for a write.
  if (patched !== null && patched !== script) await boardLocked(io, own, () => patchRequests(io, own, patch))
  await ctx.onCounts(ctx.root, counts)
  if (found === undefined) return null
  const { requests: _old, ...rest } = found
  const project = counts === undefined ? rest : { ...rest, requests: counts }
  const files = await freshFiles(io, await filesOf(io, own, project), ctx.transcript)
  const page = await refreshProjectPage(io, { own, project, nowMs: await io.now(), files })

  return { page, files }
}

// The board file's short lock: a patch and a full read's write never cross, in this process or another.
const boardLocked = <T>(io: FreshIo, own: string, work: () => Promise<T>): Promise<T> => locked(io, dataPath(own), work)

/** The pane's compile press under the same lock across processes as one on its own; null when another holds it. */
export const compileLocked = <T>(io: FreshIo, path: string, work: () => Promise<T>): Promise<T | null> => claimed(io, `${path}.compile`, COMPILE_HOLD_MS, work)

/** After a full read, the projects that have no page yet, or one older than their last work, get one: the most lately
 * worked on first, PAGES_PER_READ a read, never this chat's own (refreshOne writes that). Returns the snapshot with
 * the new pages named, so the board links to them at once. */
export async function otherPages(io: FreshIo, ctx: FreshCtx, snapshot: Snapshot): Promise<Snapshot> {
  const { own } = ctx.paths
  const written = new Map((await io.list(`${own}/p`).catch(() => [])).map(entry => [entry.name, entry.mtimeMs]))
  const made = new Set<string>()
  // A page that fails to build counts too: it is tried again at the next read, not three more in its place.
  let tried = 0
  for (const project of snapshot.projects) {
    if (tried >= PAGES_PER_READ) break
    const pageAt = written.get(`${pageKey(project.root)}.js`) ?? 0
    if (project.root === ctx.root || pageAt >= (Date.parse(project.lastAt) || 0)) continue
    tried += 1
    const built = await buildProjectPage(io, { own, project, files: await filesOf(io, own, project), nowMs: await io.now() })
      .then(page => writeProjectPage(io, own, page).then(() => true))
      .catch((error: unknown) => (io.log?.(`projects: no page for ${project.name} (${why(error)})`), false))
    if (built) made.add(project.root)
  }
  if (made.size === 0) return snapshot

  return { ...snapshot, projects: snapshot.projects.map(project => (made.has(project.root) ? { ...project, pageKey: pageKey(project.root) } : project)) }
}

/** The whole board read again and written, when it is older than BOARD_STALE_MS and no other process is at it (asked
 * again once the lock is held); null when it was not. */
export async function fullRead(io: FreshIo, ctx: FreshCtx): Promise<Snapshot | null> {
  const { own } = ctx.paths
  const isStale = async () => (await io.now()) - (await boardAt(io, own)) > BOARD_STALE_MS
  if (boardGate.isReading) return null
  // Raised before the first wait, so the pane's timed read cannot start beside this one.
  boardGate.isReading = true
  try {
    if (!(await isStale())) return null
    const done = await claimed(io, `${own}/board-read`, BOARD_HOLD_MS, async () => {
      if (!(await isStale())) return null
      await syncPages(io, { own, pluginRoot: ctx.pluginRoot })
      const read = await collect(io, ctx.paths, () => undefined)
      for (const project of read.projects) await adoptSpellings(io, own, project.root)
      const snapshot = await otherPages(io, ctx, read)
      await io.write(`${own}/snapshot.json`, JSON.stringify(snapshot))
      await boardLocked(io, own, () => writeData(io, own, snapshot))
      await ctx.onBoard(snapshot)

      return snapshot
    })

    return done ?? null
  } finally {
    boardGate.isReading = false
  }
}

// The chats that have been still for COMPILE_QUIET_MS, as their transcripts on disk say; never this chat.
function quietChats(files: readonly FileSum[], spec: { chat: string; nowMs: number }): Set<string> {
  const mains = files.filter(file => !isAgentFile(file.path))

  return new Set(mains.filter(file => spec.nowMs - file.mtimeMs >= COMPILE_QUIET_MS).map(file => sessionOf(file.path)).filter(chat => chat !== spec.chat))
}

/** The messages a compile may take on its own: in a still chat, and old enough. */
export function quietAsks(asks: readonly Ask[], spec: { files: readonly FileSum[]; chat: string; nowMs: number }): Ask[] {
  const quiet = quietChats(spec.files, spec)

  return asks.filter(ask => quiet.has(ask.chat) && !ask.isLive && spec.nowMs - Date.parse(ask.at) >= COMPILE_QUIET_MS)
}

/** One compile that ran on its own: when, and what it cost in calls and characters. Never the messages' words. */
export type CompileRun = { at: number; calls: number; chars: number; rows: number; failed: number }

const isRun = (value: unknown): value is CompileRun =>
  typeof value === 'object' && value !== null && ['at', 'calls', 'chars', 'rows', 'failed'].every(key => Number.isFinite((value as Record<string, unknown>)[key]))

/** The compiles a project's log holds; a log that is missing or cannot be read counts as empty. */
export async function compileRuns(io: Pick<Io, 'read'>, path: string): Promise<CompileRun[]> {
  try {
    const raw: unknown = JSON.parse(await io.read(path))

    return Array.isArray(raw) ? raw.filter(isRun) : []
  } catch {
    return []
  }
}

const runsToday = (runs: readonly CompileRun[], nowMs: number): number => runs.filter(run => nowMs - run.at < DAY_MS).length

const stampOf = async (io: Pick<Io, 'read'>, path: string): Promise<number> => Number((await io.read(path).catch(() => '')).trim()) || 0

/** A compile of the project's still messages no row holds, at most COMPILE_CHUNKS calls, when none ran in the last
 * COMPILE_EVERY_MS anywhere. The time is kept before the model is asked, so a failing model (or an engine with no
 * model call, whose call throws) waits as long as a working one and lands nothing. Returns the rows it landed. */
export async function autoCompile(io: FreshIo, ctx: FreshCtx, read: { page: ProjectPage; files: readonly FileSum[] }): Promise<number> {
  const { own } = ctx.paths
  const path = ledgerPath(own, ctx.root)
  const stamp = compileStampPath(own, ctx.root)
  const log = compileLogPath(own, ctx.root)
  const nowMs = await io.now()
  if (compileGate.isBusy || nowMs - (await stampOf(io, stamp)) < COMPILE_EVERY_MS) return 0
  if (runsToday(await compileRuns(io, log), nowMs) >= COMPILE_RUNS_PER_DAY) return 0
  const asks = quietAsks(read.page.asks, { files: read.files, chat: ctx.chat, nowMs })
  if (asks.length === 0) return 0
  compileGate.isBusy = true
  try {
    const done = await compileLocked(io, path, async () => {
      if ((await io.now()) - (await stampOf(io, stamp)) < COMPILE_EVERY_MS) return 0
      const items = itemsFor(asks, resolveLinks(await freshLedger(io, path, ctx.root), read.page.asks))
      if (items.length === 0) return 0
      const at = await io.now()
      await io.write(stamp, String(at))
      const out = await compileAll(io, { items, path, project: ctx.root, at: isoOf(at), onChunk: async () => undefined, maxChunks: COMPILE_CHUNKS })
      const runs = [...(await compileRuns(io, log)), { at, calls: out.calls, chars: out.chars, rows: out.rows, failed: out.failed }]
      await io.write(log, JSON.stringify(runs.slice(-COMPILE_LOG_KEPT)))

      return out.rows
    })

    return done ?? 0
  } finally {
    compileGate.isBusy = false
  }
}

// What is waiting: a refresh of the project (after a ledger change) or a whole turn end (which includes one).
const queue = { isRunning: false, isRefreshWanted: false, isTurnWanted: false, ctx: null as { io: FreshIo; ctx: FreshCtx } | null }

async function turnWork(io: FreshIo, ctx: FreshCtx): Promise<void> {
  await fullRead(io, ctx)
  const read = await refreshOne(io, ctx)
  if (read === null) return
  // The compile runs on by itself, so a ledger change meanwhile is not kept waiting; its rows are drawn after.
  void autoCompile(io, ctx, read)
    .then(rows => (rows > 0 ? wanted(io, ctx, 'refresh') : undefined))
    .catch((error: unknown) => io.log?.(`projects: compile on its own failed (${why(error)})`))
}

async function drain(): Promise<void> {
  if (queue.isRunning) return
  queue.isRunning = true
  try {
    while ((queue.isRefreshWanted || queue.isTurnWanted) && queue.ctx !== null) {
      const { io, ctx } = queue.ctx
      const isTurn = queue.isTurnWanted
      queue.isRefreshWanted = false
      queue.isTurnWanted = false
      await (isTurn ? turnWork(io, ctx) : refreshOne(io, ctx)).catch((error: unknown) => io.log?.(`projects: pages not brought up to date (${why(error)})`))
    }
  } finally {
    queue.isRunning = false
  }
}

/** Asks for the work and returns at once: it runs after whatever is running now, and asks made meanwhile run once. */
export function wanted(io: FreshIo, ctx: FreshCtx, kind: 'refresh' | 'turn'): Promise<void> {
  queue.ctx = { io, ctx }
  if (kind === 'turn') queue.isTurnWanted = true
  else queue.isRefreshWanted = true

  return drain()
}
