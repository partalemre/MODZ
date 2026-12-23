// The replayed edit's file: its hover card on the Replay pane (kit/file-glue.ts). The engine calls the kit needs, each
// env read spelled as a literal; the cards kept in this mod's state so the pane redraws when one is read. The file
// opens by the owner's rule through `openStepFile`.
import type { EngineInterface } from 'claude-code'

import { fileGlue, type GlueIo } from './kit/file-glue'
import { isPreviewOff, type Peek } from './kit/file-peek'
import type { StepFiles } from './buttons'
import { pick } from './lang'
import { stepPath } from './pane-text'
import { readSessionCwd } from './kit/session-dirs'

const PEEKS = { plugin: 'replay-theater', key: 'peeks' } as const
const glue = fileGlue()

function ioOf($: EngineInterface): GlueIo {
  return {
    run: (argv, init) => $.process.run(argv, init),
    stat: path => $.fs.stat(path, { resolve: true }),
    read: path => $.fs.read(path),
    readBytes: async path => (await $.fs.read(path, { as: 'bytes' })).base64,
    env: { os: () => $.env.get('OS'), home: async () => (await $.env.get('HOME')) || $.env.get('USERPROFILE'), tmp: () => $.env.get('TMPDIR'), openWith: () => $.env.get('MODZ_OPEN_WITH') },
    after: (ms, fn) => void $.clock.after(ms, fn),
    save: peeks => $.state.set(PEEKS, peeks),
    say: text => $.ui.toast(text),
    words: { gone: path => pick({ en: `${path} is no longer there`, tr: `${path} artık yok` }), failed: path => pick({ en: `Could not open ${path}`, tr: `${path} açılamadı` }) },
  }
}

export type StepRead = { peeks: Record<string, Peek>; isCardless: boolean; cwd: string }

/** What the card needs read, in one round the pane puts beside its own reads (a busy worker waits per await). */
export async function readStepFiles($: EngineInterface): Promise<StepRead> {
  const [saved, preview, cwd] = await Promise.all([$.state.get(PEEKS), $.env.get('MODZ_PREVIEW'), readSessionCwd($)])
  return { peeks: saved.value ?? {}, isCardless: isPreviewOff(preview), cwd }
}

/** Opens the replayed edit's file by the owner's rule (never Xcode). */
export const openStepFile = ($: EngineInterface, path: string): Promise<void> => glue.open(ioOf($), path)

/** The replayed edit's file: its card as read so far (the rest in the background), and the press that opens it. */
export function stepFiles($: EngineInterface, read: StepRead, at: { file: string | undefined; now: number }): StepFiles {
  const path = at.file === undefined ? null : stepPath(at.file, read.cwd)
  if (path !== null && !read.isCardless) glue.want(ioOf($), [path], at.now)
  const editor = glue.editor()
  return { ...read, now: at.now, ...(editor ? { editor } : {}), open: file => void openStepFile($, file) }
}
