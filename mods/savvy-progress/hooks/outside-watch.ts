import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import { currentLang, t } from './i18n'
import { heldRuns } from './outside-join'
import { CODEX_QUIET_MAX_MS, HEAD_BYTES, NEON_SQL, TAIL_BYTES, codexFirst, codexHead, codexRun, codexState, codexTail, neonRows, neonRun, neonSeen, rolloutStart } from './outside-live'
import type { CodexTail, LiveRun, NeonRow } from './outside-live'
import { isSame } from './same'

// The engine side of outside-live.ts: on the presence timer (every 5 s) it looks for Codex and Antigravity at work on
// this machine and keeps what it finds in `outsideLive`, written only when it changed. Cheap by construction: today's
// Codex folder is listed (yesterday's too just after midnight), and only a rollout written in the last minutes is
// read, its start once (`head -c`, `grep -m`) and its end when it changed (`tail -c`); a resumed chat writes into an
// older day's folder, so a `find` over the sessions looks for those once a minute. Antigravity's summaries are asked
// with one read-only sqlite3 call, at most every 10 s and only when its files changed. Neither installed: a stat or
// two a tick, nothing else. The files may hold keys: only the fields outside-live.ts names are ever kept.

const live = atom({ plugin: 'savvy-progress', key: 'outsideLive' } as const, { runs: [], root: '' })
const pane = atom({ plugin: 'savvy-progress', key: 'outsidePane' } as const, { runs: [], root: '' })

type Engine = EngineInterface
const RUN = { timeoutMs: 4000 } as const
const FIND_EVERY_MS = 60_000
// Under the 5 s beat, so every beat looks: two stats, and the query only when they changed.
const NEON_EVERY_MS = 4000
// Just after midnight a run started yesterday still writes into yesterday's folder.
const MIDNIGHT_MS = 60 * 60_000
// What the card's facts are rounded to, so the stored value (and every page that reads it) changes less often.
const ROUND = { at: 30_000, tokens: 1000 }

type Rollout = { path: string; name: string; changedAt: number }
type Kept = { head: ReturnType<typeof codexHead> | null; first?: { model?: string; task?: string }; tail?: { stamp: string; facts: CodexTail } }

const memory = {
  isBusy: false,
  rollouts: new Map<string, Kept>(),
  // Rollouts in older folders found written lately, by path.
  resumed: new Set<string>(),
  findAt: Number.NEGATIVE_INFINITY,
  neon: { at: Number.NEGATIVE_INFINITY, stamp: '', rows: [] as NeonRow[] },
  // When each Antigravity row that has no time of its own yet was first seen.
  neonFirst: new Map<string, number>(),
}

const pad = (n: number): string => String(n).padStart(2, '0')
const dayDir = (root: string, at: number): string => {
  const day = new Date(at)

  return `${root}/${day.getFullYear()}/${pad(day.getMonth() + 1)}/${pad(day.getDate())}`
}

async function text($: Engine, argv: string[]): Promise<string> {
  const done = await $.process.run(argv, RUN).catch(() => undefined)

  return done === undefined || done.exitCode !== 0 ? '' : done.stdout
}

async function listed($: Engine, dir: string, since: number): Promise<Rollout[]> {
  const entries = await $.fs.list(dir).catch(() => [])

  return entries.flatMap(entry => (entry.kind === 'file' && entry.name.startsWith('rollout-') && entry.name.endsWith('.jsonl') && entry.mtimeMs >= since ? [{ path: `${dir}/${entry.name}`, name: entry.name, changedAt: entry.mtimeMs }] : []))
}

// Rollouts in older folders written in the last two minutes (a chat resumed days later); asked once a minute.
async function resumed($: Engine, root: string, now: number): Promise<Rollout[]> {
  if (now - memory.findAt >= FIND_EVERY_MS) {
    memory.findAt = now
    const found = await text($, ['find', root, '-name', 'rollout-*.jsonl', '-mmin', '-2'])
    for (const path of found.split('\n')) if (path.trim() !== '') memory.resumed.add(path.trim())
  }
  const kept: Rollout[] = []
  for (const path of memory.resumed) {
    const stat = await $.fs.stat(path).catch(() => undefined)
    if (stat === undefined || now - stat.mtimeMs > CODEX_QUIET_MAX_MS) memory.resumed.delete(path)
    else kept.push({ path, name: path.split('/').at(-1) ?? '', changedAt: stat.mtimeMs })
  }

  return kept
}

async function codexRuns($: Engine, home: string, at: { now: number; wasLive: (id: string) => boolean }): Promise<LiveRun[]> {
  const root = `${(await $.env.get('CODEX_HOME')) || `${home}/.codex`}/sessions`
  const since = at.now - CODEX_QUIET_MAX_MS
  const days = new Date(at.now).getHours() * 3_600_000 + new Date(at.now).getMinutes() * 60_000 < MIDNIGHT_MS ? [at.now, at.now - 86_400_000] : [at.now]
  const found = (await Promise.all(days.map(day => listed($, dayDir(root, day), since)))).flat()
  // No Codex here: nothing else is asked.
  if (found.length === 0 && (await $.fs.stat(root).catch(() => undefined)) === undefined) return []
  const all = new Map([...found, ...(await resumed($, root, at.now))].map(one => [one.path, one]))
  for (const path of memory.rollouts.keys()) if (!all.has(path)) memory.rollouts.delete(path)
  const runs: LiveRun[] = []
  for (const one of all.values()) {
    const run = await codexOne($, one, at)
    if (run !== undefined) runs.push(run)
  }

  return runs
}

// One rollout: its start once, its end when it changed, then whether it is at work.
async function codexOne($: Engine, one: Rollout, at: { now: number; wasLive: (id: string) => boolean }): Promise<LiveRun | undefined> {
  const kept: Kept = memory.rollouts.get(one.path) ?? { head: codexHead(await text($, ['head', '-c', String(HEAD_BYTES), one.path])) ?? null }
  memory.rollouts.set(one.path, kept)
  if (kept.head === null || kept.head === undefined) return undefined
  const head = kept.head
  const stamp = String(one.changedAt)
  if (kept.tail?.stamp !== stamp) {
    const end = await text($, ['tail', '-c', String(TAIL_BYTES), one.path])
    kept.tail = { stamp, facts: codexTail(end, currentLang() === 'tr' ? 'tr' : 'en', end.length < TAIL_BYTES) }
  }
  const tail = kept.tail.facts
  const state = codexState(tail, { changedAt: one.changedAt, now: at.now, wasLive: at.wasLive(head.id) })
  if (state === undefined) return undefined
  kept.first ??= codexFirst(await text($, ['grep', '-m', '3', '-E', '"type":"turn_context"|"type":"UserMessage"|"payload":\\{"type":"user_message"', one.path]))
  const started = rolloutStart(one.name)

  const startedAt = tail.turnAt ?? (Number.isFinite(started) ? started : one.changedAt)

  return codexRun({ head, first: kept.first, tail, startedAt, changedAt: one.changedAt, state })
}

// Read-only sqlite cannot open a WAL database whose `-shm` is gone (Antigravity closed): then it is read as immutable,
// which takes no lock and makes nothing (seen 2026-12-13: the plain open failed with "unable to open database file").
async function neonQuery($: Engine, db: string): Promise<NeonRow[]> {
  const plain = await $.process.run(['sqlite3', '-readonly', '-json', db, NEON_SQL], RUN).catch(() => undefined)
  if (plain !== undefined && plain.exitCode === 0) return neonRows(plain.stdout)

  return neonRows(await text($, ['sqlite3', '-readonly', '-json', `file:${encodeURI(db)}?immutable=1`, NEON_SQL]))
}

async function neonRuns($: Engine, home: string, at: { now: number; wasLive: (id: string) => boolean }): Promise<LiveRun[]> {
  const db = `${home}/.gemini/antigravity/conversation_summaries.db`
  if (at.now - memory.neon.at >= NEON_EVERY_MS) {
    memory.neon.at = at.now
    const main = await $.fs.stat(db).catch(() => undefined)
    // While the app is open its writes go to the `-wal` file first: its time and size count too.
    const wal = main === undefined ? undefined : await $.fs.stat(`${db}-wal`).catch(() => undefined)
    const stamp = main === undefined ? '' : `${main.mtimeMs}:${wal?.mtimeMs ?? 0}:${wal?.size ?? 0}`
    if (stamp !== memory.neon.stamp) memory.neon = { at: at.now, stamp, rows: stamp === '' ? [] : await neonQuery($, db) }
  }
  const stepWord = t().outside.live.step

  return neonSeen(memory.neon.rows, memory.neonFirst, at.now).flatMap(row => neonRun(row, { now: at.now, wasLive: at.wasLive(row.id), stepWord }) ?? [])
}

// What is stored: times and tokens rounded, so a run at work rewrites the value only when its words change.
const steady = (run: LiveRun): LiveRun => ({
  ...run,
  updatedAt: Math.floor(run.updatedAt / ROUND.at) * ROUND.at,
  ...(run.tokens === undefined ? {} : { tokens: Math.round(run.tokens / ROUND.tokens) * ROUND.tokens }),
})

// A run as the Agents pane lists it: what moves while it works is left out.
const stillOf = ({ now: _now, tokens: _tokens, updatedAt: _at, ...run }: LiveRun): LiveRun => ({ ...run, now: '', updatedAt: 0 })

async function rootOf($: Engine): Promise<string> {
  const repo = await $.session.repo().catch(() => null)

  return repo?.root ?? (await $.session.cwd().catch(() => ''))
}

/** One look for outside workers at work; a look still running when the next tick comes lets that tick pass. */
export async function watchOutside($: Engine): Promise<void> {
  if (memory.isBusy) return
  memory.isBusy = true
  try {
    const home = (await $.env.get('HOME')) ?? ''
    if (home === '') return
    const now = await $.clock.now()
    const prev = await read($, live)
    const wasLive = (id: string): boolean => prev.runs.some(run => run.id === id && run.state !== 'done')
    const seen = [...(await codexRuns($, home, { now, wasLive })), ...(await neonRuns($, home, { now, wasLive }))].map(steady)
    const next = { runs: heldRuns(prev.runs, seen, now), root: await rootOf($) }
    if (!isSame(next, prev)) await update($, live, () => next)
    const still = { root: next.root, runs: next.runs.map(stillOf) }
    if (!isSame(still, await read($, pane))) await update($, pane, () => still)
  } catch (error) {
    $.ui.log(`savvy-progress: no look at the outside workers this time (${String(error)})`, { to: 'debug' })
  } finally {
    memory.isBusy = false
  }
}
