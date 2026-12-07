// MODZ kit — reads the hover cards' previews (file-peek.ts) for the files a page shows, cheaply enough to sit on the
// draw path. A page reads what is cached at once (cachedPeeks) and asks for the rest in the background (warmPeeks),
// drawing again when it says something new came in: a page never waits on a read. Each file costs one stat while
// its size and age stay the same; a changed file is read again. At most PEEK.headBytes of a file are read (a whole
// read only under PEEK.wholeMax), a secret-looking name is never read, a picture's thumbnail is made once by `sips`
// on macOS and kept in `thumbDir`. Pure: the caller hands in the engine's calls; the cache is the caller's object.
import { isImagePath, isKnownBinary, isSecretPath, looksBinary, looksSecret, firstLines, PEEK, type Peek } from './file-peek'

export type PeekIo = {
  os: 'linux' | 'darwin' | 'win32'
  stat: (path: string) => Promise<{ kind: string; size: number; mtimeMs: number; realPath?: string }>
  read: (path: string) => Promise<string>
  readBytes: (path: string) => Promise<string>
  run: (argv: string[]) => Promise<{ exitCode: number; stdout: string }>
  // Where thumbnails go (`$TMPDIR/modz-thumbs`); none, no thumbnails.
  thumbDir?: string
}

type Entry = { stamp: string; peek: Peek; checkedAt: number }
export type PeekCache = { entries: Map<string, Entry>; busy: Set<string> }

// A file checked this recently is not stat'ed again; a page redraws far more often than files change.
const FRESH_MS = 5_000
// A thumbnail's JPEG quality (0–100): a glance, kept small enough for a drawing.
const JPEG_QUALITY = 60
// How many files one page previews (its lists and the first 60 files of its tree: the desktop reads every card before
// it is hovered, as no hover reaches the mod), how many may carry a picture, and how many are read at once.
export const PEEK_LIMITS = { files: 120, thumbs: 6, parallel: 4 } as const
const CACHE_MAX = 400

export const peekCache = (): PeekCache => ({ entries: new Map(), busy: new Set() })

/** The previews already read for these paths: what a page draws now, without waiting. */
export function cachedPeeks(cache: PeekCache, paths: readonly string[]): Record<string, Peek> {
  const out: Record<string, Peek> = {}
  for (const path of paths.slice(0, PEEK_LIMITS.files)) {
    const hit = cache.entries.get(path)
    if (hit) out[path] = hit.peek
  }
  return out
}

async function headText(io: PeekIo, path: string, size: number): Promise<string | null> {
  if (size <= PEEK.wholeMax) return io.read(path)
  // Never a whole large file: the first bytes only, where a ranged read exists.
  if (io.os === 'win32') return null
  const out = await io.run(['head', '-c', String(PEEK.headBytes), '--', path])
  return out.exitCode === 0 ? out.stdout : null
}

async function textPeek(io: PeekIo, base: Peek): Promise<Peek> {
  const text = await headText(io, base.path, base.size ?? 0)
  if (text === null) return { ...base, state: 'other' }
  const head = text.slice(0, PEEK.headBytes)
  if (looksSecret(head)) return { ...base, state: 'secret' }
  if (looksBinary(head)) return { ...base, state: 'binary' }
  return { ...base, state: 'text', lines: firstLines(head) }
}

const PIXELS = /pixelWidth: (\d+)[\s\S]*pixelHeight: (\d+)/

// The thumbnail's name: the path and its stamp, so a changed picture gets a new one.
function thumbName(path: string, stamp: string): string {
  let hash = 0
  for (const ch of `${path}|${stamp}`) hash = (Math.imul(hash, 31) + ch.charCodeAt(0)) | 0
  return `${(hash >>> 0).toString(36)}.jpg`
}

async function imagePeek(io: PeekIo, base: Peek, opts: { stamp: string; isThumbed: boolean }): Promise<Peek> {
  // sips takes no `--` (it reads it as a function name, tried 2026-12-07): only an absolute path, which never starts
  // with a dash, reaches it.
  if (io.os !== 'darwin' || !base.path.startsWith('/')) return base
  const facts = await io.run(['sips', '-g', 'pixelWidth', '-g', 'pixelHeight', base.path])
  const px = PIXELS.exec(facts.stdout)
  const pixels = px ? { width: Number(px[1]), height: Number(px[2]) } : undefined
  const peek = { ...base, ...(pixels ? { pixels } : {}) }
  if (!opts.isThumbed || !io.thumbDir) return peek
  const out = `${io.thumbDir}/${thumbName(base.path, opts.stamp)}`
  const made = await io.run(['sips', '-Z', String(PEEK.thumbPx), '-s', 'format', 'jpeg', '-s', 'formatOptions', String(JPEG_QUALITY), base.path, '--out', out])
  if (made.exitCode !== 0) return peek
  const thumb = await io.readBytes(out)
  return thumb.length <= PEEK.thumbMax ? { ...peek, thumb } : peek
}

// What tells a file changed: its size and age, the same stamp warmPeeks compares against.
const stampOf = (stat: { size: number; mtimeMs: number } | null): string => (stat === null ? 'missing' : `${stat.size}:${stat.mtimeMs}`)

async function readPeek(io: PeekIo, path: string, opts: { isThumbed: boolean }): Promise<{ stamp: string; peek: Peek }> {
  const stat = await io.stat(path).catch(() => null)
  const stamp = stampOf(stat)
  if (stat === null) return { stamp, peek: { path, state: 'missing' } }
  // Where a link really leads: a name inside the project that points out of it is opened as outside (file-side.ts).
  const real = stat.realPath !== undefined && stat.realPath !== path ? { realPath: stat.realPath } : {}
  // Stat'ed, never read: its size and age are no secret, what it holds may be.
  if (isSecretPath(path)) return { stamp, peek: { path, state: 'secret', ...real } }
  const base: Peek = { path, state: 'other', size: stat.size, mtimeMs: stat.mtimeMs, ...real }
  // A link to a key file is a key file.
  if (stat.realPath !== undefined && isSecretPath(stat.realPath)) return { stamp, peek: { ...base, state: 'secret' } }
  if (stat.kind === 'dir') return { stamp, peek: { ...base, state: 'folder' } }
  if (stat.kind !== 'file' || isKnownBinary(path)) return { stamp, peek: { ...base, state: stat.kind === 'file' ? 'binary' : 'other' } }
  try {
    if (isImagePath(path)) return { stamp, peek: await imagePeek(io, { ...base, state: 'image' }, { stamp, isThumbed: opts.isThumbed }) }
    return { stamp, peek: await textPeek(io, base) }
  } catch {
    // Unreadable (permissions, a file gone between stat and read): the facts alone.
    return { stamp, peek: base }
  }
}

function keep(cache: PeekCache, path: string, entry: Entry): void {
  cache.entries.delete(path)
  cache.entries.set(path, entry)
  if (cache.entries.size > CACHE_MAX) cache.entries.delete(cache.entries.keys().next().value ?? '')
}

/** Reads what is missing or may have changed; true when a card has something new, so the page draws again. */
export async function warmPeeks(cache: PeekCache, io: PeekIo, req: { paths: readonly string[]; now: number }): Promise<boolean> {
  const wanted = [...new Set(req.paths)].slice(0, PEEK_LIMITS.files)
  const due = wanted.filter(path => !cache.busy.has(path) && req.now - (cache.entries.get(path)?.checkedAt ?? -Infinity) >= FRESH_MS)
  let thumbs = wanted.filter(path => cache.entries.get(path)?.peek.thumb !== undefined).length
  let isNew = false
  for (let at = 0; at < due.length; at += PEEK_LIMITS.parallel) {
    const batch = due.slice(at, at + PEEK_LIMITS.parallel)
    batch.forEach(path => cache.busy.add(path))
    const read = await Promise.all(batch.map(async path => {
      const prior = cache.entries.get(path)
      const stat = await io.stat(path).catch(() => null)
      const stamp = stampOf(stat)
      if (prior && prior.stamp === stamp) return { path, entry: { ...prior, checkedAt: req.now }, isChanged: false }
      const isThumbed = isImagePath(path) && thumbs++ < PEEK_LIMITS.thumbs
      const fresh = await readPeek(io, path, { isThumbed })
      return { path, entry: { ...fresh, checkedAt: req.now }, isChanged: true }
    }))
    for (const { path, entry, isChanged } of read) {
      cache.busy.delete(path)
      keep(cache, path, entry)
      isNew ||= isChanged
    }
  }
  return isNew
}
