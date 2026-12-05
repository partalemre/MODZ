import type { FileSum, ModelSum, SharedReply } from '../types'

// A resumed chat, a forked one or a helper picked up again writes earlier answers into its own new file, the same
// answer id, time and counts. Each answer counts once, in the file that wrote it first.

// The end of an answer's id: random enough that two answers sharing it is next to impossible, and short to keep.
const SHORT_ID = 8

export const shortId = (id: string): string => id.slice(-SHORT_ID)

const idsOf = (file: FileSum): string[] => (file.ids ? file.ids.split(' ') : [])

// After a scan, each file read now keeps the counts of its answers that some other file also holds: the files read
// before keep only ids, and one copy of the counts is enough to take a copy off.
export function keepShared(next: Record<string, FileSum>, fresh: ReadonlyMap<string, { replies: ReadonlyMap<string, SharedReply> }>): void {
  if (fresh.size === 0) return
  const counts = new Map<string, number>()
  for (const file of Object.values(next)) for (const id of idsOf(file)) counts.set(id, (counts.get(id) ?? 0) + 1)
  for (const [path, { replies }] of fresh) {
    const shared = [...replies].filter(([id]) => (counts.get(id) ?? 0) > 1)
    const file = next[path]
    if (file !== undefined && shared.length > 0) next[path] = { ...file, shared: Object.fromEntries(shared) }
  }
}

const msOf = (iso: string): number => Date.parse(iso) || 0

// A copy begins with the lines it copied, so it starts at the same time as the file it came from: the one that stopped
// growing first wrote them.
const writtenFirst = (a: FileSum, b: FileSum): number => msOf(a.first) - msOf(b.first) || a.mtimeMs - b.mtimeMs || a.path.localeCompare(b.path)

function takeOff(file: FileSum, copies: readonly SharedReply[]): FileSum {
  const models: Record<string, ModelSum> = { ...file.models }
  const hours = { ...file.hours }
  for (const copy of copies) {
    const held = models[copy.model]
    if (held === undefined) continue
    models[copy.model] = {
      input: Math.max(0, held.input - copy.input), cacheWrite: Math.max(0, held.cacheWrite - copy.cacheWrite), cacheRead: Math.max(0, held.cacheRead - copy.cacheRead),
      output: Math.max(0, held.output - copy.output), replies: Math.max(0, held.replies - 1),
    }
    const hour = hours[copy.hour]
    if (hour !== undefined) hours[copy.hour] = Math.max(0, hour - copy.input - copy.cacheWrite - copy.output)
  }

  return { ...file, models, hours }
}

// The files with every copied answer taken off, in the order given. A copy whose counts no file kept stays counted.
export function withoutCopies(files: readonly FileSum[]): FileSum[] {
  const known = new Map<string, SharedReply>()
  for (const file of files) for (const [id, reply] of Object.entries(file.shared ?? {})) known.set(id, reply)
  const seen = new Set<string>()
  const out = new Map<string, FileSum>()
  for (const file of [...files].sort(writtenFirst)) {
    const copied: SharedReply[] = []
    for (const id of idsOf(file)) {
      const reply = known.get(id)
      if (!seen.has(id)) seen.add(id)
      else if (reply !== undefined) copied.push(reply)
    }
    out.set(file.path, copied.length === 0 ? file : takeOff(file, copied))
  }

  return files.map(file => out.get(file.path) ?? file)
}
