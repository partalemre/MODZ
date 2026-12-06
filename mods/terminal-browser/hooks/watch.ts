import type { BridgeState, Frame } from './bridge-protocol'
import { FOREIGN, fetchState, forgetBridge, UNREACHABLE } from './bridge-client'
import { fitsMounted, imageSource } from './frame'
import type { Host } from './host'
import { deliverAgentText } from './inbox'
import { IMAGE_KEY, PANE, state } from './session'

const WATCH_RETRY_MS = 250
const DENIED_REDRAW_MS = 500
const DENIALS_BEFORE_LOGGING = 3
const TITLE_MAX_CHARS = 40
// A dead program's port refuses at once, read after read, or another program on it answers. Ours is gone only when
// that lasts a whole window: a read that fails only after a long wait (a busy machine), or any answer of ours, starts it again.
const QUICK_FAIL_MS = 2_000
const GONE_AFTER_MS = 5_000

type Denials = { count: number; lastRedraw: number }

async function refreshPane(host: Host, previous: BridgeState | null, fresh: BridgeState): Promise<void> {
  const pictureGone = fresh.frame === null && state.frame !== null
  if (pictureGone) state.frame = null
  const paneChanged =
    !previous
    || pictureGone
    || previous.title !== fresh.title
    || previous.alive !== fresh.alive
    || previous.error !== fresh.error
  if (paneChanged) {
    host.redraw()
    if (fresh.title) await host.open({ id: PANE, title: fresh.title.slice(0, TITLE_MAX_CHARS) })
  }
}

async function drawFrame(host: Host, frame: Frame, denials: Denials): Promise<void> {
  const result = await host.blit({ requestId: PANE, key: IMAGE_KEY, source: imageSource(frame) })
  if (!result.deny) {
    denials.count = 0
    return
  }
  denials.count += 1
  if (denials.count === DENIALS_BEFORE_LOGGING) host.log(`terminal-browser: a frame draw was refused: ${result.deny}`)
  const now = Date.now()
  if (now - denials.lastRedraw >= DENIED_REDRAW_MS) {
    denials.lastRedraw = now
    host.redraw()
  }
}

// The program died: forget its port so the next /browser starts a new one, and say so in the pane.
// When another program holds the port now, ours cannot be there: it is not kept to ask again.
function lostBridge(host: Host, isTaken: boolean): void {
  host.log('terminal-browser: the browser program stopped answering', { to: 'debug' })
  forgetBridge()
  if (isTaken) state.lost = null
  host.redraw()
}

type Read = { fresh: unknown; began: number; ended: number }

// When the port began refusing at once or answering for another program, or null while ours answers.
function refusingSince(since: number | null, read: Read): number | null {
  const isQuickRefusal = read.fresh === UNREACHABLE && read.ended - read.began < QUICK_FAIL_MS
  if (!isQuickRefusal && read.fresh !== FOREIGN) return null

  return since ?? read.began
}

export async function watchBridge(host: Host): Promise<void> {
  const watcher = ++state.watcher
  const live = () => state.watcher === watcher && state.port !== null
  let version = -1
  const denials: Denials = { count: 0, lastRedraw: 0 }
  let refused: number | null = null
  while (live()) {
    const began = await host.now()
    const fresh = await fetchState(host, version)
    if (!live()) return
    const ended = await host.now()
    refused = refusingSince(refused, { fresh, began, ended })
    if (refused !== null && ended - refused >= GONE_AFTER_MS) return lostBridge(host, fresh === FOREIGN)
    if (!fresh || fresh === UNREACHABLE || fresh === FOREIGN) {
      await host.sleep(WATCH_RETRY_MS)
      continue
    }
    version = fresh.version
    const previous = state.last
    state.last = fresh
    if (fresh.inbox > 0) await deliverAgentText(host)
    if (!state.open) continue
    await refreshPane(host, previous, fresh)
    const frame = fresh.frame
    if (!frame || frame.generation === state.frame?.generation) continue
    state.frame = frame
    if (!fitsMounted(frame)) {
      host.redraw()
      continue
    }
    await drawFrame(host, frame, denials)
  }
}
