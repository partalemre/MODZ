// A ledger io over a plain object of files, for tests. `run` stands in for mkdir and rm over a set of folders: the
// first mkdir of a name wins, a second fails while it stands. `wait` lets the other writers run.
export function memoryIo<E extends object>(files: Record<string, string>, extra: E = {} as E, dirs = new Set<string>()) {
  let clock = 1000
  const write = async (path: string, text: string) => void (files[path] = text)
  const run = async (argv: readonly string[]) => {
    const dir = argv.at(-1) ?? ''
    if (argv[0] === 'mkdir') {
      if (dirs.has(dir)) return { exitCode: 1, stdout: '' }
      dirs.add(dir)
    } else {
      dirs.delete(dir)
      for (const path of Object.keys(files)) if (path.startsWith(`${dir}/`)) delete files[path]
    }

    return { exitCode: 0, stdout: '' }
  }

  return {
    read: async (path: string) => files[path] ?? '',
    write,
    replace: write,
    exists: async (path: string) => files[path] !== undefined,
    now: async () => (clock += 1),
    run,
    platform: 'darwin',
    wait: async () => {
      await Promise.resolve()
    },
    ...extra,
  }
}
