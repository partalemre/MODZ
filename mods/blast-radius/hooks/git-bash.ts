// Where the measuring scripts run on Windows. `bash` on its PATH is often missing, or is WSL's, which sees none of
// the drives by name and would find every folder empty: Git's own bash is looked for next to git instead. On macOS
// and Linux every run goes through as it is.

import { isWindowsPath, slashed } from './kit/os-path'
import type { Run } from './report'

const PROBE_TIMEOUT_MS = 5000
// `C:/Program Files/Git/mingw64/libexec/git-core`: Git's folder, then where git keeps its parts.
const EXEC_PATH = /(?:\/(?:mingw32|mingw64|ucrt64|clang64|clangarm64|usr))?\/libexec\/git-core\/?$/
const PLACES = ['bin/bash.exe', 'usr/bin/bash.exe']
// What `uname` calls the bash Git brings.
const IS_GIT_BASH = /^(?:MINGW|MSYS|CYGWIN)/
// Windows has a `find` and a `sort` of its own, which do something else.
const OWN_TOOLS_FIRST = 'PATH=/usr/bin:/mingw64/bin:$PATH\n'
export const NO_BASH = 'Git Bash was not found'

// undefined: not looked for yet; null: there is none.
let found: string | null | undefined

/** A new session looks again (register.tsx's session.start). */
export const forgetBash = (): void => {
  found = undefined
}

/** Where Git's bash may be, from what `git --exec-path` prints; then whatever PATH has. */
export function bashPlaces(execPath: string): string[] {
  const path = slashed(execPath.trim())
  const root = path.replace(EXEC_PATH, '')

  return [...(isWindowsPath(path) && root !== path ? PLACES.map(place => `${root}/${place}`) : []), 'bash']
}

async function lookForBash(run: Run): Promise<string | null> {
  const git = await run(['git', '--exec-path'], { timeoutMs: PROBE_TIMEOUT_MS }).catch(() => null)
  for (const place of bashPlaces(git?.exitCode === 0 ? git.stdout : '')) {
    const said = await run([place, '-c', 'uname -s'], { timeoutMs: PROBE_TIMEOUT_MS }).catch(() => null)
    if (said?.exitCode === 0 && IS_GIT_BASH.test(said.stdout)) return place
  }

  return null
}

/** `run` for a session in `cwd`: on Windows a script goes to Git's bash, and so does `find`. */
export function shellRun(run: Run, cwd: string): Run {
  if (!isWindowsPath(cwd)) return run

  return async (argv, options) => {
    const isFind = argv[0] === 'find'
    if (argv[0] !== 'bash' && !isFind) return run(argv, options)
    if (found === undefined) found = await lookForBash(run)
    if (found === null) throw new Error(NO_BASH)
    const [script = '', ...args] = isFind ? ['find "$@"', 'blast-radius', ...argv.slice(1)] : argv.slice(2)

    return run([found, '-c', `${OWN_TOOLS_FIRST}${script}`, ...args], options)
  }
}
