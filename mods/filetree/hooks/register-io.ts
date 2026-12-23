import type { EngineInterface } from 'claude-code'

import type { IoHost } from './host'
import { readSessionCwd } from './kit/session-dirs'

// Files, commands, the clock and the session's environment, as the mod's host reaches them (register.tsx). Each env
// read names its variable as a literal: the engine admits no other.
export function ioOf($: EngineInterface): IoHost {
  return {
    list: path => $.fs.list(path),
    stat: (path, options) => $.fs.stat(path, options),
    read: path => $.fs.read(path),
    readBytes: async path => (await $.fs.read(path, { as: 'bytes' })).base64,
    run: (argv, init) => $.process.run(argv, init),
    now: () => $.clock.now(),
    after: (ms, fn) => $.clock.after(ms, fn),
    every: (ms, fn) => $.clock.every(ms, fn),
    cwd: () => readSessionCwd($),
    sessionId: () => $.session.id(),
    messages: async (agentId, last) => {
      const found = await $.session.messages({ ...(agentId ? { agentId } : {}), as: 'api', ...(last === undefined ? {} : { last }) }).catch(() => [])
      return Array.isArray(found) ? found : []
    },
    tmpdir: () => $.env.get('TMPDIR'),
    osEnv: () => $.env.get('OS'),
    // Windows seldom sets HOME.
    homeEnv: async () => (await $.env.get('HOME')) || (await $.env.get('USERPROFILE')),
    openWithEnv: () => $.env.get('MODZ_OPEN_WITH'),
    previewEnv: () => $.env.get('MODZ_PREVIEW'),
    herdrEnv: () => $.env.get('HERDR_ENV'),
    herdrBin: () => $.env.get('HERDR_BIN_PATH'),
  }
}
