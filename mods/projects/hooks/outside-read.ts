import { CODEX_AWK, parseCodexRows } from './outside-codex'
import type { CodexRecord } from './outside-codex'
import { NEON_SQL, parseNeonRows } from './outside-neon'
import type { NeonRow } from './outside-neon'
import type { Io } from './collect'
import { claimed } from './ledger-lock'

// Reading the other tools' stores from the home folder, never throwing: a store that is missing, a tool that is not
// installed (awk, zstd, sqlite3) or a file that cannot be read gives nothing. Codex rollouts are summed once per file
// stamp, kept in memory and in `<own>/outside/codex.json`, so a refresh reads only the files that changed.

export type OutsideIo = Pick<Io, 'list' | 'spawn' | 'read' | 'write' | 'run' | 'exists'> & Partial<Pick<Io, 'now'>>

// More unread files than this is a first read (hundreds of files, most to unpack): one chat does it, the others wait
// for its cache rather than unpack the same files beside it.
export const COLD_FILES = 40
// A first read that held its claim this long is taken to have died with its process.
const COLD_HOLD_MS = 10 * 60_000
const WINDOWS_PATH = /^[A-Za-z]:/
/** What the other tools hold: Codex sessions (Sol's and the owner's), their titles by id, Antigravity's conversations. */
export type ToolRecords = { home: string; codex: CodexRecord[]; titles: Map<string, string>; neon: NeonRow[] }

export const NO_RECORDS: ToolRecords = { home: '', codex: [], titles: new Map(), neon: [] }

const CACHE_VERSION = 1
// The engine refuses a write over 4 MiB; a non-ASCII letter takes two bytes (collect.ts FILE_MAX_CHARS).
const CACHE_MAX_CHARS = 3_500_000
// Files per awk run: the argument list stays far below any system's limit.
const BATCH = 100
// A session being written changes at every answer; it is read again at most this often.
const REREAD_MS = 60_000
const SQLITE_MS = 8000
const ROLLOUT = /^rollout-.*\.jsonl(\.zst)?$/
const ZST = '.zst'
const DATE_PART = /^\d+$/
const DAY_DEPTH = 3
// Where zstd sits when the app's PATH (a desktop app's is short) does not name it.
const ZSTD_PLACES = ['/opt/homebrew/bin/zstd', '/usr/local/bin/zstd', '/usr/bin/zstd']
const PROBE_MS = 3000
const HOME_IN_ROOT = /^(\/Users\/[^/]+|\/home\/[^/]+|[A-Za-z]:[\\/]Users[\\/][^\\/]+)/

type Kept = { stamp: string; readAt: number; record: CodexRecord | null }
type CodexCache = { version: number; files: Record<string, Kept> }
type Rollout = { path: string; stamp: string }

const held = new Map<string, CodexCache>()

/** The home folder: the parent of a `.claude` config folder, else the one a project folder sits in; '' when neither
 * says. The page's data is built from the mod's own folder (`<config>/modz-projects`), which names no home itself. */
export function homeOf(own: string, roots: readonly string[]): string {
  const config = own.replace(/[\\/]modz-projects[\\/]?$/, '')
  if (/[\\/]\.claude$/.test(config)) return config.replace(/[\\/]\.claude$/, '')
  for (const root of roots) {
    const found = HOME_IN_ROOT.exec(root)?.[1]
    if (found !== undefined) return found
  }

  return ''
}

// sessions/YYYY/MM/DD/rollout-*.jsonl[.zst] and archived_sessions/rollout-*.
async function rollouts(io: OutsideIo, dir: string, depth: number): Promise<Rollout[]> {
  const found: Rollout[] = []
  for (const entry of await io.list(dir).catch(() => [])) {
    const path = `${dir}/${entry.name}`
    if (entry.kind === 'file' && ROLLOUT.test(entry.name)) found.push({ path, stamp: `${entry.size}:${entry.mtimeMs}` })
    else if (entry.kind === 'dir' && depth > 0 && DATE_PART.test(entry.name)) found.push(...(await rollouts(io, path, depth - 1)))
  }

  return found
}

async function loadCache(io: OutsideIo, path: string): Promise<CodexCache> {
  const kept = held.get(path)
  if (kept !== undefined) return kept
  try {
    const parsed = JSON.parse(await io.read(path).catch(() => '')) as CodexCache
    if (parsed.version === CACHE_VERSION && typeof parsed.files === 'object') return parsed
  } catch {
    // No cache yet, or one from another version: every rollout is read again.
  }

  return { version: CACHE_VERSION, files: {} }
}

// The zstd to unpack aged rollouts with; '' when there is none, and those rollouts stay unread (and are not kept).
async function zstdOf(io: OutsideIo): Promise<string> {
  const probe = await io.run(['zstd', '--version'], PROBE_MS).catch(() => ({ exitCode: 1, stdout: '' }))
  if (probe.exitCode === 0) return 'zstd'
  for (const place of ZSTD_PLACES) if (await io.exists(place).catch(() => false)) return place

  return ''
}

async function awkRows(io: OutsideIo, paths: readonly string[], zstd: string): Promise<string> {
  const out: string[] = []
  try {
    const stream = io.spawn(['awk', '-v', `zstd=${zstd}`, CODEX_AWK, ...paths])
    for await (const chunk of stream) if (chunk.stream === 'stdout') out.push(chunk.text)
    await stream.result
  } catch {
    // No awk on this machine: these rollouts stay unread.
  }

  return out.join('')
}

async function readCodex(io: OutsideIo, spec: { own: string; dir: string; nowMs: number }): Promise<CodexRecord[]> {
  const cachePath = `${spec.own}/outside/codex.json`
  const cache = await loadCache(io, cachePath)
  const found = [...(await rollouts(io, `${spec.dir}/sessions`, DAY_DEPTH)), ...(await rollouts(io, `${spec.dir}/archived_sessions`, 0))]
  const isFresh = (one: Rollout): boolean => {
    const kept = cache.files[one.path]

    return kept !== undefined && (kept.stamp === one.stamp || spec.nowMs - kept.readAt < REREAD_MS)
  }
  const unread = found.filter(one => !isFresh(one))
  const zstd = unread.some(one => one.path.endsWith(ZST)) ? await zstdOf(io) : ''
  const stale = unread.filter(one => zstd !== '' || !one.path.endsWith(ZST))
  const files: Record<string, Kept> = {}
  for (const one of found) if (isFresh(one)) files[one.path] = cache.files[one.path] as Kept
  const readStale = async (): Promise<true> => {
    for (let at = 0; at < stale.length; at += BATCH) {
      const batch = stale.slice(at, at + BATCH)
      const read = parseCodexRows(await awkRows(io, batch.map(one => one.path), zstd))
      for (const one of batch) if (read.has(one.path)) files[one.path] = { stamp: one.stamp, readAt: spec.nowMs, record: read.get(one.path) ?? null }
    }

    return true
  }
  // The claim stands in the mod's own folder, which is there before any cache is: `outside/` is made by the first write.
  const lockIo = { ...io, now: io.now ?? (async () => spec.nowMs), wait: async () => undefined, platform: WINDOWS_PATH.test(spec.own) ? 'win32' : 'posix' }
  const didRead = stale.length <= COLD_FILES ? await readStale() : await claimed(lockIo, `${spec.own}/outside-codex-read`, COLD_HOLD_MS, readStale).catch(() => null)
  // Another chat is at the first read: what is known so far is answered, and nothing is written over its cache.
  if (didRead === null) return Object.values(files).flatMap(kept => (kept.record === null ? [] : [kept.record]))
  const next = { version: CACHE_VERSION, files }
  held.set(cachePath, next)
  const isChanged = stale.length > 0 || Object.keys(cache.files).length !== Object.keys(files).length
  const text = isChanged ? JSON.stringify(next) : ''
  if (isChanged && text.length <= CACHE_MAX_CHARS) await io.write(cachePath, text).catch(() => undefined)

  return Object.values(files).flatMap(kept => (kept.record === null ? [] : [kept.record]))
}

// `session_index.jsonl`: one line per rename, the last one wins.
async function readTitles(io: OutsideIo, dir: string): Promise<Map<string, string>> {
  const titles = new Map<string, string>()
  for (const line of (await io.read(`${dir}/session_index.jsonl`).catch(() => '')).split('\n')) {
    try {
      const row = JSON.parse(line) as { id?: unknown; thread_name?: unknown }
      if (typeof row.id === 'string' && typeof row.thread_name === 'string') titles.set(row.id, row.thread_name)
    } catch {
      // A line cut short while Codex writes it.
    }
  }

  return titles
}

// Read-only sqlite cannot open a WAL database whose `-shm` file is gone (Antigravity closed): it would have to make
// one. Then the file is read as immutable, which takes no lock and makes nothing, and may miss a write in flight.
async function readNeon(io: OutsideIo, db: string): Promise<NeonRow[]> {
  if (!(await io.exists(db).catch(() => false))) return []
  const query = (target: string) => io.run(['sqlite3', '-readonly', '-json', target, NEON_SQL], SQLITE_MS).catch(() => ({ exitCode: 1, stdout: '' }))
  const plain = await query(db)
  const done = plain.exitCode === 0 ? plain : await query(immutableUri(db))

  return done.exitCode === 0 ? parseNeonRows(done.stdout) : []
}

/** `file:/path?immutable=1`, with a Windows drive's path written as /C:/…. */
export function immutableUri(path: string): string {
  const slashed = path.replace(/\\/g, '/')

  return `file:${encodeURI(/^[A-Za-z]:/.test(slashed) ? `/${slashed}` : slashed).replace(/\?/g, '%3F').replace(/#/g, '%23')}?immutable=1`
}

/** Everything the other tools hold that this mod reads; nothing when the home folder is unknown. */
export async function readToolRecords(io: OutsideIo, spec: { own: string; home: string; nowMs: number }): Promise<ToolRecords> {
  if (spec.home === '') return NO_RECORDS
  const dir = `${spec.home}/.codex`

  return {
    home: spec.home,
    codex: await readCodex(io, { own: spec.own, dir, nowMs: spec.nowMs }).catch(() => []),
    titles: await readTitles(io, dir),
    neon: await readNeon(io, `${spec.home}/.gemini/antigravity/conversation_summaries.db`).catch(() => []),
  }
}
