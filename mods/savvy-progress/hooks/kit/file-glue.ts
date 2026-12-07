// MODZ kit — a mod's whole file-name plumbing in one place: open a file by the rule (file-open.ts), and keep the
// hover cards of the files a page shows read (file-peek-read.ts) and saved where its drawing reads them, so the page
// redraws when one comes in. The mod hands in its engine calls as plain functions (`$` stays in the mod, each env
// read spelled as a literal there):
//
//   const files = fileGlue()                                     // once, at module level
//   const io = (): GlueIo => ({ run: (argv, init) => $.process.run(argv, init), ..., save: peeks => $.state.set(PEEKS, peeks) })
//   files.want(io(), paths, now)      // in the drawing: reads in the background, saves when new, never waits
//   files.open(io(), path)            // in a press
import { openPath, type OpenOs } from './file-open'
import { cachedPeeks, peekCache, type PeekIo, warmPeeks } from './file-peek-read'
import type { Peek } from './file-peek'

export type GlueIo = {
  run: (argv: string[], init: { timeoutMs: number; env?: Record<string, string> }) => Promise<{ exitCode: number; stdout: string; stderr: string }>
  stat: (path: string) => Promise<{ kind: string; size: number; mtimeMs: number; realPath?: string }>
  read: (path: string) => Promise<string>
  readBytes: (path: string) => Promise<string>
  env: { os: () => Promise<unknown>; home: () => Promise<unknown>; tmp: () => Promise<unknown>; openWith: () => Promise<unknown> }
  after: (ms: number, fn: () => void) => void
  save: (peeks: Record<string, Peek>) => Promise<unknown>
  // Where a refusal is said (a toast): a missing file, an opener that failed.
  say: (text: string) => void
  words: { gone: (path: string) => string; failed: (path: string) => string }
}

const RUN_MS = 5_000
const SETTLE_MS = 200

const str = (value: unknown): string => (typeof value === 'string' ? value : '')

async function osOf(io: GlueIo): Promise<OpenOs> {
  if (str(await io.env.os()) === 'Windows_NT') return 'win32'
  const out = await io.run(['uname', '-s'], { timeoutMs: RUN_MS }).catch(() => null)
  return out?.stdout.trim() === 'Darwin' ? 'darwin' : 'linux'
}

export function fileGlue() {
  const cache = peekCache()
  const pending = { isQueued: false, os: null as Promise<OpenOs> | null, thumbDir: null as Promise<string | undefined> | null }
  const os = (io: GlueIo) => (pending.os ??= osOf(io))
  // `$TMPDIR/modz-thumbs`, made once; none where it cannot be made, and no thumbnails then.
  const thumbDir = (io: GlueIo) =>
    (pending.thumbDir ??= (async () => {
      const tmp = str(await io.env.tmp()).replace(/\/+$/, '')
      if (tmp === '') return undefined
      const made = await io.run(['mkdir', '-p', '--', `${tmp}/modz-thumbs`], { timeoutMs: RUN_MS }).catch(() => null)
      return made?.exitCode === 0 ? `${tmp}/modz-thumbs` : undefined
    })())

  async function peekIo(io: GlueIo): Promise<PeekIo> {
    const dir = await thumbDir(io)
    return { os: await os(io), stat: io.stat, read: io.read, readBytes: io.readBytes, run: argv => io.run(argv, { timeoutMs: RUN_MS }), ...(dir ? { thumbDir: dir } : {}) }
  }

  return {
    /** The cards already read: what a drawing shows now. */
    cached: (paths: readonly string[]): Record<string, Peek> => cachedPeeks(cache, paths),
    /** Reads these files' cards soon, in the background; saves them once one is new, which redraws the page. */
    want(io: GlueIo, paths: readonly string[], now: number): void {
      if (pending.isQueued || paths.length === 0) return
      pending.isQueued = true
      io.after(SETTLE_MS, () => {
        pending.isQueued = false
        void (async () => {
          if (await warmPeeks(cache, await peekIo(io), { paths, now })) await io.save(cachedPeeks(cache, paths))
        })().catch(() => pending.isQueued)
      })
    },
    /** Opens a file by the owner's rule; says so when it is gone or would not open. */
    async open(io: GlueIo, path: string): Promise<void> {
      const target = { os: await os(io), run: io.run, stat: io.stat, home: str(await io.env.home()) || undefined }
      const done = await openPath(target, { target: path, setting: await io.env.openWith() })
      if (!done.ok) io.say(done.why === 'missing' ? io.words.gone(path) : io.words.failed(path))
    },
  }
}

export type FileGlue = ReturnType<typeof fileGlue>
