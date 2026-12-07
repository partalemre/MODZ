import type { EngineInterface } from 'claude-code'

import { openPath } from './kit/file-open'

/** Opens the finished video by the kit's rule (kit/file-open.ts): QuickTime Player, never Xcode; a failure is logged. */
export async function openVideo($: EngineInterface, path: string): Promise<void> {
  const io = { os: 'darwin' as const, run: (argv: string[], init: { timeoutMs: number }) => $.process.run(argv, init), stat: (p: string) => $.fs.stat(p) }
  if (!(await openPath(io, { target: path })).ok) $.ui.log('wrapped: the video did not open by itself', { to: 'debug' })
}
