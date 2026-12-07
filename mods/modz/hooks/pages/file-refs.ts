// The file names on the pages the hub draws (Agents, Tests, Restore points): a press opens the file by the owner's
// rule and a hover shows its card (kit/file-glue.ts). The hub reads the cards itself, as the pages are its drawing,
// and keeps them in its own state so a page redraws when one is read. Each env read is spelled as a literal.
import type { EngineInterface } from 'claude-code'

import { fileGlue, type GlueIo } from '../kit/file-glue'
import { isPreviewOff, type Peek } from '../kit/file-peek'
import { pick } from '../kit/lang'
import { readSessionCwd } from '../kit/session-dirs'

const PEEKS = { plugin: 'modz', key: 'peeks' } as const
const glue = fileGlue()

export type PageFileRefs = { peeks: Record<string, Peek>; isCardless: boolean; now: number; cwd: string; editor?: string; open: (path: string) => void }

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
    words: {
      gone: path => pick({ en: `${path} is no longer there`, tr: `${path} artık yok` }),
      failed: path => pick({ en: `Could not open ${path}`, tr: `${path} açılamadı` }),
    },
  }
}

export type RefsRead = { peeks: Record<string, Peek>; isCardless: boolean; now: number; cwd: string }

/** What the cards need read, in one round a page puts beside its own reads (a busy worker waits per await). */
export async function readFileRefs($: EngineInterface): Promise<RefsRead> {
  const [saved, preview, now, cwd] = await Promise.all([$.state.get(PEEKS), $.env.get('MODZ_PREVIEW'), $.clock.now(), readSessionCwd($)])
  return { peeks: (saved.value ?? {}) as Record<string, Peek>, isCardless: isPreviewOff(preview), now, cwd }
}

/** The cards read so far for these files, and the press that opens one; the rest are read in the background. */
export function pageFileRefs($: EngineInterface, read: RefsRead, paths: readonly string[]): PageFileRefs {
  if (!read.isCardless) glue.want(ioOf($), paths, read.now)
  const editor = glue.editor()
  return { ...read, ...(editor ? { editor } : {}), open: path => void glue.open(ioOf($), path) }
}

/** A tree row's card the pointer rests on, read now and saved nowhere (filetree/hooks/desk-hover.ts answers it). */
export const pageHoverPeek = async ($: EngineInterface, path: string): Promise<Peek | undefined> => glue.peekOne(ioOf($), path, await $.clock.now())

/** The editor the rule picks for text, once learned: the cards' foot names it. */
export const pageEditor = (): string | undefined => glue.editor()
