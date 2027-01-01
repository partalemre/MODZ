import { readRows, rowsOfLines } from './asks-awk'
import { markAt, markOf } from './asks-slices'
import { digestOf, newWalk, walkOn } from './asks-turns'
import type { ChatDigest, Walk } from './asks-turns'
import type { Lang } from './kit/lang'
import { bytesOf, readLines } from './kit/slices'
import type { ScanIo } from './scan'

// A chat's own transcript only grows, and a long one takes a second or two to read whole: once this process has read
// one, only the lines written since are read, and the walk over its rows goes on from where it stood.

// `offset`: how many bytes were walked; `mark`: the text just before that byte, read again to know the file by.
type Tail = { lang: Lang; offset: number; mark: string; walk: Walk }
type TailIo = Pick<ScanIo, 'spawn' | 'read'>
type ChatSpec = { path: string; chat: string; lang: Lang }

// A walk holds its chat's whole request list: the chats read latest are enough, any other is read whole again.
const KEPT = 8
const tails = new Map<string, Tail>()

function keep(path: string, tail: Tail): void {
  tails.delete(path)
  tails.set(path, tail)
  const [oldest] = tails.keys()
  if (tails.size > KEPT && oldest !== undefined) tails.delete(oldest)
}

// The lines written since the tail, walked; false when the file is not the one read before.
async function goOn(io: TailIo, path: string, tail: Tail): Promise<boolean> {
  let isKnown = false
  await readLines(io.read, path, tail.offset - bytesOf(tail.mark), text => {
    const isFirst = !isKnown
    if (isFirst && !text.startsWith(tail.mark)) return false
    isKnown = true
    const added = isFirst ? text.slice(tail.mark.length) : text
    if (added === '') return true
    walkOn(tail.walk, rowsOfLines(path, added)?.events ?? [])
    tail.offset += bytesOf(added)
    tail.mark = markOf(text)

    return true
  })

  return isKnown
}

async function readWhole(io: TailIo, spec: ChatSpec): Promise<ChatDigest | null> {
  const rows = (await readRows(io, [spec.path])).find(one => one.path === spec.path)
  if (rows === undefined) return null
  const walk = newWalk(spec)
  walkOn(walk, rows.events)
  const offset = rows.bytes ?? 0
  const mark = await markAt(io, spec.path, offset)
  if (mark !== '') keep(spec.path, { lang: spec.lang, offset, mark, walk })

  return digestOf(walk)
}

/** The chat's digest as its file stands now; null when the file cannot be read. */
export async function chatDigest(io: TailIo, spec: ChatSpec): Promise<ChatDigest | null> {
  const tail = tails.get(spec.path)
  // Taken out while it moves: a read that fails half way leaves a walk that must not be used again.
  tails.delete(spec.path)
  if (tail !== undefined && tail.lang === spec.lang && (await goOn(io, spec.path, tail).catch(() => false))) {
    keep(spec.path, tail)

    return digestOf(tail.walk)
  }

  return readWhole(io, spec)
}

/** For tests: the next read of every chat is a whole one. */
export const forgetTails = (): void => tails.clear()
