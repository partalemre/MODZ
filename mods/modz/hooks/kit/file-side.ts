// MODZ kit — which side of the session a file is on, the one decision behind every file name a mod draws.
// Inside (under the session's folder, a folder added to the session, or a session scratchpad): the name is a plain
// Markdown link the app itself opens in Claude's own file pane, and the mod takes no press (measured in the desktop
// app, 2026-12-07). Outside: the app shows an empty tab there, so the mod takes the press and opens the file by the
// editor rule (file-open.ts). A link whose real path (a symlink resolved, from the card read) leaves the session
// counts as outside. The session's own real folder and its added folders are learned by session-dirs.ts and kept
// here, in this mod's memory; the caller hands in the session folder itself.

// A session scratchpad: /private/tmp/claude-<uid>/s/<id>/scratchpad, also reached as /tmp/…. The engine names
// neither the session's id there nor its scratchpad, so any session's scratchpad matches.
// shortcut: another session's scratchpad counts as inside too; match the id once the engine tells it.
const SCRATCHPAD = /^(\/private)?\/tmp\/claude-[^/]+\/s\/[^/]+\/scratchpad(\/|$)/

export type FileSide = 'inside' | 'outside'
export type SideAt = { cwd: string; realPath?: string }

// The session's folder as it really is (a symlink resolved), and the folders added to the session (/add-dir). One
// bundle can hold several copies of this file (the hub draws other mods' pages with their own kit copies), so the
// memory is one per bundle, on the global object, and every copy reads what any of them learned.
type Learned = { real: Map<string, string>; added: Set<string> }
const LEARNED_KEY = '__modzSessionFolders'
const holder = globalThis as typeof globalThis & { [LEARNED_KEY]?: Learned }
const learned: Learned = (holder[LEARNED_KEY] ??= { real: new Map(), added: new Set() })

/** Remembers where the session folder really is: its files' real paths are compared with that too. */
export const learnRealFolder = (cwd: string, real: string): void => void learned.real.set(cwd, real)

/** Remembers a folder added to the session: files under it count as inside. */
export const learnAddedFolder = (dir: string): void => void learned.added.add(dir)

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

/** Inside the session (its folder, real or not, an added folder, a scratchpad; the real path too when known). */
export function fileSide(path: string, at: SideAt): FileSide {
  const cwd = absolutePath(at.cwd, '/') ?? ''
  const whole = absolutePath(path, cwd)
  if (whole === null || cwd === '/' || cwd === '') return 'outside'
  const roots = [cwd, learned.real.get(cwd) ?? cwd, ...learned.added]
  const isIn = (p: string): boolean => SCRATCHPAD.test(p) || roots.some(root => isUnder(p, root))
  const real = at.realPath === undefined ? whole : absolutePath(at.realPath, cwd)
  return isIn(whole) && real !== null && isIn(real) ? 'inside' : 'outside'
}

// What a label may not hold bare: a bracket, angle or backslash could end the link or start another, a backtick,
// star or underscore would restyle it, a colon would let `https:` become a link of its own, as would `www.`.
const LABEL_SPECIAL = /[\\[\]<>`*_:]|(?<=www)\./gi
// What a path may not hold bare inside `<…>`: these are written as %XX, and pathOfHref (file-links.ts) reads them back.
const PATH_SPECIAL = /[%<>#?\u0000-\u001f\u007f]/g

/** A link's label made safe: one line, nothing in it that ends the link, restyles it or links by itself. */
export const linkLabel = (label: string): string => label.replace(/[\r\n]+/g, ' ').replace(LABEL_SPECIAL, ch => `\\${ch}`)

/** A Markdown link to a file: `[label](<file:///abs/path>)`, the label escaped, the path's risky characters as %XX. */
export const fileLink = (label: string, path: string): string => `[${linkLabel(label)}](<file://${path.replace(PATH_SPECIAL, encodeURIComponent)}>)`
