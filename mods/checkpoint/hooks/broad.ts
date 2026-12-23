import { isInside, isWindowsPath, samePathKey, slashed } from './kit/os-path'

// Folders under home that collect whatever comes along, never one project ('' is home itself).
const BROAD = ['', 'Downloads', 'Desktop', 'Documents']
// Windows moves these into OneDrive when it backs them up.
const BROAD_WINDOWS = [...BROAD, 'OneDrive', 'OneDrive/Desktop', 'OneDrive/Documents']
const DRIVE_ROOT = /^[a-z]:$/

/** Whether a shadow copy of `cwd` would take in far too much: a home folder, a disk's root or a catch-all folder. */
export function isTooBroad(cwd: string, home: string): boolean {
  if (!isWindowsPath(cwd)) return cwd === '/' || BROAD.some(name => cwd === (name === '' ? home : `${home}/${name}`))
  const key = samePathKey(cwd)
  // `C:\Users` and `C:\` hold the home folder itself.
  if (DRIVE_ROOT.test(key) || isInside(home, cwd)) return true

  return BROAD_WINDOWS.some(name => key === samePathKey(`${slashed(home)}/${name}`))
}
