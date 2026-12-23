import { parseLine } from './past-log'
import type { LogRow } from './past-log'

// The transcripts read here, for a machine with no awk (Windows): the same replies past-scan.ts's program prints,
// a slice of the file at a time. The engine hands over no more than 4 MiB at once.

export type ReadRange = (path: string, range: { offset: number; length: number }) => Promise<string>

export const SLICE_BYTES = 2 * 1024 * 1024
// The engine puts U+FFFD where a range cuts a character; the cut one is left for the next slice.
const CUT_END = /\uFFFD+$/
const CUT_MAX_BYTES = 3
const ASSISTANT = '"type":"assistant"'

const bytesOf = (text: string): number => new TextEncoder().encode(text).length

/** One transcript line's reply; null for any other line. */
export function rowOfRecord(path: string, line: string): LogRow | null {
  if (!line.includes(ASSISTANT)) return null
  try {
    const { message, timestamp } = JSON.parse(line) as { message?: { model?: unknown; id?: unknown; usage?: unknown }; timestamp?: unknown }

    return parseLine(`${path}\t${JSON.stringify({ model: message?.model, id: message?.id, usage: message?.usage, timestamp })}`)
  } catch {
    // A line still being written: the file has changed at the next read, which takes it whole.
    return null
  }
}

export async function readReplies(read: ReadRange, path: string, onRow: (row: LogRow) => void): Promise<void> {
  const take = (line: string) => {
    const row = rowOfRecord(path, line)
    if (row !== null) onRow(row)
  }
  let offset = 0
  let rest = ''
  for (;;) {
    const raw = await read(path, { offset, length: SLICE_BYTES })
    const size = bytesOf(raw)
    // Less than asked for is the end; more is an engine that knows no ranges and gave the whole file.
    const isLast = size < SLICE_BYTES - CUT_MAX_BYTES || size > SLICE_BYTES + CUT_MAX_BYTES
    const text = isLast ? raw : raw.replace(CUT_END, '')
    offset += bytesOf(text)
    const lines = (rest + text).split('\n')
    rest = lines.pop() ?? ''
    lines.forEach(take)
    if (isLast || text === '') break
  }
  if (rest !== '') take(rest)
}
