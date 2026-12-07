// MODZ kit — what the session counts as its own, learned for file-side.ts: the session folder's real path (one
// resolving stat per folder, the first time a mod reads it) and each folder added to the session (the
// DirectoryAdded event; the engine tells none of them at the start). A mod that draws file names reads the session
// folder through `readSessionCwd($)` and, once in register(), calls `learnAddedFolders(on)`.
import type { EngineInterface, Register } from 'claude-code'

import { learnAddedFolder, learnRealFolder } from './file-side'

type On = Parameters<Register>[0]

// The folders already resolved, so each costs one stat.
const resolved = new Set<string>()

async function learnReal($: EngineInterface, cwd: string): Promise<void> {
  const real = (await $.fs.stat(cwd, { resolve: true }).catch(() => null))?.realPath
  if (real !== undefined) learnRealFolder(cwd, real)
}

/** The session's folder ('' where the engine does not say), its real place learned in the background once. */
export async function readSessionCwd($: EngineInterface): Promise<string> {
  const cwd = await $.session.cwd().catch(() => '')
  if (cwd !== '' && !resolved.has(cwd)) {
    resolved.add(cwd)
    void learnReal($, cwd)
  }
  return cwd
}

async function learnAdded($: EngineInterface, dir: string): Promise<void> {
  learnAddedFolder(dir)
  const real = (await $.fs.stat(dir, { resolve: true }).catch(() => null))?.realPath
  if (real !== undefined && real !== dir) learnAddedFolder(real)
}

/** Listens for folders added to the session (/add-dir): files under them count as inside. */
export function learnAddedFolders(on: On): void {
  on('classic.DirectoryAdded', async ($, e, next) => {
    const done = await next(e)
    await learnAdded($, e.directory)
    return done
  })
}
