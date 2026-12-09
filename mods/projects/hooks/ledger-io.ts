import type { Io } from './collect'
import { emptyLedger, parseLedger } from './ledger'
import { resolveRoots } from './roots'
import type { RootIo } from './roots'
import type { Ledger, Snapshot } from '../types'

// The ledger file. Two chats of one project (two processes), a press and a compile may change it close together, so
// every change takes the file's lock, reads it fresh, changes it and puts the new text in place in one step where the
// engine can (`replace`). A file that cannot be read is never written over, or its rows would be lost and their ids
// handed out again.

export class LedgerBroken extends Error {}

// `replace` puts a whole text in place in one step (a temporary file renamed over it), or writes it plainly where the
// engine has no rename; `wait` lets other writers run.
export type LedgerIo = Pick<Io, 'read' | 'write' | 'exists' | 'now'> & {
  replace: (path: string, text: string) => Promise<void>
  wait: (ms: number) => Promise<void>
}

// The lock holds for this long at most: a writer that died holding it cannot leave it stuck.
const LOCK_HOLD_MS = 5000
// Long enough for a rival's write to land before this writer reads its claim back.
const LOCK_SETTLE_MS = 30
const LOCK_WAIT_MS = 50
const LOCK_TRIES = 200
const TOKEN_BASE = 36
let claims = 0
const LOCK_LINE = /^\S+ (\d+)$/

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

// The lock file holds its holder's token and when its hold ends; empty when free. A writer writes its claim, lets a
// rival's land, reads it back, and goes on only when its own claim is the one there. Every engine can do this: no
// create-only write or remove is needed, and an expired hold is simply claimed over.
async function locked<T>(io: LedgerIo, path: string, work: () => Promise<T>): Promise<T> {
  const lock = `${path}.lock`
  claims += 1
  const token = `${claims.toString(TOKEN_BASE)}${Math.random().toString(TOKEN_BASE).slice(2)}`
  for (let tries = 0; tries < LOCK_TRIES; tries += 1) {
    // Anything but a live hold (empty, expired, or not a hold at all) is free.
    const hold = LOCK_LINE.exec((await io.read(lock).catch(() => '')).trim())
    if (hold === null || Number(hold[1]) < (await io.now())) {
      await io.write(lock, `${token} ${(await io.now()) + LOCK_HOLD_MS}`)
      await io.wait(LOCK_SETTLE_MS)
      if ((await io.read(lock).catch(() => '')).startsWith(`${token} `)) {
        try {
          return await work()
        } finally {
          await io.write(lock, '').catch(() => undefined)
        }
      }
    }
    await io.wait(LOCK_WAIT_MS)
  }
  throw new LedgerBroken(`the requests file ${path} stayed busy, so nothing was written`)
}

/** Reads the ledger fresh under its lock, applies `change`, puts the result in place; returns what was written. */
export async function changeLedger<T extends { ledger: Ledger }>(io: LedgerIo, spec: { path: string; project: string }, change: (ledger: Ledger) => T): Promise<T> {
  return locked(io, spec.path, async () => {
    const done = change(await freshLedger(io, spec.path, spec.project))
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
  const named = projects.find(project => project.root === resolved || (project.also ?? []).includes(resolved))
  if (named !== undefined) return named.root
  const inside = projects.filter(project => cwd.startsWith(`${project.root}/`)).sort((a, b) => b.root.length - a.root.length)

  return inside[0]?.root ?? resolved
}
