import type { EngineInterface } from 'claude-code'

import { openPath } from './kit/file-open'
import { pick } from './kit/lang'

const NOT_OPENED = {
  en: (path: string) => `The video is ready but did not open by itself: ${path}`,
  tr: (path: string) => `Video hazır ama kendiliğinden açılmadı: ${path}`,
}

/** Opens the finished video by the kit's rule (kit/file-open.ts): QuickTime Player, never Xcode; says so when it did not. */
export async function openVideo($: EngineInterface, path: string): Promise<void> {
  const io = { os: 'darwin' as const, run: (argv: string[], init: { timeoutMs: number }) => $.process.run(argv, init), stat: (p: string) => $.fs.stat(p) }
  const done = await openPath(io, { target: path })
  if (!done.ok) $.ui.toast(done.note ?? pick(NOT_OPENED)(path))
}
