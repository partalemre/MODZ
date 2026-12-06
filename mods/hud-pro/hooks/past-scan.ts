import { addRow, closeLog, dayKey, dayStart, DAYS_KEPT, GRACE_MS, LOG_VERSION, openFrom, openLog, parseLine } from './past-log'
import type { LogRow } from './past-log'
import type { HudLog } from '../types'

// Reading the session transcripts under `<config>/projects`, the cheap way: only files touched within the range,
// only those changed since the last read (size or mtime), each from where the last read stopped, and through `awk`,
// which hands back a short JSON object per reply instead of the reply's whole record (a month of transcripts runs to
// gigabytes). Read only.

export type ScanEntry = { name: string; kind: string; size: number; mtimeMs: number }
export type ScanStream = AsyncIterable<{ stream: string; text: string }> & { readonly result: Promise<{ code: number | null }> }

// What reading needs from the engine, as closures the hooks module makes.
export type ScanIo = {
  list: (dir: string) => Promise<ScanEntry[]>
  spawn: (argv: readonly string[]) => ScanStream
}

type Stamp = { path: string; size: number; mtimeMs: number }

const JSONL = '.jsonl'
// Files per awk run: the argument list stays far below any system's limit.
const BATCH = 200
// An assistant record cut to a small JSON object that parseLine reads as JSON: the message's model and id (its
// first keys), its whole usage object whatever order the counts come in, and the record's timestamp. The usage and
// timestamp are the last of their keys in the line: the reply's content comes before them and a tool call's input
// in it may hold the same keys. A line of gigabytes of transcripts is never handed over whole.
// It reads one file's bytes from S, L of them, under LC_ALL=C so lengths are bytes. A line is taken once the next one
// starts, the last only if a newline ends it (a live file's last line may be half written); the end prints the
// offset of the whole lines read, `<tab>path<tab>offset`. With K the first byte is the newline before S + 1: a file
// with anything else there is not the one read before (the engine gives no inode), and prints -1 to be read whole.
export const AWK = String.raw`
function last(s, key,   at, i) { at = 0; while ((i = index(substr(s, at + 1), key)) > 0) at += i; return at }
function take(s,   head, u, t, rest, depth, n, i, c) {
  if (!index(s, "\"type\":\"assistant\"")) return
  if (!match(s, /"message":\{"model":"[^"]*","id":"msg_[A-Za-z0-9]+"/)) return
  head = substr(s, RSTART + 11, RLENGTH - 11)
  u = last(s, "\"usage\":{"); t = last(s, "\"timestamp\":\""); if (u == 0 || t == 0) return
  rest = substr(s, u + 8); depth = 0; n = length(rest)
  for (i = 1; i <= n; i++) { c = substr(rest, i, 1); if (c == "{") depth++; else if (c == "}" && --depth == 0) break }
  if (depth != 0 || !match(substr(s, t), /^"timestamp":"[^"]*"/)) return
  print F "\t{" head "," substr(s, t, RLENGTH) ",\"usage\":" substr(rest, 1, i) "}"
}
BEGIN { F = ENVIRON["F"]; got = K + 0 }
NR == 1 && K + 0 { if ($0 != "") { print "\t" F "\t-1"; bad = 1; exit } next }
{ if (has) take(prev); prev = $0; has = 1; got += length($0) + 1 }
END { if (bad) exit; if (has && got > L) got -= length(prev) + 1; else if (has) take(prev); printf "\t%s\t%.0f\n", F, S + got }
`
// Per file `S L K path`: its bytes from S, at most L of them (what the listing saw). dd seeks to S without reading
// (BSD tail -c +N reads its way there: 2 s for 75 MB) and head reads on from the shared offset.
export const READER = 'prog=$1; shift; while [ $# -ge 4 ]; do { dd bs=1 skip="$1" count=0 2>/dev/null; head -c "$2"; } < "$4" | F="$4" LC_ALL=C awk -v S="$1" -v L="$2" -v K="$3" "$prog" || exit $?; shift 4; done'

const isRecent = (entry: ScanEntry, sinceMs: number): boolean => entry.kind === 'file' && entry.name.endsWith(JSONL) && entry.mtimeMs >= sinceMs
const stampOf = (dir: string, entry: ScanEntry): Stamp => ({ path: `${dir}/${entry.name}`, size: entry.size, mtimeMs: entry.mtimeMs })

// A project's recent sessions and their subagents' transcripts (`<session>/subagents/agent-<id>.jsonl`).
async function projectFiles(io: ScanIo, dir: string, sinceMs: number): Promise<Stamp[]> {
  const entries = await io.list(dir)
  const folders = new Set(entries.filter(entry => entry.kind === 'dir').map(entry => entry.name))
  const sessions = entries.filter(entry => isRecent(entry, sinceMs))
  const files = sessions.map(entry => stampOf(dir, entry))
  for (const session of sessions) {
    const id = session.name.slice(0, -JSONL.length)
    if (!folders.has(id)) continue
    const agents = `${dir}/${id}/subagents`
    // Most sessions started no subagent and have no such folder.
    const inside = await io.list(agents).catch((): ScanEntry[] => [])
    files.push(...inside.filter(entry => isRecent(entry, sinceMs)).map(entry => stampOf(agents, entry)))
  }

  return files
}

// Every recent transcript; rejects when the folder itself cannot be listed.
export async function transcriptFiles(io: ScanIo, root: string, sinceMs: number): Promise<Stamp[]> {
  const projects = (await io.list(root)).filter(entry => entry.kind === 'dir')
  const files: Stamp[] = []
  for (const project of projects) files.push(...(await projectFiles(io, `${root}/${project.name}`, sinceMs)))

  return files
}

type Read = Stamp & { offset: number }

// The argv for one run over some files, each from its offset: a file read before starts at the newline before it.
function readerArgv(files: readonly Read[]): string[] {
  const args = files.flatMap(file => {
    const back = file.offset > 0 ? 1 : 0
    const start = file.offset - back

    return [String(start), String(file.size - start), String(back), file.path]
  })

  return ['sh', '-c', READER, 'sh', AWK, ...args]
}

// One run over some files, each reply it prints handed on and each file's end kept (-1: read it whole); rejects
// unless every file was read.
async function extract(io: ScanIo, files: readonly Read[], onRow: (row: LogRow) => void, ends: Map<string, number>): Promise<void> {
  const stream = io.spawn(readerArgv(files))
  let rest = ''
  const take = (line: string) => {
    if (line.startsWith('\t')) {
      const cut = line.lastIndexOf('\t')
      ends.set(line.slice(1, cut), Number(line.slice(cut + 1)))
      return
    }
    const row = parseLine(line)
    if (row !== null) onRow(row)
  }
  for await (const chunk of stream) {
    if (chunk.stream !== 'stdout') continue
    const lines = (rest + chunk.text).split('\n')
    rest = lines.pop() ?? ''
    lines.forEach(take)
  }
  if (rest !== '') take(rest)
  const { code } = await stream.result
  if (code !== 0) throw new Error(`awk ended with ${code ?? 'a signal'}`)
}

async function extractAll(io: ScanIo, files: readonly Read[], onRow: (row: LogRow) => void, ends: Map<string, number>): Promise<void> {
  for (let index = 0; index < files.length; index += BATCH) await extract(io, files.slice(index, index + BATCH), onRow, ends)
}

const isSame = (kept: readonly number[] | undefined, file: Stamp): boolean => kept !== undefined && kept[0] === file.size && kept[1] === file.mtimeMs

// Where a changed file is read from: where the last read stopped, or the start for a new file or one that shrank.
function offsetOf(kept: readonly number[] | undefined, file: Stamp): number {
  const offset = kept?.[2] ?? 0

  return offset <= file.size ? offset : 0
}

// The log brought up to date: the changed files read on from where they stopped (a reply already counted counts
// once), rows of the days a read before this one closed left out (copies), the days past the range dropped, and the
// files and reply ids kept only for the days still open. Rejects when the transcripts cannot be listed or a file
// cannot be read, so the last log stays.
export async function scanLog(io: ScanIo, spec: { root: string; log: HudLog; nowMs: number }): Promise<HudLog> {
  const { log, nowMs } = spec
  const sinceMs = dayStart(nowMs, DAYS_KEPT - 1)
  // A log never read (`at` 0) has every day open; a file untouched since before the first open day holds no row
  // this read would add.
  const isFirst = log.at <= 0
  const first = isFirst ? '' : openFrom(log.at)
  const files = await transcriptFiles(io, spec.root, isFirst ? sinceMs : Math.max(sinceMs, dayStart(log.at - GRACE_MS, 0)))
  const open = openLog(log.days)
  const add = (row: LogRow) => {
    if (dayKey(row.atMs) >= first) addRow(open, row)
  }
  const ends = new Map<string, number>()
  const changed = files.filter(file => !isSame(log.files[file.path], file)).map(file => ({ ...file, offset: offsetOf(log.files[file.path], file) }))
  await extractAll(io, changed, add, ends)
  await extractAll(io, changed.filter(file => ends.get(file.path) === -1).map(file => ({ ...file, offset: 0 })), add, ends)
  const keepFrom = dayStart(nowMs - GRACE_MS, 0)
  const kept = files.filter(file => file.mtimeMs >= keepFrom).map(file => [file.path, [file.size, file.mtimeMs, ends.get(file.path) ?? log.files[file.path]?.[2] ?? 0]])

  return { version: LOG_VERSION, at: nowMs, days: closeLog(open, dayKey(sinceMs), openFrom(nowMs)), files: Object.fromEntries(kept) }
}
