import { isLaunchReport } from './bridge-protocol'
import { FOREIGN, fetchState, forgetBridge, UNREACHABLE } from './bridge-client'
import type { Host } from './host'
import { state } from './session'
import { watchBridge } from './watch'
import { word } from './words'

const INSTALL_URL = 'https://terminal-browser.sh'
const REQUIRED_CAPABILITIES = ['embedding', 'image-frames']
const CAPABILITIES_TIMEOUT_MS = 10_000
const LAUNCH_TIMEOUT_MS = 20_000

async function terminalBrowserCommand(host: Host): Promise<string[]> {
  const checkoutCli = `${host.root}/../cli/dist/main.js`
  if (await host.exists(checkoutCli)) return ['node', checkoutCli] // dev case
  return ['terminal-browser']
}

async function checkCapabilities(host: Host, command: string[]): Promise<{ ok: true } | { ok: false; installed: boolean }> {
  let result: { stdout: string; exitCode: number }
  try {
    result = await host.run([...command, 'capabilities'], { timeoutMs: CAPABILITIES_TIMEOUT_MS })
  } catch {
    return { ok: false, installed: false }
  }
  let capabilities: string[] = []
  if (result.exitCode === 0) {
    const line = result.stdout.split('\n').find((text: string) => text.startsWith('{'))
    try {
      const parsed = line ? JSON.parse(line) : null
      if (parsed && Array.isArray(parsed.capabilities)) capabilities = parsed.capabilities
    } catch (err) {
      host.log(`terminal-browser: could not read the capabilities answer: ${err}`, { to: 'debug' })
    }
  }
  const ok = REQUIRED_CAPABILITIES.every(need => capabilities.includes(need))
  return ok ? { ok: true } : { ok: false, installed: true }
}

async function launchReport(host: Host, command: string[]): Promise<unknown> {
  try {
    const { stdout, stderr, exitCode } = await host.run([...command, 'claude-bridge', 'launch'], { timeoutMs: LAUNCH_TIMEOUT_MS })
    const line = stdout.split('\n').find((text: string) => text.startsWith('{'))
    return line ? JSON.parse(line) : { error: stderr.trim() || `exit ${exitCode}`, code: 'start' }
  } catch (err) {
    return { error: String(err), code: 'start' }
  }
}

function watchProgram(host: Host, program: { port: number; token: string }): void {
  state.port = program.port
  state.token = program.token
  // A program (re)joined: the last one's "stopped" is not this one's state.
  state.last = null
  state.frame = null
  void watchBridge(host).catch(cause => {
    host.log(`terminal-browser: the watcher stopped: ${String(cause)}`, { to: 'debug' })
    forgetBridge()
    host.redraw()
  })
}

// The program last forgotten may still run (the bridge offers no way to end it): one that answers is taken back,
// so a new launch never leaves a second program behind it. Another program now on that port is left alone.
async function tookBackLost(host: Host): Promise<boolean> {
  const lost = state.lost
  state.lost = null
  if (lost === null) return false
  state.port = lost.port
  state.token = lost.token
  const read = await fetchState(host, -1)
  const isRunning = read !== UNREACHABLE && read !== FOREIGN
  state.port = null
  state.token = null
  if (isRunning) watchProgram(host, lost)

  return isRunning
}

export async function startBridge(host: Host): Promise<{ ok: true } | { ok: false; error: string }> {
  if (await tookBackLost(host)) return { ok: true }
  const command = await terminalBrowserCommand(host)
  const check = await checkCapabilities(host, command)
  if (!check.ok) {
    return {
      ok: false,
      error: check.installed
        ? word('upgrade')
        : `${word('install')}: ${INSTALL_URL}`,
    }
  }
  const report = await launchReport(host, command)
  if (!isLaunchReport(report) || !('port' in report)) {
    const detail = isLaunchReport(report) && 'error' in report ? report.error : word('noStart')
    return { ok: false, error: `${detail}` }
  }
  watchProgram(host, report)
  return { ok: true }
}
