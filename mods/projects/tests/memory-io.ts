// A ledger io over a plain object of files, for tests; `wait` lets the other writers run.
export function memoryIo<E extends object>(files: Record<string, string>, extra: E = {} as E) {
  let clock = 1000
  const write = async (path: string, text: string) => void (files[path] = text)

  return {
    read: async (path: string) => files[path] ?? '',
    write,
    replace: write,
    exists: async (path: string) => files[path] !== undefined,
    now: async () => (clock += 1),
    wait: async () => {
      await Promise.resolve()
    },
    ...extra,
  }
}
