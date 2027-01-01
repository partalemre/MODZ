import { bytesOf } from './kit/slices'
import type { ScanIo } from './scan'

// How a transcript that was read before is known again, so that only its new lines are read (kit/slices.ts).

// The engine puts U+FFFD where a range cuts a character.
const CUT_START = /^\uFFFD+/
// How much of what was read is kept to know the file by: a transcript only grows, but a rewritten one must be seen.
const MARK_CHARS = 200

/** The end of `text`, never starting inside a character. */
export function markOf(text: string): string {
  const mark = text.slice(-MARK_CHARS)
  const first = mark.charCodeAt(0)

  return first >= 0xdc00 && first <= 0xdfff ? mark.slice(1) : mark
}

/** The mark of a file read to byte `end` by something else (awk); '' when nothing whole stands before it. */
export async function markAt(io: Pick<ScanIo, 'read'>, path: string, end: number): Promise<string> {
  const length = Math.min(end, MARK_CHARS)
  if (length <= 0) return ''
  const text = (await io.read(path, { offset: end - length, length }).catch(() => '')).replace(CUT_START, '')

  return text.endsWith('\n') && bytesOf(text) <= length ? text : ''
}
