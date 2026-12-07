// MODZ kit — how a file the mods show is opened, the one rule every mod uses (fileRef, the Files page, a failing
// test). The owner's rule: never Xcode. On macOS (file-open-mac.ts) text and code open in the editor MODZ_OPEN_WITH
// names (the "env" of ~/.claude/settings.json), else the first of EDITORS that is installed and really opens files;
// pictures in Preview, sound and video in QuickTime Player. A web address keeps opening in the browser. Linux and
// Windows keep the system opener. The engine has no call that opens a file in the Claude app itself.
// Pure: the caller hands in `run` and `stat`; the path reaches every command as one argument, never a shell.
import { isXcodeName, macArgv, type MacIo, openerKind } from './file-open-mac'

export type OpenOs = 'linux' | 'darwin' | 'win32'

export const DEFAULT_EDITOR = 'Antigravity'
const WEB = /^https?:\/\//i
const OPEN_MS = 10_000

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

/** The app a setting names, cleaned: `Cursor.app` → `Cursor`; empty or Xcode → the default. */
export function chosenEditor(setting: unknown): string {
  const name = typeof setting === 'string' ? setting.trim().replace(/\.app$/i, '') : ''
  return name === '' || isXcodeName(name) || /[/\0]/.test(name) ? DEFAULT_EDITOR : name
}

export type OpenIo = MacIo & {
  os: OpenOs
  run: (argv: string[], init: { timeoutMs: number; env?: Record<string, string> }) => Promise<{ exitCode: number; stdout?: string; stderr: string }>
}

// `detail`: the opener's first line of complaint, when it gave one; `exitCode`: how it ended.
export type Opened = { ok: true } | { ok: false; why: 'missing' | 'relative' | 'failed'; detail?: string; exitCode?: number }

/** The command that opens `target` by the rule above, or why it will not: a relative path, a missing file, only Xcode. */
export async function openArgv(io: OpenIo, req: { target: string; setting?: unknown }): Promise<OpenCommand | Opened> {
  const { target } = req
  if (WEB.test(target)) return openCommand(io.os, target)
  if (!/^([A-Za-z]:)?[/\\]/.test(target)) return { ok: false, why: 'relative' }
  const stat = await io.stat(target).catch(() => null)
  if (stat === null) return { ok: false, why: 'missing' }
  if (io.os !== 'darwin') return openCommand(io.os, target)
  const argv = await macArgv(io, { path: target, chosen: chosenEditor(req.setting), isDir: stat.kind === 'dir' })
  return argv === null ? { ok: false, why: 'failed', detail: 'no editor but Xcode would open it' } : { argv, init: { timeoutMs: OPEN_MS } }
}

/** Opens `target` (an absolute path or a web address) by the rule; says why when it did not. */
export async function openPath(io: OpenIo, req: { target: string; setting?: unknown }): Promise<Opened> {
  const cmd = await openArgv(io, req)
  if ('ok' in cmd) return cmd
  try {
    const run = await io.run(cmd.argv, cmd.init)
    if (run.exitCode === 0) return { ok: true }
    const detail = run.stderr.trim().split('\n')[0] ?? ''
    return { ok: false, why: 'failed', exitCode: run.exitCode, ...(detail === '' ? {} : { detail }) }
  } catch (error) {
    return { ok: false, why: 'failed', detail: error instanceof Error ? error.message : String(error) }
  }
}

// The editors' command-line tools that open a file at a line; `code` is VS Code's or Cursor's own.
const LINE_CLIS = ['code', 'cursor']

/**
 * Opens a file at a line where an editor's command-line tool can (a failing test): with no editor named in the
 * setting, `code -g file:line`, then `cursor -g`; else, or when neither runs, by the rule (openPath), lineless.
 */
export async function openAtLine(io: OpenIo, req: { target: string; line: number; setting?: unknown }): Promise<Opened> {
  const isNamed = typeof req.setting === 'string' && req.setting.trim() !== ''
  if (io.os === 'darwin' && !isNamed && openerKind(req.target) === 'editor' && req.target.startsWith('/')) {
    for (const cli of LINE_CLIS) {
      const run = await io.run([cli, '-g', `${req.target}:${req.line}`], { timeoutMs: OPEN_MS }).catch(() => null)
      if (run?.exitCode === 0) return { ok: true }
    }
  }
  return openPath(io, req)
}
