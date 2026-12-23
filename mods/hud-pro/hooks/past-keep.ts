import type { EngineInterface } from 'claude-code'

import { isLog, mergeLogs } from './past-log'
import type { HudLog } from '../types'

// Where the history log is kept between sessions: a file of its own, `<config>/modz-hud/past.json`. It runs to
// megabytes, and the store writes all its keys anew at every change of one, so beside the limits it cost a rewrite
// of the whole log each time a limit moved. Up to 2026-12 the log was a store key; a chat on that version may still
// write it, so a log found there is always taken in, and the key removed once the file holds it.

const LOG_KEY = 'hud-pro.past'
const FOLDER = 'modz-hud'

const why = (error: unknown): string => (error instanceof Error ? error.message : String(error))

// `root` is `<config>/projects`.
export const pastPath = (root: string): string => `${root.replace(/[\\/][^\\/]*$/, '')}/${FOLDER}/past.json`

async function fileLog($: EngineInterface, path: string): Promise<HudLog | null> {
  try {
    const log: unknown = JSON.parse(await $.fs.read(path))

    return isLog(log) ? log : null
  } catch {
    return null
  }
}

// Asked once by renaming a name that is not there: a missing file is an ordinary refusal, a missing call (an engine
// before 2.1.335) a TypeError.
let renames: boolean | null = null
async function canRename($: EngineInterface, path: string): Promise<boolean> {
  if (renames !== null) return renames
  try {
    await $.fs.rename(`${path}.probe`, `${path}.probe`)
    renames = true
  } catch (error) {
    renames = !(error instanceof TypeError)
  }

  return renames
}

// Put in place in one step where the engine can, so another chat never reads half a log.
async function replace($: EngineInterface, path: string, text: string): Promise<void> {
  if (!(await canRename($, path))) return $.fs.write(path, text)
  const temp = `${path}.${await $.clock.now()}.tmp`
  await $.fs.write(temp, text)
  await $.fs.rename(temp, path)
}

/** Keeps the log in its file, or in the store where no file can be written. */
export async function keepLog($: EngineInterface, root: string, log: HudLog): Promise<void> {
  try {
    await replace($, pastPath(root), JSON.stringify(log))
  } catch (error) {
    $.ui.log(`hud-pro: history file not written (${why(error)})`, { to: 'debug' })
    await $.store.set(LOG_KEY, log).catch((cause: unknown) => $.ui.log(`hud-pro: history not kept (${why(cause)})`, { to: 'debug' }))
  }
}

const isKept = (stored: unknown): boolean => stored !== undefined && stored !== null
export const hasStoredLog = async ($: EngineInterface): Promise<boolean> => isKept(await $.store.get(LOG_KEY).catch(() => undefined))

/** The log the last read came to, from whichever place holds it; a store key found is moved into the file. */
export async function keptLog($: EngineInterface, root: string): Promise<HudLog | null> {
  const [filed, stored] = await Promise.all([fileLog($, pastPath(root)), $.store.get(LOG_KEY).catch(() => undefined)])
  if (!isLog(stored)) {
    // Of a shape no longer read: it would only weigh on every write of the store.
    if (isKept(stored)) await $.store.delete(LOG_KEY).catch((error: unknown) => $.ui.log(`hud-pro: old history not dropped (${why(error)})`, { to: 'debug' }))

    return filed
  }
  const log = filed === null ? stored : mergeLogs(filed, stored)
  try {
    await replace($, pastPath(root), JSON.stringify(log))
    await $.store.delete(LOG_KEY)
  } catch (error) {
    // The key stays for the next session to move.
    $.ui.log(`hud-pro: history not moved to its file (${why(error)})`, { to: 'debug' })
  }

  return log
}
