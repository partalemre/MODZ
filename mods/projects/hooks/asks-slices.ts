import type { ScanIo } from './scan'

// A transcript read by ranges: from a byte on, a slice at a time, whole lines only. It lets a chat's new lines be read
// without the megabytes before them, and a long chat be read at all where there is no awk (the engine hands over no
// more than 4 MiB at once).

// Under the engine's 4 MiB, and small enough that a long file does not hold the hooks for long at a time.
export const SLICE_BYTES = 2 * 1024 * 1024
// The engine puts U+FFFD where a range cuts a character; the cut one is left for the next slice, which starts at it.
const CUT_END = /\uFFFD+$/
const CUT_START = /^\uFFFD+/
const CUT_MAX_BYTES = 3
// How much of what was read is kept to know the file by: a transcript only grows, but a rewritten one must be seen.
const MARK_CHARS = 200

/** How many bytes `text` takes on disk (UTF-8). */
export function bytesOf(text: string): number {
  let bytes = text.length
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index)
    if (code < 0x80) continue
    // A surrogate pair is two units and four bytes: two for each half.
    bytes += code < 0x800 || (code >= 0xd800 && code <= 0xdfff) ? 1 : 2
  }

  return bytes
}

/** The end of `text`, never starting inside a character. */
export function markOf(text: string): string {
  const mark = text.slice(-MARK_CHARS)
  const first = mark.charCodeAt(0)

  return first >= 0xdc00 && first <= 0xdfff ? mark.slice(1) : mark
}

/** Hands on each run of whole lines from byte `offset` to the end; false from `onLines` stops it. Returns what follows
 * the last line break: a line still being written, or a last line that never got one. */
export async function readLines(io: Pick<ScanIo, 'read'>, path: string, offset: number, onLines: (text: string) => boolean): Promise<string> {
  let at = offset
  let rest = ''
  for (;;) {
    const raw = await io.read(path, { offset: at, length: SLICE_BYTES })
    const size = bytesOf(raw)
    // Less than asked for is the end; more is an engine that knows no ranges and gave the whole file.
    const isLast = size < SLICE_BYTES - CUT_MAX_BYTES || size > SLICE_BYTES + CUT_MAX_BYTES
    const text = isLast ? raw : raw.replace(CUT_END, '')
    at += bytesOf(text)
    rest += text
    const cut = rest.lastIndexOf('\n') + 1
    if (cut > 0) {
      if (!onLines(rest.slice(0, cut))) return ''
      rest = rest.slice(cut)
    }
    if (isLast || text === '') return rest
  }
}

/** The mark of a file read to byte `end` by something else (awk); '' when nothing whole stands before it. */
export async function markAt(io: Pick<ScanIo, 'read'>, path: string, end: number): Promise<string> {
  const length = Math.min(end, MARK_CHARS)
  if (length <= 0) return ''
  const text = (await io.read(path, { offset: end - length, length }).catch(() => '')).replace(CUT_START, '')

  return text.endsWith('\n') && bytesOf(text) <= length ? text : ''
}
