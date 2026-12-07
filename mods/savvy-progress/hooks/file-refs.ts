// The Agents page's touched files as names that open by the owner's rule and preview on hover (kit/file-glue.ts):
// the engine calls the kit needs, each env read spelled as a literal, and the cards kept in this mod's state so the
// pane redraws when one is read.
import type { EngineInterface } from 'claude-code'

import { fileGlue, type GlueIo } from './kit/file-glue'
import { isPreviewOff } from './kit/file-peek'
import type { FileRefs } from './rows'
import { t } from './i18n'
import { readSessionCwd } from './kit/session-dirs'

const PEEKS = { plugin: 'savvy-progress', key: 'peeks' } as const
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
    words: { gone: path => t().fileGone(path), failed: path => t().fileNotOpened(path) },
  }
}

/** The files' cards as read so far, and the press that opens one; asks for the rest in the background. */
export async function fileRefsOf($: EngineInterface, paths: readonly string[]): Promise<FileRefs> {
  const [saved, preview, now, cwd] = await Promise.all([$.state.get(PEEKS), $.env.get('MODZ_PREVIEW'), $.clock.now(), readSessionCwd($)])
  const isCardless = isPreviewOff(preview)
  if (!isCardless) glue.want(ioOf($), paths, now)
  const editor = glue.editor()
  return { peeks: saved.value ?? {}, isCardless, now, cwd, ...(editor ? { editor } : {}), open: path => void glue.open(ioOf($), path) }
}

/** Opens a file by the owner's rule, for a press that has only `$` at hand (a chat card's report link). */
export const openFileOf = ($: EngineInterface, path: string): Promise<void> => glue.open(ioOf($), path)
