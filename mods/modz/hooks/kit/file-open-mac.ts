// MODZ kit — which app opens a file on macOS (file-open.ts asks). Text and code go to an editor that really opens
// files: an app counts only when its Info.plist declares document types (CFBundleDocumentTypes) and it is not Xcode
// (by name or by bundle id). Antigravity 2.38 declares none and only came forward without the file (checked on the
// owner's Mac, 2026-12-07), so it is skipped until a version that opens files comes back by itself; "Antigravity IDE"
// is the name the owner's plan names, tried first by the same check. Pictures and PDFs go to Preview, sound and video
// to QuickTime Player, office files, fonts and a beat to the Mac's own opener: none of those can be Xcode's. Archives,
// app bundles and a file or folder no editor takes are shown in Finder (`open -R`, which opens nothing); installers
// are never opened from a mod. Pure: the caller hands in `run` and `stat`.
export const EDITORS = ['Antigravity IDE', 'Antigravity', 'Cursor', 'Visual Studio Code', 'Zed', 'TextEdit'] as const
// TextEdit cannot open a folder; Finder shows one.
const FILE_ONLY = new Set(['TextEdit'])
const XCODE_NAME = /^xcode/i
const XCODE_ID = 'com.apple.dt.Xcode'
// Folders that are one thing to the Mac (an app, a pane, Xcode's projects and catalogs): shown in Finder, as the
// bare opener would launch them or hand them to Xcode.
const BUNDLE = /\.(app|prefPane|saver|xcodeproj|xcworkspace|playground|xcassets|xcdatamodeld|docc)\/?$/i
const PICTURE = /\.(png|jpe?g|gif|webp|heic|heif|tiff?|bmp|pdf|ico|icns|psd)$/i
const MEDIA = /\.(mp4|mov|m4v|webm|mp3|m4a|wav|aiff?|flac|ogg)$/i
const INSTALLER = /\.(pkg|mpkg|dmg)$/i
const ARCHIVE = /\.(zip|gz|tgz|bz2|xz|7z|rar|tar)$/i
const OWN_APP = /\.(woff2?|ttf|otf|docx?|xlsx?|pptx?|numbers|pages|key|sketch|fig|flp)$/i
const PLIST_BUDDY = '/usr/libexec/PlistBuddy'
const PLIST_MS = 3_000
// Where apps live: TextEdit, Preview and QuickTime ship under /System/Applications.
const APP_DIRS = ['/Applications', '/System/Applications']

export type MacIo = {
  run: (argv: string[], init: { timeoutMs: number }) => Promise<{ exitCode: number; stdout?: string; stderr: string }>
  stat: (path: string) => Promise<{ kind: string }>
  home?: string
}

export type OpenerKind = 'editor' | 'picture' | 'media' | 'own' | 'archive' | 'installer'

/** What kind of opener a path wants: an editor, Preview, QuickTime Player, the Mac's own choice, Finder, or none. */
export function openerKind(path: string): OpenerKind {
  if (PICTURE.test(path)) return 'picture'
  if (MEDIA.test(path)) return 'media'
  if (INSTALLER.test(path)) return 'installer'
  if (ARCHIVE.test(path)) return 'archive'
  return OWN_APP.test(path) ? 'own' : 'editor'
}

export const isXcodeName = (name: string): boolean => XCODE_NAME.test(name)
export const isBundle = (path: string): boolean => BUNDLE.test(path)

/** The apps to try in order for one path: the chosen one, then the list, without repeats or what cannot open it. */
export function editorOrder(chosen: string, isDir: boolean): string[] {
  const order = [chosen, ...EDITORS].filter((app, i, all) => all.indexOf(app) === i && !isXcodeName(app))
  return isDir ? order.filter(app => !FILE_ONLY.has(app)) : order
}

// Whether an app opens documents and is not Xcode, asked once per app: its Info.plist does not change while it runs.
const ableApps = new Map<string, Promise<boolean>>()

function opensFiles(io: MacIo, app: string): Promise<boolean> {
  const known = ableApps.get(app)
  if (known) return known
  const plist = `${app}/Contents/Info.plist`
  const ask = (key: string) => io.run([PLIST_BUDDY, '-c', `Print :${key}`, plist], { timeoutMs: PLIST_MS }).catch(() => ({ exitCode: 1, stdout: '', stderr: '' }))
  const able = Promise.all([ask('CFBundleDocumentTypes'), ask('CFBundleIdentifier')]).then(([types, id]) => types.exitCode === 0 && (id.stdout ?? '').trim() !== XCODE_ID)
  ableApps.set(app, able)
  return able
}

async function appPath(io: MacIo, name: string): Promise<string | null> {
  const dirs = [...APP_DIRS, ...(io.home ? [`${io.home}/Applications`] : [])]
  for (const dir of dirs) {
    const path = `${dir}/${name}.app`
    if (await io.stat(path).then(() => true, () => false)) return path
  }
  return null
}

/** The first app of the order that is there and really opens files, or null. */
export async function editorFor(io: MacIo, order: readonly string[]): Promise<string | null> {
  for (const name of order) {
    const path = await appPath(io, name)
    if (path !== null && (await opensFiles(io, path))) return name
  }
  return null
}

// What the Mac will do with one path: run a command, show it in Finder because no editor takes it, or refuse it.
export type MacPlan = { argv: string[] } | { argv: string[]; isShownOnly: true } | { refused: 'installer' }

const reveal = (path: string): string[] => ['open', '-R', '--', path]

/** The macOS plan for one path; never `open -t` (its text editor may be Xcode) and never a bare `open` of a folder. */
export async function macArgv(io: MacIo, req: { path: string; chosen: string; isDir: boolean }): Promise<MacPlan> {
  const { path } = req
  if (isBundle(path)) return { argv: reveal(path) }
  const kind = req.isDir ? 'editor' : openerKind(path)
  if (kind === 'installer') return { refused: 'installer' }
  if (kind === 'archive') return { argv: reveal(path) }
  if (kind === 'picture') return { argv: ['open', '-a', 'Preview', '--', path] }
  if (kind === 'media') return { argv: ['open', '-a', 'QuickTime Player', '--', path] }
  if (kind === 'own') return { argv: ['open', '--', path] }
  const app = await editorFor(io, editorOrder(req.chosen, req.isDir))
  return app === null ? { argv: reveal(path), isShownOnly: true } : { argv: ['open', '-a', app, '--', path] }
}

/** Forgets what was learned of the apps: for tests, and after the person installs one. */
export const forgetApps = (): void => ableApps.clear()
