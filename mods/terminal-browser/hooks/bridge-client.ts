import { isBridgeState, type BridgeState } from './bridge-protocol'
import type { Host } from './host'
import { authHeaders, bridgeUrl, state } from './session'
import { word } from './words'

// A watcher that stopped (the session unloading, the bridge gone) leaves nothing to talk to:
// the next /browser launches a bridge again instead of posting to a dead port.
// The pane then says in plain words that the program stopped; the caller logs the cause.
// The old port is kept aside: the next /browser asks it first, so a program that still runs is never doubled.
export function forgetBridge(): void {
  if (state.port !== null && state.token !== null) state.lost = { port: state.port, token: state.token }
  state.port = null
  state.token = null
  state.frame = null
  state.last = { ...(state.last ?? EMPTY_STATE), alive: false, error: word('lost') }
}

const EMPTY_STATE: BridgeState = { version: -1, frame: null, title: '', url: null, alive: false, error: null, inbox: 0 }

// A read the bridge did not answer at all (nothing listens on its port): not a slow or refused answer.
export const UNREACHABLE = 'unreachable'

export async function post(host: Host, path: string, body: unknown): Promise<unknown> {
  if (state.port === null) return null
  try {
    const response = await host.fetch(bridgeUrl(path), {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...authHeaders() },
      body: JSON.stringify(body),
    })
    return response.ok ? JSON.parse(response.text || '{}') : null
  } catch {
    return null
  }
}

// Only a read nobody answered is UNREACHABLE: a refused status or a broken body still came from a running program.
export async function fetchState(host: Host, version: number): Promise<BridgeState | null | typeof UNREACHABLE> {
  if (state.port === null) return null
  let response: Awaited<ReturnType<Host['fetch']>>
  try {
    response = await host.fetch(bridgeUrl(`/state?version=${version}`), { headers: authHeaders() })
  } catch {
    return UNREACHABLE
  }
  try {
    const parsed: unknown = response.ok ? JSON.parse(response.text) : null
    return isBridgeState(parsed) ? parsed : null
  } catch {
    return null
  }
}
