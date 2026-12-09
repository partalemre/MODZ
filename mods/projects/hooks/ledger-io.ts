import type { Io } from './collect'
import { emptyLedger, parseLedger } from './ledger'
import { resolveRoots } from './roots'
import type { RootIo } from './roots'
import type { Ledger, Snapshot } from '../types'

// The ledger file. Two chats of one project may write close together, and `fs.write` is not one step (a reader can
// find the file empty or half written), so every change reads the file fresh, changes it and writes it with nothing in
// between; a file that cannot be read is never written over, or its rows would be lost and their ids handed out again.

export class LedgerBroken extends Error {}

/** The project's ledger; an empty one when the file is missing or cannot be read. */
export async function readLedger(io: Pick<Io, 'read'>, path: string, project: string): Promise<Ledger> {
  const raw = await io.read(path).catch(() => '')

  return parseLedger(raw, project) ?? emptyLedger(project)
}

export async function writeLedger(io: Pick<Io, 'write'>, path: string, ledger: Ledger): Promise<void> {
  await io.write(path, `${JSON.stringify(ledger, null, 1)}\n`)
}

const READ_TRIES = 2

// Only a missing file is an empty ledger. One that is there but blank or unreadable may be another chat's write
// caught half way (or a failed read): read again, then refuse rather than write a fresh ledger over its rows.
async function freshLedger(io: Pick<Io, 'read' | 'exists'>, path: string, project: string): Promise<Ledger> {
  if (!(await io.exists(path))) return emptyLedger(project)
  for (let tries = 0; tries < READ_TRIES; tries += 1) {
    const raw = await io.read(path).catch(() => '')
    const found = raw.trim() === '' ? null : parseLedger(raw, project)
    if (found !== null) return found
  }
  throw new LedgerBroken(`the requests file ${path} cannot be read, so it was not written over`)
}

/** Reads the ledger fresh, applies `change`, writes the result back; returns what was written. */
export async function changeLedger<T extends { ledger: Ledger }>(io: Pick<Io, 'read' | 'write' | 'exists'>, spec: { path: string; project: string }, change: (ledger: Ledger) => T): Promise<T> {
  const done = change(await freshLedger(io, spec.path, spec.project))
  await writeLedger(io, spec.path, done.ledger)

  return done
}

// The project a working folder belongs to, as the board names it: the snapshot's project whose root, other copies or
// folders hold it, else the repository (worktrees cut) or the folder itself.
export async function projectRootOf(io: RootIo, spec: { cwd: string; home: string; snapshot: Snapshot | null }): Promise<string> {
  const { cwd, home, snapshot } = spec
  const resolved = (await resolveRoots([cwd], new Set([cwd]), { io, home })).get(cwd)?.root ?? cwd
  const projects = snapshot?.projects ?? []
  const named = projects.find(project => project.root === resolved || (project.also ?? []).includes(resolved))
  if (named !== undefined) return named.root
  const inside = projects.filter(project => cwd.startsWith(`${project.root}/`)).sort((a, b) => b.root.length - a.root.length)

  return inside[0]?.root ?? resolved
}
