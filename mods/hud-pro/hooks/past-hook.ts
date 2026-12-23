import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { pastsOf } from './past'
import { hasStoredLog, keepLog, keptLog } from './past-keep'
import { EMPTY_LOG } from './past-log'
import { scanLog } from './past-scan'
import type { ScanIo } from './past-scan'
import { HUB_PANE } from './hub'
import type { HudLog } from '../types'

// The Usage pane's history: the transcripts' folder from the session's own transcript path, the log kept in a
// file of its own across sessions (past-keep.ts), and a read of the changed transcripts as the pane opens and then
// at most every few minutes while it stays open, in a dispatch of its own and one at a time. Until a read has worked
// nothing shows.

const PANE = 'hud-pro'
// The transcripts are read again at most this often, and only while the pane is open.
export const PAST_REFRESH_MS = 300_000
// After the start's own work: moving a log left in the store reads and writes megabytes, once.
const MOVE_AFTER_MS = 5_000

const pastAtom = atom({ plugin: 'hud-pro', key: 'past' } as const, null)
const rootAtom = atom({ plugin: 'hud-pro', key: 'pastRoot' } as const, '')

type Kept = { log: HudLog | null; loading: Promise<void> | null; isReading: boolean; timer: { cancel: () => void } | null; triedAt: number }
const kept: Kept = { log: null, loading: null, isReading: false, timer: null, triedAt: Number.NEGATIVE_INFINITY }

function stopTicking(): void {
  kept.timer?.cancel()
  kept.timer = null
}

// Windows writes the transcript's path with backslashes.
const folderOf = (path: string): string => path.slice(0, Math.max(0, Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'))))

// `<config>/projects/<project>/<session>.jsonl` → `<config>/projects`; '' for no path.
export const rootOf = (transcript: string): string => (transcript.endsWith('.jsonl') ? folderOf(folderOf(transcript)) : '')

const why = (error: unknown): string => (error instanceof Error ? error.message : String(error))

function scanIo($: EngineInterface): ScanIo {
  return { list: dir => $.fs.list(dir), spawn: argv => $.process.spawn({ argv }), read: (path, range) => $.fs.read(path, range) }
}

// Once a session, and waited for by all who ask: a read started from a log still on its way would begin from nothing.
async function loadLog($: EngineInterface, root: string): Promise<void> {
  if (root === '') return
  kept.loading ??= showKept($, root)
  await kept.loading
}

// The last log a read came to, from an earlier session: shown until the next read.
async function showKept($: EngineInterface, root: string): Promise<void> {
  const saved = await keptLog($, root)
  if (saved === null) return
  kept.log = saved
  const nowMs = await $.clock.now()
  await update($, pastAtom, () => pastsOf(saved.days, nowMs))
}

async function readTranscripts($: EngineInterface, root: string): Promise<void> {
  try {
    const nowMs = await $.clock.now()
    const log = await scanLog(scanIo($), { root, log: kept.log ?? EMPTY_LOG, nowMs })
    kept.log = log
    await update($, pastAtom, () => pastsOf(log.days, nowMs))
    await keepLog($, root, log)
  } catch (error) {
    $.ui.log(`hud-pro: transcripts not readable (${why(error)})`, { to: 'debug' })
  } finally {
    kept.isReading = false
  }
}

// A read starts when the last one is old.
export async function readIfOld($: EngineInterface): Promise<void> {
  const root = await read($, rootAtom)
  await loadLog($, root)
  const nowMs = await $.clock.now()
  const lastMs = Math.max(kept.log?.at ?? Number.NEGATIVE_INFINITY, kept.triedAt)
  if (root === '' || kept.isReading || nowMs - lastMs < PAST_REFRESH_MS) return
  kept.isReading = true
  kept.triedAt = nowMs
  $.clock.after(1, () => readTranscripts($, root))
}

// While the pane stays open, or the MODZ hub shows its Usage page, a read every few minutes; once neither is up the
// timer stops, and the next open starts it again.
async function tick($: EngineInterface): Promise<void> {
  try {
    // Without the hub loaded there is no page: its values are refused, not missing.
    const stage = await $.state.get({ plugin: 'modz', key: 'stage' }).then(got => got.value, () => undefined)
    const drawn = await $.state.get({ plugin: 'modz', key: 'drawn' }).then(got => got.value, () => undefined)
    const isPage = stage?.pane === HUB_PANE && Array.isArray(drawn) && drawn.includes(HUB_PANE)
    if (isPage || (await $.ui.panes()).some(pane => pane.id === PANE)) return await readIfOld($)
    stopTicking()
  } catch (error) {
    $.ui.log(`hud-pro: history tick failed (${why(error)})`, { to: 'debug' })
  }
}

// The history is read as the Usage view comes up (this mod's pane, or the page the hub draws), then every few minutes.
export async function startReading($: EngineInterface): Promise<void> {
  try {
    await readIfOld($)
    kept.timer ??= $.clock.every(PAST_REFRESH_MS, () => void tick($))
  } catch (error) {
    $.ui.log(`hud-pro: history read not started (${why(error)})`, { to: 'debug' })
  }
}

// A log still in the store weighs on every write of a limit, whether or not the pane is ever opened.
async function moveLog($: EngineInterface, root: string): Promise<void> {
  if (kept.loading === null && (await hasStoredLog($))) await loadLog($, root)
}

type On = Parameters<Register>[0]

export function onPast(on: On) {
  // Every classic event carries the transcript's path; the start is enough.
  on('classic.SessionStart', async ($, e, next) => {
    const root = rootOf(typeof e.transcript_path === 'string' ? e.transcript_path : '')
    if (root !== '') {
      await update($, rootAtom, () => root)
      $.clock.after(MOVE_AFTER_MS, () => void moveLog($, root))
    }

    return next(e)
  }).catch(($, e, next) => next(e))

  on('session.end', ($, e, next) => {
    stopTicking()

    return next(e)
  })

  on('ui.open', async ($, e, next) => {
    const opened = await next(e)
    if (e.id === PANE) await startReading($)

    return opened
  }).catch(($, e, next) => next(e))
}
