import type { FileSum, ModelSum, SharedReply } from '../types'

// A resumed chat, a forked one or a helper picked up again writes earlier answers into its own new file, the same
// answer id, time and counts. Each answer counts once, in the file that wrote it first: the later file keeps the
// counts of what it copied, by the file it copied from, and those are taken off it.

// The end of an answer's id: random, and only compared within one transcript folder, where two answers sharing it
// is next to impossible. Short, as every answer of every file keeps one.
const SHORT_ID = 6

export const shortId = (id: string): string => id.slice(-SHORT_ID)

const idsOf = (file: FileSum): string[] => (file.ids ? file.ids.split(' ') : [])

// The engine's folder of one working folder's transcripts: copies never cross it.
function folderOf(path: string): string {
  const parts = path.split('/')
  const agents = parts.lastIndexOf('subagents')

  return parts.slice(0, agents >= 0 ? agents - 1 : -1).join('/')
}

const msOf = (iso: string): number => Date.parse(iso) || 0

// A copy begins with the lines it copied, so it never starts before the file it came from. Neither key moves as a
// file grows, so each scan names the same writer.
const writtenFirst = (a: FileSum, b: FileSum): number => msOf(a.first) - msOf(b.first) || a.path.localeCompare(b.path)

function writers(files: readonly FileSum[]): Map<string, string> {
  const owner = new Map<string, string>()
  for (const file of [...files].sort(writtenFirst)) {
    const folder = folderOf(file.path)
    for (const id of idsOf(file)) if (!owner.has(`${folder}:${id}`)) owner.set(`${folder}:${id}`, file.path)
  }

  return owner
}

type Copied = NonNullable<FileSum['copied']>

// What one file read now copied, by source. What it copied from a file whose ids were dropped to keep the cache small
// is carried over from before: a file's copied lines never change.
function copiedOf(path: string, replies: ReadonlyMap<string, SharedReply>, ctx: { owner: ReadonlyMap<string, string>; before: Copied; next: Record<string, FileSum> }): Copied {
  const copied: Copied = {}
  const folder = folderOf(path)
  for (const [id, reply] of replies) {
    const source = ctx.owner.get(`${folder}:${id}`)
    if (source !== undefined && source !== path) copied[source] = { ...copied[source], [id]: reply }
  }
  for (const [source, held] of Object.entries(ctx.before)) if (copied[source] === undefined && ctx.next[source] !== undefined) copied[source] = held

  return copied
}

// After a scan, each file read now keeps the counts of the answers it copied from an earlier file.
export function keepCopies(next: Record<string, FileSum>, fresh: ReadonlyMap<string, { replies: ReadonlyMap<string, SharedReply> }>, kept: Readonly<Record<string, FileSum>>): void {
  if (fresh.size === 0) return
  const owner = writers(Object.values(next))
  for (const [path, { replies }] of fresh) {
    const file = next[path]
    if (file === undefined) continue
    const { copied: _old, ...rest } = file
    const copied = copiedOf(path, replies, { owner, before: kept[path]?.copied ?? {}, next })
    next[path] = Object.keys(copied).length === 0 ? rest : { ...rest, copied }
  }
}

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

// The files with what each copied taken off, in the order given. A copy of a file that is gone stays counted: the
// engine clears old transcripts, and the copy is then the only one left.
export function withoutCopies(files: readonly FileSum[]): FileSum[] {
  const present = new Set(files.map(file => file.path))

  return files.map(file => {
    const copies = new Map<string, SharedReply>()
    for (const [source, held] of Object.entries(file.copied ?? {})) if (present.has(source)) for (const [id, reply] of Object.entries(held)) copies.set(id, reply)

    return copies.size === 0 ? file : takeOff(file, [...copies.values()])
  })
}

// The answer ids live in a file of their own: they are as big as the rest of the cache, and the engine refuses to
// write a file over 4 MiB. Past `max` characters, the ids of the transcripts worked in longest ago are left out,
// which only lets a new copy of one of those count twice.
export function fitIds(files: Readonly<Record<string, FileSum>>, max: number): { text: string; dropped: number } {
  const ids = Object.fromEntries(Object.values(files).filter(file => file.ids).map(file => [file.path, file.ids ?? '']))
  let excess = JSON.stringify(ids).length - max
  let dropped = 0
  for (const file of Object.values(files).sort((a, b) => msOf(a.last) - msOf(b.last))) {
    if (excess <= 0) break
    if (ids[file.path] === undefined) continue
    // The id string, its path twice over in quotes, a colon and a comma.
    excess -= (ids[file.path]?.length ?? 0) + file.path.length + 6
    delete ids[file.path]
    dropped += 1
  }

  return { text: JSON.stringify(ids), dropped }
}

export const withoutIds = (files: Readonly<Record<string, FileSum>>): Record<string, FileSum> => Object.fromEntries(Object.entries(files).map(([path, { ids: _ids, ...rest }]) => [path, rest]))

// The ids back on the summaries read with them. A summary of today's kind (it has `hours`) whose ids were left out
// gets none, so it is not read again; one from before ids were kept has no `hours` and is read again once.
export const withIds = (files: Readonly<Record<string, FileSum>>, ids: Readonly<Record<string, string>>): Record<string, FileSum> => Object.fromEntries(Object.entries(files)
  .map(([path, file]) => [path, file.hours === undefined ? file : { ...file, ids: ids[path] ?? '' }]))
