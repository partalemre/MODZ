import { atom, read } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import { titleOf } from './chats'

// Each chat's name as the app's sidebar shows it, read from its transcript: `custom-title` lines when the person
// renamed it, `ai-title` lines the app wrote. Looked up on the reading side, by session id, so a chat idle on an
// older build is named too. A transcript can run to hundreds of MB: it is never read here, one `find`+`grep` hands
// back its title lines alone, and a name is looked up again only every few minutes (a rename is rare).

// State refs live in each file that reads them: the scan follows literals, not imports.
const transcript = atom({ plugin: 'savvy-progress', key: 'transcript' } as const, '')

const MINUTE = 60_000
/** How long a found name stands before it is looked up again. */
export const TITLE_FOUND_MS = 5 * MINUTE
/** A chat named nothing yet gets its name after its first answer: looked up again sooner. */
export const TITLE_MISSED_MS = MINUTE
// `/usr/bin/grep` takes about a second over a 176 MB transcript.
const LOOKUP_TIMEOUT_MS = 5000
// Only an id of this shape ever goes into a path: nothing else another session wrote reaches the file system.
const SESSION_ID = /^[0-9a-f-]{8,64}$/
// The app writes each title line starting so; a prompt that quotes one sits inside another line.
const TITLE_LINE = '^\\{"type":"(custom-title|ai-title)"'
// The transcript sits at <config>/projects/<folder>/<id>.jsonl.
const TRANSCRIPT_TAIL = /([\\/][^\\/]*){3}$/

export const isSessionId = (id: string): boolean => SESSION_ID.test(id)

type TitleLine = { type?: unknown; customTitle?: unknown; aiTitle?: unknown }

const lineOf = (line: string): TitleLine | null => {
  try {
    const value: unknown = JSON.parse(line)
    return typeof value === 'object' && value !== null ? (value as TitleLine) : null
  } catch {
    return null
  }
}

const named = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() !== '' ? value : undefined)

/** The sidebar's name in a transcript's title lines: the newest the person gave, else the newest the app wrote. */
export function sidebarTitleOf(lines: string): string | undefined {
  let written: string | undefined
  for (const line of lines.split('\n').reverse()) {
    const fact = lineOf(line)
    if (fact?.type === 'custom-title' && named(fact.customTitle)) return named(fact.customTitle)
    if (written === undefined && fact?.type === 'ai-title') written = named(fact.aiTitle)
  }
  return written
}

/** A name as last looked up, and when. */
export type Looked = { title?: string; at: number }

export const isDue = (looked: Looked | undefined, now: number): boolean =>
  looked === undefined || now - looked.at >= (looked.title === undefined ? TITLE_MISSED_MS : TITLE_FOUND_MS)

// Per session id; emptied on session.start, so a reload or a test starts afresh.
const titles = new Map<string, Looked>()

export const forgetTitles = (): void => titles.clear()

/** The sidebar's name for a session, as last found (masked and cut like any title), or none. */
export const sidebarTitle = (id: string): string | undefined => titles.get(id)?.title

async function configRoot($: EngineInterface): Promise<string> {
  const path = await read($, transcript)
  if (path.endsWith('.jsonl')) return path.replace(TRANSCRIPT_TAIL, '')
  const dir = await $.env.get('CLAUDE_CONFIG_DIR').catch(() => undefined)
  if (dir) return dir
  const home = await $.env.get('HOME').catch(() => undefined)
  return home ? `${home}/.claude` : ''
}

// Found by id, wherever the session was parked ("spare-…" folders, worktrees): arguments as an array, no shell.
async function lookUp($: EngineInterface, root: string, id: string): Promise<string | undefined> {
  const argv = ['find', `${root}/projects`, '-maxdepth', '2', '-name', `${id}.jsonl`, '-exec', 'grep', '-a', '-h', '-E', TITLE_LINE, '{}', '+']
  const { stdout } = await $.process.run(argv, { timeoutMs: LOOKUP_TIMEOUT_MS })
  const found = sidebarTitleOf(stdout)
  return found === undefined ? undefined : titleOf(found) || undefined
}

/** Looks up the names of these sessions that are due; a miss or a failure keeps the name found before. */
export async function nameSessions($: EngineInterface, ids: readonly string[]): Promise<void> {
  const now = await $.clock.now()
  const due = ids.filter(id => isSessionId(id) && isDue(titles.get(id), now))
  if (due.length === 0) return
  // Stamped before the look: a quick glance meanwhile does not start the same look again.
  for (const id of due) titles.set(id, { title: titles.get(id)?.title, at: now })
  const root = await configRoot($)
  if (root === '') return
  await Promise.all(due.map(async id => {
    try {
      const found = await lookUp($, root, id)
      if (found !== undefined) titles.set(id, { title: found, at: now })
    } catch (error) {
      $.ui.log(`savvy-progress: no sidebar name for a chat this time (${String(error)})`, { to: 'debug' })
    }
  }))
}

/** Drops the names of sessions no longer around. */
export const keepTitles = (ids: readonly string[]): void => {
  for (const id of [...titles.keys()]) if (!ids.includes(id)) titles.delete(id)
}
