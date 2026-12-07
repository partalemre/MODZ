// MODZ kit — how a file the mods show is opened, the one rule every mod uses (fileRef, the Files page, a failing
// test). The owner's rule: never Xcode. On macOS (file-open-mac.ts) text and code open in the editor MODZ_OPEN_WITH
// names (the "env" of ~/.claude/settings.json), else the first of EDITORS that is installed and really opens files;
// pictures in Preview, sound and video in QuickTime Player. A web address keeps opening in the browser. Linux and
// Windows keep the system opener. A file inside the session is never opened here: its name is drawn as a plain
// Markdown link the app opens in Claude's own file pane (file-side.ts decides, file-ref.tsx draws).
// Pure: the caller hands in `run` and `stat`; the path reaches every command as one argument, never a shell.
import { isBundle, isXcodeName, macArgv, type MacIo, openerKind } from './file-open-mac'
import { pick } from './lang'

export type OpenOs = 'linux' | 'darwin' | 'win32'

export const DEFAULT_EDITOR = 'Antigravity IDE'
const WEB = /^https?:\/\//i
const OPEN_MS = 10_000
// An editor's command-line tool hands the file to the running app and ends: three seconds is plenty.
const LINE_MS = 3_000

export const LINUX_LAUNCH = 'setsid -f -w "$@" </dev/null >/dev/null 2>&1 & p=$!; sleep 1; kill -0 "$p" 2>/dev/null && exit 0; wait "$p"'

export const LINUX_OPEN = [
  'set -f',
  'f=$1',
  'if command -v gio >/dev/null; then',
  '  if [ -f "$f" ] && command -v file >/dev/null && encoding=$(file -b --mime-encoding -- "$f") && [ -n "$encoding" ] && [ "$encoding" != binary ]; then',
  '    case $(gio info -a standard::content-type -- "$f" | sed -n \'s/.*standard::content-type: //p\') in',
  '      video/* | audio/*)',
  '        app=$(xdg-mime query default text/plain)',
  '        IFS=:',
  '        for dir in "${XDG_DATA_HOME:-$HOME/.local/share}" ${XDG_DATA_DIRS:-/usr/local/share:/usr/share}; do',
  '          [ -n "$app" ] && [ -f "$dir/applications/$app" ] && exec gio launch "$dir/applications/$app" "$f"',
  '        done',
  '        echo "No text/plain desktop application found for $f" >&2',
  '        exit 1',
  '        ;;',
  '    esac',
  '  fi',
  '  if (exec gio open "$f"); then exit 0; fi',
  'fi',
  'exec xdg-open "$f"',
].join('\n')

const WIN_OPEN = "$ErrorActionPreference = 'Stop'; [Diagnostics.Process]::Start([Diagnostics.ProcessStartInfo]@{ FileName = $env:PANE_OPEN_TARGET; UseShellExecute = $true }) | Out-Null"

export type OpenCommand = { argv: string[]; init: { timeoutMs: number; env?: Record<string, string> } }

/** The system opener: what Linux and Windows use, and what macOS uses for a web address. */
export function openCommand(os: OpenOs, target: string): OpenCommand {
  if (os === 'linux') return { argv: ['sh', '-c', LINUX_LAUNCH, 'sh', 'sh', '-c', LINUX_OPEN, 'sh', target], init: { timeoutMs: OPEN_MS } }
  if (os === 'darwin') return { argv: ['open', '--', target], init: { timeoutMs: OPEN_MS } }
  const env = { PANE_OPEN_TARGET: /^[a-z][a-z0-9+.-]*:\/\//i.test(target) ? target : target.replace(/\//g, '\\') }
  return { argv: ['powershell', '-NoProfile', '-NonInteractive', '-Command', WIN_OPEN], init: { timeoutMs: OPEN_MS, env } }
}

// Apps that would run a file instead of showing it (a terminal runs a script; Script Editor and Automator run theirs).
const RUNNERS = /^(terminal|iterm2?|script editor|automator)$/i

/** The app a setting names, cleaned: `Cursor.app` → `Cursor`; empty, Xcode or an app that runs files → the default. */
export function chosenEditor(setting: unknown): string {
  const name = typeof setting === 'string' ? setting.trim().replace(/\.app$/i, '') : ''
  return name === '' || isXcodeName(name) || RUNNERS.test(name) || /[/\0]/.test(name) ? DEFAULT_EDITOR : name
}

export type OpenIo = MacIo & {
  os: OpenOs
  run: (argv: string[], init: { timeoutMs: number; env?: Record<string, string> }) => Promise<{ exitCode: number; stdout?: string; stderr: string }>
}

// `detail`: the opener's first line of complaint, when it gave one; `exitCode`: how it ended; `note`: a whole plain
// sentence for the person, which a caller shows instead of its own words. `shown`: no editor takes the file, so
// Finder shows it; `refused`: an installer, never opened from a mod; `busy`: an editor's tool did not answer in time.
export type Opened =
  | { ok: true }
  | { ok: false; why: 'missing' | 'relative' | 'failed' | 'shown' | 'refused' | 'busy'; detail?: string; exitCode?: number; note?: string }

const NOTES = {
  en: {
    shown: 'No installed editor opens this file, so Finder shows it. Set MODZ_OPEN_WITH to the app you want.',
    refused: 'Installers (.pkg, .dmg) are never opened from here. Open it from Finder if you trust it.',
    busy: 'The editor did not answer in 3 seconds. The file may have opened; nothing else was tried.',
  },
  tr: {
    shown: 'Bu dosyayı açan bir düzenleyici yüklü değil, Finder gösteriyor. İstediğin uygulamayı MODZ_OPEN_WITH ile seç.',
    refused: 'Kurulum dosyaları (.pkg, .dmg) buradan hiç açılmaz. Güveniyorsan Finder’dan kendin aç.',
    busy: 'Düzenleyici 3 saniyede yanıt vermedi. Dosya açılmış olabilir; başka bir şey denenmedi.',
  },
}

const noteOf = (why: 'shown' | 'refused' | 'busy'): string => pick(NOTES)[why]

export type OpenRequest = { target: string; setting?: unknown }

type Planned = OpenCommand & { isShownOnly?: true }

/** The command that opens `target` by the rule above, or why it will not: a relative path, a missing file, an installer. */
export async function openArgv(io: OpenIo, req: OpenRequest): Promise<Planned | Opened> {
  const { target } = req
  if (WEB.test(target)) return openCommand(io.os, target)
  if (!/^([A-Za-z]:)?[/\\]/.test(target)) return { ok: false, why: 'relative' }
  const stat = await io.stat(target).catch(() => null)
  if (stat === null) return { ok: false, why: 'missing' }
  if (io.os !== 'darwin') return openCommand(io.os, target)
  const plan = await macArgv(io, { path: target, chosen: chosenEditor(req.setting), isDir: stat.kind === 'dir' })
  if ('refused' in plan) return { ok: false, why: 'refused', note: noteOf('refused') }
  return { argv: plan.argv, init: { timeoutMs: OPEN_MS }, ...('isShownOnly' in plan ? { isShownOnly: true as const } : {}) }
}

/** Opens `target` (an absolute path or a web address) by the rule; says why when it did not. */
export async function openPath(io: OpenIo, req: OpenRequest): Promise<Opened> {
  const cmd = await openArgv(io, req)
  if ('ok' in cmd) return cmd
  try {
    const run = await io.run(cmd.argv, cmd.init)
    if (run.exitCode === 0) return cmd.isShownOnly ? { ok: false, why: 'shown', note: noteOf('shown') } : { ok: true }
    const detail = run.stderr.trim().split('\n')[0] ?? ''
    return { ok: false, why: 'failed', exitCode: run.exitCode, ...(detail === '' ? {} : { detail }) }
  } catch (error) {
    return { ok: false, why: 'failed', detail: error instanceof Error ? error.message : String(error) }
  }
}

// The editors' command-line tools that open a file at a line; `code` is VS Code's or Cursor's own.
const LINE_CLIS = ['code', 'cursor']
// How a run that never started reads: the tool is not installed, so nothing opened and the next may be tried.
const NOT_THERE = /ENOENT|not found|no such file/i

// One tool's try: opened, not there (or it said no), or it outlasted its time and was killed. Once killed it may
// already have handed the file over, and a second opener would show it twice, so nothing else is tried.
async function lineTry(io: OpenIo, argv: string[]): Promise<'opened' | 'absent' | 'busy'> {
  try {
    const run = await io.run(argv, { timeoutMs: LINE_MS })
    return run.exitCode === 0 ? 'opened' : 'absent'
  } catch (error) {
    return NOT_THERE.test(error instanceof Error ? error.message : String(error)) ? 'absent' : 'busy'
  }
}

/**
 * Opens a file at a line where an editor's command-line tool can (a failing test): with no editor named in the
 * setting, `code -g file:line`, then `cursor -g`; else, or when neither is there, by the rule (openPath), lineless.
 * A file that is gone is said first; a tool that hangs stops it all, so the file never opens twice.
 */
export async function openAtLine(io: OpenIo, req: OpenRequest & { line: number }): Promise<Opened> {
  const isNamed = typeof req.setting === 'string' && req.setting.trim() !== ''
  const isLined = io.os === 'darwin' && !isNamed && openerKind(req.target) === 'editor' && req.target.startsWith('/')
  if (!isLined) return openPath(io, req)
  if ((await io.stat(req.target).catch(() => null)) === null) return { ok: false, why: 'missing' }
  for (const cli of LINE_CLIS) {
    const tried = await lineTry(io, [cli, '-g', `${req.target}:${req.line}`])
    if (tried === 'opened') return { ok: true }
    if (tried === 'busy') return { ok: false, why: 'busy', note: noteOf('busy') }
  }
  return openPath(io, req)
}

/** The app the rule hands a file to on macOS, by name, for a card's foot; null where it cannot say (its own app). */
export function opensWith(path: string, editor?: string): string | null {
  if (isBundle(path)) return 'Finder'
  const kind = openerKind(path)
  if (kind === 'picture') return 'Preview'
  if (kind === 'media') return 'QuickTime Player'
  if (kind === 'archive') return 'Finder'
  return kind === 'editor' ? (editor ?? null) : null
}
