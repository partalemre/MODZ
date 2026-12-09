import { LIST_TOOL_NAMES } from './leftoff'
import type { ScanIo } from './scan'
import type { Usage } from './prices'

// The cheap pass over a chat's transcripts for the project page. A long chat is hundreds of megabytes, most of it tool
// output and pasted images, and the engine reads no file over 4 MiB: awk walks each file in place and hands back only
// what the page needs, one tab-separated row per line, the rest dropped before any JSON is parsed. Rows:
//   F path              a file starts
//   U json              a user line that is not a tool result, its image data blanked (main files only)
//   T at id model in cw cr out cw1h   one answer's usage (every content line repeats it; deduped by id later)
//   A json              an assistant line holding text or a call (in a helper's file, only its list calls)
//   K at                a helper's call that is not a list call (counted only)
//   S at                any other line's time (main files only): a turn lasts until its last line
//   E first last        the file's first and last time
// JSON never holds a raw tab or newline, so a row is always one line and its JSON can be cut at the first tab.

const LIST_MATCH = LIST_TOOL_NAMES.map(name => `index($0, "\\"name\\":\\"${name}\\"")`).join(' || ')

export const ASKS_AWK = String.raw`
function grab(text, re, skip) { return match(text, re) ? substr(text, RSTART + skip, RLENGTH - skip - 1) : "" }
FNR == 1 { if (file != "") print "E\t" first "\t" last; file = FILENAME; first = ""; last = ""; agent = index(file, "/subagents/") > 0; print "F\t" file }
{
  p = index($0, "\"timestamp\":\"")
  t = p ? substr($0, p + 13, 24) : ""
  if (p) { if (first == "") first = t; last = t }
  if (!agent && index($0, "\"isSidechain\":true")) next
  if (!index($0, "\"type\":\"assistant\"")) {
    if (!agent && index($0, "\"type\":\"user\"") && !index($0, "\"type\":\"tool_result\"")) { gsub(/"data":"[^"]*"/, "\"data\":\"\""); print "U\t" $0 }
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
      print "T\t" t "\t" parts[5] "\t" parts[1] "\t" v[3] "\t" v[5] "\t" v[7] "\t" v[9] "\t" (h == "" ? 0 : h)
    }
  }
  isCall = index($0, "\"type\":\"tool_use\"")
  if (!isCall && !index($0, "{\"type\":\"text\"")) { if (!agent && p) print "S\t" t; next }
  if (!agent) print "A\t" $0
  else if (isCall && (LIST_MATCH)) print "A\t" $0
  else if (isCall) print "K\t" t
}
END { if (file != "") print "E\t" first "\t" last }
`.replace('LIST_MATCH', () => LIST_MATCH)

/** One transcript line the page reads, in file order. */
export type Event =
  | { kind: 'user'; json: string }
  | { kind: 'usage'; at: string; id: string; usage: Usage }
  | { kind: 'line'; json: string }
  | { kind: 'call'; at: string }
  | { kind: 'time'; at: string }

export type FileRows = { path: string; first: string; last: string; events: Event[] }

const TAB = '\t'
const SYNTHETIC = '<synthetic>'

function usageEvent(cells: readonly string[]): Event | null {
  const [, at = '', id = '', model = '', ...counts] = cells
  if (model === SYNTHETIC || counts.length < 5) return null
  const [input, cacheWrite, cacheRead, output, write1h] = counts.map(Number) as [number, number, number, number, number]

  return { kind: 'usage', at, id, usage: { model, input, cacheWrite, write1h, cacheRead, output } }
}

function eventOf(line: string): Event | null {
  const cut = line.indexOf(TAB)
  const kind = line.slice(0, cut)
  const rest = line.slice(cut + 1)
  if (kind === 'U') return { kind: 'user', json: rest }
  if (kind === 'A') return { kind: 'line', json: rest }
  if (kind === 'K') return { kind: 'call', at: rest }
  if (kind === 'S') return { kind: 'time', at: rest }

  return kind === 'T' ? usageEvent(line.split(TAB)) : null
}

/** awk's rows into one record per file; a row of a kind it does not know is left out. */
export function parseRows(text: string): FileRows[] {
  const files: FileRows[] = []
  let current: FileRows | undefined
  for (const line of text.split('\n')) {
    if (line.startsWith('F\t')) {
      current = { path: line.slice(2), first: '', last: '', events: [] }
      files.push(current)
    } else if (line.startsWith('E\t') && current !== undefined) {
      const [, first = '', last = ''] = line.split(TAB)
      current.first = first
      current.last = last
    } else if (current !== undefined) {
      const event = eventOf(line)
      if (event !== null) current.events.push(event)
    }
  }

  return files
}

export type AwkResult = { files: FileRows[]; isOk: boolean; said: string }

// A stream rejects its first pull when the program cannot start; a file that vanished stops awk, so the caller reads
// what came back and counts the rest as unread.
export async function readRows(io: Pick<ScanIo, 'spawn'>, paths: readonly string[]): Promise<AwkResult> {
  if (paths.length === 0) return { files: [], isOk: true, said: '' }
  const out: string[] = []
  const errors: string[] = []
  try {
    const stream = io.spawn(['awk', ASKS_AWK, ...paths])
    for await (const chunk of stream) (chunk.stream === 'stdout' ? out : errors).push(chunk.text)
    const { code } = await stream.result

    return { files: parseRows(out.join('')), isOk: code === 0, said: errors.join('').trim() }
  } catch (error) {
    return { files: [], isOk: false, said: error instanceof Error ? error.message : String(error) }
  }
}
