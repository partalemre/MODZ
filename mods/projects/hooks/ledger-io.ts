import type { Io } from './collect'
import { emptyLedger, parseLedger } from './ledger'
import { locked } from './ledger-lock'
import type { LockIo } from './ledger-lock'
import { isInside, samePathKey } from './kit/os-path'
import { resolveRoots, rootName } from './roots'
import type { RootIo } from './roots'
import type { Ledger, Snapshot } from '../types'

// The ledger file. Two chats of one project (two processes), a press and a compile may change it close together, so
// every change takes the file's lock, reads it fresh, changes it and puts the new text in place in one step where the
// engine can (`replace`). A file that cannot be read is never written over, or its rows would be lost and their ids
// handed out again.

export class LedgerBroken extends Error {}

// `replace` puts a whole text in place in one step (a temporary file renamed over it), or writes it plainly where the
// engine has no rename; the lock's calls are in ledger-lock.ts.
export type LedgerIo = LockIo & Pick<Io, 'exists'> & { replace: (path: string, text: string) => Promise<void> }

/** The project's ledger; an empty one when the file is missing or cannot be read. */
export async function readLedger(io: Pick<Io, 'read'>, path: string, project: string): Promise<Ledger> {
  const raw = await io.read(path).catch(() => '')

  return parseLedger(raw, project) ?? emptyLedger(project)
}

const ledgerText = (ledger: Ledger): string => `${JSON.stringify(ledger, null, 1)}\n`

export async function writeLedger(io: Pick<Io, 'write'>, path: string, ledger: Ledger): Promise<void> {
  await io.write(path, ledgerText(ledger))
}

const READ_TRIES = 2

// Only a missing file is an empty ledger. One that is there but blank or unreadable may be another chat's write
// caught half way (or a failed read): read again, then refuse rather than write a fresh ledger over its rows.
export async function freshLedger(io: Pick<Io, 'read' | 'exists'>, path: string, project: string): Promise<Ledger> {
  if (!(await io.exists(path))) return emptyLedger(project)
  for (let tries = 0; tries < READ_TRIES; tries += 1) {
    const raw = await io.read(path).catch(() => '')
    const found = raw.trim() === '' ? null : parseLedger(raw, project)
    if (found !== null) return found
  }
  throw new LedgerBroken(`the requests file ${path} cannot be read, so it was not written over`)
}

/** Reads the ledger fresh under its lock, applies `change`, puts the result in place; returns what was written. */
export async function changeLedger<T extends { ledger: Ledger }>(io: LedgerIo, spec: { path: string; project: string }, change: (ledger: Ledger) => T | Promise<T>): Promise<T> {
  return locked(io, spec.path, async () => {
    const done = await change(await freshLedger(io, spec.path, spec.project))
    await io.replace(spec.path, ledgerText(done.ledger))

    return done
  })
}

// The project a working folder belongs to, as the board names it: the snapshot's project whose root, other copies or
// folders hold it, else the repository (worktrees cut) or the folder itself.
export async function projectRootOf(io: RootIo, spec: { cwd: string; home: string; snapshot: Snapshot | null }): Promise<string> {
  const { cwd, home, snapshot } = spec
  const resolved = (await resolveRoots([cwd], new Set([cwd]), { io, home })).get(cwd)?.root ?? cwd
  const projects = snapshot?.projects ?? []
  const key = samePathKey(resolved)
  const named = projects.find(project => [project.root, ...(project.also ?? [])].some(root => samePathKey(root) === key))
  if (named !== undefined) return rootName(named.root)
  const inside = projects.filter(project => isInside(cwd, project.root) && samePathKey(cwd) !== samePathKey(project.root)).sort((a, b) => b.root.length - a.root.length)

  return rootName(inside[0]?.root ?? resolved)
}
