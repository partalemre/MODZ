import type { OutsideRun } from '../types'
import { plainCall } from './kit/plain'
import type { Lang } from './kit/lang'

// The workers outside Claude at work on this machine right now, read from the tools' own records, whoever started
// them: Sol (`codex exec`), the owner's own Codex chats, Neon (`agy is`) and his own Antigravity chats. This file only
// reads text the engine side (outside-watch.ts) fetched with `head -c`, `tail -c`, `grep -m` and one `sqlite3` call;
// nothing here reads a file. Every text it keeps is one clipped line for a card he reads: never a command's output.
//
// Codex: one rollout per session, `~/.codex/sessions/YYYY/MM/DD/rollout-*.jsonl`, appended while it works. Its first
// line (`session_meta`, 18-28 KB) names the id, the folder and the originator in its first few hundred characters.
// A turn runs from `task_started` to `task_complete` (or `turn_aborted`); between them `item_completed` items say what
// it said (`AgentMessage`) and ran (`CommandExecution`), `custom_tool_call` the command under way, `token_count` the
// total so far, `turn_context` the model (seen 2026-12-13 in `codex_exec` and `Codex Desktop` rollouts).
// Antigravity: `conversation_summaries.db`, one row per conversation; `status` is CASCADE_RUN_STATUS_IDLE in every row
// seen (34 of 34 on 2026-12-13). RUNNING, BUSY and CANCELING are the app's other values, read from its own bundle.

export type LiveBy = LiveRun['startedBy']
export type LiveState = LiveRun['state']
/** One run of an outside worker as a card shows it (types/index.d.ts OutsideRun). */
export type LiveRun = OutsideRun

/** The originators whose rollouts are someone at work: Sol started by a command, and the owner's own Codex chats. A
 *  rollout made from a Claude chat (`claude-session-filter`) is no Codex at work. */
export const SOL_ORIGINATOR = 'codex_exec'
const OWN_ORIGINATORS = new Set(['Codex Desktop', 'codex_vscode', 'codex-tui', 'codex_work_desktop'])

/** How much of a rollout's start and end is read: the start for who and where, the end for what it does now. */
export const HEAD_BYTES = 2048
export const TAIL_BYTES = 65536
/** Characters a card line keeps. */
export const LINE_MAX = 140
// How much of one line's head says its kind (the rest of a line, a tool's output, is never searched).
const KIND_HEAD = 400
// Characters of a text field taken before unescaping, so a megabyte-long message is never copied whole.
const FIELD_MAX = 2000

/** Squeezed to one line and clipped, for a card. */
export function oneLine(text: string, max = LINE_MAX): string {
  const line = text.replace(/\s+/g, ' ').trim()

  return line.length > max ? `${line.slice(0, max - 1).trimEnd()}…` : line
}

// A JSON string's body as it was written (still escaped), cut at FIELD_MAX: the cut may leave half an escape.
function unescaped(body: string): string {
  const cut = body.replace(/\\u?[0-9a-fA-F]{0,3}$|\\$/, '')
  try {
    return JSON.parse(`"${cut}"`) as string
  } catch {
    return cut.replace(/\\n/g, ' ').replace(/\\"/g, '"')
  }
}

// A request gets more: an IDE chat writes the files it mentions before it.
const ASKED_MAX = 20_000

const fieldOf = (text: string, name: string, max = FIELD_MAX): string | undefined => {
  const m = new RegExp(`"${name}":"((?:[^"\\\\]|\\\\.){0,${max}})`).exec(text)

  return m?.[1] === undefined ? undefined : unescaped(m[1])
}

/** Who and where a rollout is, from its first characters; undefined for one that is no one at work (an import). */
export function codexHead(head: string): { id: string; cwd: string; startedBy: LiveBy; isExec: boolean } | undefined {
  const meta = head.slice(head.indexOf('"payload":{'))
  const originator = fieldOf(meta, 'originator') ?? ''
  const id = fieldOf(meta, 'id') ?? ''
  const isExec = originator === SOL_ORIGINATOR
  if (id === '' || (!isExec && !OWN_ORIGINATORS.has(originator))) return undefined

  return { id, cwd: fieldOf(meta, 'cwd') ?? '', startedBy: isExec ? 'claude' : 'owner', isExec }
}

// The first sentence of what was asked, without a wrapper's preamble: an IDE chat puts it under "## My request for
// Codex:", the Codex app under "## My request:", after the files it mentions (seen 2026-12-13).
const REQUEST_MARK = /## My request(?: for Codex)?:/
const taskOf = (text: string): string => {
  const mark = REQUEST_MARK.exec(text)
  const asked = (mark === null ? text : text.slice(mark.index + mark[0].length)).trim()

  return oneLine(asked.split(/\n\s*\n/)[0] ?? asked)
}

/** The model and the first request, from `grep -m` lines: the turn's `turn_context`, the first `UserMessage`. */
export function codexFirst(lines: string): { model?: string; task?: string } {
  const found: { model?: string; task?: string } = {}
  for (const line of lines.split('\n')) {
    const head = line.slice(0, KIND_HEAD)
    if (found.model === undefined && head.includes('"type":"turn_context"')) found.model = fieldOf(line, 'model')
    else if (found.task === undefined && (head.includes('"type":"UserMessage"') || head.includes('"payload":{"type":"user_message"'))) {
      const said = fieldOf(line, head.includes('"type":"UserMessage"') ? 'text' : 'message', ASKED_MAX)
      if (said !== undefined && said.trim() !== '') found.task = taskOf(said)
    }
  }

  return found
}

/** What a rollout's end says: whether its last turn is still under way, the request it works on, what it does now. */
export type CodexTail = { turn: 'started' | 'ended' | 'unknown'; turnAt?: number; task?: string; now?: string; model?: string; tokens?: number }

const numberIn = (text: string, name: string): number => Number(new RegExp(`"${name}":(\\d+)`).exec(text)?.[1] ?? 0)

// Fresh words in, out: what was read (less the part Codex had kept ready) and written, as the rest of MODZ counts.
function tokensOf(line: string): number | undefined {
  const usage = /"total_token_usage":\{[^}]*\}/.exec(line)?.[0]

  return usage === undefined ? undefined : Math.max(0, numberIn(usage, 'input_tokens') - numberIn(usage, 'cached_input_tokens')) + numberIn(usage, 'output_tokens')
}

// The command a tool call runs, from its own fields: `exec_command({cmd:"…"})` in a custom call's script, `cmd` or
// `command` in an older call's arguments, the shell's last word in a finished `CommandExecution`.
function commandOf(line: string): string | undefined {
  let row: { payload?: { type?: string; input?: unknown; arguments?: unknown; item?: { command?: unknown } } }
  try {
    row = JSON.parse(line) as typeof row
  } catch {
    return undefined
  }
  const payload = row.payload ?? {}
  if (typeof payload.input === 'string') {
    const m = /\bcmd:\s*"((?:[^"\\]|\\.){0,2000})"/.exec(payload.input)

    return m?.[1] === undefined ? undefined : unescaped(m[1])
  }
  if (typeof payload.arguments === 'string') {
    try {
      const args = JSON.parse(payload.arguments) as { cmd?: unknown; command?: unknown }
      const command = args.cmd ?? args.command

      return Array.isArray(command) ? String(command.at(-1) ?? '') : typeof command === 'string' ? command : undefined
    } catch {
      return undefined
    }
  }
  const command = payload.item?.command

  return Array.isArray(command) ? String(command.at(-1) ?? '') : undefined
}

// An agent's words as plain text: its Markdown marks (bold, code, headings) are not read out on a card.
const plainWords = (text: string): string => text.replace(/\*\*|__|`+/g, '').replace(/^#+\s*/gm, '')
const saidLine = (text: string | undefined): string | undefined => (text === undefined || text.trim() === '' ? undefined : oneLine(plainWords(text)))
const askedLine = (text: string | undefined): string | undefined => (text === undefined || text.trim() === '' ? undefined : taskOf(text))

/**
 * A rollout's last bytes, the first (cut) line dropped unless `isWhole`. A line of 50 KB may leave no whole line at
 * all: then nothing is known and the file's time alone decides (outside-watch.ts).
 */
export function codexTail(text: string, lang: Lang, isWhole = false): CodexTail {
  const tail: CodexTail = { turn: 'unknown' }
  const lines = text.split('\n')
  for (const line of isWhole ? lines : lines.slice(1)) {
    const head = line.slice(0, KIND_HEAD)
    if (head.includes('"payload":{"type":"task_started"')) {
      // The turn's own start: a chat resumed days later is counted from it, not from its file's name.
      const at = Date.parse(fieldOf(head, 'timestamp') ?? '')
      tail.turn = 'started'
      if (Number.isFinite(at)) tail.turnAt = at
    }
    else if (head.includes('"payload":{"type":"task_complete"') || head.includes('"payload":{"type":"turn_aborted"')) tail.turn = 'ended'
    else if (head.includes('"type":"turn_context"')) tail.model = fieldOf(line, 'model') ?? tail.model
    else if (head.includes('"payload":{"type":"token_count"')) tail.tokens = tokensOf(line) ?? tail.tokens
    else if (head.includes('"item":{"type":"AgentMessage"')) tail.now = saidLine(fieldOf(line, 'text')) ?? tail.now
    else if (head.includes('"payload":{"type":"agent_message"')) tail.now = saidLine(fieldOf(line, 'message')) ?? tail.now
    else if (head.includes('"item":{"type":"UserMessage"')) tail.task = askedLine(fieldOf(line, 'text', ASKED_MAX)) ?? tail.task
    else if (/"payload":\{"type":"(custom_tool_call|function_call|local_shell_call)"/.test(head) || head.includes('"item":{"type":"CommandExecution"')) {
      const command = commandOf(line)
      if (command !== undefined && command.trim() !== '') tail.now = oneLine(plainCall('Bash', { command }, lang))
    }
  }

  return tail
}

/** A rollout seen this long after its last write is at work; a run already seen at work stays so through a silence
 *  this long (a long command, a permission prompt), and is gone past it. The longest silence inside a turn seen on
 *  2026-12-13 was 49 s. */
export const CODEX_FRESH_MS = 90_000
export const CODEX_QUIET_MAX_MS = 10 * 60_000

/** Whether the run a rollout records is at work, and how: undefined when it is not (or no longer seen to be). */
export function codexState(tail: CodexTail, at: { changedAt: number; now: number; wasLive: boolean }): LiveState | undefined {
  if (tail.turn === 'ended') return at.wasLive ? 'done' : undefined
  const still = at.now - at.changedAt
  if (still <= CODEX_FRESH_MS) return 'working'

  return at.wasLive && still <= CODEX_QUIET_MAX_MS ? 'quiet' : undefined
}

// ── Antigravity ──

/** Its columns as the one query names them (sqlite3 `-json`). */
export const NEON_SQL =
  "SELECT conversation_id, title, preview, step_count, last_modified_time, workspace_uris, status, last_user_input_time, not_fully_idle FROM conversation_summaries WHERE status != 'CASCADE_RUN_STATUS_IDLE' OR not_fully_idle OR last_modified_time > datetime('now', '-10 minutes')"
const NEON_AT_WORK = /CASCADE_RUN_STATUS_(RUNNING|BUSY|CANCELING)/
// While its own command runs (a shell call, a tool) the app writes "idle" and leaves this mark set; it clears the mark
// when the run is over (measured 2026-12-13: 34 seconds of "idle" inside one run).
const isMarked = (value: unknown): boolean => value === 1 || value === true || value === '1' || value === 'true'
// A new row carries year 1 in both its times for a moment, then in its time of change for some seconds more (measured
// 2026-12-13): a time that old is no time, and the later of the two is when the row last moved.
const NO_TIME_BEFORE = Date.UTC(2000, 0, 1)
const timeOf = (value: unknown): number => {
  const ms = sqliteTime(value)

  return ms > NO_TIME_BEFORE ? ms : Number.NaN
}
const laterOf = (changed: number, asked: number): number => (Number.isFinite(asked) && !(changed >= asked) ? asked : changed)
/** The title the wrapper gives a conversation Claude started (`--title="$2 (Claude verdi)"`). */
const CLAUDE_TITLE = /(?:\s*\(Claude verdi\))+\s*$/
/** Running with no change this long: it may wait on the person (as outside.ts QUIET_MS says for a courier's). */
export const NEON_QUIET_MS = 45_000
// Running with no change this long is no longer believed: the app may have died with the row left so.
const NEON_STALE_MS = 30 * 60_000

export type NeonRow = { id: string; title: string; preview: string; steps: number; changedAt: number; askedAt: number; folders: string[]; isAtWork: boolean }

/** sqlite's `2026-12-12 22:40:11.242504+00:00` in milliseconds; NaN when unreadable. */
export function sqliteTime(value: unknown): number {
  const m = /^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d:\d\d)(\.\d+)?(Z|[+-]\d\d:?\d\d)?$/.exec(String(value ?? '').trim())
  if (m === null) return Number.NaN
  const [, day, time, fraction = '', zone = 'Z'] = m

  return Date.parse(`${day}T${time}${fraction.slice(0, 4)}${zone === '+00:00' ? 'Z' : zone}`)
}

function foldersOf(value: unknown): string[] {
  try {
    const uris = JSON.parse(String(value ?? '') || '[]') as unknown

    return (Array.isArray(uris) ? uris : []).flatMap(uri => (typeof uri === 'string' && uri.startsWith('file://') ? [decodeURIComponent(uri.slice(7)).replace(/\/$/, '')] : []))
  } catch {
    return []
  }
}

/** sqlite3's `-json` answer; anything else gives no rows. */
export function neonRows(text: string): NeonRow[] {
  let rows: unknown
  try {
    rows = JSON.parse(text.trim() || '[]')
  } catch {
    return []
  }

  return (Array.isArray(rows) ? rows : []).flatMap((raw: Record<string, unknown> | null): NeonRow[] => {
    const id = typeof raw?.conversation_id === 'string' ? raw.conversation_id : ''
    if (raw === null || id === '') return []

    return [{
      id, title: String(raw.title ?? ''), preview: String(raw.preview ?? ''), steps: Number(raw.step_count) || 0,
      changedAt: laterOf(timeOf(raw.last_modified_time), timeOf(raw.last_user_input_time)), askedAt: timeOf(raw.last_user_input_time),
      folders: foldersOf(raw.workspace_uris), isAtWork: NEON_AT_WORK.test(String(raw.status ?? '')) || isMarked(raw.not_fully_idle),
    }]
  })
}

/** The rows with a time given to each one at work that has none yet: when it was first seen (kept in `first`, which
 *  forgets a row once it has a time of its own or is gone). A row left so by an app that died then goes stale. */
export function neonSeen(rows: readonly NeonRow[], first: Map<string, number>, now: number): NeonRow[] {
  const untimed = new Set<string>()
  const seen = rows.map((row): NeonRow => {
    if (!row.isAtWork || Number.isFinite(row.changedAt)) return row
    untimed.add(row.id)
    const at = first.get(row.id) ?? now
    first.set(row.id, at)

    return { ...row, changedAt: at, askedAt: at }
  })
  for (const id of [...first.keys()]) if (!untimed.has(id)) first.delete(id)

  return seen
}

/** A folder's own name; a Windows path's too. */
export const baseName = (path: string): string => path.replace(/[\\/]+$/, '').split(/[\\/]/).at(-1) ?? ''

/** A conversation as a run, or undefined when it is not at work and was not being watched. Its own words say no more
 *  than its title and how many steps it took: what it does now is its step. */
export function neonRun(row: NeonRow, at: { now: number; wasLive: boolean; stepWord: (n: number) => string }): LiveRun | undefined {
  const isStale = !Number.isFinite(row.changedAt) || at.now - row.changedAt > NEON_STALE_MS
  const state: LiveState | undefined = row.isAtWork && !isStale ? (at.now - row.changedAt > NEON_QUIET_MS ? 'quiet' : 'working') : at.wasLive ? 'done' : undefined
  if (state === undefined) return undefined
  const isClaude = CLAUDE_TITLE.test(row.title)
  const title = row.title.replace(CLAUDE_TITLE, '')
  const path = row.folders[0] ?? ''

  return {
    worker: 'gemini', id: row.id, startedBy: isClaude ? 'claude' : 'owner', task: oneLine(title || row.preview), now: at.stepWord(row.steps), folder: baseName(path), path,
    startedAt: Number.isFinite(row.askedAt) ? row.askedAt : row.changedAt, updatedAt: row.changedAt, state, steps: row.steps, ...(title === '' ? {} : { title: oneLine(title, 60) }),
  }
}

/** A Codex rollout's facts as a run. */
export function codexRun(facts: { head: NonNullable<ReturnType<typeof codexHead>>; first: { model?: string; task?: string }; tail: CodexTail; startedAt: number; changedAt: number; state: LiveState }): LiveRun {
  const { head, first, tail } = facts
  const model = tail.model ?? first.model

  return {
    worker: 'chatgpt', id: head.id, startedBy: head.startedBy, task: tail.task ?? first.task ?? '', now: tail.now ?? '', folder: baseName(head.cwd), path: head.cwd,
    startedAt: facts.startedAt, updatedAt: facts.changedAt, state: facts.state, ...(model === undefined ? {} : { model }), ...(tail.tokens === undefined ? {} : { tokens: tail.tokens }),
  }
}

/** A rollout's start, from its name (`rollout-2026-12-12T23-09-28-<id>.jsonl`, local time); NaN for another name. */
export function rolloutStart(name: string): number {
  const m = /^rollout-(\d{4}-\d\d-\d\d)T(\d\d)-(\d\d)-(\d\d)/.exec(name)

  return m === null ? Number.NaN : new Date(`${m[1]}T${m[2]}:${m[3]}:${m[4]}`).getTime()
}
