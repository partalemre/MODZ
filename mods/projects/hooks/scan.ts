import { keepCopies, shortId } from './copies'
import { readGrown } from './scan-delta'
import type { LiveFiles } from './scan-delta'
import { plainRows } from './scan-plain'
import type { FileSum, ModelSum, SharedReply } from '../types'

// Reading every session transcript under `<config>/projects`, the cheap way: awk adds up each file in place and hands
// back one short summary, and only the files whose size or mtime moved are read again. Read only.

export type ScanEntry = { name: string; kind: string; size: number; mtimeMs: number }
export type ScanStream = AsyncIterable<{ stream: string; text: string }> & { readonly result: Promise<{ code: number | null }> }
export type ScanIo = {
  list: (dir: string) => Promise<ScanEntry[]>
  spawn: (argv: readonly string[]) => ScanStream
  read: (path: string) => Promise<string>
  // The engine's live files (scan-delta.ts); without it every changed file is read whole.
  live?: LiveFiles
}

type Stamp = { path: string; size: number; mtimeMs: number }

const JSONL = '.jsonl'
// Files per awk run: the argument list stays far below any system's limit.
const BATCH = 200
const TAB = '\t'
const SYNTHETIC = '<synthetic>'

// One F row per file and one R row per answer, with the hour it was written. A reply is written once per content block
// with the same id, so per file the last usage of an id counts once. `split("", x)` empties an array in every awk.
// `line()` is one transcript line, shared with scan-delta.ts's read from an offset.
export const AWK_LINE = String.raw`
function flush(   id) {
  if (file == "") return
  print "F\t" file "\t" cwd "\t" title "\t" first "\t" last "\t" tools
  for (id in model) print "R\t" file "\t" id "\t" model[id] "\t" hour[id] "\t" ui[id] "\t" uc[id] "\t" ur[id] "\t" uo[id]
  split("", model); split("", hour); split("", ui); split("", uc); split("", ur); split("", uo)
}
function grab(text, re, skip) { return match(text, re) ? substr(text, RSTART + skip, RLENGTH - skip - 1) : "" }
function line() {
  if (cwd == "" && index($0, "\"cwd\":\"")) cwd = grab($0, "\"cwd\":\"[^\"]*\"", 7)
  p = index($0, "\"timestamp\":\"")
  if (p) { t = substr($0, p + 13, 24); if (first == "") first = t; last = t }
  if (index($0, "\"type\":\"custom-title\"")) title = grab($0, "\"customTitle\":\"[^\"]*\"", 15)
  else if (title == "" && index($0, "\"type\":\"ai-title\"")) title = grab($0, "\"aiTitle\":\"[^\"]*\"", 11)
  if (!index($0, "\"type\":\"assistant\"")) return
  if (index($0, "\"type\":\"tool_use\"")) tools++
  u = index($0, "\"usage\":{\"input_tokens\":"); if (u == 0) return
  if (!match($0, /"model":"[^"]*","id":"msg_[A-Za-z0-9]+"/)) return
  head = substr($0, RSTART + 9, RLENGTH - 9)
  split(head, parts, "\""); id = parts[5]
  rest = substr($0, u)
  if (!match(rest, /"usage":\{"input_tokens":[0-9]+,"cache_creation_input_tokens":[0-9]+,"cache_read_input_tokens":[0-9]+,"output_tokens":[0-9]+/)) return
  split(substr(rest, RSTART, RLENGTH), v, /[:,]/)
  model[id] = parts[1]; hour[id] = p ? substr(t, 1, 13) : ""; ui[id] = v[3]; uc[id] = v[5]; ur[id] = v[7]; uo[id] = v[9]
}
`

export const AWK = String.raw`${AWK_LINE}
FNR == 1 { flush(); file = FILENAME; cwd = ""; title = ""; first = ""; last = ""; tools = 0 }
{ line() }
END { flush() }
`

const AGENT_FOLDER = '/subagents/'

export const isAgentFile = (path: string): boolean => path.includes(AGENT_FOLDER)

// `.../<session>/subagents/agent-x.jsonl`, `.../<session>/subagents/workflows/<run>/agent-x.jsonl` and
// `.../<session>.jsonl` all name `<session>`.
export function sessionOf(path: string): string {
  const parts = path.split('/')
  const name = parts.at(-1) ?? ''

  return isAgentFile(path) ? (parts[parts.lastIndexOf('subagents') - 1] ?? '') : name.slice(0, -JSONL.length)
}

// A summary as read, with each answer's counts until the scan has seen which ones another file shares.
export type Parsed = Omit<FileSum, 'size' | 'mtimeMs' | 'agent' | 'copied' | 'hours' | 'ids'> & { hours: Record<string, number>; ids: string; replies: Map<string, SharedReply> }

function addReply(sum: Parsed, id: string, reply: SharedReply): void {
  const held: ModelSum = sum.models[reply.model] ?? { input: 0, cacheWrite: 0, cacheRead: 0, output: 0, replies: 0 }
  sum.models[reply.model] = {
    input: held.input + reply.input, cacheWrite: held.cacheWrite + reply.cacheWrite, cacheRead: held.cacheRead + reply.cacheRead, output: held.output + reply.output, replies: held.replies + 1,
  }
  // build.ts's `spent`: reads from the cache are left out there too.
  if (reply.hour !== '') sum.hours[reply.hour] = (sum.hours[reply.hour] ?? 0) + reply.input + reply.cacheWrite + reply.output
  sum.replies.set(shortId(id), reply)
}

// A file's facts with its answers added up anew: what a read from an offset leaves, its answers merged by id.
export function summed(facts: Omit<Parsed, 'models' | 'hours' | 'ids' | 'replies'>, replies: ReadonlyMap<string, SharedReply>): Parsed {
  const sum: Parsed = { ...facts, models: {}, hours: {}, ids: '', replies: new Map() }
  for (const [id, reply] of replies) addReply(sum, id, reply)
  sum.ids = [...sum.replies.keys()].sort().join(' ')

  return sum
}

// The awk output into summaries by path; a broken row is left out, never guessed at.
export function parseOutput(text: string): Map<string, Parsed> {
  const sums = new Map<string, Parsed>()
  for (const line of text.split('\n')) {
    const cells = line.split(TAB)
    if (cells[0] === 'F' && cells.length === 7) {
      const [, path = '', cwd = '', title = '', first = '', last = '', tools = '0'] = cells
      // Rows carry the transcript's raw JSON text, where a Windows path's backslashes are doubled.
      sums.set(path, { path, cwd: cwd.replaceAll('\\\\', '\\'), title, first, last, tools: Number(tools), models: {}, hours: {}, ids: '', replies: new Map() })
    } else if (cells[0] === 'R' && cells.length === 9) {
      const [, path = '', id = '', model = '', hour = '', ...counts] = cells
      const sum = sums.get(path)
      const [input, cacheWrite, cacheRead, output] = counts.map(Number) as [number, number, number, number]
      if (sum !== undefined && model !== SYNTHETIC) addReply(sum, id, { model, hour, input, cacheWrite, cacheRead, output })
    }
  }
  for (const sum of sums.values()) sum.ids = [...sum.replies.keys()].sort().join(' ')

  return sums
}

// A workflow keeps its helpers one folder per run: `subagents/workflows/<run>/agent-x.jsonl`.
const WORKFLOWS = 'workflows'

async function workflowFiles(io: ScanIo, dir: string, stamp: (dir: string, entry: ScanEntry) => void): Promise<void> {
  for (const run of await io.list(dir).catch((): ScanEntry[] => [])) {
    if (run.kind !== 'dir') continue
    const inside = `${dir}/${run.name}`
    for (const entry of await io.list(inside).catch((): ScanEntry[] => [])) if (entry.kind === 'file' && entry.name.endsWith(JSONL)) stamp(inside, entry)
  }
}

async function allFiles(io: ScanIo, root: string): Promise<Stamp[]> {
  const files: Stamp[] = []
  const stamp = (dir: string, entry: ScanEntry) => files.push({ path: `${dir}/${entry.name}`, size: entry.size, mtimeMs: entry.mtimeMs })
  const isTranscript = (entry: ScanEntry) => entry.kind === 'file' && entry.name.endsWith(JSONL)
  for (const project of await io.list(root)) {
    if (project.kind !== 'dir') continue
    const dir = `${root}/${project.name}`
    const entries = await io.list(dir).catch((): ScanEntry[] => [])
    for (const entry of entries) {
      if (isTranscript(entry)) stamp(dir, entry)
      if (entry.kind !== 'dir') continue
      const agents = `${dir}/${entry.name}/subagents`
      // Most sessions started no subagent and have no such folder.
      for (const inside of await io.list(agents).catch((): ScanEntry[] => [])) {
        if (isTranscript(inside)) stamp(agents, inside)
        if (inside.kind === 'dir' && inside.name === WORKFLOWS) await workflowFiles(io, `${agents}/${WORKFLOWS}`, stamp)
      }
    }
  }

  return files
}

type AwkRun = { text: string; isOk: boolean; didStart: boolean; said: string }

// A stream rejects its first pull when the program cannot start.
async function runAwk(io: ScanIo, paths: readonly string[]): Promise<AwkRun> {
  const out: string[] = []
  const errors: string[] = []
  try {
    const stream = io.spawn(['awk', AWK, ...paths])
    for await (const chunk of stream) (chunk.stream === 'stdout' ? out : errors).push(chunk.text)
    const { code } = await stream.result

    return { text: out.join(''), isOk: code === 0, didStart: true, said: errors.join('').trim() }
  } catch (error) {
    return { text: '', isOk: false, didStart: false, said: error instanceof Error ? error.message : String(error) }
  }
}

// The same rows without awk, slower: a file that cannot be read is left out, as awk's batch below leaves it.
async function readPlain(io: ScanIo, paths: readonly string[], said: string): Promise<string> {
  const rows: string[] = []
  for (const path of paths) {
    const text = await io.read(path).catch(() => null)
    if (text !== null) rows.push(plainRows(path, text))
  }
  if (rows.length === 0) throw new Error(`awk failed and no transcript could be read: ${said}`)

  return rows.join('')
}

// A transcript can vanish between listing and reading (a live session's temp file), and awk stops at the first it
// cannot open. So a failed batch is read one by one and only the unreadable file is left out. When none could be read
// or awk cannot start at all (a stock Windows), the files are read here instead; rejects only when that fails too.
async function readBatch(io: ScanIo, paths: readonly string[]): Promise<string> {
  const whole = await runAwk(io, paths)
  if (whole.isOk) return whole.text
  if (!whole.didStart) return readPlain(io, paths, whole.said)
  const singles = await Promise.all(paths.map(path => runAwk(io, [path])))
  const read = singles.filter(one => one.isOk)
  if (read.length === 0) return readPlain(io, paths, whole.said)

  return read.map(one => one.text).join('')
}

// What the engine says about a subagent, next to its transcript; an older one has no such file.
async function agentOf(io: ScanIo, path: string): Promise<FileSum['agent']> {
  try {
    const meta = JSON.parse(await io.read(`${path.slice(0, -JSONL.length)}.meta.json`)) as { agentType?: unknown; description?: unknown }

    return { type: typeof meta.agentType === 'string' ? meta.agentType : '', description: typeof meta.description === 'string' ? meta.description : '' }
  } catch {
    return { type: '', description: '' }
  }
}

// A summary kept from before answers were dated and named (no `ids`) is read again once.
const isUnchanged = (kept: FileSum | undefined, file: Stamp): boolean => kept !== undefined && kept.ids !== undefined && kept.size === file.size && kept.mtimeMs === file.mtimeMs

// The summaries brought up to date: the changed files read again, the gone ones dropped. Rejects when the transcripts
// cannot be listed or read, so the last good summaries stay.
export async function scanFiles(io: ScanIo, root: string, kept: Readonly<Record<string, FileSum>>): Promise<Record<string, FileSum>> {
  const files = await allFiles(io, root)
  const next: Record<string, FileSum> = {}
  const changed: Stamp[] = []
  for (const file of files) {
    const before = kept[file.path]
    if (before !== undefined && isUnchanged(before, file)) next[file.path] = before
    else changed.push(file)
  }
  const fresh = new Map<string, Parsed>()
  const take = async (file: Stamp, sum: Parsed | undefined) => {
    if (sum === undefined) return
    fresh.set(file.path, sum)
    const { replies: _replies, ...rest } = sum
    next[file.path] = { ...rest, size: file.size, mtimeMs: file.mtimeMs, ...(isAgentFile(file.path) ? { agent: await agentOf(io, file.path) } : {}) }
  }
  // A file that changed in the last read too is live: read on from where it stopped. The rest, and all of them when
  // that cannot run, are read whole.
  const { live } = io
  const isLive = (file: Stamp) => live !== undefined && (live.carried.has(file.path) || live.lastChanged.has(file.path))
  const grown = live === undefined ? null : await readGrown(io, changed.filter(isLive), live)
  const whole = grown === null ? changed : changed.filter(file => !isLive(file))
  for (const file of changed) if (grown?.has(file.path)) await take(file, grown.get(file.path))
  for (let index = 0; index < whole.length; index += BATCH) {
    const batch = whole.slice(index, index + BATCH)
    const sums = parseOutput(await readBatch(io, batch.map(file => file.path)))
    for (const file of batch) {
      live?.carried.delete(file.path)
      await take(file, sums.get(file.path))
    }
  }
  if (live !== undefined) live.lastChanged = new Set(changed.map(file => file.path))
  keepCopies(next, fresh, kept)

  return next
}
