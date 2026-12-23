// A press on a file link in a chat row: opened by the owner's rule (kit/file-open.ts, never Xcode), not by the app's
// own link handler, which hands it to the system default. No hover card in a chat row: there a floating one is
// clipped to the row and one in the flow makes the chat jump.
import type { EngineInterface } from 'claude-code'

import { openPath } from './kit/file-open'
import { say } from './words'

const RUN_MS = 5_000

async function osOf($: EngineInterface): Promise<'linux' | 'darwin' | 'win32'> {
  if ((await $.env.get('OS')) === 'Windows_NT') return 'win32'
  const out = await $.process.run(['uname', '-s'], { timeoutMs: RUN_MS }).catch(() => null)
  return out?.stdout.trim() === 'Darwin' ? 'darwin' : 'linux'
}

export async function openFileOf($: EngineInterface, path: string): Promise<void> {
  // Windows seldom sets HOME.
  const home = (await $.env.get('HOME')) || (await $.env.get('USERPROFILE'))
  const io = { os: await osOf($), run: (argv: string[], init: { timeoutMs: number }) => $.process.run(argv, init), stat: (p: string) => $.fs.stat(p), ...(home ? { home } : {}) }
  const done = await openPath(io, { target: path, setting: await $.env.get('MODZ_OPEN_WITH') })
  if (!done.ok) $.ui.toast(done.why === 'missing' ? say().fileGone(path) : (done.note ?? say().fileNotOpened(path)))
}
