import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import { isWindows } from './home-dir'
import { currentLang, t } from './i18n'
import { heldRuns } from './outside-join'
import { CODEX_QUIET_MAX_MS, HEAD_BYTES, NEON_SQL, TAIL_BYTES, codexFirst, codexHead, codexRun, codexState, codexTail, neonRows, neonRun, neonSeen, rolloutStart } from './outside-live'
import type { CodexTail, LiveRun, NeonRow } from './outside-live'
import { setDimiOn } from './outside'
import { DIMI_FILE, DIMI_GONE_MS, DIMI_JOB, dimiRecord, dimiRoot, dimiRun } from './outside-dimi'
import type { DimiRecord } from './outside-dimi'
import { isSame } from './same'

// The engine side of outside-live.ts: on the presence timer it looks for Codex and Antigravity at work on this machine
// and keeps what it finds in `outsideLive`, written only when it changed. While one is at work, or this chat has just
// started one, every tick (5 s) looks; otherwise every third, and none where nothing draws. Cheap by construction: today's
// Codex folder is listed (yesterday's too just after midnight), and only a rollout written in the last minutes is
// read, its start once (`head -c`, `grep -m`) and its end when it changed (`tail -c`); a resumed chat writes into an
// older day's folder, so a `find` over the sessions looks for those once a minute. Antigravity's summaries are asked
// with one read-only sqlite3 call, at most every 10 s and only when its files changed. Neither installed: a stat or
// two a tick, nothing else. The files may hold keys: only the fields outside-live.ts names are ever kept.
// Dimi's records are looked at only where MODZ_DIMI_DIR names their folder, and with `$.fs` alone: they are kept on
// Windows, which has no head, tail, find or sqlite3, so the other two are not looked for there.

const live = atom({ plugin: 'savvy-progress', key: 'outsideLive' } as const, { runs: [], root: '' })
const pane = atom({ plugin: 'savvy-progress', key: 'outsidePane' } as const, { runs: [], root: '', recent: [] })

type Engine = EngineInterface
const RUN = { timeoutMs: 4000 } as const
const FIND_EVERY_MS = 60_000
/** With nobody at work, how often a look is made: a job just started shows within this. */
export const IDLE_LOOK_MS = 15_000
// After a command of this chat's that starts a worker, every tick looks for this long: its record comes a moment later.
const EXPECT_MS = 60_000
// A job over, or silent for good, is looked at again only this often: its record hardly ever changes.
const SETTLED_LOOK_MS = 60_000
// Under the 5 s beat, so every beat looks: two stats, and the query only when they changed.
const NEON_EVERY_MS = 4000
// Just after midnight a run started yesterday still writes into yesterday's folder.
const MIDNIGHT_MS = 60 * 60_000
// Of Dimi's job folders, whose names begin with their start, the newest this many are looked at, and any seen at work.
// shortcut: a job still at work after this many newer ones is missed by a chat opened since; keeping finished jobs'
// folders out of the root would lift it.
const DIMI_LOOKED = 20
// The Agents pane lists the jobs Dimi finished within this long, the newest this many.
const RECENT_MS = 12 * 60 * 60_000
const RECENT_MAX = 5
// The Agents pane is redrawn for what moves at every step (the words of now, steps, tokens) at most this often: a page
// redrawn more often loses the hover under the pointer.
const STEPS_EVERY_MS = 30_000
// What the card's facts are rounded to, so the stored value (and every page that reads it) changes less often.
const ROUND = { at: 30_000, tokens: 1000 }

type Rollout = { path: string; name: string; changedAt: number }
type Kept = { head: ReturnType<typeof codexHead> | null; first?: { model?: string; task?: string }; tail?: { stamp: string; facts: CodexTail } }

type Job = { stamp: string; facts?: DimiRecord; settledAt?: number }

const memory = {
  isBusy: false,
  // When the last look was, whether it found anybody, and until when one is expected.
  lookedAt: Number.NEGATIVE_INFINITY,
  hasRuns: false,
  expectUntil: Number.NEGATIVE_INFINITY,
  rollouts: new Map<string, Kept>(),
  // Rollouts in older folders found written lately, by path.
  resumed: new Set<string>(),
  findAt: Number.NEGATIVE_INFINITY,
  neon: { at: Number.NEGATIVE_INFINITY, stamp: '', rows: [] as NeonRow[] },
  // When each Antigravity row that has no time of its own yet was first seen.
  neonFirst: new Map<string, number>(),
  // Dimi's records by job folder: the facts last read whole, the file's stamp then, and since when it is settled.
  dimi: new Map<string, Job>(),
  paneAt: Number.NEGATIVE_INFINITY,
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

// One job's record, read when it changed. One caught half written, or held by its writer, leaves the facts read before;
// its stamp is not kept, so the next look reads it again.
async function dimiOne($: Engine, file: string, job: { name: string; madeAt: number }, now: number): Promise<LiveRun | undefined> {
  const kept = memory.dimi.get(job.name)
  if (kept?.settledAt !== undefined && now - kept.settledAt < SETTLED_LOOK_MS) return kept.facts && dimiRun(kept.facts, now)
  const stat = await $.fs.stat(file).catch(() => undefined)
  const age = stat === undefined ? Number.POSITIVE_INFINITY : now - stat.mtimeMs
  const stamp = stat === undefined ? '' : `${stat.mtimeMs}:${stat.size}`
  const facts = age <= RECENT_MS && stamp !== kept?.stamp ? await $.fs.read(file).then(text => dimiRecord(String(text)), () => undefined) : undefined
  const known = facts ?? kept?.facts
  const run = known && dimiRun(known, now)
  // Not yet settled: at work, a record that could not be read this time, or a folder too new to have its record.
  const isUnread = age <= DIMI_GONE_MS && facts === undefined && stamp !== kept?.stamp
  const isSettled = !isUnread && (run === undefined ? now - (stat?.mtimeMs ?? job.madeAt) > DIMI_GONE_MS : run.state === 'done')
  memory.dimi.set(job.name, { stamp: facts === undefined ? (kept?.stamp ?? '') : stamp, ...(known ? { facts: known } : {}), ...(isSettled ? { settledAt: now } : {}) })

  return run
}

// Dimi's folder where this machine names one, '' anywhere else; a "Dimi: …" helper is a courier only there.
async function dimiDir($: Engine): Promise<string> {
  const named = await $.env.get('MODZ_DIMI_DIR').catch(() => undefined)
  const root = named ? dimiRoot(named, await $.env.get('LOCALAPPDATA').catch(() => undefined)) : ''
  setDimiOn(root !== '')

  return root
}

async function dimiRuns($: Engine, now: number): Promise<LiveRun[]> {
  const root = await dimiDir($)
  if (root === '' || (await $.fs.stat(root).catch(() => undefined)) === undefined) return []
  const entries = await $.fs.list(root).catch(() => undefined)
  // The folder is there but could not be listed this time: the jobs already known are looked at all the same.
  const made = new Map((entries ?? []).map(entry => [entry.name, entry.mtimeMs]))
  const jobs = entries === undefined ? [...memory.dimi.keys()] : entries.flatMap(entry => (entry.kind === 'dir' && DIMI_JOB.test(entry.name) ? [entry.name] : [])).sort()
  const isThere = new Set(jobs)
  for (const job of memory.dimi.keys()) if (!isThere.has(job)) memory.dimi.delete(job)
  const newest = new Set(jobs.slice(-DIMI_LOOKED))
  const runs = await Promise.all([...new Set([...newest, ...memory.dimi.keys()])].map(async job => {
    const run = await dimiOne($, `${root}/${job}/${DIMI_FILE}`, { name: job, madeAt: made.get(job) ?? now }, now)
    // Over, or silent too long: only its place among the newest keeps it looked at.
    if (!newest.has(job) && (run === undefined || run.state === 'done')) memory.dimi.delete(job)

    return run
  }))

  return runs.flatMap(run => run ?? [])
}

/** At a session's start (presence.ts): the first tick looks, and whether this machine has Dimi is known before it, as a
 * courier may be sent out at once. */
export async function startOutside($: Engine): Promise<void> {
  Object.assign(memory, { lookedAt: Number.NEGATIVE_INFINITY, hasRuns: false, expectUntil: Number.NEGATIVE_INFINITY })
  await dimiDir($)
}

/** This chat ran a command that starts an outside worker: its run is looked for on every tick for a while. */
export const expectOutside = (at: number): void => {
  memory.expectUntil = at + EXPECT_MS
}

/** Whether the last look found an outside worker at work. */
export const hasOutside = (): boolean => memory.hasRuns

// Whether this tick looks. Nothing drawn anywhere: none does. Unknown surfaces count as attached.
async function isLookDue($: Engine, now: number): Promise<boolean> {
  const isLively = memory.hasRuns || now < memory.expectUntil
  if (!isLively && now - memory.lookedAt < IDLE_LOOK_MS) return false

  return (await $.session.surfaces().catch(() => null))?.length !== 0
}

// The home folder Codex and Antigravity are looked for in, '' for none: Windows, or an environment that names no HOME.
const unixHome = async ($: Engine): Promise<string> => ((await isWindows($)) ? '' : ((await $.env.get('HOME')) ?? ''))

// What is stored: times and tokens rounded, so a run at work rewrites the value only when its words change.
const steady = (run: LiveRun): LiveRun => ({
  ...run,
  updatedAt: Math.floor(run.updatedAt / ROUND.at) * ROUND.at,
  ...(run.tokens === undefined ? {} : { tokens: Math.round(run.tokens / ROUND.tokens) * ROUND.tokens }),
})

// A run as the Agents pane lists it: the time of its last word, which moves at every look, is left out.
const stillOf = (run: LiveRun): LiveRun => ({ ...run, updatedAt: 0 })

// The jobs Dimi finished lately, the newest first; one still shown as a run of its own is not listed twice.
function recentOf(shown: readonly LiveRun[], now: number): LiveRun[] {
  const isShown = new Set(shown.map(run => run.id))
  const over = [...memory.dimi.values()].flatMap(({ facts }) => (facts === undefined || isShown.has(facts.id) || now - facts.updatedAt > RECENT_MS ? [] : (dimiRun(facts, now) ?? [])))

  return over.filter(run => run.state === 'done').sort((one, two) => two.updatedAt - one.updatedAt).slice(0, RECENT_MAX).map(({ helpers: _helpers, ...run }) => ({ ...run, now: '' }))
}

// The same runs with what moves at every step set aside.
const stepless = (runs: readonly LiveRun[]) => runs.map(({ tokens: _tokens, ...run }) => ({ ...run, now: '', steps: 0, helpers: run.helpers?.map(helper => ({ ...helper, steps: 0 })) }))

async function rootOf($: Engine): Promise<string> {
  const repo = await $.session.repo().catch(() => null)

  return repo?.root ?? (await $.session.cwd().catch(() => ''))
}

/** One look for outside workers at work, when one is due; a look still running when the next tick comes lets that tick pass. */
export async function watchOutside($: Engine): Promise<void> {
  if (memory.isBusy) return
  memory.isBusy = true
  try {
    const now = await $.clock.now()
    if (!(await isLookDue($, now))) return
    memory.lookedAt = now
    const home = await unixHome($)
    const prev = await read($, live)
    const wasLive = (id: string): boolean => prev.runs.some(run => run.id === id && run.state !== 'done')
    const homeRuns = home === '' ? [] : [...(await codexRuns($, home, { now, wasLive })), ...(await neonRuns($, home, { now, wasLive }))]
    const seen = [...homeRuns, ...(await dimiRuns($, now))].map(steady)
    const next = { runs: heldRuns(prev.runs, seen, now), root: await rootOf($) }
    memory.hasRuns = next.runs.length > 0
    if (!isSame(next, prev)) await update($, live, () => next)
    const still = { root: next.root, runs: next.runs.map(stillOf), recent: recentOf(next.runs, now) }
    const shown = await read($, pane)
    const isOnlySteps = shown.root === still.root && isSame(still.recent, shown.recent) && isSame(stepless(still.runs), stepless(shown.runs))
    if (!isSame(still, shown) && (!isOnlySteps || now - memory.paneAt >= STEPS_EVERY_MS)) {
      memory.paneAt = now
      await update($, pane, () => still)
    }
  } catch (error) {
    $.ui.log(`savvy-progress: no look at the outside workers this time (${String(error)})`, { to: 'debug' })
  } finally {
    memory.isBusy = false
  }
}
