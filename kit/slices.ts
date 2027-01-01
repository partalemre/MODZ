// MODZ kit — a file read by ranges: from a byte on, a slice at a time, whole lines only. The engine hands over no more
// than 4 MiB at once, and a long chat's transcript is larger. Nothing but the engine's own read is needed, so it is the
// same on every system: a stock Windows has no awk, grep, tail or dd.

/** The engine's `$.fs.read` with a range. */
export type ReadRange = (path: string, range: { offset: number; length: number }) => Promise<string>

// Under the engine's 4 MiB, and small enough that a long file does not hold the hooks for long at a time.
export const SLICE_BYTES = 2 * 1024 * 1024
// The engine puts U+FFFD where a range cuts a character; the cut one is left for the next slice, which starts at it.
const CUT_END = /\uFFFD+$/
const CUT_MAX_BYTES = 3

// The engine walks a string slowly, and a transcript is nearly all one-byte characters: only the pieces that hold
// another kind are walked. Short enough that a Turkish sentence leaves the lines around it unwalked.
const PIECE = 256
const ONE_BYTE = /^[\0-\x7f]*$/

/** How many bytes `text` takes on disk (UTF-8). */
export function bytesOf(text: string): number {
  let bytes = text.length
  for (let from = 0; from < text.length; from += PIECE) {
    const piece = text.slice(from, from + PIECE)
    if (!ONE_BYTE.test(piece)) bytes += extraOf(piece)
  }

  return bytes
}

// What the characters past one byte add. A surrogate pair is two units and four bytes: one more for each half, even
// where a piece ends between them.
function extraOf(piece: string): number {
  let extra = 0
  for (let index = 0; index < piece.length; index += 1) {
    const code = piece.charCodeAt(index)
    if (code >= 0x80) extra += code < 0x800 || (code >= 0xd800 && code <= 0xdfff) ? 1 : 2
  }

  return extra
}

/** Hands on each run of whole lines from byte `offset` to the end; false from `onLines` stops it. Returns what follows
 * the last line break: a line still being written, or a last line that never got one. */
export async function readLines(read: ReadRange, path: string, offset: number, onLines: (text: string) => boolean): Promise<string> {
  let at = offset
  let rest = ''
  for (;;) {
    const raw = await read(path, { offset: at, length: SLICE_BYTES })
    const size = bytesOf(raw)
    // Less than asked for is the end; more is an engine that knows no ranges and gave the whole file.
    const isLast = size < SLICE_BYTES - CUT_MAX_BYTES || size > SLICE_BYTES + CUT_MAX_BYTES
    const text = isLast ? raw : raw.replace(CUT_END, '')
    at += text === raw ? size : bytesOf(text)
    rest += text
    const cut = rest.lastIndexOf('\n') + 1
    if (cut > 0) {
      if (!onLines(rest.slice(0, cut))) return ''
      rest = rest.slice(cut)
    }
    if (isLast || text === '') return rest
  }
}

/** The last `bytes` bytes of a file that was `size` long when it was listed, and whatever it has grown by since. */
export const readTail = (read: ReadRange, file: { path: string; size: number }, bytes: number): Promise<string> =>
  read(file.path, { offset: Math.max(0, file.size - bytes), length: bytes + SLICE_BYTES })
