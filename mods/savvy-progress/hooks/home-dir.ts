import type { EngineInterface } from 'claude-code'

import { homeFrom } from './kit/os-path'

// The two questions about the machine this mod's files share. Each name is spelled out: the engine admits an env read
// by a literal name only.

type Env = Pick<EngineInterface, 'env'>

/** The person's home folder, '' where the environment names none. */
export const homeOf = ($: Env): Promise<string> =>
  homeFrom(name => (name === 'HOME' ? $.env.get('HOME') : $.env.get('USERPROFILE')).catch(() => undefined))

/** Whether this is Windows, where `find`, `grep` and the like are missing or other programs of the same name. */
export const isWindows = async ($: Env): Promise<boolean> => (await $.env.get('OS').catch(() => undefined)) === 'Windows_NT'
