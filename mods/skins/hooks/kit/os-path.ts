// MODZ kit — paths as each system writes them. Windows names a file `C:\proj\a.ts`, Git Bash names the same file
// `/c/proj/a.ts`, and most tools take `C:/proj/a.ts` too: a check that knows only `/` misses the first. Every helper
// here is pure text (no disk), and leaves a macOS or Linux path as it is.

const DRIVE = /^[A-Za-z]:(?=[\\/]|$)/
const UNC = /^\\\\[^\\/]+[\\/]/
// Git Bash's name for a drive. A folder called `/c` on macOS or Linux looks the same, so it is read as a drive only
// where the caller knows the machine is Windows (its session folder has a drive).
const BASH_DRIVE = /^\/([A-Za-z])(?=\/|$)/

/** Whether `path` is written the Windows way: with a drive, or as a network share. */
export const isWindowsPath = (path: string): boolean => DRIVE.test(path) || UNC.test(path)

/** `path` with forward slashes when it is a Windows one; any other path untouched (a backslash is a legal name there). */
export const slashed = (path: string): string => (isWindowsPath(path) ? path.replace(/\\/g, '/') : path)

/** Whether `path` starts at a root: `/`, a drive, or a network share. */
export const isRootedPath = (path: string): boolean => path.startsWith('/') || isWindowsPath(path)

/** Git Bash's `/c/proj` as `C:/proj`, on a machine whose session folder `cwd` is a Windows one. */
export const fromBash = (path: string, cwd: string): string => (isWindowsPath(cwd) ? path.replace(BASH_DRIVE, (_, drive: string) => `${drive.toUpperCase()}:`) : path)

/** The last name in `path`, whichever slash it uses: `a.ts` of `C:\proj\a.ts`. */
export const baseName = (path: string): string => slashed(path).split('/').filter(part => part !== '').at(-1) ?? path

/** `path` made absolute against `cwd`, its `.` and `..` folded, forward slashes; null when neither starts at a root. */
export function absoluteOf(path: string, cwd: string): string | null {
  // A relative path typed on Windows may use its backslashes too.
  const own = isWindowsPath(cwd) ? path.replace(/\\/g, '/') : slashed(path)
  const whole = isRootedPath(path) ? fromBash(slashed(path), cwd) : `${slashed(cwd).replace(/\/+$/, '')}/${own}`
  if (!isRootedPath(whole)) return null
  const drive = DRIVE.exec(whole)?.[0] ?? (whole.startsWith('//') ? '/' : '')
  const parts: string[] = []
  for (const part of whole.slice(drive.length).split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..') parts.pop()
    else parts.push(part)
  }

  return `${drive}/${parts.join('/')}`
}

/** Two spellings of one file compare equal: forward slashes, and no case on Windows, whose disks ignore it. */
export const samePathKey = (path: string): string => (isWindowsPath(path) ? slashed(path).replace(/\/+$/, '').toLowerCase() : path.replace(/(?<=.)\/+$/, ''))

/** Whether `path` is `dir` or lies in it, both absolute. */
export function isInside(path: string, dir: string): boolean {
  const [inner, outer] = [samePathKey(path), samePathKey(dir)]

  return outer !== '' && (inner === outer || inner.startsWith(outer === '/' ? '/' : `${outer}/`))
}

/**
 * The person's home folder: HOME, or USERPROFILE, since Windows seldom sets HOME. `get` spells each `$.env.get` with a
 * literal name, as the engine asks: `name => (name === 'HOME' ? $.env.get('HOME') : $.env.get('USERPROFILE'))`.
 */
export const homeFrom = async (get: (name: 'HOME' | 'USERPROFILE') => Promise<string | undefined>): Promise<string> => (await get('HOME')) || (await get('USERPROFILE')) || ''

/** A `file://` address for an absolute `path`: `file:///C:/proj/a.ts`, `file:///proj/a.ts`; the caller escapes `path`. */
export const fileUrl = (path: string): string => {
  const own = slashed(path)
  if (own.startsWith('//')) return `file:${own}`

  return own.startsWith('/') ? `file://${own}` : `file:///${own}`
}
