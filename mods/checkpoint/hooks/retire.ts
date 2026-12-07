import type { Run } from './git'
import { slug } from './key'

// Retention: the restore points of a chat that has saved none for `days` are dropped as a session starts.
// Off (0 days) until the owner turns it on: a dropped point cannot be brought back.

export type Row = { ref: string; at: number }
// `kb` is disk given back, measured before and after; only this mod's own stores are measured and collected.
export type Retired = { points: number; chats: number; kb: number }
export type RetireOpts = { days: number; now: number; session: string }

const DAY_MS = 86_400_000
// Collecting a store of a few GB takes minutes; the engine allows ten at most.
const GC_TIMEOUT_MS = 600_000
// A snapshot under way in another chat has written files no point names yet: gc leaves the last hour's alone.
const GC_GRACE = '1.hour.ago'
const FORMAT = '%(refname)%09%(committerdate:unix)'
// Every store's points in one process: a `#` line names the store the rows after it belong to.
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

// Each store's rows, by its folder. A listing cut short would make a live chat look unused, so it answers nothing.
async function storeRows(run: Run, at: { bin: string; home: string }): Promise<Map<string, Row[]>> {
  const stores = new Map<string, Row[]>()
  const out = await run(['sh', '-c', LIST_STORES, 'sh', `${at.home}/.cache/claude-checkpoint`, at.bin], { cwd: at.home })
  if (out.isStdoutTruncated) return stores
  let rows: Row[] = []
  for (const line of out.stdout.split('\n')) {
    if (line.startsWith('#')) stores.set(line.slice(1), (rows = []))
    else rows.push(...rowsOf(line))
  }

  return stores
}

async function sizeKb(run: Run, dir: string): Promise<number> {
  const out = await run(['du', '-sk', dir], { cwd: dir })

  return out.exitCode === 0 ? Number(out.stdout.split('\t')[0]) || 0 : 0
}

async function drop(run: Run, argv: string[], at: { cwd: string; refs: string[] }): Promise<boolean> {
  const out = await run([...argv, 'update-ref', '--stdin'], { cwd: at.cwd, stdin: at.refs.map(ref => `delete ${ref}\n`).join('') })

  return out.exitCode === 0
}

// One of this mod's own stores: its stale points go, then git collects what no point holds any more.
async function retireStore(run: Run, store: { bin: string; dir: string; rows: Row[] }, cut: { cut: number; session: string }): Promise<Retired> {
  const none = { points: 0, chats: 0, kb: 0 }
  const stale = staleRefs(store.rows, cut)
  if (stale.refs.length === 0) return none
  const argv = [store.bin, `--git-dir=${store.dir}`]
  const before = await sizeKb(run, store.dir)
  if (!(await drop(run, argv, { cwd: store.dir, refs: stale.refs }))) return none
  const collected = await run([...argv, 'gc', `--prune=${GC_GRACE}`, '--quiet'], { cwd: store.dir, timeoutMs: GC_TIMEOUT_MS }).catch(() => null)
  const after = collected?.exitCode === 0 ? await sizeKb(run, store.dir) : before

  return { points: stale.refs.length, chats: stale.chats, kb: Math.max(0, before - after) }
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
  if (at.repoRoot !== null) {
    const listed = await run([at.bin, 'for-each-ref', `--format=${FORMAT}`, 'refs/checkpoints'], { cwd: at.repoRoot })
    const stale = listed.exitCode === 0 && !listed.isStdoutTruncated ? staleRefs(rowsOf(listed.stdout), cut) : { refs: [], chats: 0 }
    if (stale.refs.length > 0 && (await drop(run, [at.bin], { cwd: at.repoRoot, refs: stale.refs }))) Object.assign(total, { points: stale.refs.length, chats: stale.chats })
  }
  if (at.home === '') return total
  for (const [dir, rows] of await storeRows(run, at)) {
    const done = await retireStore(run, { bin: at.bin, dir, rows }, cut)
    Object.assign(total, { points: total.points + done.points, chats: total.chats + done.chats, kb: total.kb + done.kb })
  }

  return total
}
