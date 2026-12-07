// MODZ kit — which side of the session a file is on, the one decision behind every file name a mod draws.
// Inside (under the session's folder, or in its scratchpad): the name is a plain Markdown link the app itself opens
// in Claude's own file pane, and the mod takes no press (measured in the desktop app, 2026-12-07). Outside: the app
// shows an empty tab there, so the mod takes the press and opens the file by the editor rule (file-open.ts).
// A link whose real path (a symlink resolved, from the card read) leaves the session counts as outside. The engine
// names no added directories at draw time (only a DirectoryAdded event as one is added), so they count as outside.
// Pure: the caller hands in the session folder.

// The session's scratchpad: /private/tmp/claude-<uid>/s/<id>/scratchpad, also reached as /tmp/….
const SCRATCHPAD = /^(\/private)?\/tmp\/claude-[^/]+\/s\/[^/]+\/scratchpad(\/|$)/

export type FileSide = 'inside' | 'outside'
export type SideAt = { cwd: string; realPath?: string }

/** `path` made absolute against `cwd` and its `.` and `..` folded; null for an empty one. */
export function absolutePath(path: string, cwd: string): string | null {
  const whole = path.startsWith('/') ? path : `${cwd.replace(/\/+$/, '')}/${path}`
  if (!whole.startsWith('/')) return null
  const parts: string[] = []
  for (const part of whole.split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..') parts.pop()
    else parts.push(part)
  }
  return `/${parts.join('/')}`
}

const isUnder = (path: string, dir: string): boolean => {
  const root = dir.replace(/\/+$/, '')
  return root !== '' && (path === root || path.startsWith(`${root}/`))
}

const isInsidePath = (path: string, cwd: string): boolean => isUnder(path, cwd) || SCRATCHPAD.test(path)

/** Inside the session (its folder or scratchpad, the real path too when known), or outside it. */
export function fileSide(path: string, at: SideAt): FileSide {
  const cwd = absolutePath(at.cwd, '/') ?? ''
  const whole = absolutePath(path, cwd)
  if (whole === null || cwd === '/' || cwd === '') return 'outside'
  const real = at.realPath === undefined ? whole : absolutePath(at.realPath, cwd)
  return isInsidePath(whole, cwd) && real !== null && isInsidePath(real, cwd) ? 'inside' : 'outside'
}

// What a Markdown link label may not hold bare: a bracket or backslash ends or escapes it, `_`/`*` turn it bold.
const LABEL_SPECIAL = /[\\[\]_*`]/g

/** A Markdown link to a file: `[label](<file:///abs/path>)`, the label escaped, the path in angle brackets. */
export function fileLink(label: string, path: string): string {
  return `[${label.replace(LABEL_SPECIAL, ch => `\\${ch}`)}](<file://${path.replace(/[<>\n]/g, encodeURIComponent)}>)`
}
