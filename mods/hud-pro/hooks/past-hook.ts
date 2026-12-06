import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { pastsOf } from './past'
import { EMPTY_LOG, logOf } from './past-log'
import { scanLog } from './past-scan'
import type { ScanIo } from './past-scan'
import { HUB_PANE } from './hub'
import type { HudLog } from '../types'

// The Usage pane's history: the transcripts' folder from the session's own transcript path, the log kept in the
// store across sessions, and a read of the changed transcripts as the pane opens and then at most every few
// minutes while it stays open, in a dispatch of its own and one at a time. Until a read has worked nothing shows.
// Once neither the pane nor the hub's Usage page is up the timer stops; the next open starts it again.

const PANE = 'hud-pro'
// Version 3 under a key of its own: a session still on the old bundle reads and writes only its version 2 key, so
// neither ever reads the other's value as its own. The old value is brought over once, then removed.
const LOG_KEY = 'hud-pro.days'
const OLD_KEY = 'hud-pro.past'
// The transcripts are read again at most this often, and only while the pane is open.
export const PAST_REFRESH_MS = 300_000

const pastAtom = atom({ plugin: 'hud-pro', key: 'past' } as const, null)
const rootAtom = atom({ plugin: 'hud-pro', key: 'pastRoot' } as const, '')

type Kept = { log: HudLog | null; isLoaded: boolean; isReading: boolean; timer: { cancel: () => void } | null; triedAt: number; isNoted: boolean }
const kept: Kept = { log: null, isLoaded: false, isReading: false, timer: null, triedAt: Number.NEGATIVE_INFINITY, isNoted: false }

// Windows writes the transcript's path with backslashes.
const folderOf = (path: string): string => path.slice(0, Math.max(0, Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'))))

// `<config>/projects/<project>/<session>.jsonl` → `<config>/projects`; '' for no path.
export const rootOf = (transcript: string): string => (transcript.endsWith('.jsonl') ? folderOf(folderOf(transcript)) : '')

const why = (error: unknown): string => (error instanceof Error ? error.message : String(error))

function scanIo($: EngineInterface): ScanIo {
  const note = (text: string) => {
    if (!kept.isNoted) $.ui.log(text, { to: 'debug' })
    kept.isNoted = true
  }

  return { list: dir => $.fs.list(dir), spawn: argv => $.process.spawn({ argv }), note }
}

const storedLog = async ($: EngineInterface, key: string): Promise<HudLog | null> => logOf(await $.store.get(key).catch(() => undefined))

// The last log a read came to, from an earlier session: shown until the next read.
async function loadLog($: EngineInterface): Promise<void> {
  if (kept.isLoaded) return
  kept.isLoaded = true
  const saved = (await storedLog($, LOG_KEY)) ?? (await storedLog($, OLD_KEY))
  if (saved === null) return
  kept.log = saved
  const nowMs = await $.clock.now()
  await update($, pastAtom, () => pastsOf(saved.days, nowMs))
}

async function readTranscripts($: EngineInterface, root: string): Promise<void> {
  try {
    const nowMs = await $.clock.now()
    const read = await scanLog(scanIo($), { root, log: kept.log ?? EMPTY_LOG, nowMs })
    // Another engine may have stored a later read meanwhile: that one is kept, never rolled back to this one.
    const stored = await storedLog($, LOG_KEY)
    const log = stored !== null && stored.at > read.at ? stored : read
    kept.log = log
    await update($, pastAtom, () => pastsOf(log.days, nowMs))
    if (log === stored) return
    await $.store.set(LOG_KEY, log).catch((error: unknown) => $.ui.log(`hud-pro: history not kept (${why(error)})`, { to: 'debug' }))
    if ((await $.store.get(OLD_KEY).catch(() => undefined)) !== undefined) await $.store.delete(OLD_KEY).catch(() => undefined)
  } catch (error) {
    $.ui.log(`hud-pro: transcripts not readable (${why(error)})`, { to: 'debug' })
  } finally {
    kept.isReading = false
  }
}

// A read starts when the last one is old.
export async function readIfOld($: EngineInterface): Promise<void> {
  await loadLog($)
  const root = await read($, rootAtom)
  const nowMs = await $.clock.now()
  const lastMs = Math.max(kept.log?.at ?? Number.NEGATIVE_INFINITY, kept.triedAt)
  if (root === '' || kept.isReading || nowMs - lastMs < PAST_REFRESH_MS) return
  kept.isReading = true
  kept.triedAt = nowMs
  $.clock.after(1, () => readTranscripts($, root))
}

// While the pane stays open, or the MODZ hub shows its Usage page, a read every few minutes; else the timer stops.
async function tick($: EngineInterface): Promise<void> {
  try {
    // Without the hub loaded there is no page: its values are refused, not missing.
    const stage = await $.state.get({ plugin: 'modz', key: 'stage' }).then(got => got.value, () => undefined)
    const drawn = await $.state.get({ plugin: 'modz', key: 'drawn' }).then(got => got.value, () => undefined)
    const isPage = stage?.pane === HUB_PANE && Array.isArray(drawn) && drawn.includes(HUB_PANE)
    if (isPage || (await $.ui.panes()).some(pane => pane.id === PANE)) return await readIfOld($)
    kept.timer?.cancel()
    kept.timer = null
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

type On = Parameters<Register>[0]

export function onPast(on: On) {
  // Every classic event carries the transcript's path; the start is enough.
  on('classic.SessionStart', async ($, e, next) => {
    const root = rootOf(typeof e.transcript_path === 'string' ? e.transcript_path : '')
    if (root !== '') await update($, rootAtom, () => root)

    return next(e)
  }).catch(($, e, next) => next(e))

  on('ui.open', async ($, e, next) => {
    const opened = await next(e)
    if (e.id === PANE) await startReading($)

    return opened
  }).catch(($, e, next) => next(e))
}
