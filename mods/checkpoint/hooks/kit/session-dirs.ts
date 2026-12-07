// MODZ kit — what the session counts as its own, learned for file-side.ts: the session folder's real path (one
// resolving stat per folder, the first time a mod reads it) and each folder added to the session (the
// DirectoryAdded event; the engine tells none of them at the start). A mod that draws file names reads the session
// folder through `readSessionCwd($)` and, once in register(), calls `learnAddedFolders(on)`. The folders the session
// already had when the mod loaded come from the engine's own `rules` value, read with the session folder.
import type { EngineInterface, Register } from 'claude-code'

import { learnAddedFolder, learnRealFolder } from './file-side'

type On = Parameters<Register>[0]

// The folders already resolved, so each costs one stat.
const resolved = new Set<string>()

async function learnReal($: EngineInterface, cwd: string): Promise<void> {
  const real = (await $.fs.stat(cwd, { resolve: true }).catch(() => null))?.realPath
  if (real !== undefined) learnRealFolder(cwd, real)
}

const ENGINE_RULES = { plugin: 'engine', key: 'rules' } as const
// The added folders already learned from the engine's list, so each costs one stat.
const known = new Set<string>()

// The folders added before this mod loaded (or before a reload emptied what it had learned).
async function learnKnown($: EngineInterface): Promise<void> {
  const rules: any = (await ($.state as any).get(ENGINE_RULES).catch(() => null))?.value
  const dirs: { path: string }[] = Array.isArray(rules?.directories) ? rules.directories : []
  for (const { path } of dirs) {
    if (typeof path !== 'string' || known.has(path)) continue
    known.add(path)
    await learnAdded($, path)
  }
}

/** The session's folder ('' where the engine does not say), its real place learned in the background once. */
export async function readSessionCwd($: EngineInterface): Promise<string> {
  const cwd = await $.session.cwd().catch(() => '')
  await learnKnown($)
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
