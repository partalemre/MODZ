import { addRow, closeLog, dayKey, dayStart, DAYS_KEPT, GRACE_MS, LOG_VERSION, NO_HASH, openLog, parseLine, seenFrom } from './past-log'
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
  // Said once when sh cannot run and files are read whole with awk alone.
  note?: (text: string) => void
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
// starts, the last only if a newline ends it (a live file's last line may be half written). The first C bytes are
// the ones before the last read's offset: their hash must be H, else the file is not the one read before (the
// engine gives no inode) and `<tab>path<tab>-1` asks for it whole. Fewer than L bytes (gone, refused, cut short)
// print `<tab>path<tab>ERR`. Else the end prints the offset of the whole lines read, and the hash and length of the
// last WINDOW bytes before it: `<tab>path<tab>offset<tab>hash<tab>length`. Without F (awk run on the file itself) FILENAME names it.
export const WINDOW = 1024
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
function hash(s, h,   i, n) { n = length(s); for (i = 1; i <= n; i++) h = (h * 31 + ord[substr(s, i, 1)]) % 2147483647; return h }
function keep(s) { tail = length(s) >= W ? substr(s, length(s) - W + 1) : substr(tail s, length(tail s) > W ? length(tail s) - W + 1 : 1) }
BEGIN { F = ENVIRON["F"]; W = ${WINDOW}; for (i = 1; i < 256; i++) ord[sprintf("%c", i)] = i; C += 0 }
NR == 1 && F == "" { F = FILENAME }
{ raw += length($0) + 1 }
seen < C + 0 {
  seen += length($0) + 1; got = seen; h = hash($0 "\n", h); keep($0 "\n")
  if (seen > C || (seen == C && h != H + 0)) { print "\t" F "\t-1"; bad = 1; exit }
  next
}
{ if (has) { take(prev); keep(prev "\n") } prev = $0; has = 1; got += length($0) + 1 }
END {
  if (bad) exit
  if (raw < L + 0 || seen < C + 0) { print "\t" F "\tERR"; exit }
  if (has && got > L) got -= length(prev) + 1; else if (has) { take(prev); keep(prev "\n") }
  printf "\t%s\t%.0f\t%.0f\t%.0f\n", F, S + got, hash(tail, 0), length(tail)
}
`
// Per file `S L C H path`: its bytes from S, at most L of them (what the listing saw). dd seeks to S without reading
// (BSD tail -c +N reads its way there: 2 s for 75 MB) and head reads on from the shared offset; a file that cannot
// be opened gives awk no bytes, which it reports as ERR.
export const READER = 'prog=$1; shift; while [ $# -ge 5 ]; do { dd bs=1 skip="$1" count=0 2>/dev/null; head -c "$2"; } < "$5" | F="$5" LC_ALL=C awk -v S="$1" -v L="$2" -v C="$3" -v H="$4" "$prog" || exit $?; shift 5; done'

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

// A file to read from `offset`, the hash and length of the bytes before it known, or NO_HASH.
type Read = Stamp & { offset: number; hash: number; check: number }
type End = { offset: number; hash: number; check: number } | 'ERR' | 'AGAIN'
const NEWLINE_HASH = 10

function argsOf(file: Read): string[] {
  const check = file.offset === 0 ? 0 : file.hash === NO_HASH ? 1 : file.check
  const start = file.offset - check
  const hash = file.offset === 0 ? 0 : file.hash === NO_HASH ? NEWLINE_HASH : file.hash

  return [String(start), String(file.size - start), String(check), String(hash), file.path]
}

// sh, dd or head missing or refused: the spawn throws, or sh says 126/127.
class ShellRefused extends Error {}
const SHELL_CODES = new Set([126, 127])

// One run's lines: each reply handed on with its file, each file's end kept.
function lineTaker(onRow: (row: LogRow, path: string) => void, ends: Map<string, End>) {
  return (line: string) => {
    if (line.startsWith('\t')) {
      const [, path = '', offset = '', hash = '', check = ''] = line.split('\t')
      ends.set(path, offset === 'ERR' ? 'ERR' : offset === '-1' ? 'AGAIN' : { offset: Number(offset), hash: Number(hash), check: Number(check) })
      return
    }
    const row = parseLine(line)
    if (row !== null) onRow(row, line.slice(0, line.indexOf('\t')))
  }
}

async function run(io: ScanIo, argv: readonly string[], take: (line: string) => void): Promise<void> {
  let rest = ''
  let isStarted = false
  let stream: ScanStream
  try {
    stream = io.spawn(argv)
    for await (const chunk of stream) {
      isStarted = true
      if (chunk.stream !== 'stdout') continue
      const lines = (rest + chunk.text).split('\n')
      rest = lines.pop() ?? ''
      lines.forEach(take)
    }
  } catch (error) {
    if (!isStarted && argv[0] === 'sh') throw new ShellRefused(String(error), { cause: error })
    throw error
  }
  if (rest !== '') take(rest)
  const { code } = await stream.result
  if (argv[0] === 'sh' && code !== null && SHELL_CODES.has(code)) throw new ShellRefused(`sh ended with ${code}`)
  if (code !== 0) throw new Error(`awk ended with ${code ?? 'a signal'}`)
}

type Reads = { files: readonly Read[]; onRow: (row: LogRow, path: string) => void; ends: Map<string, End>; mode: { isWhole: boolean }; fromStart: Set<string> }

// The files read, a batch per run; once sh is refused, each file whole by awk alone (slower, as before offsets).
async function readAll(io: ScanIo, reads: Reads): Promise<void> {
  const take = lineTaker(reads.onRow, reads.ends)
  for (let index = 0; index < reads.files.length && !reads.mode.isWhole; index += BATCH) {
    const batch = reads.files.slice(index, index + BATCH)
    try {
      await run(io, ['sh', '-c', READER, 'sh', AWK, ...batch.flatMap(argsOf)], take)
    } catch (error) {
      if (!(error instanceof ShellRefused)) throw error
      reads.mode.isWhole = true
      io.note?.(`hud-pro: sh not usable (${error.message}); transcripts read whole with awk`)
    }
  }
  if (!reads.mode.isWhole) return
  for (const file of reads.files) {
    if (reads.ends.has(file.path)) continue
    reads.fromStart.add(file.path)
    await run(io, ['awk', '-v', 'S=0', '-v', `L=${file.size}`, '-v', 'C=0', '-v', 'H=0', AWK, file.path], take)
    // Read whole: no offset is kept, so the next read takes it whole again.
    if (reads.ends.get(file.path) !== 'ERR') reads.ends.set(file.path, { offset: 0, hash: NO_HASH, check: 0 })
  }
}

const isSame = (kept: readonly number[] | undefined, file: Stamp): boolean => kept !== undefined && kept[0] === file.size && kept[1] === file.mtimeMs

// Where a changed file is read from: where the last read stopped, or the start for a new file or one that shrank.
function readOf(kept: readonly number[] | undefined, file: Stamp): Read {
  const offset = kept?.[2] ?? 0

  return offset > 0 && offset <= file.size ? { ...file, offset, hash: kept?.[3] ?? NO_HASH, check: kept?.[4] ?? 1 } : { ...file, offset: 0, hash: NO_HASH, check: 0 }
}

// The log brought up to date. Each changed file is read on from where it stopped and every line there counts, on its
// own day, once by reply id. A file read from the start (new, rewritten, shrunk, or read whole) holds before its new
// lines copies of replies a read already counted (a fork, a resume, a helper picked up again): a line dated before
// the last read's `at - GRACE_MS` was counted then, later ones by id. A file the last read did not know and untouched
// since then holds nothing new and is not read. A file that could not be read whole keeps its place and holds the read time back, so its lines
// still count later. Rejects when the transcripts cannot be listed or awk fails, so the last log stays.
export async function scanLog(io: ScanIo, spec: { root: string; log: HudLog; nowMs: number }): Promise<HudLog> {
  const { log, nowMs } = spec
  const sinceMs = dayStart(nowMs, DAYS_KEPT - 1)
  const copiedBefore = log.at <= 0 ? Number.NEGATIVE_INFINITY : log.at - GRACE_MS
  const listed = await transcriptFiles(io, spec.root, sinceMs)
  const files = listed.filter(file => log.files[file.path] !== undefined || file.mtimeMs >= copiedBefore)
  const open = openLog(log.days)
  const fromStart = new Set<string>()
  const onRow = (row: LogRow, path: string) => {
    if (!(fromStart.has(path) && row.atMs < copiedBefore)) addRow(open, row)
  }
  const ends = new Map<string, End>()
  const mode = { isWhole: false }
  const changed = files.filter(file => !isSame(log.files[file.path], file)).map(file => readOf(log.files[file.path], file))
  for (const file of changed) if (file.offset === 0) fromStart.add(file.path)
  await readAll(io, { files: changed, onRow, ends, mode, fromStart })
  const again = changed.filter(file => ends.get(file.path) === 'AGAIN').map(file => ({ ...file, offset: 0, hash: NO_HASH, check: 0 }))
  for (const file of again) {
    fromStart.add(file.path)
    ends.delete(file.path)
  }
  await readAll(io, { files: again, onRow, ends, mode, fromStart })
  const isShort = [...ends.values()].some(end => end === 'ERR')
  const at = isShort ? log.at : nowMs
  // Every file of the range keeps its place, so whatever is written into it later counts, however it is dated.
  const kept: [string, number[]][] = []
  for (const file of files) {
    const end = ends.get(file.path)
    const before = log.files[file.path]
    if (end === 'ERR' || end === 'AGAIN') {
      if (before !== undefined) kept.push([file.path, before])
    } else kept.push([file.path, end === undefined ? before ?? [file.size, file.mtimeMs, 0, NO_HASH] : [file.size, file.mtimeMs, end.offset, end.hash, end.check]])
  }

  return { version: LOG_VERSION, at, days: closeLog(open, dayKey(sinceMs), seenFrom(at)), files: Object.fromEntries(kept) }
}
