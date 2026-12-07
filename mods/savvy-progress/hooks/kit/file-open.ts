// MODZ kit — how a file the mods show is opened, the one rule every mod uses (fileRef, the Files page, a failing
// test). The owner's rule: never Xcode. On macOS a file opens in the editor named by MODZ_OPEN_WITH (the "env" of
// ~/.claude/settings.json), Antigravity when unset; missing that, the first installed of EDITORS; only last the
// system's default text editor (`open -t`). A web address keeps opening in the browser. Linux and Windows keep the
// system opener. The engine has no call that opens a file in the Claude app itself, so an editor it is.
// Pure: the caller hands in `run` and `stat`; the path reaches every command as one argument, never a shell.
export type OpenOs = 'linux' | 'darwin' | 'win32'

export const DEFAULT_EDITOR = 'Antigravity'
// Tried in order after the chosen app. TextEdit ships with macOS, so `open -t` is reached almost never.
export const EDITORS = ['Antigravity', 'Cursor', 'Visual Studio Code', 'Zed', 'TextEdit'] as const
// Never chosen, even by name: Xcode is what the owner's Mac hands code and markdown to.
const BANNED = /^xcode(\.app)?$/i
// TextEdit cannot open a folder; Finder shows one.
const FILE_ONLY = new Set(['TextEdit'])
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
  return name === '' || BANNED.test(name) || /[/\0]/.test(name) ? DEFAULT_EDITOR : name
}

/** The apps to try in order for one path: the chosen one, then the list, without repeats or what cannot open it. */
export function editorOrder(chosen: string, isDir: boolean): string[] {
  const order = [chosen, ...EDITORS].filter((app, i, all) => all.indexOf(app) === i)
  return isDir ? order.filter(app => !FILE_ONLY.has(app)) : order
}

/** The macOS command for one path: the first installed editor, else Finder for a folder or the default text editor. */
export function macArgv(path: string, plan: { chosen: string; isDir: boolean; installed: ReadonlySet<string> }): string[] {
  const app = editorOrder(plan.chosen, plan.isDir).find(name => plan.installed.has(name))
  if (app !== undefined) return ['open', '-a', app, '--', path]
  return plan.isDir ? ['open', '--', path] : ['open', '-t', '--', path]
}

export type OpenIo = {
  os: OpenOs
  run: (argv: string[], init: { timeoutMs: number; env?: Record<string, string> }) => Promise<{ exitCode: number; stderr: string }>
  stat: (path: string) => Promise<{ kind: string }>
  home?: string
}

// `detail`: the opener's first line of complaint, when it gave one; `exitCode`: how it ended.
export type Opened = { ok: true } | { ok: false; why: 'missing' | 'relative' | 'failed'; detail?: string; exitCode?: number }

const isThere = (io: OpenIo, path: string): Promise<boolean> => io.stat(path).then(() => true, () => false)

async function installedOf(io: OpenIo, names: readonly string[]): Promise<Set<string>> {
  // TextEdit and the other apps macOS ships live under /System/Applications.
  const dirs = ['/Applications', '/System/Applications', ...(io.home ? [`${io.home}/Applications`] : [])]
  const found = await Promise.all(names.map(async name => ((await Promise.all(dirs.map(dir => isThere(io, `${dir}/${name}.app`)))).some(Boolean) ? name : '')))
  return new Set(found.filter(Boolean))
}

/** The command that opens `target` by the rule above, or why it will not: a relative path, a missing file. */
export async function openArgv(io: OpenIo, req: { target: string; setting?: unknown }): Promise<OpenCommand | Opened> {
  const { target } = req
  if (WEB.test(target)) return openCommand(io.os, target)
  if (!/^([A-Za-z]:)?[/\\]/.test(target)) return { ok: false, why: 'relative' }
  const stat = await io.stat(target).catch(() => null)
  if (stat === null) return { ok: false, why: 'missing' }
  if (io.os !== 'darwin') return openCommand(io.os, target)
  const chosen = chosenEditor(req.setting)
  const isDir = stat.kind === 'dir'
  const installed = await installedOf(io, editorOrder(chosen, isDir))
  return { argv: macArgv(target, { chosen, isDir, installed }), init: { timeoutMs: OPEN_MS } }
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
