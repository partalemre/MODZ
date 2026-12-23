import { fromBash, isWindowsPath } from './kit/os-path'
import { placeOf } from './measure-plain'
import type { Look } from './measure-plain'
import type { Run } from './report'

const CD_TIMEOUT_MS = 5000
// Resolves a `cd` target to an absolute folder, or null if it doesn't exist.
// The target is passed as an argument, never as source.
const CD_SCRIPT = `unset CDPATH; d="$1"; case "$d" in "~") d="$HOME";; "~/"*) d="$HOME/\${d#\\~/}";; esac; cd -- "$d" 2>/dev/null && pwd -P`

// Git Bash names a drive its own way (`/c/proj`), which nothing outside it can be started in; `pwd -W` says `C:/proj`.
const WINDOWS_CD_SCRIPT = CD_SCRIPT.replace('pwd -P', '{ pwd -W 2>/dev/null || pwd -P; }')

// `cwd`: the session's folder.
export type Place = { run: Run; look: Look; cwd: string }

export async function resolveDir(place: Place, dir: string): Promise<string | null> {
  if (dir === '-') return null // `cd -` depends on the shell's history
  const isWindows = isWindowsPath(place.cwd)
  const ran = await place.run(['bash', '-c', isWindows ? WINDOWS_CD_SCRIPT : CD_SCRIPT, 'blast-radius', dir], { cwd: place.cwd, timeoutMs: CD_TIMEOUT_MS }).catch(async cause => {
    // No Git Bash to ask: the folder is looked for as it is named.
    const path = placeOf(dir, place.cwd)
    if (path === null) throw cause

    return { exitCode: (await place.look(path))?.kind === 'dir' ? 0 : 1, stdout: path, stderr: '' }
  })
  const out = fromBash(ran.stdout.trim(), place.cwd)

  return ran.exitCode === 0 && out !== '' ? out : null
}
