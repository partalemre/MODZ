import type { Io } from './collect'

// One writer at a time on a ledger file, across chats (processes) and within one. The lock is a folder: making one is
// a single step the system does for one caller only, so whoever's `mkdir` succeeds holds it. A token file inside
// names the holder and when its hold ends; only the holder removes the folder, and a hold past its end may be taken
// over by removing and making it again (the token is read back after, so two takers cannot both win).

export class LedgerBusy extends Error {}

export type LockIo = Pick<Io, 'read' | 'write' | 'now' | 'run'> & { wait: (ms: number) => Promise<void>; platform: string }
type Lock = { take: () => Promise<boolean>; release: () => Promise<void> }

// A writer that died holding the lock cannot leave it stuck past this.
const HOLD_MS = 5000
const WAIT_MS = 50
const TRIES = 100
const RUN_MS = 5000
// The fallback's pause for a rival's claim to land before this writer reads its own back.
const SETTLE_MS = 30
const TOKEN_BASE = 36
const HOLD_LINE = /^(\S+) (\d+)$/
let taken = 0

const makeArgv = (platform: string, dir: string): string[] => (platform === 'win32' ? ['cmd', '/c', 'mkdir', dir] : ['mkdir', dir])
const removeArgv = (platform: string, dir: string): string[] => (platform === 'win32' ? ['cmd', '/c', 'rmdir', '/s', '/q', dir] : ['rm', '-rf', dir])

type Hold = { token: string; until: number }

async function holdOf(io: LockIo, file: string): Promise<Hold | null> {
  const found = HOLD_LINE.exec((await io.read(file).catch(() => '')).trim())

  return found === null ? null : { token: found[1] as string, until: Number(found[2]) }
}

// A hold that names no end yet (a rival between its mkdir and its token) ages from when this writer first saw it.
const isStale = async (io: LockIo, hold: Hold | null, spec: { firstSeen: number; holdMs: number }): Promise<boolean> => (await io.now()) > (hold?.until ?? spec.firstSeen + spec.holdMs)

type LockSpec = { token: string; firstSeen: number; holdMs: number }

function folderLock(io: LockIo, spec: LockSpec & { dir: string }): Lock {
  const owner = `${spec.dir}/owner`
  const remove = () => io.run(removeArgv(io.platform, spec.dir), RUN_MS)

  return {
    take: async () => {
      if ((await io.run(makeArgv(io.platform, spec.dir), RUN_MS)).exitCode === 0) {
        await io.write(owner, `${spec.token} ${(await io.now()) + spec.holdMs}`)

        return (await holdOf(io, owner))?.token === spec.token
      }
      if (await isStale(io, await holdOf(io, owner), spec)) await remove()

      return false
    },
    release: async () => {
      if ((await holdOf(io, owner))?.token === spec.token) await remove()
    },
  }
}

// Fallback where no process can be started (the mod's test environment): a claim written, let settle, and read back.
// Weaker: a rival slower than SETTLE_MS between its read and its write can also win.
function fileLock(io: LockIo, spec: LockSpec & { file: string }): Lock {
  return {
    take: async () => {
      const hold = await holdOf(io, spec.file)
      if (hold !== null && !(await isStale(io, hold, spec))) return false
      await io.write(spec.file, `${spec.token} ${(await io.now()) + spec.holdMs}`)
      await io.wait(SETTLE_MS)

      return (await holdOf(io, spec.file))?.token === spec.token
    },
    release: async () => {
      if ((await holdOf(io, spec.file))?.token === spec.token) await io.write(spec.file, '')
    },
  }
}

async function specOf(io: LockIo, path: string, holdMs: number): Promise<LockSpec> {
  taken += 1
  const spec = { token: `${taken.toString(TOKEN_BASE)}${Math.random().toString(TOKEN_BASE).slice(2)}`, firstSeen: await io.now(), holdMs }
  // `$.fs.write` makes the folders a path needs; mkdir does not, so the lock's folder is made first.
  await io.write(`${path.replace(/[\\/][^\\/]*$/, '')}/.keep`, '')

  return spec
}

/** Runs `work` while this writer alone holds the lock of `path`; a lock that stays busy throws LedgerBusy. */
export async function locked<T>(io: LockIo, path: string, work: () => Promise<T>): Promise<T> {
  const spec = await specOf(io, path, HOLD_MS)
  let lock = folderLock(io, { ...spec, dir: `${path}.lock` })
  let isFolder = true
  for (let tries = 0; tries < TRIES; tries += 1) {
    let isMine: boolean
    try {
      isMine = await lock.take()
    } catch (error) {
      if (!isFolder) throw error
      lock = fileLock(io, { ...spec, file: `${path}.lockfile` })
      isFolder = false
      continue
    }
    if (isMine) {
      try {
        return await work()
      } finally {
        await lock.release().catch(() => undefined)
      }
    }
    await io.wait(WAIT_MS)
  }
  throw new LedgerBusy(`the request list ${path} is busy`)
}

// A take that found a stale hold removes it and fails; one more try then takes the lock.
const CLAIM_TRIES = 2

/** Runs `work` only if this writer gets the lock of `path` now, without waiting: null when another holds it. For long
 * work (a full read of the board, a compile): a hold older than `holdMs` counts as left by a writer that died. */
export async function claimed<T>(io: LockIo, path: string, holdMs: number, work: () => Promise<T>): Promise<T | null> {
  const spec = await specOf(io, path, holdMs)
  let lock = folderLock(io, { ...spec, dir: `${path}.lock` })
  let isFolder = true
  for (let tries = 0; tries < CLAIM_TRIES + 1; tries += 1) {
    let isMine: boolean
    try {
      isMine = await lock.take()
    } catch (error) {
      if (!isFolder) throw error
      lock = fileLock(io, { ...spec, file: `${path}.lockfile` })
      isFolder = false
      continue
    }
    if (!isMine) continue
    try {
      return await work()
    } finally {
      await lock.release().catch(() => undefined)
    }
  }

  return null
}
