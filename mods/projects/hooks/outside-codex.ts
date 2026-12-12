// Codex's own records (Sol, and the owner's chats in the Codex apps): one rollout file per session under
// `~/.codex/sessions/YYYY/MM/DD/` and `~/.codex/archived_sessions/`, most of them zstd-compressed once they age
// (`.jsonl.zst`, 618 of 794 files and 780 MB unpacked on 2026-12-13). awk unpacks and walks each file in place and hands
// back a few rows per file; nothing is read whole here. Rows:
//   F path
//   M id started cwd originator source parent   the session_meta line's fields, JSON-escaped as written
//   C model                          the first turn's model
//   U json                           the first UserMessage item (what he typed, newer files)
//   P json                           the first role-user message that is not an AGENTS.md or <tag> preamble
//   T json                           the last "total_token_usage" object (it is cumulative)
//   R json                           the last task_complete event
//   G json                           the last agent_message event
//   E first last calls               the file's first and last time, its tool calls
// A session that is an import of a Claude chat (`claude-session-filter`) or of an unknown originator stops at its M row.
// `zstd` (awk -v) is the zstd program to unpack with; a file that gives no line at all prints no E row, so it is not
// kept as read and is tried again next time.

/** The originators whose sessions are kept: Sol started by `codex exec`, and the owner's own chats in Codex's apps. */
export const SOL_ORIGINATOR = 'codex_exec'
export const OWN_ORIGINATORS = new Set(['Codex Desktop', 'codex_vscode', 'codex-tui', 'codex_work_desktop'])
const KEPT = [SOL_ORIGINATOR, ...OWN_ORIGINATORS]

// The paths come from listing Codex's own folders; one holding a quote is left unread rather than put in a shell command.
export const CODEX_AWK = String.raw`
function grab(text, re, skip) { return match(text, re) ? substr(text, RSTART + skip, RLENGTH - skip - 1) : "" }
function keep(name,   i) { for (i in kept) if (kept[i] == name) return 1; return 0 }
function blank(text) { gsub(/"data:[^"]*"/, "\"\"", text); return text }
function isPreamble(text,   at, head) {
  at = index(text, "\"text\":\"")
  head = substr(text, at + 8, 12)
  return substr(head, 1, 1) == "<" || substr(head, 1, 11) == "# AGENTS.md" || substr(head, 1, 2) == "\\n" && substr(head, 3, 1) == "<"
}
# The row's kinds sit in its first few hundred characters; the rest of a line (tool output) is never searched.
function line1(text,   head, rest) {
  head = substr(text, 1, HEAD)
  if (substr(head, 1, 14) == "{\"timestamp\":\"") { if (first == "") first = substr(head, 15, 24); last = substr(head, 15, 24) }
  if (n++ == 0) {
    rest = substr(text, index(text, "\"payload\":{"))
    origin = grab(rest, "\"originator\":\"[^\"]*\"", 14)
    print "M\t" grab(rest, "\"id\":\"[^\"]*\"", 6) "\t" grab(rest, "\"timestamp\":\"[^\"]*\"", 13) "\t" grab(rest, "\"cwd\":\"[^\"]*\"", 7) "\t" origin "\t" grab(rest, "\"thread_source\":\"[^\"]*\"", 17) "\t" grab(rest, "\"parent_thread_id\":\"[^\"]*\"", 20)
    # A desktop session with no thread_source names no model (445 of 462 such on 2026-12-13): left out unread.
    return keep(origin) && (origin != "Codex Desktop" || index(rest, "\"thread_source\":\""))
  }
  if (model == "" && index(head, "\"type\":\"turn_context\"")) { model = grab(text, "\"model\":\"[^\"]*\"", 9); if (model != "") print "C\t" model; return 1 }
  if (!index(head, "\"type\":\"response_item\"") && !index(head, "\"type\":\"event_msg\"")) return 1
  if (index(head, "\"payload\":{\"type\":\"token_count\"") && match(text, /"total_token_usage":\{[^}]*\}/)) { tokens = substr(text, RSTART, RLENGTH); return 1 }
  if (index(head, "\"payload\":{\"type\":\"task_complete\"")) { done = text; return 1 }
  if (index(head, "\"payload\":{\"type\":\"agent_message\"")) { said = text; return 1 }
  if (!typed && (index(head, "\"type\":\"UserMessage\"") || index(head, "\"payload\":{\"type\":\"user_message\""))) { typed = 1; print "U\t" blank(text); return 1 }
  if (!asked && index(head, "\"type\":\"response_item\"") && index(head, "\"role\":\"user\"") && !isPreamble(text)) { asked = 1; print "P\t" blank(text); return 1 }
  if (index(head, "\"type\":\"response_item\"") && match(head, /"payload":\{"type":"(function_call|custom_tool_call|local_shell_call|web_search_call|tool_search_call)"/)) calls++
  return 1
}
function readFile(f,   cmd, text) {
  print "F\t" f
  first = ""; last = ""; n = 0; model = ""; tokens = ""; done = ""; said = ""; typed = 0; asked = 0; calls = 0
  if (f ~ /\.zst$/) {
    cmd = index(f, "'") || zstd == "" ? "true" : "'" zstd "' -dc -- '" f "' 2>/dev/null"
    while ((cmd | getline text) > 0) if (!line1(text)) break
    close(cmd)
  } else {
    while ((getline text < f) > 0) if (!line1(text)) break
    close(f)
  }
  if (tokens != "") print "T\t{" tokens "}"
  if (done != "") print "R\t" blank(done)
  if (said != "") print "G\t" blank(said)
  if (n > 0) print "E\t" first "\t" last "\t" calls
}
BEGIN { HEAD = 400; split("KEPT", kept, "|"); for (i = 1; i < ARGC; i++) readFile(ARGV[i]); exit }
`.replace('KEPT', () => KEPT.join('|'))

/** What one rollout holds for this mod. `tokens` counts as the rest of the mod does: fresh input (input less the
 * cached part, which Codex counts inside input) + output (reasoning is inside it). */
export type CodexRecord = {
  id: string
  originator: string
  // `parent`: the session that spawned this one (a helper thread, a guardian review), whose spend it is part of.
  source: string
  parent: string
  cwd: string
  startedAt: string
  first: string
  last: string
  model: string
  tokens: number
  cacheRead: number
  hasTokens: boolean
  tools: number
  isComplete: boolean
  prompt: string
  reply: string
}

const TEXT_MAX = 600
const REQUEST_MARK = '## My request for Codex:'
const TAB = '\t'

type Json = Record<string, unknown>

function parse(text: string): Json {
  try {
    const value = JSON.parse(text) as unknown

    return typeof value === 'object' && value !== null ? (value as Json) : {}
  } catch {
    return {}
  }
}

// A field as awk cut it out of the JSON line: still escaped.
function unescaped(text: string): string {
  try {
    return JSON.parse(`"${text}"`) as string
  } catch {
    return text
  }
}

const textOf = (value: unknown): string => (typeof value === 'string' ? value : '')
const clip = (text: string): string => (text.length > TEXT_MAX ? `${text.slice(0, TEXT_MAX - 1)}…` : text)
const numberOf = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0)

function partsText(content: unknown): string {
  return (Array.isArray(content) ? content : []).map((part: Json) => textOf(part?.text)).filter(text => text !== '').join('\n')
}

// What he typed, without the app's own wrapping: an IDE chat puts his words under "## My request for Codex:".
function ownWords(text: string): string {
  const mark = text.indexOf(REQUEST_MARK)
  const words = (mark >= 0 ? text.slice(mark + REQUEST_MARK.length) : text).trim()

  return clip(words)
}

function promptOf(typed: string, asked: string): string {
  const payload = parse(typed).payload as Json | undefined
  const item = payload?.item as Json | undefined
  const fromItem = partsText(item?.content) || textOf(payload?.message)
  if (fromItem.trim() !== '') return ownWords(fromItem)

  return ownWords(partsText((parse(asked).payload as Json | undefined)?.content))
}

function replyOf(done: string, said: string): string {
  const last = textOf((parse(done).payload as Json | undefined)?.last_agent_message) || textOf((parse(said).payload as Json | undefined)?.message)

  return clip(last.trim())
}

type Building = { meta: string[]; model: string; typed: string; asked: string; tokens: string; done: string; said: string; end: string[] }

function recordOf(built: Building): CodexRecord | null {
  const [id = '', startedAt = '', cwd = '', originator = '', source = '', parent = ''] = built.meta.map(unescaped)
  if (id === '' || !KEPT.includes(originator)) return null
  const usage = parse(built.tokens).total_token_usage as Json | undefined
  const input = numberOf(usage?.input_tokens)
  const cached = numberOf(usage?.cached_input_tokens)
  const [first = '', last = '', calls = '0'] = built.end

  return {
    id, originator, source, parent, cwd, startedAt, first, last, model: built.model, tokens: Math.max(0, input - cached) + numberOf(usage?.output_tokens), cacheRead: cached,
    hasTokens: usage !== undefined, tools: Number(calls) || 0, isComplete: built.done !== '', prompt: promptOf(built.typed, built.asked), reply: replyOf(built.done, built.said),
  }
}

const fresh = (): Building => ({ meta: [], model: '', typed: '', asked: '', tokens: '', done: '', said: '', end: [] })

/** awk's rows into one record per file read to its end (an `E` row); `null` for a session this mod leaves out. */
export function parseCodexRows(text: string): Map<string, CodexRecord | null> {
  const out = new Map<string, CodexRecord | null>()
  let path = ''
  let built = fresh()
  for (const line of text.split('\n')) {
    const cut = line.indexOf(TAB)
    const kind = line.slice(0, cut)
    const rest = line.slice(cut + 1)
    if (kind === 'F') { path = rest; built = fresh() }
    else if (kind === 'M') built.meta = rest.split(TAB)
    else if (kind === 'C') built.model = rest
    else if (kind === 'U') built.typed = rest
    else if (kind === 'P') built.asked = rest
    else if (kind === 'T') built.tokens = rest
    else if (kind === 'R') built.done = rest
    else if (kind === 'G') built.said = rest
    else if (kind === 'E' && path !== '') { built.end = rest.split(TAB); out.set(path, recordOf(built)) }
  }

  return out
}
