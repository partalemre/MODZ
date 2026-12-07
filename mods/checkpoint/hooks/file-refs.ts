// The undo's files' hover cards on the Restore points pane (kit/file-glue.ts): the engine calls the kit needs, each
// env read spelled as a literal, and the cards kept in this mod's state so the pane redraws when one is read. The files open
// by the owner's rule through `openUndoFile`.
import type { EngineInterface } from 'claude-code'

import { fileGlue, type GlueIo } from './kit/file-glue'
import { isPreviewOff, type Peek } from './kit/file-peek'
import { pick } from './lang'
import { readSessionCwd } from './kit/session-dirs'

const PEEKS = { plugin: 'checkpoint', key: 'peeks' } as const
const glue = fileGlue()

function ioOf($: EngineInterface): GlueIo {
  return {
    run: (argv, init) => $.process.run(argv, init),
    stat: path => $.fs.stat(path, { resolve: true }),
    read: path => $.fs.read(path),
    readBytes: async path => (await $.fs.read(path, { as: 'bytes' })).base64,
    env: { os: () => $.env.get('OS'), home: () => $.env.get('HOME'), tmp: () => $.env.get('TMPDIR'), openWith: () => $.env.get('MODZ_OPEN_WITH') },
    after: (ms, fn) => void $.clock.after(ms, fn),
    save: peeks => $.state.set(PEEKS, peeks),
    say: text => $.ui.toast(text),
    words: { gone: path => pick({ en: `${path} is no longer there`, tr: `${path} artık yok` }), failed: path => pick({ en: `Could not open ${path}`, tr: `${path} açılamadı` }) },
  }
}

// `cwd`: the session's folder, which decides who opens a name (kit/file-side.ts); `editor`: the card foot's app.
export type UndoCards = { peeks: Record<string, Peek>; isCardless: boolean; cwd: string; editor?: string }

/** The cards read so far for these files; the rest are read in the background. */
export async function undoCards($: EngineInterface, paths: readonly string[]): Promise<UndoCards> {
  const [saved, preview, now, cwd] = await Promise.all([$.state.get(PEEKS), $.env.get('MODZ_PREVIEW'), $.clock.now(), readSessionCwd($)])
  const isCardless = isPreviewOff(preview)
  if (!isCardless) glue.want(ioOf($), paths, now)
  const editor = glue.editor()
  return { peeks: saved.value ?? {}, isCardless, cwd, ...(editor ? { editor } : {}) }
}

/** Opens one of the undo's files by the owner's rule (never Xcode). */
export const openUndoFile = ($: EngineInterface, path: string): Promise<void> => glue.open(ioOf($), path)
