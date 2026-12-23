import { atom, read } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import { titleOf } from './chats'
import { homeOf, isWindows } from './home-dir'

// This chat's name as the app's sidebar shows it, read from its transcript: `custom-title` lines when the person
// renamed it, `ai-title` lines the app wrote. Each chat looks up its own alone and its heartbeat tells the others. A
// transcript can run to hundreds of MB, and the app writes the name again as the chat grows: the file's end is read
// once, then only what was added since. A name further back is asked of one `find`+`grep`, never on Windows (where
// `find` is another program), and less and less often while there is none.

// State refs live in each file that reads them: the scan follows literals, not imports.
const transcript = atom({ plugin: 'savvy-progress', key: 'transcript' } as const, '')

const MINUTE = 60_000
/** How long a found name stands before it is looked up again: a rename is rare. */
export const TITLE_FOUND_MS = 5 * MINUTE
/** How long after each miss in a row the name is looked for again; the last one repeats. */
export const TITLE_MISSED_MS = [MINUTE, 5 * MINUTE, 30 * MINUTE] as const
/** How much of the transcript's end is read for the name. */
export const TITLE_TAIL_BYTES = 1024 * 1024
// Longer than any title line: one caught half written is read whole by the next look, which starts this much before.
const OVERLAP_BYTES = 4096
// `/usr/bin/grep` takes about a second over a 176 MB transcript.
const LOOKUP_TIMEOUT_MS = 5000
// Only an id of this shape ever goes into a path: nothing else another session wrote reaches the file system.
const SESSION_ID = /^[0-9a-f-]{8,64}$/
// The app writes each title line starting so; a prompt that quotes one sits inside another line.
const TITLE_LINE = '^\\{"type":"(custom-title|ai-title)"'
const IS_TITLE = new RegExp(TITLE_LINE)
// The transcript sits at <config>/projects/<folder>/<id>.jsonl.
const TRANSCRIPT_TAIL = /([\\/][^\\/]*){3}$/

export const isSessionId = (id: string): boolean => SESSION_ID.test(id)

type TitleLine = { type?: unknown; customTitle?: unknown; aiTitle?: unknown }

const lineOf = (line: string): TitleLine | null => {
  if (!IS_TITLE.test(line)) return null
  try {
    const value: unknown = JSON.parse(line)
    return typeof value === 'object' && value !== null ? (value as TitleLine) : null
  } catch {
    return null
  }
}

const named = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() !== '' ? value : undefined)

/** A name, and whether the person gave it: one the app wrote later never takes its place. */
type Named = { title: string; isGiven: boolean }

/** The sidebar's name in a transcript's title lines: the newest the person gave, else the newest the app wrote. */
export function sidebarTitleOf(lines: string): Named | undefined {
  let written: string | undefined
  for (const line of lines.split('\n').reverse()) {
    const fact = lineOf(line)
    const given = fact?.type === 'custom-title' ? named(fact.customTitle) : undefined
    if (given !== undefined) return { title: given, isGiven: true }
    if (written === undefined && fact?.type === 'ai-title') written = named(fact.aiTitle)
  }
  return written === undefined ? undefined : { title: written, isGiven: false }
}

/** A name as last looked up, when, and how many looks in a row found none. */
export type Looked = Partial<Named> & { at: number; misses: number }

const waitOf = (looked: Looked): number =>
  looked.title === undefined ? (TITLE_MISSED_MS[Math.min(looked.misses, TITLE_MISSED_MS.length) - 1] ?? 0) : TITLE_FOUND_MS

export const isDue = (looked: Looked | undefined, now: number): boolean => looked === undefined || now - looked.at >= waitOf(looked)

// This session's own name, and how far its transcript was read (`hasGap`: a part before that never was). Emptied on
// session.start, so a reload or a test starts afresh; another id (after /clear) starts over too.
let own: { id: string; looked?: Looked } = { id: '' }
let seen: { path: string; upTo: number; hasGap: boolean } | undefined

export function forgetTitle(): void {
  own = { id: '' }
  seen = undefined
}

/** The sidebar's name for this session, as last found (masked and cut like any title), or none. */
export const sidebarTitle = (id: string): string | undefined => (own.id === id ? own.looked?.title : undefined)

/** A turn ended: the app names a chat after its first answer, so one still unnamed is looked for soon again. */
export function expectTitle(): void {
  if (own.looked?.title === undefined && own.looked !== undefined) own.looked = { ...own.looked, misses: Math.min(own.looked.misses, 1) }
}

async function configRoot($: EngineInterface, path: string): Promise<string> {
  if (path.endsWith('.jsonl')) return path.replace(TRANSCRIPT_TAIL, '')
  const dir = await $.env.get('CLAUDE_CONFIG_DIR').catch(() => undefined)
  if (dir) return dir
  const home = await homeOf($)
  return home === '' ? '' : `${home}/.claude`
}

// The title lines added to the transcript since the last look; undefined where it is not (the chat moved folders).
async function newLines($: EngineInterface, path: string): Promise<string | undefined> {
  const size = (await $.fs.stat(path).catch(() => undefined))?.size
  if (size === undefined) return undefined
  const before = seen?.path === path && seen.upTo <= size ? seen : { upTo: 0, hasGap: false }
  if (before.upTo === size) return ''
  const offset = Math.max(0, before.upTo - OVERLAP_BYTES, size - TITLE_TAIL_BYTES)
  const text = String(await $.fs.read(path, { offset, length: size - offset }))
  seen = { path, upTo: size, hasGap: before.hasGap || offset > before.upTo }
  return text
}

// Found by id, wherever the session was parked ("spare-…" folders, worktrees): arguments as an array, no shell.
async function searched($: EngineInterface, root: string, id: string): Promise<string> {
  const argv = ['find', `${root}/projects`, '-maxdepth', '2', '-name', `${id}.jsonl`, '-exec', 'grep', '-a', '-h', '-E', TITLE_LINE, '{}', '+']
  return (await $.process.run(argv, { timeoutMs: LOOKUP_TIMEOUT_MS })).stdout
}

async function lookUp($: EngineInterface, id: string): Promise<Named | undefined> {
  const path = await read($, transcript)
  const added = path.endsWith(`${id}.jsonl`) ? await newLines($, path) : undefined
  const near = sidebarTitleOf(added ?? '')
  if (near !== undefined) return near
  // A known name with nothing new since stands; a file read from its first byte has no other place to look.
  if (added !== undefined && (own.looked?.title !== undefined || seen?.hasGap !== true)) return undefined
  if (await isWindows($)) return undefined
  const root = await configRoot($, path)
  return root === '' ? undefined : sidebarTitleOf(await searched($, root, id))
}

/** Looks up this session's name when it is due; a miss or a failure keeps the name found before. */
export async function nameSession($: EngineInterface, id: string): Promise<void> {
  if (!isSessionId(id)) return
  if (own.id !== id) own = { id }
  const now = await $.clock.now()
  const before = own.looked
  if (!isDue(before, now)) return
  // Stamped before the look, as a miss: a quick glance meanwhile does not start the same look again.
  own.looked = { ...before, at: now, misses: (before?.misses ?? 0) + 1 }
  try {
    const found = await lookUp($, id)
    const title = titleOf(found?.title ?? '')
    if (found === undefined || title === '' || own.id !== id || (before?.isGiven === true && !found.isGiven)) return
    own.looked = { title, isGiven: found.isGiven, at: now, misses: 0 }
  } catch (error) {
    $.ui.log(`savvy-progress: no sidebar name for this chat this time (${String(error)})`, { to: 'debug' })
  }
}
