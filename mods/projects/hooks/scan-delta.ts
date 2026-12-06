import { AWK_LINE, parseOutput, summed } from './scan'
import type { Parsed, ScanStream } from './scan'

// A live transcript read on from where the last read stopped, instead of whole every two minutes. Only a file that
// changed in two reads running gets here: the first of them reads it whole (scan.ts), the second reads it whole once
// more from this file to learn where its last whole line ends, and each later one reads only the new bytes. What a
// file came to is kept in memory for the engine's life, so a new session starts with whole reads again. The awk is
// scan.ts's line for line, started from the facts the file came to; an answer the new bytes repeat replaces the one
// kept by id, as the last usage of an id counts in a whole read.

// Each file's bytes from S, at most L of them, with its facts so far in the environment. dd seeks to S without
// reading (BSD tail -c +N reads its way there: 2 s for 75 MB) and head reads on from the shared offset.
const READER = 'prog=$1; shift; while [ $# -ge 9 ]; do { dd bs=1 skip="$1" count=0 2>/dev/null; head -c "$2"; } < "$4" | F="$4" C0="$5" T0="$6" A0="$7" Z0="$8" N0="$9" awk -v S="$1" -v L="$2" -v K="$3" "$prog" || exit $?; shift 9; done'

// A line is taken once the next one starts, the last only if a newline ends it (a live file's last line may be half
// written); lengths are bytes (the spawn's LC_ALL=C). With K the first byte is the newline before S + 1: a file with
// anything else there is not the one read before (the engine gives no inode) and prints `O path -1` to be read whole.
// Built when first used: scan.ts, where AWK_LINE lives, imports this module.
export const deltaAwk = (): string => String.raw`${AWK_LINE}
BEGIN { file = ENVIRON["F"]; cwd = ENVIRON["C0"]; title = ENVIRON["T0"]; first = ENVIRON["A0"]; last = ENVIRON["Z0"]; tools = ENVIRON["N0"] + 0; got = K + 0 }
NR == 1 && K + 0 { if ($0 != "") { print "O\t" file "\t-1"; bad = 1; exit } next }
{ if (has) { now = $0; $0 = prev; line(); $0 = now } prev = $0; has = 1; got += length($0) + 1 }
END { if (bad) exit; if (has && got > L) got -= length(prev) + 1; else if (has) { $0 = prev; line() } if (has || S > 0) flush(); printf "O\t%s\t%.0f\n", file, S + got }
`

type Carry = { offset: number; parsed: Parsed }
type File = { path: string; size: number }

// What one engine keeps between reads: each live file's summary and offset, and the files the last read changed.
export type LiveFiles = { carried: Map<string, Carry>; lastChanged: Set<string>; isShellMissing: boolean }
export const liveFiles = (): LiveFiles => ({ carried: new Map(), lastChanged: new Set(), isShellMissing: false })

export type DeltaIo = { spawn: (argv: readonly string[]) => ScanStream }

function argsOf(file: File, carry: Carry | undefined): string[] {
  const offset = carry !== undefined && carry.offset <= file.size ? carry.offset : 0
  const back = offset > 0 ? 1 : 0
  const start = offset - back
  const facts = offset > 0 && carry !== undefined ? carry.parsed : { cwd: '', title: '', first: '', last: '', tools: 0 }

  // parseOutput halves a cwd's doubled backslashes (the transcript's JSON text): it gets them doubled again.
  return [String(start), String(file.size - start), String(back), file.path, facts.cwd.replaceAll('\\', '\\\\'), facts.title, facts.first, facts.last, String(facts.tools)]
}

// One run over the files; null when it could not start or failed, so the caller reads them whole its own way.
async function run(io: DeltaIo, files: readonly File[], live: LiveFiles): Promise<{ text: string } | null> {
  const out: string[] = []
  try {
    const stream = io.spawn(['sh', '-c', READER, 'sh', deltaAwk(), ...files.flatMap(file => argsOf(file, live.carried.get(file.path)))])
    for await (const chunk of stream) if (chunk.stream === 'stdout') out.push(chunk.text)

    return (await stream.result).code === 0 ? { text: out.join('') } : null
  } catch {
    // No sh, tail or head (a stock Windows): whole reads from now on.
    live.isShellMissing = true

    return null
  }
}

function offsetsOf(text: string): Map<string, number> {
  const ends = new Map<string, number>()
  for (const row of text.split('\n')) {
    const cells = row.split('\t')
    if (cells[0] === 'O' && cells.length === 3) ends.set(cells[1] ?? '', Number(cells[2]))
  }

  return ends
}

// The files read on, each its whole summary as a whole read would give it (none for an empty file, as there); null
// to read them all whole instead.
export async function readGrown(io: DeltaIo, files: readonly File[], live: LiveFiles): Promise<Map<string, Parsed> | null> {
  if (live.isShellMissing || files.length === 0) return files.length === 0 ? new Map() : null
  const first = await run(io, files, live)
  if (first === null) return null
  let ends = offsetsOf(first.text)
  const swapped = files.filter(file => ends.get(file.path) === -1)
  for (const file of swapped) live.carried.delete(file.path)
  const again = swapped.length === 0 ? { text: '' } : await run(io, swapped, live)
  if (again === null) return null
  ends = new Map([...ends, ...offsetsOf(again.text)])
  const delta = new Map([...parseOutput(first.text), ...parseOutput(again.text)])
  const sums = new Map<string, Parsed>()
  for (const file of files) {
    const end = ends.get(file.path)
    if (end === undefined || end < 0) return null
    const carry = live.carried.get(file.path)
    const isOn = carry !== undefined && carry.offset > 0 && carry.offset <= file.size
    const held = isOn ? carry.parsed : undefined
    const read = delta.get(file.path) ?? held
    if (read === undefined) continue
    const { models: _m, hours: _h, ids: _i, replies: _r, ...facts } = read
    const parsed = summed(facts, new Map([...(held?.replies ?? []), ...read.replies]))
    live.carried.set(file.path, { offset: end, parsed })
    sums.set(file.path, parsed)
  }

  return sums
}
