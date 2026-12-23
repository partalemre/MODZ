// The step timeline's small parts (detail-work.tsx): the time of day a step was made, and files as links that open
// them (markdown: the desktop is sent a link to a file only inside markdown).

import { baseName, fileUrl, isRootedPath, slashed } from './kit/os-path'

const pad = (n: number): string => String(n).padStart(2, '0')

/** "14:03", the wall-clock time a step was made. */
export const timeOf = (at: number): string => {
  const date = new Date(at)
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

// The slashes first: a backslash escaped by `encodeURI` would no longer read as one.
const hrefOf = (path: string): string => fileUrl(encodeURI(slashed(path)))

const linkOf = (path: string): string => `[${baseName(path).replace(/([\\`*_[\]<>])/g, '\\$1')}](<${hrefOf(path)}>)`

/** The files as one line of links, each opening its file: "a.ts · b.md". Absolute paths only: a link needs one. */
export const filesMarkdown = (paths: string[]): string => paths.filter(isRootedPath).map(linkOf).join(' · ')
