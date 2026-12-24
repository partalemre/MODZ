import type { ClientModule, ClientSurface } from 'claude-code'

import { cellWidth, screenScale } from './foot-grain'
import type { Screen } from './foot-grain'

// The foot scene's scout (hooks/foot-hook.tsx): a Client of one empty cell, sent before any other of the scene's. A
// Client needs a page of the app's own, and on a slow or busy machine that page may not come. This one's word that it
// runs brings the others in; with it comes what only a page can tell, the cell and the screen it is drawn on, so the
// scene the hook lays out and what the Clients draw over it stand on the same pixels.
const LOOK_MS = 2000

type Local = { told: string }

/** What a scout posts, or undefined for anything else. */
export function screenOf(data: unknown): Screen | undefined {
  const { cell = 0, scale = 0 } = (typeof data === 'object' && data !== null ? (data as { screen?: Partial<Screen> | null }).screen : undefined) ?? {}

  return cell > 4 && cell < 16 && scale >= 0.5 && scale <= 5 ? { cell, scale } : undefined
}

const Probe: ClientModule<Record<string, never>, Local> = (_, surface: ClientSurface<Local>) => {
  const { Box } = surface.elements
  // A window moved to another screen, or zoomed, is told when next looked at.
  const tell = (): void => {
    const screen = { cell: cellWidth(), scale: screenScale() }
    const told = JSON.stringify(screen)
    if (surface.state?.told === told) return
    surface.setState({ told })
    surface.post({ screen })
  }
  if (surface.state === undefined) {
    tell()
    surface.every(LOOK_MS, tell)
  }

  return <Box width={1} height={1} />
}

export default Probe
