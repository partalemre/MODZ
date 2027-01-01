// Windows has no `sips` and no `osascript`, but it always has Edge and Windows PowerShell: Edge draws the page to a
// PNG with no window, and PowerShell puts that on the clipboard. Both paths travel as environment variables, so no
// name is ever read as a command; the script holds no double quote, which a command line would have to escape.

// How the script ends when the PNG is made but the clipboard refused it.
const NOT_COPIED = 4
const TIMEOUT_MS = 60_000

// Edge's own exit code says nothing of the picture, so the script looks for the file, and waits for one still being
// written. Its profile is a throwaway: a headless Edge on the person's own would stop at the window they have open.
const script = (width: number, height: number, scale: number): string => `$ErrorActionPreference = 'Stop'
$svg = [IO.Path]::GetFullPath($env:WRAPPED_SVG)
$png = [IO.Path]::GetFullPath($env:WRAPPED_PNG)
$edge = @(\${env:ProgramFiles(x86)}, $env:ProgramFiles, $env:LOCALAPPDATA) | Where-Object { $_ } | ForEach-Object { Join-Path $_ 'Microsoft\\Edge\\Application\\msedge.exe' } | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (-not $edge) { exit 3 }
if (Test-Path -LiteralPath $png) { Remove-Item -LiteralPath $png }
$own = Join-Path ([IO.Path]::GetTempPath()) ('wrapped-edge-' + $PID)
$q = [char]34
$flags = '--headless', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--force-device-scale-factor=${scale}', '--window-size=${width},${height}', ('--user-data-dir=' + $q + $own + $q), ('--screenshot=' + $q + $png + $q), ([Uri]$svg).AbsoluteUri
$run = Start-Process -FilePath $edge -ArgumentList $flags -WindowStyle Hidden -PassThru
[void]$run.WaitForExit(30000)
if (-not $run.HasExited) { $run.Kill() }
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
$image = $null
for ($try = 0; $try -lt 20 -and -not $image; $try += 1) { try { $image = [Drawing.Image]::FromFile($png) } catch { Start-Sleep -Milliseconds 250 } }
Remove-Item -LiteralPath $own -Recurse -Force -ErrorAction SilentlyContinue
if (-not $image) { exit 3 }
try { [Windows.Forms.Clipboard]::SetImage($image) } catch { exit ${NOT_COPIED} } finally { $image.Dispose() }
exit 0`

export type WindowsRun = (argv: string[], timeoutMs: number, env?: Record<string, string>) => Promise<{ exitCode: number }>

/** The SVG at `svg` drawn to `png` and put on the clipboard: how far it came. */
export async function windowsImage(run: WindowsRun, o: { svg: string; png: string; width: number; height: number; scale: number }): Promise<'copied' | 'saved' | 'none'> {
  const argv = ['powershell', '-NoProfile', '-NonInteractive', '-STA', '-Command', script(o.width, o.height, o.scale)]
  const ran = await run(argv, TIMEOUT_MS, { WRAPPED_SVG: o.svg, WRAPPED_PNG: o.png }).catch(() => null)
  if (ran?.exitCode === 0) return 'copied'

  return ran?.exitCode === NOT_COPIED ? 'saved' : 'none'
}
