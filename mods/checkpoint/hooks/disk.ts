import type { FsEntry, FsStat, ProcessRunResult } from 'claude-code'

import type { Run } from './git'

// The file work a restore point needs beside git. macOS and Linux do it with their own tools, which take many files in
// one process; Windows has none of them, so there it goes through the engine's file calls.

export type Disk = {
  /** Copies one file; false when there was none to copy. */
  copy: (from: string, to: string) => Promise<boolean>
  /** Takes away a file of this mod's own. */
  drop: (path: string) => Promise<void>
  /** Removes files of the person's, by their paths in the folder; one already gone is no failure. */
  removeFiles: (paths: string[]) => Promise<void>
  /** Which of these paths in the folder are files over `kb`. */
  larger: (paths: string[], kb: number) => Promise<string[]>
  write: (path: string, text: string) => Promise<void>
  /** Waits while git collects this store. */
  waitForGc: (gitDir: string) => Promise<void>
  /** Deletes the `*.git` folders in `dir` nothing was written in for `days`. */
  dropOld: (dir: string, days: number) => Promise<void>
}

// While git collects a store (`gc.pid` names the process, and it is a git still running) a snapshot there waits: a
// file the collection is about to drop could otherwise be named by the new point (retire.ts holds its side: no
// collection over a snapshot). Measured: 44 s for a 1.7 GB store; past three minutes the snapshot goes ahead.
// A `gc.pid` older than twelve hours was left by a collection that died (git's own rule for a stale one).
const WAIT_FOR_GC = `f="$1/gc.pid"; while [ -n "$(find "$f" -mmin -720 2>/dev/null)" ] && ps -p "$(cut -d' ' -f1 "$f")" -o comm= 2>/dev/null | grep -q git; do sleep 1; done`
const GC_WAIT_MS = 180_000
const GC_STALE_MS = 43_200_000
const GC_LOOK_MS = 1000
const DAY_MS = 86_400_000

export function unixDisk(run: Run, cwd: string): Disk {
  return {
    copy: async (from, to) => (await run(['cp', from, to], { cwd })).exitCode === 0,
    drop: async path => void (await run(['rm', '-f', path], { cwd })),
    removeFiles: async paths => void (await run(['rm', '-f', '--', ...paths.map(path => `${cwd}/${path}`)], { cwd })),
    larger: async (paths, kb) => {
      const out = await run(['find', ...paths.map(path => `./${path}`), '-maxdepth', '0', '-type', 'f', '-size', `+${kb}k`, '-print'], { cwd })

      return out.stdout.split('\n').filter(line => line !== '').map(line => line.replace(/^\.\//, ''))
    },
    write: async (path, text) => void (await run(['sh', '-c', 'mkdir -p "$(dirname "$1")" && cat > "$1"', 'sh', path], { cwd, stdin: text })),
    waitForGc: async gitDir => void (await run(['sh', '-c', WAIT_FOR_GC, 'sh', gitDir], { cwd, timeoutMs: GC_WAIT_MS }).catch(() => null)),
    dropOld: async (dir, days) => void (await run(['find', dir, '-mindepth', '1', '-maxdepth', '1', '-type', 'd', '-name', '*.git', '-mtime', `+${days}`, '-exec', 'rm', '-rf', '{}', '+'], { cwd })),
  }
}

/** The engine calls the Windows way is made of; the caller spells each `$` call. */
export type DiskIo = {
  copy: (from: string, to: string) => Promise<void>
  remove: (path: string) => Promise<void>
  write: (path: string, text: string) => Promise<void>
  read: (path: string) => Promise<string>
  stat: (path: string) => Promise<Pick<FsStat, 'kind' | 'size' | 'mtimeMs'>>
  list: (path: string) => Promise<Pick<FsEntry, 'name' | 'kind'>[]>
  run: (argv: readonly string[]) => Promise<Pick<ProcessRunResult, 'stdout'>>
  now: () => Promise<number>
  sleep: (ms: number) => Promise<void>
}

// Only what is surely not there reads as missing; a refusal is a failure to report.
function orMissing(cause: unknown): null {
  if (/ENOENT/.test(String(cause))) return null
  throw cause
}

async function isCollecting(io: DiskIo, gitDir: string): Promise<boolean> {
  const path = `${gitDir}/gc.pid`
  const found = await io.stat(path).catch(orMissing)
  if (found === null || (await io.now()) - found.mtimeMs > GC_STALE_MS) return false
  const pid = /^\d+/.exec(await io.read(path))?.[0]

  return pid !== undefined && /^git/im.test((await io.run(['tasklist', '/FI', `PID eq ${pid}`, '/NH'])).stdout)
}

async function waitForGc(io: DiskIo, gitDir: string): Promise<void> {
  const until = (await io.now()) + GC_WAIT_MS
  while ((await isCollecting(io, gitDir)) && (await io.now()) < until) await io.sleep(GC_LOOK_MS)
}

// `$.fs.remove` takes a folder only once it is empty.
async function removeTree(io: DiskIo, dir: string): Promise<void> {
  for (const entry of await io.list(dir)) {
    const path = `${dir}/${entry.name}`
    if (entry.kind === 'dir') await removeTree(io, path)
    else await io.remove(path)
  }
  await io.remove(dir)
}

export function plainDisk(io: DiskIo, root: string): Disk {
  const remove = async (path: string) => void (await io.remove(path).catch(orMissing))
  const at = (path: string) => `${root}/${path}`

  return {
    copy: async (from, to) => {
      if ((await io.stat(from).catch(orMissing)) === null) return false
      await io.copy(from, to)

      return true
    },
    drop: remove,
    removeFiles: async paths => {
      for (const path of paths) await remove(at(path))
    },
    larger: async (paths, kb) => {
      // One that cannot be looked at is left for git to say.
      const sizes = await Promise.all(paths.map(path => io.stat(at(path)).then(({ kind, size }) => (kind === 'file' ? size : 0), () => 0)))

      return paths.filter((_, i) => (sizes[i] ?? 0) > kb * 1024)
    },
    write: io.write,
    waitForGc: gitDir => waitForGc(io, gitDir).catch(() => undefined),
    dropOld: async (dir, days) => {
      const cut = (await io.now()) - days * DAY_MS
      for (const { name, kind } of (await io.list(dir).catch(orMissing)) ?? []) {
        const isOld = kind === 'dir' && name.endsWith('.git') && (await io.stat(`${dir}/${name}`)).mtimeMs < cut
        if (isOld) await removeTree(io, `${dir}/${name}`)
      }
    },
  }
}
