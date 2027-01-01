import { plainRows } from './asks-plain'
import { readLines } from './kit/slices'
import { LIST_TOOL_NAMES } from './leftoff'
import type { ScanIo } from './scan'
import type { Usage } from './prices'

// The cheap pass over a chat's transcripts for the project page. A long chat is hundreds of megabytes, most of it tool
// output and pasted images, and the engine reads no file over 4 MiB: awk walks each file in place and hands back only
// what the page needs, one tab-separated row per line, the rest dropped before any JSON is parsed. Rows:
//   F path              a file starts
//   U json              a user line that is not a tool result, its image data blanked (main files only)
//   T at id model in cw cr out cw1h stop   one answer's usage and why it stopped (every content line of the answer
//                       repeats both; deduped by id later); and one more, id `<id>#a<n>`, for each call the
//                       answer made to an advisor model, which the answer's own counts leave out; it repeats
//                       the answer's stop, so it neither ends a turn nor opens one by itself
//   A json              an assistant line holding text or a call (in a helper's file, only its list calls and the Bash
//                       calls that may start a Sol or Neon job: asks-jobs.ts reads them)
//   K at                a helper's call that is not a list call (counted only)
//   O at                a helper's prompt or a message sent to it: it opens one of its turns
//   S at                any other line's time (main files only): a turn lasts until its last line
//   E first last bytes  the file's first and last time, and how many bytes were read (LC_ALL=C: length counts bytes)
// JSON never holds a raw tab or newline, so a row is always one line and its JSON can be cut at the first tab.

// One entry of an answer's `usage.iterations`: a call the answer made to an advisor, a second model billed at its own
// price. It is an object with at most one object inside it, so it is matched from its own brace to its own brace.
const ADVISOR_AWK = String.raw`/\{[^{}]*(\{[^{}]*\})?[^{}]*"type":"advisor_message"[^{}]*\}/`

const LIST_MATCH = LIST_TOOL_NAMES.map(name => `index($0, "\\"name\\":\\"${name}\\"")`).join(' || ')

export const ASKS_AWK = String.raw`
function grab(text, re, skip) { return match(text, re) ? substr(text, RSTART + skip, RLENGTH - skip - 1) : "" }
function num(text, re, skip,   found) { found = grab(text, re, skip); return found == "" ? 0 : found }
FNR == 1 { if (file != "") print "E\t" first "\t" last "\t" bytes; file = FILENAME; first = ""; last = ""; bytes = 0; agent = index(file, "/subagents/") > 0; print "F\t" file }
{
  bytes += length($0) + 1
  p = index($0, "\"timestamp\":\"")
  t = p ? substr($0, p + 13, 24) : ""
  if (p) { if (first == "") first = t; last = t }
  if (!agent && index($0, "\"isSidechain\":true")) next
  if (!index($0, "\"type\":\"assistant\"")) {
    isOpen = index($0, "\"type\":\"user\"") && !index($0, "\"type\":\"tool_result\"")
    if (agent && isOpen && p) print "O\t" t
    else if (!agent && isOpen) { gsub(/"data":"[^"]*"/, "\"data\":\"\""); print "U\t" $0 }
    else if (!agent && p) print "S\t" t
    next
  }
  u = index($0, "\"usage\":{\"input_tokens\":")
  if (u && match($0, /"model":"[^"]*","id":"msg_[A-Za-z0-9]+"/)) {
    split(substr($0, RSTART + 9, RLENGTH - 9), parts, "\"")
    rest = substr($0, u)
    if (match(rest, /"usage":\{"input_tokens":[0-9]+,"cache_creation_input_tokens":[0-9]+,"cache_read_input_tokens":[0-9]+,"output_tokens":[0-9]+/)) {
      split(substr(rest, RSTART, RLENGTH), v, /[:,]/)
      h = grab(rest, "\"ephemeral_1h_input_tokens\":[0-9]+[,}]", 28)
      stop = grab($0, "\"stop_reason\":\"[a-z_]*\"", 15)
      print "T\t" t "\t" parts[5] "\t" parts[1] "\t" v[3] "\t" v[5] "\t" v[7] "\t" v[9] "\t" (h == "" ? 0 : h) "\t" stop
      n = 0
      while (match(rest, ADVISOR)) {
        one = substr(rest, RSTART, RLENGTH); rest = substr(rest, RSTART + RLENGTH); n++
        print "T\t" t "\t" parts[5] "#a" n "\t" grab(one, "\"model\":\"[^\"]*\"", 9) "\t" num(one, "\"input_tokens\":[0-9]+[,}]", 15) "\t" num(one, "\"cache_creation_input_tokens\":[0-9]+[,}]", 30) "\t" num(one, "\"cache_read_input_tokens\":[0-9]+[,}]", 26) "\t" num(one, "\"output_tokens\":[0-9]+[,}]", 16) "\t" num(one, "\"ephemeral_1h_input_tokens\":[0-9]+[,}]", 28) "\t" stop
      }
    }
  }
  isCall = index($0, "\"type\":\"tool_use\"")
  if (!isCall && !index($0, "{\"type\":\"text\"")) { if (!agent && p) print "S\t" t; next }
  if (!agent) print "A\t" $0
  else if (isCall && ((LIST_MATCH) || (index($0, "\"name\":\"Bash\"") && (index($0, "codex") || index($0, "agy") || index($0, "agentapi"))))) print "A\t" $0
  else if (isCall) print "K\t" t
}
END { if (file != "") print "E\t" first "\t" last "\t" bytes }
`.replace('LIST_MATCH', () => LIST_MATCH).replaceAll('ADVISOR', () => ADVISOR_AWK)

/** One transcript line the page reads, in file order. */
export type Event =
  | { kind: 'user'; json: string }
  // `stop`: the answer's stop_reason (`end_turn`, `tool_use`, …); '' when the line has none.
  | { kind: 'usage'; at: string; id: string; usage: Usage; stop: string }
  | { kind: 'line'; json: string }
  | { kind: 'call'; at: string }
  | { kind: 'open'; at: string }
  | { kind: 'time'; at: string }

// `isWhole`: the file's closing `E` row came, so it was read to its end; a run cut short leaves it false. `bytes`: how
// far that was, so a chat that goes on is read from there (asks-tail.ts).
export type FileRows = { path: string; first: string; last: string; events: Event[]; isWhole: boolean; bytes?: number }

const TAB = '\t'
const SYNTHETIC = '<synthetic>'
const USAGE_COUNTS = 5

function usageEvent(cells: readonly string[]): Event | null {
  const [, at = '', id = '', model = '', ...rest] = cells
  const counts = rest.slice(0, USAGE_COUNTS)
  if (model === SYNTHETIC || counts.length < USAGE_COUNTS) return null
  const [input, cacheWrite, cacheRead, output, write1h] = counts.map(Number) as [number, number, number, number, number]

  return { kind: 'usage', at, id, usage: { model, input, cacheWrite, write1h, cacheRead, output }, stop: rest[USAGE_COUNTS] ?? '' }
}

function eventOf(line: string): Event | null {
  const cut = line.indexOf(TAB)
  const kind = line.slice(0, cut)
  const rest = line.slice(cut + 1)
  if (kind === 'U') return { kind: 'user', json: rest }
  if (kind === 'A') return { kind: 'line', json: rest }
  if (kind === 'K') return { kind: 'call', at: rest }
  if (kind === 'O') return { kind: 'open', at: rest }
  if (kind === 'S') return { kind: 'time', at: rest }

  return kind === 'T' ? usageEvent(line.split(TAB)) : null
}

/** awk's rows into one record per file; a row of a kind it does not know is left out. */
export function parseRows(text: string): FileRows[] {
  const files: FileRows[] = []
  let current: FileRows | undefined
  for (const line of text.split('\n')) {
    if (line.startsWith('F\t')) {
      current = { path: line.slice(2), first: '', last: '', events: [], isWhole: false }
      files.push(current)
    } else if (line.startsWith('E\t') && current !== undefined) {
      const [, first = '', last = '', bytes = '0'] = line.split(TAB)
      current.first = first
      current.last = last
      current.bytes = Number(bytes)
      current.isWhole = true
    } else if (current !== undefined) {
      const event = eventOf(line)
      if (event !== null) current.events.push(event)
    }
  }

  return files
}

type AwkRun = { files: FileRows[]; isOk: boolean; didStart: boolean }

// A stream rejects its first pull when the program cannot start.
async function runAwk(io: Pick<ScanIo, 'spawn'>, paths: readonly string[]): Promise<AwkRun> {
  const out: string[] = []
  try {
    const stream = io.spawn(['awk', ASKS_AWK, ...paths])
    for await (const chunk of stream) if (chunk.stream === 'stdout') out.push(chunk.text)
    const { code } = await stream.result

    return { files: parseRows(out.join('')), isOk: code === 0, didStart: true }
  } catch {
    return { files: [], isOk: false, didStart: false }
  }
}

// Adds a run of a file's lines to what was read of it before.
function joinRows(rows: FileRows, more: FileRows | undefined): void {
  if (more === undefined) return
  for (const event of more.events) rows.events.push(event)
  rows.first ||= more.first
  rows.last = more.last || rows.last
  rows.bytes = (rows.bytes ?? 0) + (more.bytes ?? 0)
}

/** A run of whole lines of the transcript `path` as its rows. */
export const rowsOfLines = (path: string, text: string): FileRows | undefined => parseRows(plainRows(path, text))[0]

// Without awk each file is read here, a slice at a time.
async function readPlain(io: Pick<ScanIo, 'read'>, paths: readonly string[]): Promise<FileRows[]> {
  const files: FileRows[] = []
  for (const path of paths) {
    const rows: FileRows = { path, first: '', last: '', events: [], isWhole: true, bytes: 0 }
    const rest = await readLines(io.read, path, 0, text => (joinRows(rows, rowsOfLines(path, text)), true)).catch(() => null)
    if (rest === null) continue
    if (rest !== '') joinRows(rows, rowsOfLines(path, rest))
    files.push(rows)
  }

  return files
}

/** Every file of `paths` read to its end; one that could not be (it vanished, awk was cut short) is left out, never
 * handed back half read. awk stops at the first file it cannot open, so after a failed run each file left is read
 * alone. */
export async function readRows(io: Pick<ScanIo, 'spawn' | 'read'>, paths: readonly string[]): Promise<FileRows[]> {
  if (paths.length === 0) return []
  const run = await runAwk(io, paths)
  if (!run.didStart) return readPlain(io, paths)
  const whole = run.files.filter(rows => rows.isWhole)
  if (run.isOk) return whole
  const done = new Set(whole.map(rows => rows.path))
  for (const path of paths.filter(one => !done.has(one))) {
    const alone = await runAwk(io, [path])
    if (alone.isOk) whole.push(...alone.files.filter(rows => rows.isWhole))
  }

  return whole
}
