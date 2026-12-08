import type { Run } from './git'
import { slug } from './key'

// Retention: the restore points of a chat that has saved none for `days` are dropped as a session starts.
// Off (0 days) until the owner turns it on: a dropped point cannot be brought back.

export type Row = { ref: string; at: number }
// `kb` is disk given back, measured before and after; only this mod's own stores are measured and collected.
export type Retired = { points: number; chats: number; kb: number }
// `log` hears what went wrong, for the debug log.
export type RetireOpts = { days: number; now: number; session: string; log?: (text: string) => void }

const DAY_MS = 86_400_000
// Collecting a store of a few GB takes minutes; the engine allows ten at most.
const GC_TIMEOUT_MS = 600_000
// A snapshot under way in another chat has written files no point names yet: gc leaves the last hour's alone,
// and no store is collected while a snapshot's own index file is in it (git.ts waits on its side for `gc.pid`).
const GC_GRACE = '1.hour.ago'
const FORMAT = '%(refname)%09%(committerdate:unix)'
// Every store's points in one process: a `#` line names the store the rows after it belong to.
// A snapshot's index file (or its lock) touched in the last half hour; an older one was left by a process that died.
const SNAPSHOT_UNDER_WAY = `find "$1" -maxdepth 1 -name 'checkpoint-*' -mmin -30 | grep -q .`
const LIST_STORES = `for d in "$1"/*.git; do [ -d "$d" ] || continue; echo "#$d"; "$2" --git-dir="$d" for-each-ref --format='${FORMAT}' refs/checkpoints; done`

// A point's chat: its ref without the point's own name (`refs/checkpoints/<folder>/<chat>/`).
const chatOf = (ref: string): string => ref.slice(0, ref.lastIndexOf('/') + 1)

/** The points of every chat whose newest one is older than `cut`; the chat asking keeps its own, however old. */
export function staleRefs(rows: Row[], opts: { cut: number; session: string }): { refs: string[]; chats: number } {
  const newest = new Map<string, number>()
  for (const row of rows) newest.set(chatOf(row.ref), Math.max(newest.get(chatOf(row.ref)) ?? 0, row.at))
  const own = `/${slug(opts.session)}/`
  const isStale = (chat: string) => !chat.endsWith(own) && (newest.get(chat) ?? 0) < opts.cut

  return { refs: rows.filter(row => isStale(chatOf(row.ref))).map(row => row.ref), chats: [...newest.keys()].filter(isStale).length }
}

function rowOf(line: string): Row | null {
  const [ref = '', unix = ''] = line.split('\t')

  return ref.startsWith('refs/checkpoints/') && Number(unix) > 0 ? { ref, at: Number(unix) * 1000 } : null
}

const rowsOf = (out: string): Row[] => out.split('\n').flatMap(line => rowOf(line) ?? [])

type Cut = { cut: number; session: string }
type Git = { argv: string[]; cwd: string }

// One repository's points; null when git could not list them all (a listing that failed or was cut short would
// make a live chat look unused, so nothing is decided from it).
async function listed(run: Run, git: Git): Promise<Row[] | null> {
  const out = await run([...git.argv, 'for-each-ref', `--format=${FORMAT}`, 'refs/checkpoints'], { cwd: git.cwd })

  return out.exitCode === 0 && !out.isStdoutTruncated ? rowsOf(out.stdout) : null
}

// The stores that may hold an unused chat, from one listing of them all: only a first look, each is listed again
// by itself before anything goes.
async function candidates(run: Run, at: { bin: string; home: string }, cut: Cut): Promise<string[]> {
  const out = await run(['sh', '-c', LIST_STORES, 'sh', `${at.home}/.cache/claude-checkpoint`, at.bin], { cwd: at.home })
  const stores = new Map<string, Row[]>()
  let rows: Row[] = []
  for (const line of out.stdout.split('\n')) {
    if (line.startsWith('#')) stores.set(line.slice(1), (rows = []))
    else rows.push(...rowsOf(line))
  }

  return [...stores].filter(([, found]) => staleRefs(found, cut).refs.length > 0).map(([dir]) => dir)
}

async function sizeKb(run: Run, dir: string): Promise<number> {
  const out = await run(['du', '-sk', dir], { cwd: dir })

  return out.exitCode === 0 ? Number(out.stdout.split('\t')[0]) || 0 : 0
}

// The unused chats' points, listed now and dropped at once; what went, or nothing when git refused.
async function dropStale(run: Run, git: Git, cut: Cut): Promise<{ points: number; chats: number }> {
  const stale = staleRefs((await listed(run, git)) ?? [], cut)
  if (stale.refs.length === 0) return { points: 0, chats: 0 }
  const out = await run([...git.argv, 'update-ref', '--stdin'], { cwd: git.cwd, stdin: stale.refs.map(ref => `delete ${ref}\n`).join('') })

  return out.exitCode === 0 ? { points: stale.refs.length, chats: stale.chats } : { points: 0, chats: 0 }
}

// The disk a store gives back once git collects what no point holds any more; 0 when it could not be collected
// now (a snapshot is under way there, or git failed), and the next drop in that store collects it.
// shortcut: git dates a packed file by its pack, which every snapshot renews, so a packed store sets the files
// aside now and gives their space back at its next collection (measured: 8 of 137 MB at once); collect a store
// that holds a set-aside pack (objects/pack/*.mtimes) older than the grace if that wait ever matters.
async function collect(run: Run, git: Git, log: RetireOpts['log']): Promise<number> {
  const busy = await run(['sh', '-c', SNAPSHOT_UNDER_WAY, 'sh', git.cwd], { cwd: git.cwd })
  if (busy.exitCode === 0) return 0
  const before = await sizeKb(run, git.cwd)
  const done = await run([...git.argv, 'gc', `--prune=${GC_GRACE}`, '--quiet'], { cwd: git.cwd, timeoutMs: GC_TIMEOUT_MS }).catch((cause: unknown) => (log?.(`checkpoint: ${git.cwd} could not be collected (${String(cause)})`), null))

  return done?.exitCode === 0 ? Math.max(0, before - (await sizeKb(run, git.cwd))) : 0
}

/**
 * Drops the points of chats unused for `days`: in this folder's repository (`repoRoot`, null outside one) and in
 * every store this mod keeps for folders without git. A real repository is never collected here: git does that
 * in its own time, so only the count is known for it.
 */
export async function retire(run: Run, at: { bin: string; home: string; repoRoot: string | null }, opts: RetireOpts): Promise<Retired> {
  const total: Retired = { points: 0, chats: 0, kb: 0 }
  if (!(opts.days > 0)) return total
  const cut = { cut: opts.now - opts.days * DAY_MS, session: opts.session }
  const add = (done: { points: number; chats: number }, kb = 0) => Object.assign(total, { points: total.points + done.points, chats: total.chats + done.chats, kb: total.kb + kb })
  if (at.repoRoot !== null) add(await dropStale(run, { argv: [at.bin], cwd: at.repoRoot }, cut))
  if (at.home === '') return total
  for (const dir of await candidates(run, at, cut)) {
    const git = { argv: [at.bin, `--git-dir=${dir}`], cwd: dir }
    const done = await dropStale(run, git, cut)
    if (done.points > 0) add(done, await collect(run, git, opts.log))
  }

  return total
}
