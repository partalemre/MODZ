// MODZ kit — a mod's whole file-name plumbing in one place: open a file by the rule (file-open.ts), and keep the
// hover cards of the files a page shows read (file-peek-read.ts) and saved where its drawing reads them, so the page
// redraws when one comes in. The mod hands in its engine calls as plain functions (`$` stays in the mod, each env
// read spelled as a literal there):
//
//   const files = fileGlue()                                     // once, at module level
//   const io = (): GlueIo => ({ run: (argv, init) => $.process.run(argv, init), ..., save: peeks => $.state.set(PEEKS, peeks) })
//   files.want(io(), paths, now)      // in the drawing: reads in the background, saves when new, never waits
//   files.open(io(), path)            // in a press
import { chosenEditor, openPath, type OpenOs } from './file-open'
import { editorFor, editorOrder } from './file-open-mac'
import { cachedPeeks, type PeekCache, peekCache, type PeekIo, warmPeeks } from './file-peek-read'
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

// The page's latest files, and what was last saved for them: a page that shows other files again (another agent
// opened, a folder folded) saves their cards even when none of them changed on disk.
type Queue = { isQueued: boolean; paths: readonly string[]; now: number; saved: string }

async function warmAndSave(state: { cache: PeekCache; queue: Queue }, at: { io: GlueIo; peek: PeekIo }): Promise<void> {
  const { cache, queue } = state
  await warmPeeks(cache, at.peek, { paths: queue.paths, now: queue.now })
  const cards = cachedPeeks(cache, queue.paths)
  const said = JSON.stringify(cards)
  if (said === queue.saved) return
  queue.saved = said
  await at.io.save(cards)
}

export function fileGlue() {
  const cache = peekCache()
  const queue: Queue = { isQueued: false, paths: [], now: 0, saved: '' }
  const once = { os: null as Promise<OpenOs> | null, thumbDir: null as Promise<string | undefined> | null }
  const os = (io: GlueIo) => (once.os ??= osOf(io))
  // The editor the rule picks for text, learned once in the background: the cards' foot names it (file-ref.tsx).
  const learned = { editor: undefined as string | undefined, isAsked: false }
  async function learnEditor(io: GlueIo): Promise<void> {
    if ((await os(io)) !== 'darwin') return
    const mac = { run: (argv: string[], init: { timeoutMs: number }) => io.run(argv, init), stat: io.stat, home: str(await io.env.home()) || undefined }
    learned.editor = (await editorFor(mac, editorOrder(chosenEditor(await io.env.openWith()), false))) ?? undefined
  }
  // `$TMPDIR/modz-thumbs`, made once; none where it cannot be made, and no thumbnails then.
  const thumbDir = (io: GlueIo) => (once.thumbDir ??= makeThumbDir(io))
  const peekIo = async (io: GlueIo): Promise<PeekIo> => {
    const dir = await thumbDir(io)
    return { os: await os(io), stat: io.stat, read: io.read, readBytes: io.readBytes, run: argv => io.run(argv, { timeoutMs: RUN_MS }), ...(dir ? { thumbDir: dir } : {}) }
  }
  return {
    /** Reads these files' cards soon, in the background; saves them once what the page would show changed. */
    want(io: GlueIo, paths: readonly string[], now: number): void {
      if (!learned.isAsked) {
        learned.isAsked = true
        void learnEditor(io).catch(() => undefined)
      }
      Object.assign(queue, { paths, now })
      if (queue.isQueued) return
      queue.isQueued = true
      io.after(SETTLE_MS, () => {
        queue.isQueued = false
        // A failed read leaves the cards as they were; the page's next draw asks again.
        void peekIo(io).then(peek => warmAndSave({ cache, queue }, { io, peek })).catch(() => (queue.saved = ''))
      })
    },
    /** The editor the rule picks for text, once learned (after the first `want`). */
    editor: (): string | undefined => learned.editor,
    /** One file's card now, read through the cache and saved nowhere: a hover's answer, which redraws no page. */
    async peekOne(io: GlueIo, path: string, now: number): Promise<Peek | undefined> {
      await warmPeeks(cache, await peekIo(io), { paths: [path], now })
      return cachedPeeks(cache, [path])[path]
    },
    /** Opens a file by the owner's rule; says so when it is gone or would not open. */
    async open(io: GlueIo, path: string): Promise<void> {
      const target = { os: await os(io), run: io.run, stat: io.stat, home: str(await io.env.home()) || undefined }
      const done = await openPath(target, { target: path, setting: await io.env.openWith() })
      if (!done.ok) io.say(done.why === 'missing' ? io.words.gone(path) : (done.note ?? io.words.failed(path)))
    },
  }
}

async function makeThumbDir(io: GlueIo): Promise<string | undefined> {
  const tmp = str(await io.env.tmp()).replace(/\/+$/, '')
  if (tmp === '') return undefined
  const made = await io.run(['mkdir', '-p', '--', `${tmp}/modz-thumbs`], { timeoutMs: RUN_MS }).catch(() => null)
  return made?.exitCode === 0 ? `${tmp}/modz-thumbs` : undefined
}

export type FileGlue = ReturnType<typeof fileGlue>
